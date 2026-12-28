/**
 * Cuts an object out of the flat ground the image model photographed it on, in the browser, and saves
 * the result in the media library in place of the original.
 */
const apiFetch = window.wp.apiFetch;

const LONGEST = 2000;

const load = ( url ) =>
	new Promise( ( resolve, reject ) => {
		const picture = new window.Image();
		picture.onload = () => resolve( picture );
		picture.onerror = reject;
		picture.src = url;
	} );

const clamp = ( value ) => Math.min( 1, Math.max( 0, value ) );

/**
 * How much a color belongs to the ground, 0 to 1 and more. A green ground stands out by its green, a magenta one by
 * its red and blue: whatever the light does to the object, its own colors never look like that.
 */
const measure = ( isGreen ) => ( isGreen ? ( r, g, b ) => g - Math.max( r, b ) : ( r, g, b ) => Math.min( r, b ) - g );

/** The color of the ground read along the edges, or null when it is not one flat color. */
const groundOf = ( pixels, width, height ) => {
	const samples = [];
	const step = Math.max( 1, Math.round( width / 40 ) );
	for ( let x = 0; x < width; x += step ) {
		for ( const y of [ 2, height - 3 ] ) {
			const at = ( y * width + x ) * 4;
			samples.push( [ pixels[ at ], pixels[ at + 1 ], pixels[ at + 2 ] ] );
		}
	}
	const middle = [ 0, 1, 2 ].map( ( i ) => samples.map( ( one ) => one[ i ] ).sort( ( a, b ) => a - b )[ samples.length >> 1 ] );
	const isGreen = middle[ 1 ] > middle[ 0 ];
	const strength = measure( isGreen )( ...middle );
	const close = samples.filter( ( one ) => Math.hypot( one[ 0 ] - middle[ 0 ], one[ 1 ] - middle[ 1 ], one[ 2 ] - middle[ 2 ] ) < 70 ).length;
	return strength > 70 && close > samples.length * 0.75 ? { color: middle, isGreen, strength } : null;
};

/** Makes the ground transparent and takes its reflection off the edges. Returns the box the object fills, or null. */
const clear = ( data, width, height ) => {
	const { data: pixels } = data;
	const ground = groundOf( pixels, width, height );
	if ( ! ground ) {
		return null;
	}
	const share = measure( ground.isGreen );
	const box = { left: width, top: height, right: 0, bottom: 0 };
	let kept = 0;
	for ( let i = 0; i < pixels.length; i += 4 ) {
		const [ r, g, b ] = [ pixels[ i ], pixels[ i + 1 ], pixels[ i + 2 ] ];
		const alpha = 1 - clamp( ( share( r, g, b ) / ground.strength - 0.1 ) / 0.5 );
		if ( alpha < 0.03 ) {
			pixels[ i + 3 ] = 0;
			continue;
		}
		if ( alpha < 1 ) {
			// The color of the object alone, without the ground that shows through the edge.
			for ( let c = 0; c < 3; c++ ) {
				pixels[ i + c ] = Math.min( 255, Math.max( 0, ( pixels[ i + c ] - ( 1 - alpha ) * ground.color[ c ] ) / alpha ) );
			}
			pixels[ i + 3 ] = Math.round( alpha * 255 );
		}
		if ( ground.isGreen ) {
			pixels[ i + 1 ] = Math.min( pixels[ i + 1 ], Math.max( pixels[ i ], pixels[ i + 2 ] ) );
		}
		if ( alpha > 0.5 ) {
			const at = i / 4;
			const x = at % width;
			const y = ( at - x ) / width;
			box.left = Math.min( box.left, x );
			box.right = Math.max( box.right, x );
			box.top = Math.min( box.top, y );
			box.bottom = Math.max( box.bottom, y );
			kept++;
		}
	}
	const area = kept / ( width * height );
	return area > 0.04 && area < 0.92 ? box : null;
};

/**
 * Cuts an image out and saves it.
 *
 * @param {Object} media     Image of the media library, with its id, url and alt.
 * @return {Promise<Object>} The new image with cutout true, or the same one with cutout false.
 */
export const cut = async ( media ) => {
	try {
		const picture = await load( media.url );
		const scale = Math.min( 1, LONGEST / Math.max( picture.naturalWidth, picture.naturalHeight ) );
		const canvas = document.createElement( 'canvas' );
		canvas.width = Math.round( picture.naturalWidth * scale );
		canvas.height = Math.round( picture.naturalHeight * scale );
		const pen = canvas.getContext( '2d', { willReadFrequently: true } );
		pen.drawImage( picture, 0, 0, canvas.width, canvas.height );
		const data = pen.getImageData( 0, 0, canvas.width, canvas.height );
		const box = clear( data, canvas.width, canvas.height );
		if ( ! box ) {
			return { ...media, cutout: false };
		}
		pen.putImageData( data, 0, 0 );
		const out = document.createElement( 'canvas' );
		out.width = box.right - box.left + 1;
		out.height = box.bottom - box.top + 1;
		out.getContext( '2d' ).drawImage( canvas, -box.left, -box.top );
		// A browser that cannot write WebP gives a PNG instead.
		const blob = await new Promise( ( resolve ) => out.toBlob( resolve, 'image/webp', 0.88 ) );
		const body = new window.FormData();
		body.append( 'file', blob, `${ media.url.split( '/' ).pop().replace( /\.\w+$/, '' ) }-cutout.${ 'image/webp' === blob.type ? 'webp' : 'png' }` );
		body.append( 'alt_text', media.alt || '' );
		body.append( 'title', media.alt || '' );
		const saved = await apiFetch( { path: '/wp/v2/media', method: 'POST', body } );
		apiFetch( { path: `/wp/v2/media/${ media.id }?force=true`, method: 'DELETE' } ).catch( () => {} );
		return { id: saved.id, url: saved.source_url, alt: media.alt, cutout: true };
	} catch ( error ) {
		return { ...media, cutout: false };
	}
};
