/**
 * Settings sweep: for each DigiBlocks block, change every setting it can
 * change safely (booleans, colors, numbers, sizes per screen, spacing,
 * typography, shadows), save, reopen, and report invalid blocks, JavaScript
 * errors, PHP notices and broken CSS values.
 *
 * Usage: SITE=http://localhost:8890 node tools/block-sweep.mjs [--only=heading,button]
 */
import { execSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { SITE, login, editorReady } from '../tests/safety/lib.mjs';

const only = ( process.argv.find( ( a ) => a.startsWith( '--only=' ) ) || '' ).slice( 7 ).split( ',' ).filter( Boolean );
const wpenv = `${ process.env.HOME }/Documents/GitHub/article-agent/node_modules/.bin/wp-env`;
const wp = ( command ) => execSync( `${ wpenv } run cli ${ command } 2>/dev/null`, { cwd: new URL( '..', import.meta.url ).pathname } ).toString();

/** Runs in the editor: insert the block (inside its parents) and change its settings. */
async function sweep( name ) {
	const { createBlock, getBlockType } = window.wp.blocks;
	const editor = window.wp.data.dispatch( 'core/block-editor' );
	let root = createBlock( name );
	const target = root.clientId;
	let type = getBlockType( name );
	while ( type.parent?.length ) {
		root = createBlock( type.parent[ 0 ], 'digiblocks/container' === type.parent[ 0 ] ? { layout: '1-col' } : {}, [ root ] );
		type = getBlockType( type.parent[ 0 ] );
	}
	await editor.resetBlocks( [ root ] );
	await new Promise( ( r ) => setTimeout( r, 800 ) );
	const block = window.wp.data.select( 'core/block-editor' ).getBlock( target );
	const defs = getBlockType( name ).attributes;
	const patch = {};
	const responsive = ( v ) => v && 'object' === typeof v && 'desktop' in v;
	for ( const [ key, def ] of Object.entries( defs ) ) {
		const value = block.attributes[ key ];
		if ( /^(id|anchor|customClasses|metadata|lock|style|className|visibility|animation|position|zIndex)/.test( key ) ) {
			continue;
		}
		if ( 'boolean' === def.type ) {
			patch[ key ] = ! value;
		} else if ( 'number' === def.type && 'number' === typeof value ) {
			patch[ key ] = value + 2;
		} else if ( 'string' === def.type && /color$/i.test( key ) ) {
			patch[ key ] = '#c2410c';
		} else if ( 'object' === def.type && value && 'object' === typeof value ) {
			if ( responsive( value ) && value.desktop && 'object' === typeof value.desktop && 'top' in value.desktop ) {
				const unit = value.desktop.unit || 'px';
				patch[ key ] = { desktop: { top: 5, right: 6, bottom: 7, left: 8, unit }, tablet: { top: 4, right: 4, bottom: 4, left: 4, unit }, mobile: { top: 2, right: 2, bottom: 2, left: 2, unit } };
			} else if ( responsive( value ) && value.desktop && 'object' === typeof value.desktop && 'value' in value.desktop ) {
				const unit = value.desktop.unit || 'px';
				const base = Number( value.desktop.value ) || 10;
				patch[ key ] = { desktop: { value: base + 2, unit }, tablet: { value: base, unit }, mobile: { value: Math.max( 1, base - 2 ), unit } };
			} else if ( responsive( value ) && [ 'number', 'string' ].includes( typeof value.desktop ) && '' !== value.desktop && ! Number.isNaN( Number( value.desktop ) ) ) {
				const base = Number( value.desktop );
				patch[ key ] = { desktop: base + 2, tablet: base, mobile: Math.max( 1, base - 2 ) };
			} else if ( 'fontSize' in value && 'lineHeight' in value ) {
				patch[ key ] = { ...value, fontWeight: '600', fontSize: { desktop: { value: 22, unit: 'px' }, tablet: { value: 20, unit: 'px' }, mobile: { value: 18, unit: 'px' } }, lineHeight: { desktop: { value: 1.4, unit: 'em' }, tablet: { value: 1.3, unit: 'em' }, mobile: { value: 1.2, unit: 'em' } }, letterSpacing: { desktop: { value: 1, unit: 'px' }, tablet: { value: 0.5, unit: 'px' }, mobile: { value: 0, unit: 'px' } } };
			} else if ( 'enable' in value ) {
				patch[ key ] = { ...value, enable: true };
			}
		}
	}
	await editor.updateBlockAttributes( target, patch );
	await new Promise( ( r ) => setTimeout( r, 800 ) );
	const post = window.wp.data.dispatch( 'core/editor' );
	await post.editPost( { title: `Sweep ${ name }`, status: 'draft' } );
	await post.savePost();
	return { changed: Object.keys( patch ).length, id: window.wp.data.select( 'core/editor' ).getCurrentPostId() };
}

const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ), viewport: { width: 1440, height: 1000 } } );
const page = await context.newPage();
const errors = [];
page.on( 'pageerror', ( e ) => errors.push( String( e ).split( '\n' )[ 0 ].slice( 0, 160 ) ) );

await page.goto( `${ SITE }/wp-admin/post-new.php?post_type=page` );
await editorReady( page );
const names = ( await page.evaluate( () => window.wp.blocks.getBlockTypes().map( ( t ) => t.name ).filter( ( n ) => n.startsWith( 'digiblocks/' ) && 'digiblocks/agent-section' !== n ) ) ).filter( ( n ) => ! only.length || only.includes( n.slice( 11 ) ) ).sort();

wp( `wp eval 'file_put_contents( WP_CONTENT_DIR . "/debug.log", "" );'` );
const BROKEN = /(?<![\w-])[a-z-]+:\s*(?:px|em|rem|%)\s*[;}]|undefined|\bNaN\b|\[object Object\]|:\s*null\b/;
const report = [];
for ( const name of names ) {
	errors.length = 0;
	const problems = [];
	try {
		await page.goto( `${ SITE }/wp-admin/post-new.php?post_type=page` );
		await editorReady( page );
		const { changed, id } = await page.evaluate( sweep, name );
		await page.goto( `${ SITE }/wp-admin/post.php?post=${ id }&action=edit` );
		await editorReady( page );
		await page.waitForTimeout( 1500 );
		const state = await page.evaluate( () => {
			const flat = ( b ) => b.flatMap( ( x ) => [ x, ...flat( x.innerBlocks ) ] );
			const all = flat( window.wp.data.select( 'core/block-editor' ).getBlocks() );
			const canvas = document.querySelector( 'iframe[name="editor-canvas"]' )?.contentDocument || document;
			return { invalid: all.filter( ( x ) => ! x.isValid ).map( ( x ) => x.name ), crashed: canvas.querySelectorAll( '.block-editor-warning' ).length };
		} );
		if ( state.invalid.length ) problems.push( `invalid after reload: ${ state.invalid.join( ', ' ) }` );
		if ( state.crashed ) problems.push( 'block crashed in the editor' );
		const css = wp( `sh -c 'cat wp-content/uploads/digiblocks/digiblocks-${ id }.css 2>/dev/null'` );
		const bad = css.match( BROKEN );
		if ( bad ) problems.push( `CSS: ${ css.slice( Math.max( 0, bad.index - 60 ), bad.index + 30 ) }` );
		const log = wp( `wp eval 'echo trim( (string) @file_get_contents( WP_CONTENT_DIR . "/debug.log" ) ); file_put_contents( WP_CONTENT_DIR . "/debug.log", "" );'` ).split( '\n' ).filter( ( l ) => /PHP (Warning|Notice|Deprecated|Fatal)/.test( l ) );
		if ( log.length ) problems.push( `PHP: ${ log[ 0 ].replace( /^\[[^\]]+\]\s*/, '' ).slice( 0, 200 ) }${ log.length > 1 ? ` (+${ log.length - 1 })` : '' }` );
		if ( errors.length ) problems.push( `JS: ${ errors[ 0 ] }` );
		report.push( `${ problems.length ? 'FAIL' : 'ok  ' } ${ name } (${ changed } settings)${ problems.length ? `\n      ${ problems.join( '\n      ' ) }` : '' }` );
	} catch ( error ) {
		report.push( `FAIL ${ name }: ${ error.message.split( '\n' )[ 0 ] }` );
	}
	console.log( report[ report.length - 1 ] );
}
await browser.close();
console.log( `\n${ report.filter( ( r ) => r.startsWith( 'FAIL' ) ).length } of ${ names.length } blocks with problems` );
