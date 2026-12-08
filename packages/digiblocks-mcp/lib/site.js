/**
 * Talks to the WordPress site: its MCP endpoint, its runtime description and
 * the script files, kept in a local cache by address and version.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Settings from the environment.
 *
 * DIGIBLOCKS_URL: the site address. DIGIBLOCKS_AUTH: the "Basic ..." value
 * shown in DigiBlocks > Settings, or DIGIBLOCKS_USER and DIGIBLOCKS_PASSWORD
 * (an application password).
 */
export const config = () => {
	const url = ( process.env.DIGIBLOCKS_URL || '' ).replace( /\/+$/, '' );
	let auth = process.env.DIGIBLOCKS_AUTH || '';
	if ( ! auth && process.env.DIGIBLOCKS_USER && process.env.DIGIBLOCKS_PASSWORD ) {
		auth = 'Basic ' + Buffer.from( `${ process.env.DIGIBLOCKS_USER }:${ process.env.DIGIBLOCKS_PASSWORD }` ).toString( 'base64' );
	}
	if ( ! /^https?:\/\//.test( url ) || ! auth ) {
		throw new Error( 'Set DIGIBLOCKS_URL and DIGIBLOCKS_AUTH (or DIGIBLOCKS_USER and DIGIBLOCKS_PASSWORD), as shown in DigiBlocks > Settings > Connect AI apps.' );
	}
	return { url, auth };
};

/** A REST route, written so it also works without pretty permalinks. */
const route = ( url, path ) => `${ url }/?rest_route=${ encodeURIComponent( path ) }`;

const request = async ( { url, auth }, path, init = {} ) => {
	const response = await fetch( route( url, path ), {
		...init,
		headers: { Authorization: auth, 'Content-Type': 'application/json', ...( init.headers || {} ) },
	} );
	const text = await response.text();
	if ( ! response.ok ) {
		throw new Error( `The site answered ${ response.status }: ${ text.slice( 0, 300 ) }` );
	}
	return JSON.parse( text );
};

let id = 0;

/** One JSON-RPC call to the site's MCP endpoint. */
export const rpc = async ( site, method, params = {} ) => {
	const answer = await request( site, '/digiblocks/v1/mcp', { method: 'POST', body: JSON.stringify( { jsonrpc: '2.0', id: ++id, method, params } ) } );
	if ( answer.error ) {
		throw new Error( answer.error.message );
	}
	return answer.result;
};

/** The scripts the site's block editor runs, in order. */
export const runtime = ( site ) => request( site, '/digiblocks/v1/agent/runtime' );

const cacheDir = join( process.env.XDG_CACHE_HOME || join( homedir(), '.cache' ), 'digiblocks-mcp' );

/** A script file, from the cache when this address and version were seen before. */
export const script = async ( src ) => {
	const file = join( cacheDir, createHash( 'sha1' ).update( src ).digest( 'hex' ) + '.js' );
	try {
		return await readFile( file, 'utf8' );
	} catch {
		const response = await fetch( src );
		if ( ! response.ok ) {
			throw new Error( `Could not load ${ src } (${ response.status })` );
		}
		const code = await response.text();
		await mkdir( cacheDir, { recursive: true } );
		await writeFile( file, code );
		return code;
	}
};
