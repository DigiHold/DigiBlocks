// Opens demo pages in the editor so DigiBlocks builds their waiting sections, then saves them.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const base = 'http://localhost:8890';
const container = 'wp-env-digiblocks-35e37649-cli-1';
function cookies() {
	const json = execFileSync('docker', ['exec', container, 'wp', 'eval', '$e = time() + 86400; echo json_encode( array( AUTH_COOKIE => wp_generate_auth_cookie( 1, $e, "auth" ), LOGGED_IN_COOKIE => wp_generate_auth_cookie( 1, $e, "logged_in" ) ) );'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
	return Object.entries(JSON.parse(json)).map(([name, value]) => ({ name, value, url: base }));
}
(async () => {
	const browser = await chromium.launch();
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
	await context.addCookies(cookies());
	for (const id of process.argv.slice(2)) {
		const page = await context.newPage();
		const errors = [];
		page.on('pageerror', (e) => errors.push(e.message));
		await page.goto(`${base}/wp-admin/post.php?post=${id}&action=edit`, { waitUntil: 'load' });
		await page.waitForFunction(() => window.wp && wp.data && wp.data.select('core/block-editor') && wp.data.select('core/block-editor').getBlocks().length > 0, null, { timeout: 60000 });
		// Wait until no section is left waiting.
		await page.waitForFunction(() => {
			const flat = (blocks) => blocks.flatMap((b) => [b, ...flat(b.innerBlocks)]);
			return !flat(wp.data.select('core/block-editor').getBlocks()).some((b) => b.name === 'digiblocks/agent-section');
		}, null, { timeout: 90000 }).catch(() => console.log(id, 'sections still waiting'));
		await page.waitForTimeout(2500);
		const report = await page.evaluate(() => {
			const flat = (blocks) => blocks.flatMap((b) => [b, ...flat(b.innerBlocks)]);
			const all = flat(wp.data.select('core/block-editor').getBlocks());
			const names = {};
			all.forEach((b) => { names[b.name] = (names[b.name] || 0) + 1; });
			return { total: all.length, invalid: all.filter((b) => !b.isValid).map((b) => b.name), names };
		});
		await page.evaluate(() => wp.data.dispatch('core/editor').savePost());
		await page.waitForFunction(() => !wp.data.select('core/editor').isSavingPost(), null, { timeout: 30000 });
		await page.waitForTimeout(1500);
		console.log(id, JSON.stringify(report), 'js errors:', errors.length, errors.slice(0, 2).join(' / '));
		await page.close();
	}
	await browser.close();
})();
