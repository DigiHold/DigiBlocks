// Final captures for the WordPress.org listing of DigiBlocks: 1280 x 800 viewport at 1.5x, so 1920 x 1200 files.
// Usage: NODE_PATH=~/Documents/GitHub/DigiBlocks/node_modules node shots.cjs <out dir> [name,name]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const base = 'http://localhost:8890';
const container = 'wp-env-digiblocks-35e37649-cli-1';
const out = process.argv[2] || 'shots';
const only = (process.argv[3] || '').split(',').filter(Boolean);
const HOME = process.env.HOME_PAGE;
const STORY = process.env.STORY_PAGE || '0';

function cookies() {
	const json = execFileSync('docker', ['exec', container, 'wp', 'eval', '$e = time() + 86400; echo json_encode( array( AUTH_COOKIE => wp_generate_auth_cookie( 1, $e, "auth" ), LOGGED_IN_COOKIE => wp_generate_auth_cookie( 1, $e, "logged_in" ) ) );'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
	return Object.entries(JSON.parse(json)).map(([name, value]) => ({ name, value, url: base }));
}

// Counters of the test site (updates, comments) say nothing about the plugin.
const adminCss = '#wp-admin-bar-updates, #wp-admin-bar-comments, .update-plugins, .awaiting-mod { display: none !important; }';

const frame = (id) => `/?page_id=${id}&preview=true&digiblocks_frame=1`;
// Pages of the site are captured a little wider, so more of each page shows in the same 1920 x 1200 file.
const wide = { width: 1600, height: 1000, scale: 1.2 };

// Loads lazy images and lets entrance animations and counters finish, then scrolls to a heading.
async function settle(page, heading, offset = 60) {
	await page.evaluate(async () => {
		for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
		window.scrollTo(0, 0);
	});
	await page.waitForTimeout(800);
	if (heading) {
		await page.getByRole('heading', { name: heading, exact: true }).first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
	}
	await page.waitForTimeout(3200);
}

async function editor(page, id) {
	await page.goto(`${base}/wp-admin/post.php?post=${id}&action=edit`, { waitUntil: 'load' });
	await page.waitForFunction(() => window.wp && wp.data && wp.data.select('core/block-editor').getBlocks().length > 0, null, { timeout: 60000 });
	await page.addStyleTag({ content: adminCss });
	await page.waitForTimeout(3500);
}

const shots = {
	'front-hero': { view: { width: 1440, height: 900, scale: 4 / 3 }, url: frame(HOME), prepare: (page) => settle(page) },
	// Both rows of tiles, whole: the view is a little larger than the file, so the grid keeps its real size.
	'front-tiles': {
		view: { width: 2000, height: 1250, scale: 0.96 },
		url: frame(HOME),
		prepare: async (page) => {
			await settle(page);
			await page.getByRole('heading', { name: 'A headlight set into the stem', exact: true }).first().evaluate((el) => {
				let tile = el;
				while (tile && getComputedStyle(tile).borderTopLeftRadius !== '28px') tile = tile.parentElement;
				window.scrollTo(0, tile.getBoundingClientRect().top + window.scrollY - 31);
			});
			await page.waitForTimeout(1500);
		},
	},
	'front-street': { view: wide, url: frame(HOME), prepare: (page) => settle(page, 'Made for the first ride of the day', 250) },
	'front-table': { view: wide, url: frame(HOME), prepare: (page) => settle(page, 'Two ranges, one bike', 90) },
	'front-end': { view: wide, url: frame(HOME), prepare: (page) => settle(page, 'Questions before a test ride', 110) },
	'pro-timeline': { view: wide, url: frame(STORY), prepare: (page) => settle(page, process.env.TIMELINE_HEADING || '', 110) },
	'pro-posts': { view: wide, url: frame(STORY), prepare: (page) => settle(page, process.env.POSTS_HEADING || '', 330) },
	agent: { url: '/wp-admin/admin.php?page=digiblocks', admin: true },
	blocks: { url: '/wp-admin/admin.php?page=digiblocks-blocks', admin: true },
	settings: {
		url: '/wp-admin/admin.php?page=digiblocks-settings',
		admin: true,
		// The address of the local test site means nothing to a reader: show a demo domain.
		prepare: (page) => page.evaluate(() => {
			const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
			while (walker.nextNode()) {
				if (walker.currentNode.nodeValue.includes('http://localhost:8890')) {
					walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace('http://localhost:8890', 'https://odo.example');
				}
			}
		}),
	},
	'editor-agent': {
		custom: async (page) => {
			await editor(page, HOME);
			await page.getByRole('button', { name: 'DigiBlocks Agent' }).first().click();
			await page.waitForTimeout(1000);
			await page.evaluate(() => { const b = wp.data.select('core/block-editor').getBlocks()[0]; wp.data.dispatch('core/block-editor').selectBlock(b.clientId); });
			await page.waitForTimeout(800);
			const canvas = page.frameLocator('iframe[name="editor-canvas"]');
			await canvas.locator('[data-type="digiblocks/container"]').first().evaluate((el) => el.scrollIntoView({ block: 'start' }));
			await page.locator('.interface-complementary-area textarea').first().fill('Add the price of ODO One Long under the headline.');
			await page.waitForTimeout(800);
		},
	},
	'editor-blocks': {
		custom: async (page) => {
			await editor(page, HOME);
			await page.evaluate(() => {
				const flat = (blocks) => blocks.flatMap((b) => [b, ...flat(b.innerBlocks)]);
				const heading = flat(wp.data.select('core/block-editor').getBlocks()).find((b) => b.name === 'digiblocks/heading' && /Everything is inside/.test(b.attributes.content));
				wp.data.dispatch('core/block-editor').selectBlock(heading.clientId);
				wp.data.dispatch('core/editor').setIsInserterOpened(true);
			});
			await page.waitForTimeout(2000);
			const title = page.locator('.block-editor-inserter__panel-title', { hasText: /DigiBlocks/i }).first();
			if (await title.count()) await title.evaluate((el) => el.scrollIntoView({ block: 'start' }));
			const canvas = page.frameLocator('iframe[name="editor-canvas"]');
			await canvas.locator('[data-type="digiblocks/heading"]', { hasText: 'Everything is inside the frame' }).first().evaluate((el) => { const view = el.ownerDocument.defaultView; view.scrollTo(0, el.getBoundingClientRect().top + view.scrollY - 60); });
			await page.waitForTimeout(1200);
		},
	},
};

(async () => {
	fs.mkdirSync(out, { recursive: true });
	const browser = await chromium.launch();
	for (const [name, shot] of Object.entries(shots)) {
		if (only.length && !only.includes(name)) continue;
		const view = shot.view || { width: 1280, height: 800, scale: 1.5 };
		const context = await browser.newContext({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: view.scale });
		await context.addCookies(cookies());
		const page = await context.newPage();
		const errors = [];
		page.on('pageerror', (e) => errors.push(e.message));
		if (shot.custom) {
			await shot.custom(page);
		} else {
			await page.goto(base + shot.url, { waitUntil: 'networkidle' });
			if (shot.admin) await page.addStyleTag({ content: adminCss });
			await page.waitForTimeout(1500);
			if (shot.prepare) await shot.prepare(page);
		}
		await page.screenshot({ path: `${out}/${name}.png` });
		console.log('done', name, errors.length ? 'JS ERRORS: ' + errors.slice(0, 2).join(' / ') : '');
		await context.close();
	}
	await browser.close();
})();
