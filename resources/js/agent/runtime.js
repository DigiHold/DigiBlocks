/**
 * Entry used by the local MCP server (npx digiblocks-mcp): it runs the same
 * scripts as the block editor in Node, then calls this to turn sections into
 * block markup with the agent's recipes and each block's own save code.
 */
import { buildSections } from './recipes';
import { makeTokens } from './tokens';
import { cleanSection } from './validate';

window.digiBlocksAgentRuntime = {
	/**
	 * Block markup of each section, or null for a section that cannot be built.
	 *
	 * @param {Array}  sections Sections in the catalog format.
	 * @param {Object} options  brand, preset, look, and first (whether the first section opens the page).
	 * @return {Array<string|null>} Markup per section.
	 */
	build( sections, { brand = '', preset = 'modern', look, first = true } = {} ) {
		const tokens = makeTokens( { brand, preset, look } );
		const clean = ( Array.isArray( sections ) ? sections : [] ).map( ( raw ) => {
			const section = cleanSection( raw );
			if ( section && raw?.media?.url ) {
				section.media = raw.media;
			}
			( section?.items || [] ).forEach( ( item, i ) => {
				if ( raw.items?.[ i ]?.media?.url ) {
					item.media = raw.items[ i ].media;
				}
			} );
			return section;
		} );
		// Built together, so each section knows the one before it and the one after it.
		const { all } = buildSections( clean.filter( Boolean ), tokens, { first } );
		let at = 0;
		return clean.map( ( section ) => {
			const made = section ? all[ at++ ] : null;
			return made ? window.wp.blocks.serialize( made ) : null;
		} );
	},
};
