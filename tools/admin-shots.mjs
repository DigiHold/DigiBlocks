/**
 * Screenshots of the DigiBlocks admin screens at 1440 and 390 pixels.
 *
 * Usage: SITE=http://localhost:8890 node tools/admin-shots.mjs <folder> [prefix]
 */
import { chromium } from '@playwright/test';
import { SITE, login } from '../tests/safety/lib.mjs';

const [ out, prefix = 'now' ] = process.argv.slice( 2 );
const screens = { agent: 'admin.php?page=digiblocks', blocks: 'admin.php?page=digiblocks-blocks', settings: 'admin.php?page=digiblocks-settings' };
const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ) } );
const page = await context.newPage();
for ( const [ name, path ] of Object.entries( screens ) ) {
	for ( const width of [ 1440, 390 ] ) {
		await page.setViewportSize( { width, height: 900 } );
		await page.goto( `${ SITE }/wp-admin/${ path }`, { waitUntil: 'networkidle' } );
		await page.waitForTimeout( 800 );
		if ( 1440 === width ) {
			await page.screenshot( { path: `${ out }/${ prefix }-${ name }-hero.png` } );
		}
		// Scrolled to the end first, so sticky bars sit where a reader sees them last.
		await page.evaluate( () => window.scrollTo( 0, document.body.scrollHeight ) );
		await page.waitForTimeout( 400 );
		await page.screenshot( { path: `${ out }/${ prefix }-${ name }-${ width }.png`, fullPage: true } );
	}
}


await browser.close();
