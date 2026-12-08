/**
 * Runs the agent on the development site with the fake AI: Build my site for
 * two pages, then opens the home draft in the editor and reports invalid
 * blocks and errors. Screenshots go to the folder given as argument.
 *
 * Usage: SITE=http://localhost:8890 node tools/agent-check.mjs <folder>
 */
import { chromium } from '@playwright/test';
import { SITE, login, editorReady } from '../tests/safety/lib.mjs';

const out = process.argv[ 2 ];
const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ), viewport: { width: 1440, height: 1000 } } );
const page = await context.newPage();
const errors = [];
page.on( 'pageerror', ( e ) => errors.push( 'pageerror: ' + String( e ).split( '\n' )[ 0 ] ) );
page.on( 'console', ( m ) => 'error' === m.type() && errors.push( 'console: ' + m.text().slice( 0, 200 ) ) );

await page.goto( `${ SITE }/wp-admin/admin.php?page=digiblocks` );
await page.waitForSelector( '.dbx-agent', { timeout: 30000 } );
const change = page.getByRole( 'button', { name: 'Change' } );
if ( await change.count() ) {
	await change.first().click();
}
await page.waitForSelector( '.dbx-preview__page iframe', { timeout: 30000 } );
await page.waitForTimeout( 2500 );
await page.screenshot( { path: `${ out }/1-agent-screen.png`, fullPage: true } );
await page.getByRole( 'button', { name: 'Phone' } ).click();
await page.waitForTimeout( 2500 );
await page.screenshot( { path: `${ out }/1b-agent-phone.png` } );
await page.getByLabel( 'What is your site about?' ).fill( 'A family bakery in Lyon that bakes sourdough bread, viennoiseries and cakes every morning.' );
for ( const name of [ 'About', 'Services' ] ) {
	await page.getByLabel( name, { exact: true } ).uncheck();
}
await page.getByRole( 'button', { name: /^Build \d pages?$/ } ).click();
await page.waitForFunction( () => ! document.querySelector( '.is-waiting, .is-researching, .is-writing, .is-images, .is-saving' ), null, { timeout: 180000 } );
await page.waitForTimeout( 3000 );
await page.screenshot( { path: `${ out }/2-progress.png`, fullPage: true } );
const results = await page.$$eval( '.dbx-steps li', ( items ) => items.map( ( li ) => li.innerText.replace( /\s+/g, ' ' ) ) );
console.log( 'results:', JSON.stringify( results ) );

const edit = await page.getByRole( 'link', { name: 'Open in the editor' } ).first().getAttribute( 'href' );
await page.goto( edit );
await editorReady( page );
await page.waitForTimeout( 3000 );
const state = await page.evaluate( () => {
	const flat = ( blocks ) => blocks.flatMap( ( b ) => [ b, ...flat( b.innerBlocks ) ] );
	const all = flat( window.wp.data.select( 'core/block-editor' ).getBlocks() );
	const canvas = document.querySelector( 'iframe[name="editor-canvas"]' )?.contentDocument || document;
	return {
		blocks: all.length,
		invalid: all.filter( ( b ) => ! b.isValid ).map( ( b ) => b.name ),
		crashed: [ ...canvas.querySelectorAll( '.block-editor-warning__message' ) ].map( ( n ) => n.textContent.trim() ),
		sections: window.wp.data.select( 'core/block-editor' ).getBlocks().map( ( b ) => b.attributes.metadata?.name ),
		link: window.wp.data.select( 'core/editor' ).getCurrentPost().link,
	};
} );
console.log( 'editor:', JSON.stringify( state ) );
await page.screenshot( { path: `${ out }/3-editor.png` } );

// Editor panel: change the second section, then add a section after it.
await page.evaluate( () => {
	const dispatch = window.wp.data.dispatch( window.wp.editor?.store ? 'core/editor' : 'core/edit-post' );
	( dispatch.openGeneralSidebar || window.wp.data.dispatch( 'core/edit-post' ).openGeneralSidebar )( 'digiblocks-agent/digiblocks-agent' );
	const second = window.wp.data.select( 'core/block-editor' ).getBlocks()[ 1 ];
	window.wp.data.dispatch( 'core/block-editor' ).selectBlock( second.clientId );
} );
await page.getByLabel( 'What should change?' ).fill( 'Make this section dark' );
await page.getByRole( 'button', { name: 'Change the section' } ).click();
await page.waitForSelector( '.components-notice.is-success, .components-notice.is-error', { timeout: 60000 } );
console.log( 'change notice:', ( await page.locator( '.components-notice' ).first().innerText() ).replace( /\s+/g, ' ' ) );
await page.getByRole( 'button', { name: 'Add a section' } ).click();
await page.getByLabel( 'Kind of section' ).selectOption( 'faq' );
await page.getByRole( 'button', { name: /^Add (after|at)/ } ).click();
await page.waitForFunction( () => window.wp.data.select( 'core/block-editor' ).getBlocks().length >= 10, null, { timeout: 60000 } );
const after = await page.evaluate( () => {
	const flat = ( blocks ) => blocks.flatMap( ( b ) => [ b, ...flat( b.innerBlocks ) ] );
	const roots = window.wp.data.select( 'core/block-editor' ).getBlocks();
	return {
		sections: roots.map( ( b ) => b.attributes.metadata?.name ),
		second: roots[ 1 ].attributes.metadata?.digiblocksAgent?.section?.heading,
		secondTone: roots[ 1 ].attributes.metadata?.digiblocksAgent?.section?.tone,
		invalid: flat( roots ).filter( ( b ) => ! b.isValid ).map( ( b ) => b.name ),
		template: window.wp.data.select( 'core/editor' ).getEditedPostAttribute( 'template' ),
	};
} );
console.log( 'panel:', JSON.stringify( after ) );
await page.screenshot( { path: `${ out }/3b-panel.png` } );
const front = await context.newPage();
await front.goto( state.link + ( state.link.includes( '?' ) ? '&' : '?' ) + 'preview=true', { waitUntil: 'networkidle' } );
await front.screenshot( { path: `${ out }/4-front.png`, fullPage: true } );
console.log( 'errors:', JSON.stringify( errors ) );
await browser.close();
