/**
 * Sections an AI app wrote over MCP wait in a `digiblocks/agent-section`
 * block. The browser builds them with the same recipes as the agent: by
 * itself when the page opens in the editor, or with Finish on the Agent screen.
 */
import { errorText, getStatus, resolveImages } from './api';
import { buildSections } from './recipes';
import { makeTokens } from './tokens';
import { cleanSection } from './validate';

const { __ } = window.wp.i18n;
const { registerBlockType, serialize } = window.wp.blocks;
const { useEffect, useState } = window.wp.element;
const { useDispatch, useSelect } = window.wp.data;
const { useBlockProps } = window.wp.blockEditor;

export const PENDING = 'digiblocks/agent-section';

let tokens = null;
const siteTokens = () =>
	tokens ||
	( tokens = getStatus()
		.then( ( status ) => makeTokens( { brand: status.brief?.brand, preset: status.brief?.preset } ) )
		.catch( () => makeTokens() ) );

/** Real blocks for one waiting section. */
export const buildWaiting = async ( section, first ) => {
	const clean = cleanSection( section );
	if ( ! clean ) {
		return [];
	}
	if ( section?.media?.url ) {
		clean.media = section.media;
	}
	await resolveImages( [ clean ] );
	return buildSections( [ clean ], await siteTokens(), { first } ).blocks;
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
	const found = [ ...content.matchAll( pattern ) ];
	let result = content;
	for ( const [ index, match ] of found.entries() ) {
		const attributes = JSON.parse( match[ 1 ] );
		const blocks = await buildWaiting( attributes.section, 0 === index && 0 === content.indexOf( match[ 0 ] ) );
		result = result.replace( match[ 0 ], blocks.length ? serialize( blocks ) : '' );
	}
	return result;
};

const Edit = ( { attributes, clientId } ) => {
	const { replaceBlock, removeBlock } = useDispatch( 'core/block-editor' );
	const index = useSelect( ( select ) => select( 'core/block-editor' ).getBlockIndex( clientId ), [ clientId ] );
	const [ error, setError ] = useState( '' );
	useEffect( () => {
		let live = true;
		buildWaiting( attributes.section, 0 === index )
			.then( ( blocks ) => {
				if ( ! live ) {
					return;
				}
				if ( blocks.length ) {
					replaceBlock( clientId, blocks );
				} else {
					removeBlock( clientId );
				}
			} )
			.catch( ( e ) => live && setError( errorText( e ) ) );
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
