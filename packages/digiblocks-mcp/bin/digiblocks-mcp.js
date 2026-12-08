#!/usr/bin/env node
/**
 * digiblocks-mcp: an MCP server for Claude, Cursor, Codex and other AI apps.
 *
 * It offers the tools of the site's DigiBlocks MCP endpoint. When a tool
 * writes sections, it first builds them as blocks with the site's own editor
 * code, so the page is complete as soon as it is saved. If a section cannot
 * be built here, the site keeps it waiting and builds it in the editor.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { readFile } from 'node:fs/promises';
import { loadBlocks } from '../lib/blocks.js';
import { config, rpc } from '../lib/site.js';

const pkg = JSON.parse( await readFile( new URL( '../package.json', import.meta.url ), 'utf8' ) );
const log = ( message ) => process.stderr.write( `[digiblocks-mcp] ${ message }\n` );

const site = config();
let blocks = null;

/** The block builder, loaded the first time a tool writes sections. */
const builder = async () => {
	if ( ! blocks ) {
		blocks = loadBlocks( site ).catch( ( error ) => {
			blocks = null;
			throw error;
		} );
	}
	return blocks;
};

/** Markup per section, empty where a section could not be built here. */
const build = async ( sections, first ) => {
	try {
		const { build: run } = await builder();
		return run( sections, first ).map( ( html ) => html || '' );
	} catch ( error ) {
		log( `sections sent unbuilt, the site builds them when the page opens: ${ error.message }` );
		return sections.map( () => '' );
	}
};

/** Tools of the site, without the field this server fills in itself. */
const listTools = async () => {
	const { tools } = await rpc( site, 'tools/list' );
	return tools.map( ( tool ) => {
		const input = structuredClone( tool.inputSchema );
		if ( input?.properties?.html ) {
			delete input.properties.html;
		}
		return { ...tool, inputSchema: input };
	} );
};

const server = new Server( { name: 'digiblocks', version: pkg.version }, { capabilities: { tools: {} }, instructions: 'Call get_site_guide first, then create_page with sections in its format. Pages are saved as drafts, complete, for the owner to review and publish.' } );

server.setRequestHandler( ListToolsRequestSchema, async () => ( { tools: await listTools() } ) );

server.setRequestHandler( CallToolRequestSchema, async ( request ) => {
	const name = request.params.name;
	const args = { ...( request.params.arguments || {} ) };
	delete args.html;
	if ( 'create_page' === name && Array.isArray( args.sections ) ) {
		args.html = await build( args.sections, true );
	}
	if ( ( 'update_section' === name || 'add_section' === name ) && args.section ) {
		args.html = ( await build( [ args.section ], 0 === Number( args.index ) ) )[ 0 ];
	}
	return rpc( site, 'tools/call', { name, arguments: args } );
} );

await server.connect( new StdioServerTransport() );
log( `connected to ${ site.url }` );
