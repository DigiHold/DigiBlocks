/**
 * Calls of the agent: its REST routes, the photo search of DigiBlocks, and
 * the pages it saves as drafts.
 */
const { __ } = window.wp.i18n;
const apiFetch = window.wp.apiFetch;

export const agentData = () => window.digiBlocksAgent || {};

const route = ( name ) => `/${ agentData().rest || 'digiblocks/v1/agent' }/${ name }`;

/** Times a call waits for its turn when the AI was asked too often in one minute: nothing was sent, so nothing was paid. */
const WAITS = 4;

/** Requests to the AI at the same time. Each one keeps a process of the server busy, and the site needs the others for its visitors. */
const AT_ONCE = 3;
let running = 0;
const queue = [];

const inTurn = async ( task ) => {
	if ( running >= AT_ONCE ) {
		await new Promise( ( resolve ) => queue.push( resolve ) );
	} else {
		running++;
	}
	try {
		return await task();
	} finally {
		// The place goes to the next one in line, or is free again.
		if ( queue.length ) {
			queue.shift()();
		} else {
			running--;
		}
	}
};

/** Asks the AI through one of the routes. */
const ask = async ( name, data, waits = WAITS ) => {
	try {
		return await inTurn( () => apiFetch( { path: route( name ), method: 'POST', data } ) );
	} catch ( error ) {
		if ( 'digiblocks_agent_pace' !== error?.code || ! waits ) {
			throw error;
		}
		// The count starts again with each minute. The calls come back spread over a few seconds.
		await new Promise( ( resolve ) => window.setTimeout( resolve, 61000 - ( Date.now() % 60000 ) + Math.random() * 8000 ) );
		return ask( name, data, waits - 1 );
	}
};

export const getStatus = () => apiFetch( { path: route( 'status' ) } );
/** Saves the model of each role as vendor:model ("photos" or "none" for images). */
export const saveRoles = ( roles ) => apiFetch( { path: route( 'settings' ), method: 'POST', data: roles } );
export const research = ( data ) => ask( 'research', data );
export const makeImage = ( data ) => ask( 'image', data );
/** Turns the few words of the owner into the art direction of the site. */
export const directSite = ( data ) => ask( 'direct', data );
/** Has a page judged from its captures, and corrected once. */
export const reviewPage = ( data ) => ask( 'review', data );
/** Keeps the header, footer, colors and fonts of the site as a draft. */
export const saveDesign = ( data ) => apiFetch( { path: route( 'design' ), method: 'POST', data } );
export const publishSite = ( data ) => apiFetch( { path: route( 'publish' ), method: 'POST', data } );
export const unpublishSite = () => apiFetch( { path: route( 'unpublish' ), method: 'POST' } );
export const saveBrief = ( brief ) => apiFetch( { path: route( 'brief' ), method: 'POST', data: brief } );
export const writePage = ( data ) => ask( 'page', data );
export const writeSection = ( data ) => ask( 'section', data );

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

/**
 * Finds a photo with the DigiBlocks photo search and saves it in the media library.
 *
 * @param {string} query Words to search.
 * @param {string} alt   Its text for screen readers.
 * @param {string} ratio Shape of the place in a scene, like 4:5, empty for the older sections.
 * @return {Promise<Object|null>} Image, or null when nothing was found.
 */
export const searchImage = async ( query, alt, ratio = '' ) => {
	const [ across, up ] = ( ratio || '3:2' ).split( ':' ).map( Number );
	const found = await ajax( 'digiblocks_search_images', { query, page: 1, per_page: 6 } );
	const list = found?.images || [];
	const pick = list.find( ( item ) => ( item.width || 0 ) > ( item.height || 0 ) === across > up ) || list[ 0 ];
	if ( ! pick ) {
		return null;
	}
	const saved = await ajax( 'digiblocks_download_image', {
		image_data: JSON.stringify( { url: pick.url, title: alt || query, alt: alt || query, author: pick.author || '', author_url: pick.author_url || '', source_url: pick.source_url || '' } ),
	} );
	if ( ! saved?.url ) {
		return null;
	}
	// The image block of the older sections shows the large size and rewrites its address to it on opening: give it that size at once.
	const large = ! ratio && saved.sizes?.large?.file;
	return { id: saved.id, url: large ? saved.url.replace( /[^/]+$/, large ) : saved.url, alt: alt || query };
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

/** Gives a draft its corrected blocks. */
export const updateDraft = ( id, blocks, more = {} ) => apiFetch( { path: `/wp/v2/pages/${ id }`, method: 'POST', data: { ...more, content: window.wp.blocks.serialize( blocks ) } } );

/** The sections of a page an AI app wrote, built or not. */
export const writtenSections = async ( id ) => {
	const page = await apiFetch( { path: `/wp/v2/pages/${ id }?context=edit` } );
	return window.wp.blocks
		.parse( page.content.raw )
		.map( ( { attributes } ) => attributes.section || attributes.metadata?.digiblocksAgent?.section )
		.filter( Boolean );
};

/** Address of a draft inside the frame of the Agent screen, with the draft design of the site. */
export const draftUrl = ( link, still = false ) => `${ link }${ link.includes( '?' ) ? '&' : '?' }preview=true&digiblocks_frame=1&digiblocks_design=1${ still ? '&digiblocks_still=1' : '' }`;
