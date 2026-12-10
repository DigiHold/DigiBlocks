/**
 * Calls of the agent: its REST routes, the photo search of DigiBlocks, and
 * the pages it saves as drafts.
 */
const { __ } = window.wp.i18n;
const apiFetch = window.wp.apiFetch;

export const agentData = () => window.digiBlocksAgent || {};

const route = ( name ) => `/${ agentData().rest || 'digiblocks/v1/agent' }/${ name }`;

export const getStatus = () => apiFetch( { path: route( 'status' ) } );
/** Saves the model of each role as vendor:model ("photos" or "none" for images). */
export const saveRoles = ( roles ) => apiFetch( { path: route( 'settings' ), method: 'POST', data: roles } );
export const research = ( data ) => apiFetch( { path: route( 'research' ), method: 'POST', data } );
export const makeImage = ( data ) => apiFetch( { path: route( 'image' ), method: 'POST', data } );
/** Stores blocks for the real preview and returns the address where the site shows them. */
export const previewPage = ( content, title ) => apiFetch( { path: route( 'preview' ), method: 'POST', data: { content, title } } );
export const saveBrief = ( brief ) => apiFetch( { path: route( 'brief' ), method: 'POST', data: brief } );
export const writePage = ( data ) => apiFetch( { path: route( 'page' ), method: 'POST', data } );
export const writeSection = ( data ) => apiFetch( { path: route( 'section' ), method: 'POST', data } );

export const errorText = ( error ) => ( error && error.message ) || __( 'Something went wrong, so try again.', 'digiblocks' );

/** The server refused an AI call because a spending limit would be passed: nothing more must be asked. */
export const isLimitError = ( error ) => 'digiblocks_agent_budget' === error?.code;

/** USD amount for people: 0.034 becomes $0.03, below a cent stays readable. */
export const usd = ( amount ) => ( amount > 0 && amount < 0.01 ? '<$0.01' : `$${ ( amount || 0 ).toFixed( 2 ) }` );

/** Slug of a page title. */
export const slugify = ( title ) =>
	String( title )
		.toLowerCase()
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-|-$/g, '' ) || 'page';

const ajax = async ( action, fields ) => {
	const images = agentData().images || {};
	const body = new window.FormData();
	body.append( 'action', action );
	body.append( 'nonce', images.nonce );
	Object.entries( fields ).forEach( ( [ key, value ] ) => body.append( key, value ) );
	const response = await window.fetch( images.ajaxUrl, { method: 'POST', credentials: 'same-origin', body } );
	const json = await response.json();
	if ( ! json?.success ) {
		throw new Error( String( json?.data || 'image search failed' ) );
	}
	return json.data;
};

/** Finds a photo with the DigiBlocks photo search and saves it in the media library. */
const findImage = async ( query, alt ) => {
	const found = await ajax( 'digiblocks_search_images', { query, page: 1, per_page: 6 } );
	const list = found?.images || [];
	const pick = list.find( ( item ) => ( item.width || 0 ) > ( item.height || 0 ) ) || list[ 0 ];
	if ( ! pick ) {
		return null;
	}
	const saved = await ajax( 'digiblocks_download_image', {
		image_data: JSON.stringify( { url: pick.url, title: alt || query, alt: alt || query, author: pick.author || '', author_url: pick.author_url || '', source_url: pick.source_url || '' } ),
	} );
	if ( ! saved?.url ) {
		return null;
	}
	// The image block shows the large size and rewrites its address to it on opening: give it that size at once.
	const large = saved.sizes?.large?.file;
	return { id: saved.id, url: large ? saved.url.replace( /[^/]+$/, large ) : saved.url, alt: alt || query };
};

/**
 * What the recipes need to know about a picture: whether its ground is transparent (it can then
 * stand in front of a headline) and whether it is dark (the words on it are then set in white).
 *
 * @param {string} url Address of an image of the media library.
 * @return {Promise<{cutout: boolean, dark: boolean}>} Never rejects.
 */
const look = ( url ) =>
	new Promise( ( resolve ) => {
		const picture = new window.Image();
		picture.onload = () => {
			try {
				const canvas = document.createElement( 'canvas' );
				canvas.width = 24;
				canvas.height = 24;
				const pen = canvas.getContext( '2d' );
				pen.drawImage( picture, 0, 0, 24, 24 );
				const pixels = pen.getImageData( 0, 0, 24, 24 ).data;
				const alpha = ( x, y ) => pixels[ ( y * 24 + x ) * 4 + 3 ];
				let light = 0;
				for ( let p = 0; p < pixels.length; p += 4 ) {
					light += 0.299 * pixels[ p ] + 0.587 * pixels[ p + 1 ] + 0.114 * pixels[ p + 2 ];
				}
				resolve( { cutout: [ alpha( 0, 0 ), alpha( 23, 0 ), alpha( 0, 23 ), alpha( 23, 23 ) ].every( ( value ) => value < 16 ), dark: light / ( pixels.length / 4 ) < 110 } );
			} catch ( error ) {
				resolve( { cutout: false, dark: false } );
			}
		};
		picture.onerror = () => resolve( { cutout: false, dark: false } );
		picture.src = url;
	} );

/**
 * Gives each section, and each item of a features section, the photo its image asks for.
 *
 * @param {Array}    sections        Sections.
 * @param {Object}   options         Options.
 * @param {string}   options.mode    "ai", "photos" or "none"; photos when set up by default.
 * @param {Function} options.onCost  Receives the cost of each drawn image.
 * @return {Promise<Array>} Sections with `media` set or removed.
 */
export const resolveImages = async ( sections, { mode = agentData().images?.available ? 'photos' : 'none', onCost = () => {} } = {} ) => {
	const fill = async ( holder, wants ) => {
		if ( ! wants ) {
			delete holder.media;
			return;
		}
		// A holder that already has the photo of its query keeps it.
		if ( holder.media?.url && holder.media.query === holder.image.query ) {
			Object.assign( holder.media, await look( holder.media.url ) );
			return;
		}
		if ( 'none' === mode ) {
			delete holder.media;
			return;
		}
		let media = null;
		try {
			if ( 'ai' === mode ) {
				const made = await makeImage( { query: holder.image.query, alt: holder.image.alt || '' } );
				media = { id: made.id, url: made.url, alt: made.alt };
				onCost( made.usage?.cost || 0 );
			} else if ( 'photos' === mode && agentData().images?.available ) {
				media = await findImage( holder.image.query, holder.image.alt );
			}
		} catch ( error ) {
			if ( isLimitError( error ) ) {
				throw error;
			}
			media = null;
		}
		if ( media ) {
			holder.media = { ...media, query: holder.image.query, ...( await look( media.url ) ) };
		} else {
			delete holder.media;
		}
	};
	for ( const s of sections ) {
		await fill( s, s.image?.query && [ 'content', 'hero', 'photo' ].includes( s.type ) );
		if ( 'features' === s.type ) {
			// At most two tiles of a grid carry a photo.
			let photos = 0;
			for ( const item of s.items || [] ) {
				await fill( item, !! item.image?.query && photos++ < 2 );
			}
		}
	}
	return sections;
};

/**
 * Saves a draft page with these blocks. No slug is sent: WordPress 7.1 warns when a draft is
 * created with one (class-wp-rest-posts-controller.php reads an id the new post does not have
 * yet), and it gives the page the slug of its title when it is published.
 */
export const createDraft = ( title, blocks ) =>
	apiFetch( {
		path: '/wp/v2/pages',
		method: 'POST',
		data: { title, status: 'draft', template: agentData().pageTemplate || '', content: window.wp.blocks.serialize( blocks ) },
	} );
