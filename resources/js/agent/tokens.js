/**
 * Design tokens: colors read from the active theme, sizes from the style the
 * owner picked. Every text color is checked for contrast on its background.
 */
import { contrast, luminance, mix, parse, readable, saturation } from './color';

const data = () => window.digiBlocksAgent || {};

export const PRESETS = {
	modern: { radius: 12, buttonRadius: 8, weight: '700', h1: [ 60, 46, 38 ], h2: [ 40, 34, 28 ], h3: 20, body: [ 18, 17, 16 ], pad: [ 112, 88, 64 ], tracking: -0.5 },
	bold: { radius: 4, buttonRadius: 4, weight: '800', h1: [ 72, 54, 40 ], h2: [ 48, 38, 30 ], h3: 21, body: [ 18, 17, 16 ], pad: [ 128, 96, 72 ], tracking: -1 },
	soft: { radius: 24, buttonRadius: 999, weight: '600', h1: [ 56, 44, 36 ], h2: [ 38, 32, 28 ], h3: 20, body: [ 18, 17, 16 ], pad: [ 104, 80, 64 ], tracking: 0 },
};

/** A theme color, resolving var(--wp--preset--color--slug). */
const resolve = ( value, palette ) => {
	const match = String( value || '' ).match( /--wp--preset--color--([a-z0-9-]+)/i ) || String( value || '' ).match( /^var:preset\|color\|([a-z0-9-]+)$/i );
	if ( match ) {
		return ( palette.find( ( entry ) => entry.slug === match[ 1 ] ) || {} ).color || '';
	}
	return parse( value ) ? value : '';
};

/** The brand color the theme suggests. */
export const themeBrand = () => {
	const palette = ( data().theme?.palette || [] ).filter( ( entry ) => parse( entry.color ) );
	const named = palette.find( ( entry ) => /primary|accent|brand|secondary/i.test( entry.slug ) && saturation( entry.color ) > 0.25 );
	if ( named ) {
		return named.color;
	}
	const colorful = [ ...palette ].sort( ( a, b ) => saturation( b.color ) - saturation( a.color ) )[ 0 ];
	return colorful && saturation( colorful.color ) > 0.25 ? colorful.color : '#2563eb';
};

/** Palette of the theme, for the color choice. */
export const themePalette = () => ( data().theme?.palette || [] ).filter( ( entry ) => parse( entry.color ) );

/**
 * Builds the tokens.
 *
 * @param {Object} options          Choices.
 * @param {string} options.brand    Brand color.
 * @param {string} options.preset   modern, bold or soft.
 */
export const makeTokens = ( { brand, preset } = {} ) => {
	const palette = themePalette();
	const theme = data().theme || {};
	const base = resolve( theme.background, palette ) || '#ffffff';
	const isLightBase = luminance( base ) > 0.4;
	const themeText = resolve( theme.text, palette );
	const ink = readable( base, [ themeText, isLightBase ? '#111827' : '#f9fafb' ], 7 );
	const body = readable( base, [ mix( ink, base, 0.78 ), ink ], 4.5 );
	const brandColor = parse( brand ) ? brand : themeBrand();
	const onBrand = readable( brandColor, [ '#ffffff', '#111827' ], 4.5 );
	const darkCandidates = palette.map( ( entry ) => entry.color ).filter( ( c ) => luminance( c ) < 0.03 );
	const dark = isLightBase ? darkCandidates[ 0 ] || ( luminance( ink ) < 0.03 ? ink : '#111827' ) : mix( '#ffffff', base, 0.06 );
	const accentOn = ( bg ) => ( contrast( brandColor, bg ) >= 3 ? brandColor : readable( bg, [ mix( brandColor, '#ffffff', 0.55 ), ink, '#ffffff' ], 3 ) );
	// Buttons always wear the main color, with a text color that reads on it.
	const buttonOn = () => ( { bg: brandColor, color: onBrand, hover: mix( brandColor, '#000000', 0.85 ) } );
	const muted = mix( brandColor, base, 0.07 );
	const tones = {
		light: { bg: base, heading: ink, text: body, accent: accentOn( base ), button: buttonOn( base ), card: muted, line: mix( ink, base, 0.12 ) },
		muted: { bg: muted, heading: ink, text: readable( muted, [ body, ink ], 4.5 ), accent: accentOn( muted ), button: buttonOn( muted ), card: base, line: mix( ink, muted, 0.12 ) },
		dark: { bg: dark, heading: '#ffffff', text: readable( dark, [ mix( '#ffffff', dark, 0.78 ), '#ffffff' ], 4.5 ), accent: accentOn( dark ), button: buttonOn( dark ), card: mix( '#ffffff', dark, 0.07 ), line: mix( '#ffffff', dark, 0.2 ) },
		brand: { bg: brandColor, heading: onBrand, text: onBrand, accent: onBrand, button: { bg: onBrand, color: readable( onBrand, [ brandColor, ink ], 4.5 ), hover: mix( onBrand, brandColor, 0.88 ) }, card: mix( onBrand, brandColor, 0.12 ), line: mix( onBrand, brandColor, 0.3 ) },
	};
	return { ...( PRESETS[ preset ] || PRESETS.modern ), preset: PRESETS[ preset ] ? preset : 'modern', brand: brandColor, base, ink, tones, width: data().contentWidth || 1200 };
};
