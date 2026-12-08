/**
 * Build the corpus: one page per block and per variant, saved by the real
 * editor of the site it runs against. Run it on a site that has the
 * published versions, so the corpus is content written by those versions.
 *
 * Usage: node tests/safety/make-corpus.mjs [--list] [--only=heading,button]
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { SITE, CORPUS_DIR, login, editorReady } from './lib.mjs';

const args = process.argv.slice( 2 );
const listOnly = args.includes( '--list' );
const only = ( args.find( ( arg ) => arg.startsWith( '--only=' ) ) || '' ).slice( 7 ).split( ',' ).filter( Boolean );

const VARIANTS = [ 'defaults', 'toggled' ];

/**
 * Runs in the editor: wait until every DigiBlocks block has received its id.
 * Returns the names of the blocks still without one after 15 seconds.
 */
async function waitForIds() {
	const { getBlockType } = window.wp.blocks;
	const select = window.wp.data.select( 'core/block-editor' );
	const flat = ( blocks ) => blocks.flatMap( ( block ) => [ block, ...flat( block.innerBlocks ) ] );
	const pending = () =>
		flat( select.getBlocks() ).filter(
			( block ) => block.name.startsWith( 'digiblocks/' ) && 'id' in ( getBlockType( block.name ).attributes || {} ) && ! block.attributes.id
		);
	const started = Date.now();
	while ( pending().length && Date.now() - started < 15000 ) {
		await new Promise( ( resolve ) => setTimeout( resolve, 100 ) );
	}
	await new Promise( ( resolve ) => setTimeout( resolve, 600 ) );
	return pending().map( ( block ) => block.name );
}

/**
 * Runs in the editor: insert one block, inside its parent when it needs one.
 */
async function insertBlock( name ) {
	const { createBlock, getBlockType } = window.wp.blocks;
	let root = createBlock( name );
	const targetId = root.clientId;
	let type = getBlockType( name );
	while ( type.parent?.length ) {
		root = createBlock( type.parent[ 0 ], {}, [ root ] );
		type = getBlockType( type.parent[ 0 ] );
	}
	await window.wp.data.dispatch( 'core/block-editor' ).resetBlocks( [ root ] );
	return targetId;
}

/**
 * Runs in the editor: fill a layout block the way a person does, a heading
 * and a text in its first area, a button in its last one. For a container
 * the areas are its columns, a row is its own area.
 */
async function fillLayout( wanted ) {
	const { createBlock } = window.wp.blocks;
	const editor = window.wp.data.dispatch( 'core/block-editor' );
	const root = window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ];
	const areas = 'digiblocks/row' === root.name ? [ root ] : root.innerBlocks;
	const text = ( name, content ) => createBlock( name, { content } );
	await editor.insertBlocks( [ text( 'digiblocks/heading', 'Sample heading' ), text( 'digiblocks/text', 'Sample text in the first area.' ) ], 0, areas[ 0 ].clientId );
	await editor.insertBlocks( [ createBlock( 'digiblocks/buttons', {}, [ createBlock( 'digiblocks/button' ) ] ) ], undefined, areas[ areas.length - 1 ].clientId );
	return 'digiblocks/column' === wanted ? areas[ 0 ].clientId : root.clientId;
}

/**
 * Insert the block of a corpus page and return the client id of the block
 * the variant applies to. Containers go through their layout picker, since
 * that is what creates the columns and gives them their id.
 */
async function insertForCorpus( page, name ) {
	const layout = [ 'digiblocks/container', 'digiblocks/column', 'digiblocks/row' ].includes( name );
	let targetId = await page.evaluate( insertBlock, 'digiblocks/column' === name ? 'digiblocks/container' : name );
	if ( layout && 'digiblocks/row' !== name ) {
		// The first click on an unselected block only selects it.
		await page.evaluate( ( clientId ) => window.wp.data.dispatch( 'core/block-editor' ).selectBlock( clientId ), targetId );
		const option = page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( '.digiblocks-layout-option' ).nth( 1 );
		await option.click();
		await page.waitForFunction( () => window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ].innerBlocks.length > 0, null, { timeout: 3000 } ).catch( () => option.click() );
		await page.waitForFunction( () => window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ].innerBlocks.length > 0 );
	}
	await page.evaluate( waitForIds );
	if ( layout ) {
		targetId = await page.evaluate( fillLayout, name );
	}
	const missing = await page.evaluate( waitForIds );
	if ( missing.length ) {
		throw new Error( `no id for ${ missing.join( ', ' ) }` );
	}
	return targetId;
}

/**
 * Runs in the editor: change the attributes of the target block.
 * Every variant fills the empty text fields. "toggled" also flips every
 * boolean, sets colors and gives tablet and phone values to responsive
 * numbers. Enumerations are left alone, their allowed values are only known
 * to each block.
 */
async function applyVariant( { targetId, variant } ) {
	const toggled = 'toggled' === variant;
	const select = window.wp.data.select( 'core/block-editor' );
	const block = select.getBlock( targetId );
	const definitions = window.wp.blocks.getBlockType( block.name ).attributes;
	const patch = {};
	const skip = /^(id|anchor|customClasses|visibility|animation)/i;
	const textLike = /(content|title|text|label|description|heading|subtitle|caption|name|prefix|suffix)$/i;
	const notText = /(color|url|tag|type|style|align|unit|icon|size|position|layout|id|class|target|rel)/i;

	for ( const [ key, definition ] of Object.entries( definitions ) ) {
		const value = block.attributes[ key ];
		if ( skip.test( key ) ) {
			continue;
		}
		const isText = [ 'string', 'rich-text' ].includes( definition.type );
		if ( isText && ! String( value ?? '' ) && textLike.test( key ) && ! notText.test( key ) ) {
			patch[ key ] = `Sample ${ key }`;
		} else if ( ! toggled ) {
			continue;
		} else if ( 'boolean' === definition.type ) {
			patch[ key ] = ! value;
		} else if ( 'string' === definition.type && /color$/i.test( key ) ) {
			patch[ key ] = /background/i.test( key ) ? '#1f2a44' : '#c2410c';
		} else if ( 'object' === definition.type && value && value.desktop && 'object' === typeof value.desktop && 'value' in value.desktop ) {
			const base = Number( value.desktop.value );
			if ( Number.isFinite( base ) && value.desktop.value !== '' ) {
				patch[ key ] = {
					...value,
					tablet: { ...value.desktop, value: Math.round( base * 0.8 * 100 ) / 100 },
					mobile: { ...value.desktop, value: Math.round( base * 0.6 * 100 ) / 100 },
				};
			}
		}
	}
	await window.wp.data.dispatch( 'core/block-editor' ).updateBlockAttributes( targetId, patch );
	await new Promise( ( resolve ) => setTimeout( resolve, 600 ) );
	return patch;
}

/** Runs in the editor: publish and return what was saved. */
async function publish( title ) {
	const editor = window.wp.data.dispatch( 'core/editor' );
	const select = window.wp.data.select( 'core/editor' );
	await editor.editPost( { title, status: 'publish' } );
	await editor.savePost();
	const post = select.getCurrentPost();
	return {
		id: post.id,
		link: post.link,
		status: post.status,
		content: post.content?.raw ?? select.getEditedPostContent(),
		crashed: !! document.querySelector( '.block-editor-warning' ) || !! document.querySelector( 'iframe[name="editor-canvas"]' )?.contentDocument?.querySelector( '.block-editor-warning' ),
	};
}

const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ), viewport: { width: 1440, height: 900 } } );
const page = await context.newPage();
const errors = [];
page.on( 'pageerror', ( error ) => errors.push( String( error ) ) );

await page.goto( `${ SITE }/wp-admin/post-new.php?post_type=page` );
await editorReady( page );
const blocks = await page.evaluate( () =>
	window.wp.blocks
		.getBlockTypes()
		.filter( ( type ) => type.name.startsWith( 'digiblocks/' ) )
		.map( ( type ) => ( { name: type.name, parent: type.parent || null, attributes: Object.keys( type.attributes || {} ).length } ) )
		.sort( ( a, b ) => a.name.localeCompare( b.name ) )
);

if ( listOnly ) {
	for ( const block of blocks ) {
		console.log( `${ block.name }\t${ block.attributes } attributes${ block.parent ? `\tparent ${ block.parent.join( ', ' ) }` : '' }` );
	}
	console.log( `${ blocks.length } blocks` );
	await browser.close();
	process.exit( 0 );
}

fs.mkdirSync( CORPUS_DIR, { recursive: true } );
const failures = [];

for ( const block of blocks ) {
	const short = block.name.replace( 'digiblocks/', '' );
	if ( only.length && ! only.includes( short ) ) {
		continue;
	}
	for ( const variant of VARIANTS ) {
		const slug = `dbc-${ short }-${ variant }`;
		errors.length = 0;
		try {
			await page.goto( `${ SITE }/wp-admin/post-new.php?post_type=page` );
			await editorReady( page );
			const targetId = await insertForCorpus( page, block.name );
			const patch = await page.evaluate( applyVariant, { targetId, variant } );
			const saved = await page.evaluate( publish, slug );
			if ( 'publish' !== saved.status || ! saved.content ) {
				throw new Error( `not saved (status ${ saved.status })` );
			}
			const item = { slug, block: block.name, variant, postType: 'page', patch, content: saved.content };
			fs.writeFileSync( path.join( CORPUS_DIR, `${ slug }.json` ), JSON.stringify( item, null, '\t' ) + '\n' );
			const notes = [ saved.crashed ? 'EDITOR WARNING' : '', errors.length ? `${ errors.length } page errors: ${ errors[ 0 ].slice( 0, 140 ) }` : '' ].filter( Boolean ).join( ' | ' );
			if ( notes ) {
				failures.push( `${ slug }: ${ notes }` );
			}
			console.log( `ok   ${ slug } (post ${ saved.id })${ notes ? ` -- ${ notes }` : '' }` );
		} catch ( error ) {
			failures.push( `${ slug }: ${ error.message.split( '\n' )[ 0 ] }` );
			console.log( `FAIL ${ slug }: ${ error.message.split( '\n' )[ 0 ] }` );
		}
	}
}

await browser.close();
console.log( `\n${ failures.length } problem(s)` );
for ( const failure of failures ) {
	console.log( `- ${ failure }` );
}
