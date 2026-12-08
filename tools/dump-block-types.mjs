/**
 * Writes the registered DigiBlocks block types (attributes with their type
 * and default, parent, supports) to a JSON file, read from a real editor.
 *
 * Usage: SITE=http://localhost:8890 node tools/dump-block-types.mjs out.json
 */
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { SITE, login, editorReady } from '../tests/safety/lib.mjs';

const browser = await chromium.launch();
const context = await browser.newContext( { storageState: await login( browser ) } );
const page = await context.newPage();
await page.goto( `${ SITE }/wp-admin/post-new.php?post_type=page` );
await editorReady( page );
const types = await page.evaluate( () =>
	Object.fromEntries(
		window.wp.blocks
			.getBlockTypes()
			.filter( ( type ) => type.name.startsWith( 'digiblocks/' ) )
			.map( ( type ) => [
				type.name,
				{
					parent: type.parent || null,
					supports: type.supports || {},
					attributes: Object.fromEntries( Object.entries( type.attributes || {} ).map( ( [ key, def ] ) => [ key, { type: def.type, default: def.default, source: def.source } ] ) ),
				},
			] )
	)
);
fs.writeFileSync( process.argv[ 2 ], JSON.stringify( types, null, '\t' ) );
console.log( `${ Object.keys( types ).length } block types written` );
await browser.close();
