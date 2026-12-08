/**
 * Shared helpers for the safety harness.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.dirname( fileURLToPath( import.meta.url ) );
export const SITE = process.env.SITE || 'http://localhost:8891';
export const AUTH_FILE = path.join( ROOT, '.auth', 'state.json' );
// CORPUS_DIR=tests/safety/dh/corpus records another set of pages, such as the digihold.me pages.
export const CORPUS_DIR = process.env.CORPUS_DIR ? path.resolve( process.env.CORPUS_DIR ) : path.join( ROOT, 'corpus' );

/** Viewports used for every screenshot. */
export const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'tablet', width: 820, height: 1180 },
	{ name: 'phone', width: 390, height: 844 },
];

/**
 * Log in as the wp-env admin and keep the session on disk.
 *
 * @param {import('@playwright/test').Browser} browser Browser to log in with.
 * @return {Promise<string>} Path of the storage state file.
 */
export async function login( browser ) {
	// REUSE_LOGIN=1 keeps the saved session, for sites where a plugin replaces the login page.
	if ( process.env.REUSE_LOGIN && fs.existsSync( AUTH_FILE ) ) {
		return AUTH_FILE;
	}
	fs.mkdirSync( path.dirname( AUTH_FILE ), { recursive: true } );
	const context = await browser.newContext();
	const page = await context.newPage();
	await page.goto( `${ SITE }/wp-login.php` );
	await page.fill( '#user_login', process.env.WP_USER || 'admin' );
	await page.fill( '#user_pass', process.env.WP_PASSWORD || 'password' );
	await Promise.all( [ page.waitForURL( /wp-admin/ ), page.click( '#wp-submit' ) ] );
	await context.storageState( { path: AUTH_FILE } );
	await context.close();
	return AUTH_FILE;
}

/**
 * Wait until the block editor and the DigiBlocks blocks are ready.
 *
 * @param {import('@playwright/test').Page} page Editor page.
 */
export async function editorReady( page ) {
	await page.waitForFunction(
		() =>
			window.wp?.data?.select( 'core/editor' )?.getCurrentPostId() &&
			window.wp.blocks.getBlockTypes().some( ( type ) => type.name.startsWith( 'digiblocks/' ) ),
		null,
		{ timeout: 60000 }
	);
	await page.evaluate( () => {
		const prefs = window.wp.data.dispatch( 'core/preferences' );
		prefs.set( 'core/edit-post', 'welcomeGuide', false );
		prefs.set( 'core', 'enableChoosePatternModal', false );
	} );
}

/**
 * Read every corpus item from disk.
 *
 * @return {Array<Object>} Corpus items, sorted by slug.
 */
export function readCorpus() {
	if ( ! fs.existsSync( CORPUS_DIR ) ) {
		return [];
	}
	return fs
		.readdirSync( CORPUS_DIR )
		.filter( ( file ) => file.endsWith( '.json' ) )
		.sort()
		.map( ( file ) => JSON.parse( fs.readFileSync( path.join( CORPUS_DIR, file ), 'utf8' ) ) );
}
