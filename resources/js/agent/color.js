/**
 * Small color helpers for the design tokens: parse, mix, contrast.
 */

/** #rgb, #rrggbb or rgb() to [r, g, b], or null. */
export const parse = ( color ) => {
	const value = String( color || '' ).trim();
	let match = value.match( /^#([0-9a-f]{3})$/i );
	if ( match ) {
		return match[ 1 ].split( '' ).map( ( c ) => parseInt( c + c, 16 ) );
	}
	match = value.match( /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i );
	if ( match ) {
		return [ 0, 2, 4 ].map( ( i ) => parseInt( match[ 1 ].slice( i, i + 2 ), 16 ) );
	}
	match = value.match( /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i );
	return match ? [ +match[ 1 ], +match[ 2 ], +match[ 3 ] ] : null;
};

export const hex = ( rgb ) => '#' + rgb.map( ( c ) => Math.round( Math.max( 0, Math.min( 255, c ) ) ).toString( 16 ).padStart( 2, '0' ) ).join( '' );

/** Mixes a into b: amount 1 gives a, 0 gives b. */
export const mix = ( a, b, amount ) => {
	const x = parse( a );
	const y = parse( b );
	if ( ! x || ! y ) {
		return a;
	}
	return hex( x.map( ( c, i ) => c * amount + y[ i ] * ( 1 - amount ) ) );
};

/** Relative luminance, WCAG 2. */
export const luminance = ( color ) => {
	const rgb = parse( color );
	if ( ! rgb ) {
		return 1;
	}
	const [ r, g, b ] = rgb.map( ( c ) => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : Math.pow( ( s + 0.055 ) / 1.055, 2.4 );
	} );
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = ( a, b ) => {
	const [ x, y ] = [ luminance( a ), luminance( b ) ].sort( ( m, n ) => n - m );
	return ( x + 0.05 ) / ( y + 0.05 );
};

/** The first candidate that reaches the ratio on the background, or the best one. */
export const readable = ( background, candidates, ratio = 4.5 ) => {
	const list = candidates.filter( parse );
	return list.find( ( c ) => contrast( c, background ) >= ratio ) || list.sort( ( a, b ) => contrast( b, background ) - contrast( a, background ) )[ 0 ];
};

/** Saturation, to find the brand color of a palette. */
export const saturation = ( color ) => {
	const rgb = parse( color );
	if ( ! rgb ) {
		return 0;
	}
	const max = Math.max( ...rgb );
	const min = Math.min( ...rgb );
	return max === 0 ? 0 : ( max - min ) / max;
};
