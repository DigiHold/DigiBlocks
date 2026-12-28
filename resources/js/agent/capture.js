/**
 * Looks at a draft the way a visitor sees it: opens it in a hidden frame at the width of a desktop and of a phone,
 * measures what is certainly wrong, and takes the captures the critique is made from.
 *
 * A capture is the page drawn as an SVG image with its styles, fonts and photographs inside it. Everything stays
 * in the browser until the critique is asked for.
 */
import { draftUrl } from './api';

const SCREENS = [
	{ name: 'desktop', width: 1440, height: 900, slice: 1500, scale: 0.72, hole: 420, most: 7 },
	{ name: 'phone', width: 390, height: 844, slice: 1900, scale: 0.72, hole: 260, most: 4 },
];

const wait = ( time ) => new Promise( ( resolve ) => setTimeout( resolve, time ) );
const within = ( promise, time ) => Promise.race( [ promise, wait( time ) ] );

/** Opens an address in a frame nobody sees, and waits for its photographs and fonts. */
const open = async ( url, { width, height } ) => {
	const frame = document.createElement( 'iframe' );
	frame.setAttribute( 'aria-hidden', 'true' );
	frame.tabIndex = -1;
	frame.style.cssText = `position:fixed;top:0;left:0;width:${ width }px;height:${ height }px;border:0;opacity:0;pointer-events:none;z-index:-1`;
	const loaded = new Promise( ( resolve ) => frame.addEventListener( 'load', resolve, { once: true } ) );
	frame.src = url;
	document.body.append( frame );
	await within( loaded, 45000 );
	const page = frame.contentDocument;
	if ( ! page || ! page.querySelector( '.dgs' ) ) {
		frame.remove();
		return null;
	}
	const pictures = [ ...page.images ];
	pictures.forEach( ( picture ) => ( picture.loading = 'eager' ) );
	await within( Promise.all( [ page.fonts?.ready, ...pictures.map( ( picture ) => picture.decode().catch( () => {} ) ) ] ), 20000 );
	return { frame, page };
};

/** Text and photographs of a scene, with the place they take. */
const leaves = ( scene ) =>
	[ ...scene.querySelectorAll( 'h1,h2,h3,h4,p,a,img,summary,li,input,textarea' ) ]
		.map( ( node ) => ( { node, box: node.getBoundingClientRect() } ) )
		.filter( ( { node, box } ) => box.width > 4 && box.height > 4 && 'hidden' !== node.ownerDocument.defaultView.getComputedStyle( node ).visibility );

/** What is certainly wrong on this screen, in words the critique can use. */
const measure = ( page, { name, width, hole } ) => {
	const found = [];
	const view = page.defaultView;
	const wide = page.documentElement.scrollWidth - page.documentElement.clientWidth;
	const scenes = [ ...page.querySelectorAll( '.dgs' ) ];
	if ( wide > 1 ) {
		found.push( `On ${ name }, the page is ${ wide } pixels wider than the screen.` );
	}
	scenes.forEach( ( scene, index ) => {
		const say = ( text ) => found.push( `Section ${ index }, on ${ name }: ${ text }` );
		const box = scene.getBoundingClientRect();
		const all = leaves( scene );
		const words = all.filter( ( { node } ) => /^(H[1-4]|P)$/.test( node.tagName ) && node.textContent.trim() );
		words.forEach( ( { node, box: place } ) => {
			const start = node.textContent.trim().slice( 0, 40 );
			if ( place.right > width + 2 || place.left < -2 || node.scrollWidth > node.clientWidth + 3 ) {
				say( `the text "${ start }" goes out of the screen or of its column.` );
			}
			const lines = Math.round( place.height / ( parseFloat( view.getComputedStyle( node ).lineHeight ) || place.height ) );
			if ( /^H[12]$/.test( node.tagName ) && lines > 6 ) {
				say( `the headline "${ start }" takes ${ lines } lines, so it is too long for its size.` );
			}
		} );
		words.forEach( ( one, i ) =>
			words.slice( i + 1 ).forEach( ( other ) => {
				const across = Math.min( one.box.right, other.box.right ) - Math.max( one.box.left, other.box.left );
				const down = Math.min( one.box.bottom, other.box.bottom ) - Math.max( one.box.top, other.box.top );
				if ( across > 12 && down > 12 && ! one.node.contains( other.node ) ) {
					say( `the text "${ other.node.textContent.trim().slice( 0, 40 ) }" is set over "${ one.node.textContent.trim().slice( 0, 40 ) }".` );
				}
			} )
		);
		all.filter( ( { node } ) => 'IMG' === node.tagName && ! node.naturalWidth ).forEach( () => say( 'a photograph does not load.' ) );
		// A hole is a tall band of the section where nothing stands.
		let end = box.top;
		let largest = 0;
		all.map( ( one ) => one.box )
			.sort( ( a, b ) => a.top - b.top )
			.forEach( ( place ) => {
				largest = Math.max( largest, place.top - end );
				end = Math.max( end, place.bottom );
			} );
		largest = Math.max( largest, box.bottom - end );
		if ( largest > hole ) {
			say( `an empty band of ${ Math.round( largest ) } pixels.` );
		}
	} );
	return found;
};

const cache = new Map();

/** A file as a data address, read once. */
const inline = ( url ) => {
	if ( ! cache.has( url ) ) {
		cache.set(
			url,
			window
				.fetch( url )
				.then( ( answer ) => answer.blob() )
				.then(
					( blob ) =>
						new Promise( ( resolve ) => {
							const reader = new window.FileReader();
							reader.onload = () => resolve( reader.result );
							reader.onerror = () => resolve( '' );
							reader.readAsDataURL( blob );
						} )
				)
				.catch( () => '' )
		);
	}
	return cache.get( url );
};

/** The styles of the page in one text, with its fonts inside and the height of the screen in pixels. */
const stylesOf = async ( page, height ) => {
	const sheets = await Promise.all(
		[ ...page.querySelectorAll( 'style, link[rel="stylesheet"]' ) ].map( async ( node ) => {
			if ( 'STYLE' === node.tagName ) {
				return { css: node.textContent, base: page.baseURI };
			}
			const css = await window.fetch( node.href ).then( ( answer ) => ( answer.ok ? answer.text() : '' ) ).catch( () => '' );
			return { css: node.media && 'all' !== node.media ? `@media ${ node.media }{${ css }}` : css, base: node.href };
		} )
	);
	const used = new Set( [ ...( page.fonts || [] ) ].filter( ( face ) => 'loaded' === face.status ).map( ( face ) => face.family.replace( /["']/g, '' ) ) );
	const parts = await Promise.all(
		sheets.map( async ( { css, base } ) => {
			const faces = [ ...css.matchAll( /@font-face\s*\{[^}]*\}/g ) ].map( ( found ) => found[ 0 ] );
			let text = css.replace( /@font-face\s*\{[^}]*\}/g, '' ).replace( /@import[^;]+;/g, '' );
			for ( const face of faces ) {
				const family = ( face.match( /font-family:\s*["']?([^;"']+)/ ) || [] )[ 1 ];
				const range = ( face.match( /unicode-range:\s*([^;}]+)/ ) || [] )[ 1 ];
				const source = ( face.match( /url\(\s*["']?([^"')]+)["']?\s*\)\s*format\(\s*["']?woff2/ ) || face.match( /url\(\s*["']?([^"')]+)/ ) || [] )[ 1 ];
				// Only the letters of the page: a web font comes in many files, one per alphabet.
				if ( family && source && used.has( family.trim() ) && ( ! range || /U\+0000/i.test( range ) ) ) {
					const data = await inline( new URL( source, base ).href );
					text += data ? face.replace( /src:[^;}]+/, `src:url(${ data })` ) : '';
				}
			}
			return text.replace( /url\(\s*(["']?)(?!data:|#)[^)]*\)/g, 'none' );
		} )
	);
	return parts.join( '\n' ).replace( /(\d*\.?\d+)[sld]?vh\b/g, ( match, value ) => `${ ( parseFloat( value ) * height ) / 100 }px` );
};

/** A photograph at the size it has on the page. */
const pictureData = ( picture ) => {
	const box = picture.getBoundingClientRect();
	const scale = Math.min( 1, Math.max( box.width / picture.naturalWidth, box.height / picture.naturalHeight ) );
	const canvas = document.createElement( 'canvas' );
	canvas.width = Math.max( 1, Math.round( picture.naturalWidth * scale ) );
	canvas.height = Math.max( 1, Math.round( picture.naturalHeight * scale ) );
	canvas.getContext( '2d' ).drawImage( picture, 0, 0, canvas.width, canvas.height );
	return canvas.toDataURL( 'image/webp', 0.8 );
};

const load = ( url ) =>
	new Promise( ( resolve, reject ) => {
		const picture = new window.Image();
		picture.onload = () => resolve( picture );
		picture.onerror = () => reject( new Error( 'capture' ) );
		picture.src = url;
	} );

/** The page as one image that holds everything it shows. */
const draw = async ( page, { width, height } ) => {
	const tall = Math.min( 16000, Math.ceil( page.documentElement.scrollHeight ) );
	const copy = page.documentElement.cloneNode( true );
	const originals = [ ...page.images ];
	[ ...copy.querySelectorAll( 'img' ) ].forEach( ( picture, i ) => {
		const original = originals[ i ];
		[ 'srcset', 'sizes', 'loading' ].forEach( ( name ) => picture.removeAttribute( name ) );
		if ( original?.naturalWidth ) {
			picture.setAttribute( 'src', pictureData( original ) );
		}
	} );
	copy.querySelectorAll( 'script, noscript, link, style, iframe, video' ).forEach( ( node ) => node.remove() );
	const style = page.createElement( 'style' );
	style.textContent = await stylesOf( page, height );
	copy.querySelector( 'head' ).append( style );
	const body = new window.XMLSerializer().serializeToString( copy );
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ width }" height="${ tall }"><foreignObject x="0" y="0" width="${ width }" height="${ tall }">${ body }</foreignObject></svg>`;
	const address = `data:image/svg+xml;charset=utf-8,${ encodeURIComponent( svg ) }`;
	await load( address );
	// Fonts inside an SVG are ready a moment after it: the second image finds them.
	await wait( 300 );
	return { picture: await load( address ), tall };
};

/** Cuts the page in JPEG captures, from top to bottom. The ones of a phone stand side by side. */
const slices = ( { picture, tall }, { name, width, slice, scale, most } ) => {
	const across = 'phone' === name ? 3 : 1;
	const count = Math.min( most * across, Math.ceil( tall / slice ) );
	const images = [];
	for ( let i = 0; i < count; i += across ) {
		const columns = Math.min( across, count - i );
		const canvas = document.createElement( 'canvas' );
		canvas.width = Math.round( ( width * columns + 30 * ( columns - 1 ) ) * scale );
		canvas.height = Math.round( Math.min( slice, tall - i * slice ) * scale );
		const pen = canvas.getContext( '2d' );
		pen.fillStyle = '#808080';
		pen.fillRect( 0, 0, canvas.width, canvas.height );
		pen.scale( scale, scale );
		for ( let column = 0; column < columns; column++ ) {
			const from = ( i + column ) * slice;
			const part = Math.min( slice, tall - from );
			pen.drawImage( picture, 0, from, width, part, column * ( width + 30 ), 0, width, part );
		}
		images.push( canvas.toDataURL( 'image/jpeg', 0.78 ) );
	}
	return images;
};

/**
 * Captures and measures of a draft.
 *
 * @param {string} link Address of the draft.
 * @return {Promise<{captures: string[], measured: string[]}>} Never rejects: a browser that cannot capture still measures.
 */
export const inspectDraft = async ( link ) => {
	const captures = [];
	const measured = [];
	for ( const screen of SCREENS ) {
		let opened = null;
		try {
			opened = await open( draftUrl( link, true ), screen );
			if ( opened ) {
				measured.push( ...measure( opened.page, screen ) );
				captures.push( ...slices( await draw( opened.page, screen ), screen ) );
			}
		} catch ( error ) {
			// The critique is then made from the texts and the measures alone.
		}
		opened?.frame.remove();
	}
	cache.clear();
	return { captures, measured: measured.slice( 0, 20 ) };
};
