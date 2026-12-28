/**
 * Design tokens: colors read from the active theme, sizes from the style the
 * owner picked. Every text color is checked for contrast on its background.
 */
import { contrast, luminance, mix, parse, readable, saturation } from './color';
import { makeLook } from './look';

const data = () => window.digiBlocksAgent || {};

// Sizes are [desktop, tablet, phone] in px, tracking is in em.
export const PRESETS = {
	modern: { leading: 0.95, radius: 28, buttonRadius: 999, weight: '800', weight2: '700', h1: [ 88, 60, 42 ], h2: [ 80, 54, 38 ], h3: [ 32, 26, 23 ], body: [ 18, 17, 16 ], pad: [ 128, 96, 72 ], tracking: -0.045 },
	bold: { leading: 1, radius: 0, buttonRadius: 0, weight: '800', weight2: '800', h1: [ 92, 64, 44 ], h2: [ 56, 42, 32 ], h3: [ 26, 23, 21 ], body: [ 18, 17, 16 ], pad: [ 136, 96, 72 ], tracking: -0.03 },
	soft: { leading: 1.1, radius: 28, buttonRadius: 999, weight: '500', weight2: '500', h1: [ 68, 52, 38 ], h2: [ 44, 36, 28 ], h3: [ 24, 22, 21 ], body: [ 18, 17, 16 ], pad: [ 112, 84, 64 ], tracking: -0.015 },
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
 * @param {Object} options.look     Look written by the art direction, for the scenes. The saved one by default.
 */
export const makeTokens = ( { brand, preset, look = data().look } = {} ) => {
	const palette = themePalette();
	const theme = data().theme || {};
	const base = resolve( theme.background, palette ) || '#ffffff';
	const isLightBase = luminance( base ) > 0.4;
	const themeText = resolve( theme.text, palette );
	const ink = readable( base, [ themeText, isLightBase ? '#111827' : '#f9fafb' ], 7 );
	const body = readable( base, [ mix( ink, base, 0.84 ), ink ], 4.5 );
	const brandColor = parse( brand ) ? brand : themeBrand();
	const onBrand = readable( brandColor, [ '#ffffff', '#111827' ], 4.5 );
	// Dark surfaces take the ink of the site when it is nearly black, otherwise a deep shade of the main color.
	const deep = [ 0.34, 0.26, 0.18 ].map( ( share ) => mix( brandColor, '#000000', share ) ).find( ( shade ) => contrast( shade, '#ffffff' ) >= 10 ) || '#111827';
	const dark = isLightBase ? ( luminance( ink ) < 0.02 ? ink : deep ) : mix( '#ffffff', base, 0.06 );
	const accentOn = ( bg ) => ( contrast( brandColor, bg ) >= 3 ? brandColor : readable( bg, [ mix( brandColor, '#ffffff', 0.55 ), ink, '#ffffff' ], 3 ) );
	// Buttons always wear the main color, with a text color that reads on it.
	const buttonOn = () => ( { bg: brandColor, color: onBrand, hover: mix( brandColor, '#000000', 0.82 ) } );
	const onDark = '#ffffff';
	const surface = mix( ink, base, 0.055 );
	const paper = { bg: base, heading: ink, text: readable( base, [ mix( ink, base, 0.64 ), body, ink ], 4.5 ), accent: accentOn( base ), button: buttonOn( base ), card: surface, line: mix( ink, base, 0.14 ) };
	const tones = {
		light: paper,
		// One ground for the whole page: a muted section is the same paper.
		muted: paper,
		dark: { bg: dark, heading: onDark, text: readable( dark, [ mix( onDark, dark, 0.76 ), onDark ], 4.5 ), accent: accentOn( dark ), button: buttonOn( dark ), card: mix( '#ffffff', dark, 0.07 ), line: mix( '#ffffff', dark, 0.2 ) },
		brand: { bg: brandColor, heading: onBrand, text: readable( brandColor, [ mix( onBrand, brandColor, 0.8 ), onBrand ], 4.5 ), accent: onBrand, button: { bg: onBrand, color: readable( onBrand, [ brandColor, ink ], 4.5 ), hover: mix( onBrand, brandColor, 0.88 ) }, card: mix( onBrand, brandColor, 0.12 ), line: mix( onBrand, brandColor, 0.3 ) },
	};
	return { ...( PRESETS[ preset ] || PRESETS.modern ), preset: PRESETS[ preset ] ? preset : 'modern', brand: brandColor, base, ink, tones, width: data().contentWidth || 1200, look: makeLook( look, { brand: brandColor, preset, base, ink } ) };
};
