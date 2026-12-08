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
 * Adds a picture to the sections that show one: drawn by the image model of
 * the agent, found in the free photo libraries, or none.
 * A section keeps the picture it already has unless its query changed.
 *
 * @param {Array}    sections        Sections.
 * @param {Object}   options         Options.
 * @param {string}   options.mode    "ai", "photos" or "none"; photos when set up by default.
 * @param {Function} options.onCost  Receives the cost of each drawn image.
 * @return {Promise<Array>} Sections with `media` set or removed.
 */
export const resolveImages = async ( sections, { mode = agentData().images?.available ? 'photos' : 'none', onCost = () => {} } = {} ) => {
	for ( const s of sections ) {
		const wants = s.image?.query && ( 'content' === s.type || ( 'hero' === s.type && 'split' === s.layout ) );
		if ( ! wants || 'none' === mode ) {
			delete s.media;
			continue;
		}
		if ( s.media?.query === s.image.query ) {
			continue;
		}
		let media = null;
		try {
			if ( 'ai' === mode ) {
				const made = await makeImage( { query: s.image.query, alt: s.image.alt || '' } );
				media = { id: made.id, url: made.url, alt: made.alt };
				onCost( made.usage?.cost || 0 );
			} else if ( 'photos' === mode && agentData().images?.available ) {
				media = await findImage( s.image.query, s.image.alt );
			}
		} catch ( error ) {
			if ( isLimitError( error ) ) {
				throw error;
			}
			media = null;
		}
		if ( media ) {
			s.media = { ...media, query: s.image.query };
		} else {
			delete s.media;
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
