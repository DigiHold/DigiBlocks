/**
 * The look of a site: what the art direction decided (palette, fonts, scale,
 * corners, pace) turned into the values the scenes are built with. Every text
 * color is checked for contrast on its ground, whatever the AI chose.
 */
import fonts from '../../../includes/agent/fonts.json';
import { contrast, luminance, mix, parse, readable } from './color';

export { fonts };

const pick = ( value, list ) => ( list.includes( value ) ? value : list[ 0 ] );

/** What the three styles of the Agent screen give when no art direction was written. */
const STYLES = {
	modern: { display: 'Schibsted Grotesk', displayWeight: 800, body: 'Schibsted Grotesk', tracking: 'tight', scale: 'monumental', corners: 'round', buttons: 'pill', density: 'airy' },
	bold: { display: 'Anton', displayWeight: 400, displayCase: 'uppercase', body: 'Hanken Grotesk', tracking: 'normal', scale: 'monumental', corners: 'sharp', buttons: 'square', density: 'dense' },
	soft: { display: 'Marcellus', displayWeight: 400, body: 'Albert Sans', tracking: 'normal', scale: 'large', corners: 'round', buttons: 'pill', density: 'airy' },
};

const nearest = ( weights, wanted ) => weights.reduce( ( best, weight ) => ( Math.abs( weight - wanted ) < Math.abs( best - wanted ) ? weight : best ), weights[ 0 ] );

const family = ( name, fallback ) => {
	const found = fonts[ name ] ? name : fallback;
	return { name: found, ...fonts[ found ] };
};

/** The words, lines and button of one ground. */
const tone = ( bg, ink, light, accent ) => {
	const dark = luminance( bg ) < 0.35;
	const heading = readable( bg, dark ? [ light, '#ffffff' ] : [ ink, '#111111' ], 7 );
	const accentHere = contrast( accent, bg ) >= 3 ? accent : heading;
	// The button wears the accent unless it would melt into its ground.
	const fill = contrast( accent, bg ) >= 2.4 ? accent : heading;
	const label = readable( fill, [ light, ink, '#ffffff', '#111111' ], 4.5 );
	return {
		bg,
		heading,
		text: readable( bg, [ mix( heading, bg, 0.74 ), mix( heading, bg, 0.86 ), heading ], 5 ),
		accent: accentHere,
		line: mix( heading, bg, 0.2 ),
		card: mix( heading, bg, 0.07 ),
		button: { bg: fill, color: label, hover: heading, hoverColor: readable( heading, [ bg, '#ffffff', '#111111' ], 4.5 ) },
	};
};

/**
 * Values the scenes use.
 *
 * @param {Object} look    Look written by the art direction, or nothing.
 * @param {Object} options brand, preset, base and ink of the theme, used where the look says nothing.
 */
export const makeLook = ( look, { brand, preset = 'modern', base = '#ffffff', ink = '#111111' } = {} ) => {
	const own = look && 'object' === typeof look ? look : {};
	const style = { ...( STYLES[ preset ] || STYLES.modern ), ...Object.fromEntries( Object.entries( own ).filter( ( [ , value ] ) => value ) ) };
	const colors = own.palette || {};
	const color = ( name, fallback ) => ( parse( colors[ name ] ) ? colors[ name ] : fallback );

	const ground = color( 'ground', base );
	const inkColor = readable( ground, [ color( 'ink', ink ), luminance( ground ) > 0.35 ? '#111111' : '#f7f7f5' ], 7 );
	const accent = color( 'accent', brand );
	const tint = color( 'tint', mix( inkColor, ground, 0.07 ) );
	const deepest = luminance( inkColor ) < luminance( ground ) ? inkColor : mix( '#ffffff', ground, 0.08 );
	const deep = luminance( color( 'deep', deepest ) ) < 0.16 ? color( 'deep', deepest ) : deepest;
	const light = luminance( ground ) > 0.5 ? mix( ground, '#ffffff', 0.5 ) : '#ffffff';

	const tones = {
		paper: tone( ground, inkColor, light, accent ),
		tint: tone( tint, inkColor, light, accent ),
		ink: tone( deep, inkColor, light, accent ),
		accent: tone( accent, luminance( inkColor ) < 0.2 ? inkColor : '#111111', light, accent ),
	};
	// On a dark site a bright accent lights every button, the ones on photographs and in the header too.
	const lit = luminance( ground ) < 0.2 && contrast( accent, '#08090c' ) >= 3.5;
	// Words set on a photograph, above its veil.
	const onPhoto = { bg: 'transparent', heading: '#ffffff', text: '#ffffff', accent: '#ffffff', line: 'rgba(255,255,255,0.4)', card: 'rgba(255,255,255,0.12)', button: lit ? { ...tones.paper.button, hover: '#ffffff', hoverColor: '#111111' } : { bg: '#ffffff', color: '#111111', hover: accent, hoverColor: readable( accent, [ '#ffffff', '#111111' ], 4.5 ) } };

	const display = family( style.display, 'Schibsted Grotesk' );
	const body = family( style.body, 'Hanken Grotesk' );
	const upper = 'uppercase' === style.displayCase;
	// The thin strokes of a serif touch each other long before the ones of a sans.
	const tracking = ( 'serif' === display.kind ? { tight: -0.02, normal: -0.008, wide: 0.01 } : { tight: -0.045, normal: -0.015, wide: 0.02 } )[ pick( style.tracking, [ 'tight', 'normal', 'wide' ] ) ];
	const width = ( upper ? display.upper : display.lower ) + tracking;
	return {
		lit,
		tones: { ...tones, photo: onPhoto },
		display: { name: display.name, weight: nearest( display.weights, Number( style.displayWeight ) || display.weight ), upper, tracking, width, serif: 'serif' === display.kind },
		body: { name: body.name, weights: body.weights, serif: 'serif' === body.kind },
		scale: pick( style.scale, [ 'large', 'quiet', 'monumental' ] ),
		corners: pick( style.corners, [ 'sharp', 'soft', 'round' ] ),
		buttons: pick( style.buttons, [ 'square', 'soft', 'pill' ] ),
		pad: 'dense' === style.density ? [ 112, 84, 64 ] : [ 160, 112, 80 ],
		motion: pick( style.motion, [ 'calm', 'lively' ] ),
		passage: pick( style.passage, [ 'cover', 'recede', 'uncover', 'melt', 'frame', 'lift', 'slide', 'lean', 'focus', 'slats', 'plain' ] ),
		reveal: pick( style.reveal, [ 'rise', 'side', 'dissolve', 'iris' ] ),
		// Words of the contact form in the language of the site.
		words: own.words || {},
	};
};

const round = ( value ) => Math.round( value * 100 ) / 100;

/** A size that follows the width of the screen between two limits. */
const fluid = ( min, vw, max ) => `clamp(${ Math.round( min ) }px, ${ round( vw ) }vw, ${ Math.round( max ) }px)`;

const FACTOR = { quiet: 0.78, large: 1, monumental: 1.24 };

/** Letters a word is worth: M and W take the room of nearly two. */
export const broad = ( word ) => word.length + ( word.match( /[mw]/gi ) || [] ).length * 0.7;

/**
 * Size of a headline that has to fill a width: the longest word always fits, and the sentence holds in a few lines.
 *
 * @param {string} text  Words.
 * @param {Object} look  Values of makeLook().
 * @param {Object} box   share of the screen width it can take on desktop, tablet and phone for the one on these screens, lines on desktop and on a phone, cap in vw.
 * @return {Object} Font size for the three screens.
 */
export const fit = ( text, look, { share = 88, tablet = Math.max( share, 88 ), phone = 88, lines = 2, phoneLines = 4, cap = 12, phoneCap = 21 } = {} ) => {
	const words = String( text || '' ).trim().replace( / ([!?:;»])/g, '\u00a0$1' ).split( ' ' );
	/** Lines the words take when each one holds this many letters. */
	const count = ( letters ) =>
		words.reduce( ( [ total, line ], word ) => ( line && line + 1 + word.length > letters ? [ total + 1, word.length ] : [ total, line + ( line ? 1 : 0 ) + word.length ] ), [ 1, 0 ] )[ 0 ];
	const longest = Math.max( ...words.map( broad ), 4 );
	const at = ( room, most, wanted ) => {
		let value = most;
		while ( value > 3 && ( longest > room / ( value * look.display.width * 1.18 ) || count( room / ( value * look.display.width * 1.06 ) ) > wanted ) ) {
			value *= 0.97;
		}
		return round( value );
	};
	const most = cap * FACTOR[ look.scale ];
	const desktop = at( share, most, lines );
	return {
		desktop: { value: fluid( 40, desktop, desktop * 17.2 ), unit: null },
		tablet: { value: at( tablet, most * 1.25, lines + 1 ), unit: 'vw' },
		mobile: { value: at( phone, phoneCap, phoneLines ), unit: 'vw' },
	};
};

/** Sizes of the other kinds of text. Narrow faces are set larger so they weigh the same on the page. */
const sizeOf = ( role, look ) => {
	const narrow = Math.min( 1.5, Math.max( 0.8, Math.pow( 0.49 / look.display.width, 0.7 ) ) );
	const f = FACTOR[ look.scale ] * narrow;
	return {
		display: fluid( 38 * Math.min( f, 1.25 ), 5.8 * f, 104 * f ),
		statement: fluid( 30 * Math.min( f, 1.2 ), 4.7 * Math.min( f, 1.3 ), 86 * Math.min( f, 1.3 ) ),
		name: fluid( 30 * Math.min( f, 1.25 ), 4.3 * f, 78 * f ),
		figure: fluid( 72 * Math.min( f, 1.1 ), 11 * f, 200 * f ),
		title: fluid( 23 * Math.min( narrow, 1.25 ), 2 * narrow, 36 * narrow ),
		lead: 'clamp(18px, 1.42vw, 25px)',
		body: 'clamp(16px, 1.18vw, 20px)',
		small: 'clamp(14px, 0.98vw, 16px)',
	}[ role ];
};

const LEADING = { giant: 0.94, display: 1, name: 1, statement: 1.1, figure: 0.86, title: 1.14, lead: 1.5, body: 1.58, small: 1.45 };

/**
 * Typography attribute of a block.
 *
 * @param {string} role giant, display, statement, name, figure, title, lead, body or small.
 * @param {Object} look Values of makeLook().
 * @param {Object} size Font size for the three screens, to replace the one of the role.
 */
export const type = ( role, look, size = null ) => {
	const isDisplay = ! [ 'lead', 'body', 'small' ].includes( role );
	const none = { value: '', unit: null };
	const big = [ 'giant', 'display', 'figure', 'name' ].includes( role );
	const tracking = ! isDisplay ? 0 : look.display.tracking * ( big ? 1 : 0.6 );
	const leading = LEADING[ role ] + ( isDisplay && look.display.serif && big ? 0.06 : 0 ) + ( isDisplay && look.display.upper && role !== 'title' ? -0.02 : 0 );
	return {
		fontFamily: isDisplay ? look.display.name : look.body.name,
		fontSize: size || { desktop: { value: sizeOf( role, look ), unit: null }, tablet: none, mobile: none },
		fontWeight: String( isDisplay ? look.display.weight : 400 ),
		textTransform: isDisplay && look.display.upper ? 'uppercase' : 'none',
		lineHeight: { desktop: { value: round( leading ), unit: 'em' }, tablet: { value: '', unit: 'em' }, mobile: { value: '', unit: 'em' } },
		letterSpacing: { desktop: { value: round( tracking * 1000 ) / 1000, unit: 'em' }, tablet: { value: '', unit: 'em' }, mobile: { value: '', unit: 'em' } },
	};
};
