/**
 * Captures reference pages for the design critic at 1440 by 900.
 *
 * Usage: node tools/baselines.mjs <folder> <url>...
 */
import { chromium } from '@playwright/test';

const [ out, ...urls ] = process.argv.slice( 2 );
const browser = await chromium.launch();
const page = await browser.newPage( { viewport: { width: 1440, height: 900 }, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' } );
for ( const url of urls ) {
	const name = new URL( url ).hostname.replace( /^www\./, '' ).replace( /\W+/g, '-' );
	try {
		await page.goto( url, { waitUntil: 'domcontentloaded', timeout: 30000 } );
		await page.waitForTimeout( 3000 );
		await page.screenshot( { path: `${ out }/base-${ name }.png` } );
		console.log( 'ok', name );
	} catch ( e ) {
		console.log( 'fail', name, e.message.split( '\n' )[ 0 ] );
	}
}
await browser.close();
