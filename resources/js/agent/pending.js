/**
 * Sections an AI app wrote over MCP wait in a `digiblocks/agent-section`
 * block. The browser builds them with the same recipes as the agent: by
 * itself when the page opens in the editor, or with Finish on the Agent screen.
 */
import { errorText, getStatus, resolveImages } from './api';
import { buildSections, closedPadding } from './recipes';
import { makeTokens } from './tokens';
import { cleanSection } from './validate';

const { __ } = window.wp.i18n;
const { parse, registerBlockType, serialize } = window.wp.blocks;
const { useEffect, useState } = window.wp.element;
const { dispatch, select, useDispatch } = window.wp.data;
const { useBlockProps } = window.wp.blockEditor;

export const PENDING = 'digiblocks/agent-section';

let tokens = null;
const siteTokens = () =>
	tokens ||
	( tokens = getStatus()
		.then( ( status ) => makeTokens( { brand: status.brief?.brand, preset: status.brief?.preset } ) )
		.catch( () => makeTokens() ) );

/** One waiting section, cleaned, with the pictures already chosen for it. */
const prepare = ( section ) => {
	const clean = cleanSection( section );
	if ( ! clean ) {
		return null;
	}
	if ( section?.media?.url ) {
		clean.media = section.media;
	}
	( clean.items || [] ).forEach( ( item, i ) => {
		if ( section.items?.[ i ]?.media?.url ) {
			item.media = section.items[ i ].media;
		}
	} );
	return clean;
};

/**
 * Real blocks for waiting sections that follow each other, built together so each one knows its neighbours.
 *
 * @param {Array}  sections Waiting sections, in page order.
 * @param {Object} around   first, before and after, as buildSections takes them.
 * @return {Promise<Array>} One block or null per section.
 */
export const buildWaiting = async ( sections, around = {} ) => {
	const clean = sections.map( prepare );
	const usable = clean.filter( Boolean );
	await resolveImages( usable );
	const { all } = buildSections( usable, await siteTokens(), around );
	let at = 0;
	return clean.map( ( one ) => ( one ? all[ at++ ] : null ) );
};

/**
 * Replaces every waiting section of a saved content with its blocks. The rest
 * of the content is kept as it is, character for character.
 *
 * @param {string} content Raw content.
 * @return {Promise<string>} Content with real blocks.
 */
export const finishContent = async ( content ) => {
	const pattern = /<!-- wp:digiblocks\/agent-section (\{[\s\S]*?\}) \/-->/g;
	const end = ( match ) => match.index + match[ 0 ].length;
	const real = ( html ) => parse( html ).filter( ( one ) => one.name && ( one.originalContent || '' ).trim() );
	// Waiting sections with only white space between them are built together.
	const runs = [];
	for ( const match of content.matchAll( pattern ) ) {
		const run = runs[ runs.length - 1 ];
		if ( run && ! content.slice( end( run[ run.length - 1 ] ), match.index ).trim() ) {
			run.push( match );
		} else {
			runs.push( [ match ] );
		}
	}
	let result = content;
	for ( const run of runs ) {
		const above = real( content.slice( 0, run[ 0 ].index ) );
		const blocks = await buildWaiting(
			run.map( ( match ) => JSON.parse( match[ 1 ] ).section ),
			{ first: ! above.length, before: above[ above.length - 1 ] || null, after: real( content.slice( end( run[ run.length - 1 ] ) ) )[ 0 ] || null }
		);
		run.forEach( ( match, i ) => {
			result = result.replace( match[ 0 ], blocks[ i ] ? serialize( blocks[ i ] ) : '' );
		} );
	}
	return result;
};

// The block being built for each waiting block of the editor, shared by the blocks of one group.
const made = new Map();

/** The block of one waiting block, built with the waiting blocks that touch it. */
const blockFor = ( clientId ) => {
	if ( ! made.has( clientId ) ) {
		const editor = select( 'core/block-editor' );
		const root = editor.getBlockRootClientId( clientId ) || '';
		const siblings = editor.getBlocks( root );
		let from = siblings.findIndex( ( one ) => one.clientId === clientId );
		let to = from;
		while ( from > 0 && PENDING === siblings[ from - 1 ].name ) {
			from--;
		}
		while ( to < siblings.length - 1 && PENDING === siblings[ to + 1 ].name ) {
			to++;
		}
		const group = siblings.slice( from, to + 1 );
		const before = siblings[ from - 1 ] || null;
		const built = buildWaiting(
			group.map( ( one ) => one.attributes.section ),
			{ first: ! root && 0 === from, before, after: siblings[ to + 1 ] || null }
		);
		group.forEach( ( one, i ) => made.set( one.clientId, built.then( ( blocks ) => blocks[ i ] ) ) );
		// The section above the group stops carrying the gap that the group now brings.
		built.then( async ( blocks ) => {
			const padding = before && blocks[ 0 ] && closedPadding( before, blocks[ 0 ], await siteTokens() );
			if ( padding ) {
				dispatch( 'core/block-editor' ).updateBlockAttributes( before.clientId, { padding } );
			}
		} ).catch( () => {} );
	}
	return made.get( clientId );
};

const Edit = ( { clientId } ) => {
	const { replaceBlock, removeBlock } = useDispatch( 'core/block-editor' );
	const [ error, setError ] = useState( '' );
	useEffect( () => {
		let live = true;
		blockFor( clientId )
			.then( ( built ) => {
				if ( ! live ) {
					return;
				}
				made.delete( clientId );
				if ( built ) {
					replaceBlock( clientId, built );
				} else {
					removeBlock( clientId );
				}
			} )
			.catch( ( e ) => {
				made.delete( clientId );
				if ( live ) {
					setError( errorText( e ) );
				}
			} );
		return () => {
			live = false;
		};
	}, [] );
	return <div { ...useBlockProps( { className: 'digiblocks-agent-pending' } ) }>{ error || __( 'Building this section…', 'digiblocks' ) }</div>;
};

/** Registers the waiting block so the editor and the Agent screen can read it. */
export const registerPending = () => {
	if ( window.wp.blocks.getBlockType( PENDING ) ) {
		window.wp.blocks.unregisterBlockType( PENDING );
	}
	registerBlockType( PENDING, {
		apiVersion: 3,
		title: __( 'Section to build', 'digiblocks' ),
		category: 'digiblocks',
		icon: 'admin-site-alt3',
		supports: { inserter: false, html: false, reusable: false },
		attributes: { section: { type: 'object', default: {} } },
		edit: Edit,
		save: () => null,
	} );
};
