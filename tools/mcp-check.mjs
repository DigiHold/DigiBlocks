/**
 * Checks that sections written over MCP are built in the browser: page A
 * when it opens in the editor, page B with Finish on the Agent screen.
 *
 * Usage: SITE=http://localhost:8890 node tools/mcp-check.mjs <pageA> <pageB>
 */
import { chromium } from '@playwright/test';
import { SITE, login, editorReady } from '../tests/safety/lib.mjs';

const [ a, b ] = process.argv.slice( 2 );
const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ), viewport: { width: 1440, height: 1000 } } );
const page = await context.newPage();
const errors = [];
page.on( 'pageerror', ( e ) => errors.push( String( e ).split( '\n' )[ 0 ] ) );

await page.goto( `${ SITE }/wp-admin/post.php?post=${ a }&action=edit` );
await editorReady( page );
await page.waitForFunction( () => ! window.wp.data.select( 'core/block-editor' ).getBlocks().some( ( b ) => 'digiblocks/agent-section' === b.name ) && window.wp.data.select( 'core/block-editor' ).getBlocks().length > 0, null, { timeout: 60000 } );
await page.waitForTimeout( 1500 );
console.log( 'editor:', JSON.stringify( await page.evaluate( () => {
	const flat = ( blocks ) => blocks.flatMap( ( x ) => [ x, ...flat( x.innerBlocks ) ] );
	const roots = window.wp.data.select( 'core/block-editor' ).getBlocks();
	return { sections: roots.map( ( x ) => x.attributes.metadata?.name || x.name ), invalid: flat( roots ).filter( ( x ) => ! x.isValid ).map( ( x ) => x.name ), dirty: window.wp.data.select( 'core/editor' ).isEditedPostDirty() };
} ) ) );

await page.goto( `${ SITE }/wp-admin/admin.php?page=digiblocks` );
await page.waitForSelector( '.dbx-waiting', { timeout: 30000 } );
const listed = await page.$$eval( '.dbx-waiting a', ( items ) => items.map( ( li ) => li.innerText ) );
await page.getByRole( 'button', { name: 'Build them now' } ).click();
await page.waitForFunction( () => ! document.querySelector( '.dbx-waiting .is-busy' ) && /\(built|\(/.test( document.querySelector( '.dbx-waiting p' )?.innerText || '(' ), null, { timeout: 120000 } );
await page.waitForTimeout( 2000 );
const raw = await page.evaluate( async ( id ) => ( await window.wp.apiFetch( { path: `/wp/v2/pages/${ id }?context=edit` } ) ).content.raw, b );
console.log( 'finish: listed', JSON.stringify( listed ), 'waiting blocks left in B:', ( raw.match( /wp:digiblocks\/agent-section/g ) || [] ).length, 'containers in B:', ( raw.match( /<!-- wp:digiblocks\/container \{/g ) || [] ).length );

await page.goto( `${ SITE }/wp-admin/post.php?post=${ b }&action=edit` );
await editorReady( page );
await page.waitForTimeout( 2500 );
console.log( 'B in editor:', JSON.stringify( await page.evaluate( () => {
	const flat = ( blocks ) => blocks.flatMap( ( x ) => [ x, ...flat( x.innerBlocks ) ] );
	const roots = window.wp.data.select( 'core/block-editor' ).getBlocks();
	return { sections: roots.map( ( x ) => x.attributes.metadata?.name || x.name ), invalid: flat( roots ).filter( ( x ) => ! x.isValid ).map( ( x ) => x.name ) };
} ) ) );
console.log( 'errors:', JSON.stringify( errors ) );
await browser.close();
