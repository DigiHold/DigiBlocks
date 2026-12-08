/**
 * Runs the site's own editor scripts in a simulated browser (jsdom), then
 * builds sections with the agent's recipes. Every block is saved by its own
 * save code, the exact code the block editor of that site runs.
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { runtime, script } from './site.js';

/** Browser features the editor scripts expect and jsdom does not have. */
const polyfill = ( window ) => {
	const noop = () => {};
	window.matchMedia = window.matchMedia || ( () => ( { matches: false, addListener: noop, removeListener: noop, addEventListener: noop, removeEventListener: noop } ) );
	window.ResizeObserver = window.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
	window.IntersectionObserver = window.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
	window.requestIdleCallback = window.requestIdleCallback || ( ( callback ) => setTimeout( () => callback( { didTimeout: false, timeRemaining: () => 50 } ), 1 ) );
	window.cancelIdleCallback = window.cancelIdleCallback || clearTimeout;
	window.scrollTo = noop;
	window.CSS = window.CSS || { supports: () => false, escape: ( value ) => String( value ) };
	window.fetch = window.fetch || fetch;
};

/**
 * Loads the runtime once per site version.
 *
 * @param {Object} site Site settings.
 * @return {Promise<Object>} build( sections, first ), and the version loaded.
 */
let guarded = false;

export const loadBlocks = async ( site ) => {
	// Site scripts start requests and timers of their own; a failure there must not stop the server.
	if ( ! guarded ) {
		guarded = true;
		process.on( 'unhandledRejection', ( reason ) => process.stderr.write( `[digiblocks-mcp] a site script failed in the background: ${ String( reason?.message || reason?.code || JSON.stringify( reason ) ).slice( 0, 200 ) }\n` ) );
	}
	const description = await runtime( site );
	const console = new VirtualConsole();
	// Editor scripts write warnings; stdout carries the MCP protocol, so they go to stderr.
	const errors = [];
	console.on( 'jsdomError', ( error ) => errors.push( error.message ) );
	// Each script runs through a script element, as in a browser: their top level
	// declarations become globals, which an eval of strict code would not do.
	const dom = new JSDOM( '<!doctype html><html><head></head><body></body></html>', { url: `${ site.url }/wp-admin/`, pretendToBeVisual: true, runScripts: 'dangerously', virtualConsole: console } );
	const { window } = dom;
	polyfill( window );

	const sources = await Promise.all( description.scripts.map( ( item ) => ( item.src ? script( item.src ) : '' ) ) );
	description.scripts.forEach( ( item, index ) => {
		for ( const code of [ item.data, item.before, sources[ index ], item.after ] ) {
			if ( code ) {
				const element = window.document.createElement( 'script' );
				element.textContent = code;
				window.document.head.appendChild( element );
				element.remove();
			}
		}
		if ( errors.length ) {
			process.stderr.write( `[digiblocks-mcp] ${ item.handle }: ${ errors.splice( 0 ).join( ' | ' ).slice( 0, 300 ) }\n` );
		}
	} );
	if ( ! window.digiBlocksAgentRuntime ) {
		throw new Error( 'The DigiBlocks agent scripts did not load. Update DigiBlocks on the site.' );
	}
	return {
		version: description.version,
		hash: description.hash,
		build: ( sections, first ) => window.digiBlocksAgentRuntime.build( sections, { ...description.style, first } ),
	};
};
