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
	 * @param {Object} options  brand, preset, and first (whether the first section opens the page).
	 * @return {Array<string|null>} Markup per section.
	 */
	build( sections, { brand = '', preset = 'modern', first = true } = {} ) {
		const tokens = makeTokens( { brand, preset } );
		return ( Array.isArray( sections ) ? sections : [] ).map( ( raw, index ) => {
			const section = cleanSection( raw );
			if ( ! section ) {
				return null;
			}
			if ( raw?.media?.url ) {
				section.media = raw.media;
			}
			const { blocks } = buildSections( [ section ], tokens, { first: first && 0 === index } );
			return blocks[ 0 ] ? window.wp.blocks.serialize( blocks[ 0 ] ) : null;
		} );
	},
};
