/**
 * Records every corpus page (MODE=baseline) or compares the site against the
 * records. For each page: the front end HTML, the generated CSS and JS, a
 * screenshot at desktop, tablet and phone widths, and what the editor says
 * when it opens the page (invalid blocks, crashes, content after a resave).
 */
import { test, expect } from '@playwright/test';
import { AUTH_FILE, VIEWPORTS, editorReady, readCorpus } from './lib.mjs';

const corpus = readCorpus();
const only = ( process.env.ONLY || '' ).split( ',' ).filter( Boolean );

/** Remove what changes on every request or with the plugin version. */
function normalize( html ) {
	return html
		.replace( /([?&](?:amp;)?ver=)[^"'&\s]+/g, '$1X' )
		.replace( /("?nonce"?\s*[:=]\s*"?)[a-f0-9]{10}/gi, '$1NONCE' )
		.replace( /(_wpnonce=)[a-f0-9]{10}/gi, '$1NONCE' )
		.replace( /[ \t]+$/gm, '' );
}

/** The page of a corpus item, found by its slug. */
async function findPost( request, item ) {
	const response = await request.get( `/wp-json/wp/v2/${ 'page' === item.postType ? 'pages' : 'posts' }?slug=${ item.slug }&_fields=id,link` );
	const posts = await response.json();
	expect( posts.length, `${ item.slug } is on the site` ).toBe( 1 );
	return posts[ 0 ];
}

for ( const item of corpus ) {
	if ( only.length && ! only.some( ( name ) => item.slug.includes( name ) ) ) {
		continue;
	}

	test.describe( item.slug, () => {
		test( 'front end', async ( { page, request } ) => {
			const post = await findPost( request, item );
			const errors = [];
			page.on( 'pageerror', ( error ) => errors.push( String( error ).split( '\n' )[ 0 ] ) );

			const response = await request.get( post.link );
			expect.soft( response.status(), 'page answers 200' ).toBe( 200 );
			const html = normalize( await response.text() );
			expect.soft( html ).toMatchSnapshot( [ item.slug, 'front.html' ] );

			// The CSS and JS files generated for this post when it was saved.
			for ( const extension of [ 'css', 'js' ] ) {
				const match = html.match( new RegExp( `["']([^"']*/digiblocks-${ post.id }\\.${ extension })[?"']` ) );
				const file = match ? await request.get( match[ 1 ] ) : null;
				expect.soft( file ? file.status() : 0, `generated ${ extension } is reachable when the page asks for it` ).toBe( match ? 200 : 0 );
				expect.soft( file ? await file.text() : '' ).toMatchSnapshot( [ item.slug, `generated.${ extension }.txt` ] );
			}

			// A fixed clock, so countdowns and dates look the same on every run.
			await page.addInitScript( () => {
				const now = 1796558400000; // 2026-12-06 12:00 UTC.
				const RealDate = Date;
				window.Date = class extends RealDate {
					constructor( ...parts ) {
						super( ...( parts.length ? parts : [ now ] ) );
					}
					static now() {
						return now;
					}
				};
			} );
			for ( const viewport of VIEWPORTS ) {
				await page.setViewportSize( { width: viewport.width, height: viewport.height } );
				await page.goto( post.link, { waitUntil: 'networkidle' } );
				// FREEZE=1 stops endless CSS animations (a marquee) so two screenshots in a row can match.
				if ( process.env.FREEZE ) {
					// Entrance animations shown in their final state, so every version shows the same content.
					await page.addStyleTag( { content: '*,*::before,*::after{animation-play-state:paused!important;animation-delay:0s!important;transition:none!important}.digi-animate-hidden{visibility:visible!important}.digi-animated{animation:none!important}' } );
					// Background videos too, on their first frame.
					await page.evaluate( () => Promise.all( [ ...document.querySelectorAll( 'video' ) ].map( ( video ) => { video.pause(); video.currentTime = 0; return Promise.race( [ new Promise( ( resolve ) => ( video.readyState >= 2 ? resolve() : video.addEventListener( 'loadeddata', resolve, { once: true } ) ) ), new Promise( ( resolve ) => setTimeout( resolve, 3000 ) ) ] ).then( () => new Promise( ( resolve ) => setTimeout( resolve, 300 ) ) ); } ) ) );
				}
				await expect.soft( page ).toHaveScreenshot( [ item.slug, `${ viewport.name }.png` ], { fullPage: true } );
			}
			expect.soft( errors, 'no JavaScript error on the front end' ).toEqual( [] );
		} );

		test( 'editor', async ( { browser, request } ) => {
			const post = await findPost( request, item );
			const context = await browser.newContext( { storageState: AUTH_FILE, viewport: { width: 1440, height: 900 } } );
			const page = await context.newPage();
			const errors = [];
			page.on( 'pageerror', ( error ) => errors.push( String( error ).split( '\n' )[ 0 ] ) );

			await page.goto( `/wp-admin/post.php?post=${ post.id }&action=edit` );
			await editorReady( page );
			// A front page can be empty when its template holds the blocks (templates-check.mjs checks those).
			await page.waitForFunction( () => window.wp.data.select( 'core/block-editor' ).getBlocks().length > 0 || '' === window.wp.data.select( 'core/editor' ).getEditedPostContent() );
			await page.waitForTimeout( 1500 );

			const state = await page.evaluate( () => {
				const flat = ( blocks ) => blocks.flatMap( ( block ) => [ block, ...flat( block.innerBlocks ) ] );
				const blocks = window.wp.data.select( 'core/block-editor' ).getBlocks();
				const canvas = document.querySelector( 'iframe[name="editor-canvas"]' )?.contentDocument || document;
				return {
					blocks: flat( blocks ).map( ( block ) => block.name ),
					invalid: flat( blocks ).filter( ( block ) => ! block.isValid ).map( ( block ) => block.name ),
					crashed: [ ...canvas.querySelectorAll( '.block-editor-warning__message' ) ].map( ( node ) => node.textContent.trim() ),
					resaved: window.wp.blocks.serialize( blocks ),
				};
			} );
			await context.close();

			expect.soft( state.invalid, 'no invalid block in the editor' ).toEqual( [] );
			expect.soft( state.crashed, 'no crashed block in the editor' ).toEqual( [] );
			expect.soft( errors, 'no JavaScript error in the editor' ).toEqual( [] );
			expect.soft( JSON.stringify( { blocks: state.blocks, invalid: state.invalid, crashed: state.crashed }, null, '\t' ) ).toMatchSnapshot( [ item.slug, 'editor.json' ] );
			expect.soft( state.resaved ).toMatchSnapshot( [ item.slug, 'resaved.html' ] );
		} );
	} );
}
