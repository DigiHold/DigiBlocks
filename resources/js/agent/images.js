/**
 * Gives each section the photographs it asks for: drawn by the AI, found by the photo search, or none.
 */
import { agentData, errorText, isLimitError, makeImage, searchImage } from './api';
import { cut } from './cutout';
import { catalog, isSceneType } from './validate';

const AT_ONCE = 3;

/**
 * What the recipes need to know about a picture: whether its ground is transparent (it can then
 * stand in front of a headline) and whether it is dark (the words on it are then set in white).
 *
 * @param {string} url Address of an image of the media library.
 * @return {Promise<{cutout: boolean, dark: boolean}>} Never rejects.
 */
const inspect = ( url ) =>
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
				let clear = 0;
				for ( let p = 0; p < pixels.length; p += 4 ) {
					light += 0.299 * pixels[ p ] + 0.587 * pixels[ p + 1 ] + 0.114 * pixels[ p + 2 ];
					clear += pixels[ p + 3 ] < 16 ? 1 : 0;
				}
				const corners = [ alpha( 0, 0 ), alpha( 23, 0 ), alpha( 0, 23 ), alpha( 23, 23 ) ].filter( ( value ) => value < 16 ).length;
				resolve( { cutout: corners >= 2 && clear > 40, dark: light / ( pixels.length / 4 ) < 110 } );
			} catch ( error ) {
				resolve( { cutout: false, dark: false } );
			}
		};
		picture.onerror = () => resolve( { cutout: false, dark: false } );
		picture.src = url;
	} );

/** Short mark of what a photograph was asked to show, to know later whether it still fits. */
export const markOf = ( image, cutout = false ) => {
	let mark = cutout ? 7 : 5;
	for ( const letter of image?.shot || image?.query || '' ) {
		mark = ( mark * 33 + letter.codePointAt( 0 ) ) >>> 0;
	}
	return mark.toString( 36 );
};

/** Every place of these sections that can hold a photograph, with what it asks for. */
const placesOf = ( sections ) => {
	const places = [];
	sections.forEach( ( section ) => {
		const { type } = section;
		if ( isSceneType( type ) ) {
			const def = catalog.sections[ type ];
			places.push( { holder: section, type, cutout: !! def.image?.cutout, wants: !! def.image && !! ( section.image?.shot || section.image?.query ) } );
			( section.items || [] ).forEach( ( item ) => places.push( { holder: item, type, item: true, wants: !! def.itemImage && !! ( item.image?.shot || item.image?.query ) } ) );
			return;
		}
		places.push( { holder: section, wants: !! section.image?.query && [ 'content', 'hero', 'photo' ].includes( type ) } );
		if ( 'features' === type ) {
			// At most two tiles of a grid carry a photo.
			let photos = 0;
			( section.items || [] ).forEach( ( item ) => places.push( { holder: item, wants: !! item.image?.query && photos++ < 2 } ) );
		}
	} );
	return places;
};

/**
 * Gives each section, and each of its items, the photo its image asks for.
 *
 * @param {Array}    sections           Sections.
 * @param {Object}   options            Options.
 * @param {string}   options.mode       "ai", "photos" or "none"; photos when set up by default.
 * @param {Function} options.onCost     Receives the cost of each drawn image.
 * @param {Function} options.onProgress Receives the number of photos done, their total, and why some are missing.
 * @param {number}   options.reference  Image of the site the new ones must belong with.
 * @param {number}   options.most       Most photos to draw.
 * @return {Promise<number>} Image that shows the subject of the site, 0 when there is none.
 */
export const resolveImages = async ( sections, { mode = agentData().images?.available ? 'photos' : 'none', onCost = () => {}, onProgress = () => {}, reference = 0, most = 40 } = {} ) => {
	const jobs = [];
	for ( const place of placesOf( sections ) ) {
		const { holder, wants, cutout } = place;
		if ( ! wants ) {
			delete holder.media;
			delete holder.spare;
			continue;
		}
		const mark = markOf( holder.image, cutout );
		// A holder that already has the photo of its description keeps it.
		if ( holder.media?.url && ( holder.media.mark ? holder.media.mark === mark : holder.media.query === holder.image.query ) ) {
			delete holder.spare;
			Object.assign( holder.media, await inspect( holder.media.url ) );
			continue;
		}
		delete holder.media;
		if ( holder.spare ) {
			holder.media = { ...holder.spare, mark };
			delete holder.spare;
		}
		if ( 'none' !== mode && jobs.length < most ) {
			jobs.push( { ...place, mark } );
		}
	}
	let done = 0;
	let stopped = null;
	const missed = [];
	const run = async ( { holder, type, item, mark, cutout } ) => {
		if ( stopped ) {
			return;
		}
		const { query, alt, shot = '' } = holder.image;
		let media = null;
		try {
			if ( 'ai' === mode ) {
				const made = await makeImage( { query, alt: alt || '', shot, type: type || '', item: !! item, layout: holder.layout || '', reference } );
				onCost( made.usage?.cost || 0 );
				media = { id: made.id, url: made.url, alt: made.alt };
				media = cutout ? await cut( media ) : media;
				reference = reference || media.id;
			} else if ( agentData().images?.available ) {
				media = await searchImage( query, alt, type ? catalog.sections[ type ][ item ? 'itemImage' : 'image' ]?.ratio : '' );
			}
		} catch ( error ) {
			if ( isLimitError( error ) ) {
				stopped = error;
			}
			missed.push( errorText( error ) );
		}
		if ( media ) {
			holder.media = { ...media, query, mark, ...( await inspect( media.url ) ) };
		}
		onProgress( ++done, jobs.length, missed );
	};
	onProgress( 0, jobs.length );
	// The first photo of the site is the model of the others, so it is made alone.
	const waiting = [ ...jobs ];
	if ( 'ai' === mode && ! reference && waiting.length ) {
		await run( waiting.shift() );
	}
	await Promise.all(
		Array.from( { length: AT_ONCE }, async () => {
			while ( waiting.length ) {
				await run( waiting.shift() );
			}
		} )
	);
	if ( stopped ) {
		throw stopped;
	}
	return reference;
};
