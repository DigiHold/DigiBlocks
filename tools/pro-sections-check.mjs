/**
 * Adds the Pro sections (timeline, latest posts) from the editor panel with
 * the fake AI and reports invalid blocks.
 *
 * Usage: SITE=http://localhost:8890 node tools/pro-sections-check.mjs <screenshot.png>
 */
import { chromium } from '@playwright/test';
import { SITE, login, editorReady } from '../tests/safety/lib.mjs';

const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ), viewport: { width: 1440, height: 1000 } } );
const page = await context.newPage();
const errors = [];
page.on( 'pageerror', ( e ) => errors.push( String( e ).split( '\n' )[ 0 ] ) );
await page.goto( `${ SITE }/wp-admin/post-new.php?post_type=page` );
await editorReady( page );
await page.evaluate( () => window.wp.data.dispatch( 'core/edit-post' ).openGeneralSidebar( 'digiblocks-agent/digiblocks-agent' ) );
await page.getByRole( 'button', { name: 'Add a section' } ).click();
const options = await page.getByLabel( 'Kind of section' ).locator( 'option' ).allInnerTexts();
for ( const kind of [ 'timeline', 'posts' ] ) {
	await page.getByLabel( 'Kind of section' ).selectOption( kind );
	const before = await page.evaluate( () => window.wp.data.select( 'core/block-editor' ).getBlocks().length );
	await page.getByRole( 'button', { name: /^Add (after|at)/ } ).click();
	await page.waitForFunction( ( n ) => window.wp.data.select( 'core/block-editor' ).getBlocks().length > n, before, { timeout: 60000 } );
}
await page.waitForTimeout( 2500 );
const state = await page.evaluate( () => {
	const flat = ( blocks ) => blocks.flatMap( ( x ) => [ x, ...flat( x.innerBlocks ) ] );
	const roots = window.wp.data.select( 'core/block-editor' ).getBlocks();
	return { options: null, sections: roots.map( ( x ) => x.attributes.metadata?.name ), blocks: [ ...new Set( flat( roots ).map( ( x ) => x.name ) ) ], invalid: flat( roots ).filter( ( x ) => ! x.isValid ).map( ( x ) => x.name ) };
} );
console.log( 'section kinds offered:', JSON.stringify( options ) );
console.log( 'result:', JSON.stringify( state ) );
await page.screenshot( { path: process.argv[ 2 ] } );
console.log( 'errors:', JSON.stringify( errors ) );
await browser.close();
