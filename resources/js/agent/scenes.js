/**
 * Scenes: the compositions of the art direction. A scene is one top level
 * container. Its colors, type and photos are ordinary block attributes, its
 * layout comes from the classes of resources/css/scenes.css, and the classes
 * that start with dgm ask resources/js/scenes.js for motion on the site.
 */
import { luminance } from './color';
import { broad, fit, type } from './look';
import { block, dims, esc, font, rv, size } from './make';
import { catalog, safeLink } from './validate';

const { __ } = window.wp.i18n;

/** Scenes that keep their own ground from edge to edge: the scene before them keeps the space under it. */
const BLEED = [ 'cinema', 'triptych', 'orbit', 'reel', 'split', 'panorama', 'pair', 'chapters', 'index', 'finale', 'stack', 'closing' ];

export const isBleed = ( name ) => BLEED.includes( name );

const plain = ( value ) => String( value ?? '' ).replace( /[<>]/g, '' );
const NONE = dims( 0, 0, 0 );

const href = ( value, ctx ) => {
	const url = safeLink( value );
	return /^\/[^#]/.test( url ) && ! ctx.pretty ? '#' : url;
};

/** Keeps a figure with its unit, a mark with its word, and in a sentence the last two words together. */
const tidy = ( text, isHeadline = false ) =>
	esc( text )
		.trim()
		.replace( /(\d) (?=(?:[a-zµ°%€$£]{1,4}|minutes?|heures?|hours?)\b)/gi, '$1\u00a0' )
		.replace( / ([!?:;»])/g, '\u00a0$1' )
		.replace( /\s+(\S{1,12})$/, ( match, last, at ) => ( ! isHeadline && at > 24 ? `\u00a0${ last }` : match ) );

/** Words cut in a number of lines, as even as they allow. */
const even = ( words, count ) => {
	if ( count < 2 ) {
		return [ words.join( ' ' ) ];
	}
	let best = null;
	for ( let i = 1; i <= words.length - count + 1; i++ ) {
		const lines = [ words.slice( 0, i ).join( ' ' ), ...even( words.slice( i ), count - 1 ) ];
		const long = Math.max( ...lines.map( broad ) );
		best = ! best || long < best.long ? { lines, long } : best;
	}
	return best.lines;
};

/** Size of words set one under the other: the longest one holds in the width, all of them in the height. */
const column = ( words, L, share, tall ) => {
	const longest = Math.max( ...words.map( broad ), 3 );
	const vw = ( room, most ) => Math.round( Math.min( most, room / ( longest * L.display.width * 1.1 ) ) * 100 ) / 100;
	return { desktop: { value: `min(${ vw( share, 20 ) }vw, ${ Math.round( tall / ( words.length * 1.1 ) ) }svh)`, unit: null }, tablet: { value: vw( 74, 20 ), unit: 'vw' }, mobile: { value: vw( 84, 23 ), unit: 'vw' } };
};

/** Two lines of about the same length. */
const halves = ( text ) => {
	const words = String( text ).trim().split( /\s+/ );
	let best = 1;
	const gap = ( at ) => Math.abs( words.slice( 0, at ).join( ' ' ).length - words.slice( at ).join( ' ' ).length );
	for ( let i = 2; i < words.length; i++ ) {
		best = gap( i ) < gap( best ) ? i : best;
	}
	return words.length < 2 ? [ words.join( ' ' ) ] : [ words.slice( 0, best ).join( ' ' ), words.slice( best ).join( ' ' ) ];
};

const cell = ( inner, classes, extra = {} ) => block( 'digiblocks/column', { customClasses: classes, width: size( 100, 100, 100, '%' ), padding: NONE, ...extra }, [ inner ].flat( Infinity ).filter( Boolean ) );

/** Capitals that carry an accent need the room above them that the other capitals leave empty. */
const ACCENT = /[àâäáãåéèêëîïíôöóõùûüúñç]/i;

const leading = ( text, typography, L ) => {
	const { desktop } = typography.lineHeight;
	return L.display.upper && ACCENT.test( text ) && desktop.value < 1.14 ? { ...typography, lineHeight: { ...typography.lineHeight, desktop: { ...desktop, value: 1.14 } } } : typography;
};

const title = ( text, role, t, L, { level = 2, classes = '', align = 'left', html, sizes = null, color } = {} ) =>
	text || html
		? block( 'digiblocks/heading', {
				content: html || tidy( text, true ),
				headingTag: `h${ level }`,
				textColor: color || t.heading,
				align: rv( align ),
				typography: leading( text, type( role, L, sizes ), L ),
				margin: NONE,
				customClasses: classes,
		  } )
		: null;

const say = ( text, role, t, L, { classes = '', align = 'left', color } = {} ) =>
	text
		? block( 'digiblocks/text', {
				content: tidy( text ).replace( /\n/g, '<br>' ),
				textColor: color || t.text,
				align: rv( align ),
				typography: type( role, L ),
				margin: NONE,
				padding: NONE,
				customClasses: classes,
		  } )
		: null;

const paragraphs = ( text, role, t, L, options ) =>
	String( text || '' )
		.split( /\n\s*\n/ )
		.filter( ( one ) => one.trim() )
		.map( ( one ) => say( one, role, t, L, options ) );

/** The first button is filled, the second one is a quiet link with an arrow. */
const actions = ( list, t, L, ctx, { align = 'left', quiet = false } = {} ) => {
	if ( ! list?.length ) {
		return null;
	}
	const corner = { square: 0, soft: 10, pill: 999 }[ L.buttons ];
	return block(
		'digiblocks/buttons',
		{ customClasses: 'dgs-actions', horizontalAlign: rv( { left: 'flex-start', center: 'center', right: 'flex-end' }[ align ] ), verticalAlign: rv( 'center' ), buttonSpacing: rv( 28, 24, 20 ), margin: NONE },
		list.map( ( one, i ) => {
			const filled = ! quiet && 0 === i;
			return block( 'digiblocks/button', {
				text: esc( one.label ),
				url: href( one.link, ctx ),
				customClasses: filled ? 'dgs-button dgm-magnet' : 'dgs-link',
				textColor: filled ? t.button.color : t.heading,
				textHoverColor: filled ? t.button.hoverColor : t.accent,
				backgroundColor: filled ? t.button.bg : 'transparent',
				backgroundHoverColor: filled ? t.button.hover : 'transparent',
				borderStyle: 'none',
				borderRadius: filled ? dims( corner, corner, corner ) : NONE,
				padding: filled ? dims( [ 21, 34, 21, 34 ], [ 19, 30, 19, 30 ], [ 18, 28, 18, 28 ] ) : dims( [ 6, 0, 6, 0 ], [ 6, 0, 6, 0 ], [ 6, 0, 6, 0 ] ),
				buttonTypography: { ...font( { sizes: [ 17, 16, 16 ], weight: '500', lineHeight: 1 } ), fontFamily: L.body.name },
			} );
		} )
	);
};

/** A photograph that fills the frame its cell gives it. */
const photo = ( media, classes = '', extra = {} ) =>
	media?.url
		? block( 'digiblocks/image', {
				imageId: media.id,
				imageUrl: media.url,
				altText: plain( media.alt ),
				sizeSlug: 'full',
				objectFit: 'cover',
				customClasses: `dgs-photo ${ classes }`.trim(),
				...extra,
		  } )
		: null;

const scene = ( { shape, ...s }, t, L, classes, columns, { pad = L.pad, below = null } = {} ) =>
	block(
		'digiblocks/container',
		{
			layout: '1-col',
			customClasses: [ 'dgs', `dgs-${ shape || s.type }`, `dgs-is-${ L.corners }`, `dgs-buttons-${ L.buttons }`, `dgs-by-${ L.reveal }`, `dgs-pass-${ L.passage }`, 'lively' === L.motion ? 'dgs-lively' : '', classes ].filter( Boolean ).join( ' ' ),
			backgroundColor: t.bg,
			padding: dims( [ pad[ 0 ], 0, ( below || pad )[ 0 ], 0 ], [ pad[ 1 ], 0, ( below || pad )[ 1 ], 0 ], [ pad[ 2 ], 0, ( below || pad )[ 2 ], 0 ] ),
			margin: NONE,
			contentWidth: size( 100, '', '', '%' ),
			contentMaxWidth: size( 100, '', '', '%' ),
			columnGap: size( 0, 0, 0 ),
			rowGap: size( 0, 0, 0 ),
			verticalAlign: rv( 'flex-start' ),
			metadata: { name: catalog.sections[ s.type ].label, digiblocksAgent: { version: 1, section: s } },
		},
		columns.flat( Infinity ).filter( Boolean )
	);

const FLAT = [ 0, 0, 0 ];

/** Heading of a scene, with its sentence beside it. */
const head = ( s, t, L, role = 'display' ) =>
	s.heading ? [ cell( title( s.heading, role, t, L, { classes: 'dgm-lines' } ), 'dgs-head' ), s.text ? cell( say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), 'dgs-intro' ) : null ] : [];

/** One word per value of a compared list: "Name: value". */
const pair = ( line ) => {
	const found = String( line ).match( /^([^:]{1,40}):\s*(.+)$/ );
	return found ? [ found[ 1 ], found[ 2 ] ] : [ '', line ];
};

const withPhoto = ( s ) => ( s.items || [] ).filter( ( item ) => item.media?.url );

const longestTitle = ( items ) => items.reduce( ( longest, item ) => ( String( item.title || '' ).length > longest.length ? String( item.title ) : longest ), '' );

/** The same content in another composition, when a photograph this scene needs is missing. */
const as = ( shape, s, t, L, ctx ) => SCENES[ shape ]( { ...s, shape }, t, L, ctx );

const SCENES = {
	poster: ( s, t, L, ctx ) => {
		if ( ! s.media?.cutout ) {
			return as( 'stage', s, t, L, ctx );
		}
		const lines = halves( s.heading );
		const longest = Math.max( ...lines.map( ( line ) => line.length ), 6 );
		const vw = ( room, most ) => Math.round( Math.min( most, room / ( longest * L.display.width * 1.05 ) ) * 100 ) / 100;
		const sizes = { desktop: { value: vw( 94, 17 ), unit: 'vw' }, tablet: { value: vw( 93, 19 ), unit: 'vw' }, mobile: { value: vw( 91, 24 ), unit: 'vw' } };
		return scene( s, t, L, 'dgs-opener', [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, align: 'center', html: lines.map( ( line ) => tidy( line, true ) ).join( '<br>' ), sizes, classes: 'dgm-lines' } ), 'dgs-head' ),
			cell( photo( s.media, 'dgm-land', { objectFit: 'contain' } ), 'dgs-object' ),
			cell( [ say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), say( s.note, 'small', t, L ) ], 'dgs-words' ),
			cell( actions( s.buttons, t, L, ctx, { align: 'right' } ), 'dgs-do' ),
		], { pad: [ 24, 20, 16 ], below: [ 72, 56, 48 ] } );
	},

	cinema: ( s, t, L, ctx ) => {
		if ( ! s.media ) {
			return as( 'title', s, t, L, ctx );
		}
		const p = L.tones.photo;
		const layout = s.layout || 'low';
		const words = String( s.heading ).trim().split( /\s+/ );
		const parts = halves( s.heading );
		const head = {
			low: { sizes: fit( s.heading, L, { share: 88, lines: 2, cap: 11.5 } ) },
			high: { sizes: fit( s.heading, L, { share: 92, lines: 2, cap: 12.5 } ) },
			middle: { align: 'center', sizes: fit( s.heading, L, { share: 82, lines: 3, cap: 10 } ) },
			tower: { sizes: column( words, L, 58, 78 ), html: words.map( ( word ) => tidy( word, true ) ).join( '<br>' ) },
			apart: { sizes: fit( parts.reduce( ( a, b ) => ( b.length > a.length ? b : a ) ), L, { share: 66, phone: 86, lines: 1, phoneLines: 2, cap: 11 } ), html: parts.map( ( part ) => `<span>${ tidy( part, true ) }</span>` ).join( ' ' ), classes: 'dgm-apart' },
			corner: { sizes: fit( s.heading, L, { share: 36, tablet: 60, lines: 4, cap: 5.4, phoneCap: 13, phoneLines: 3 } ) },
		}[ layout ];
		const align = 'middle' === layout ? 'center' : 'left';
		return scene( s, L.tones.ink, L, `dgs-opener dgs-screen dgs-lay-${ layout }`, [
			cell( photo( s.media, 'dgm-drift' ), 'dgs-back dgs-veil' ),
			cell( title( s.heading, 'giant', p, L, { level: ctx.level, classes: 'dgm-lines', ...head } ), 'dgs-head' ),
			cell( say( s.text, 'lead', p, L, { classes: 'dgm-lines', align } ), 'dgs-words' ),
			cell( actions( s.buttons, p, L, ctx, { align: [ 'low', 'high' ].includes( layout ) ? 'right' : align } ), 'dgs-do' ),
		], { pad: FLAT } );
	},

	letters: ( s, t, L, ctx ) => {
		if ( ! s.media ) {
			return as( 'title', s, t, L, ctx );
		}
		const lines = String( s.heading ).trim().length > 10 ? halves( s.heading ) : [ String( s.heading ).trim() ];
		const longest = Math.max( ...lines.map( broad ), 3 );
		const vw = ( room, most ) => Math.round( Math.min( most, room / ( longest * L.display.width * 1.08 ) ) * 100 ) / 100;
		const sizes = { desktop: { value: `min(${ vw( 93, 40 ) }vw, ${ Math.round( 62 / lines.length ) }svh)`, unit: null }, tablet: { value: vw( 86, 40 ), unit: 'vw' }, mobile: { value: vw( 81, 44 ), unit: 'vw' } };
		return scene( s, t, L, `dgs-opener dgs-cut-${ luminance( t.bg ) < 0.3 ? 'light' : 'dark' }`, [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, sizes, html: `<span class="dgs-cut" style="background-image:url(${ esc( s.media.url ) })">${ lines.map( ( line ) => tidy( line, true ) ).join( '<br>' ) }</span>`, classes: 'dgm-cut' } ), 'dgs-head' ),
			cell( say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), 'dgs-words' ),
			cell( actions( s.buttons, t, L, ctx, { align: 'right' } ), 'dgs-do' ),
			cell( photo( s.media ), 'dgs-wide dgm-grow' ),
		], { pad: [ 40, 32, 28 ] } );
	},

	triptych: ( s, t, L, ctx ) => {
		const photos = withPhoto( s );
		if ( photos.length < 3 ) {
			return as( 'title', s, t, L, ctx );
		}
		const p = L.tones.photo;
		return scene( s, L.tones.ink, L, 'dgs-opener dgs-screen dgm-triptych', [
			photos.map( ( item, i ) => cell( photo( item.media, 'dgm-drift' ), `dgs-back dgs-veil dgs-third dgs-third-${ i + 1 } dgm-open` ) ),
			cell( title( s.heading, 'giant', p, L, { level: ctx.level, align: 'center', sizes: fit( s.heading, L, { share: 94, lines: 1, phoneLines: 3, cap: 17 } ), classes: 'dgm-lines' } ), 'dgs-head' ),
			cell( say( s.text, 'lead', p, L, { classes: 'dgm-lines' } ), 'dgs-words' ),
			cell( actions( s.buttons, p, L, ctx, { align: 'right' } ), 'dgs-do' ),
		], { pad: FLAT } );
	},

	wall: ( s, t, L, ctx ) => {
		if ( ! s.media ) {
			return as( 'title', s, t, L, ctx );
		}
		// Fewer lines make wider words, more lines make taller ones: the wall keeps the largest.
		const words = String( s.heading ).trim().split( /\s+/ );
		const tall = L.display.upper && ACCENT.test( s.heading ) ? 1.14 : 0.96;
		const walls = [ 1, 2, 3, 4 ].filter( ( count ) => count <= words.length ).map( ( count ) => {
			const lines = even( words, count );
			// The photograph takes the place the shortest line leaves.
			const short = lines.reduce( ( best, line, i ) => ( broad( line ) < broad( lines[ best ] ) ? i : best ), 0 );
			const vw = 93 / ( Math.max( ...lines.map( ( line, i ) => broad( line ) + ( i === short ? 1.5 / L.display.width : 0 ) ) ) * L.display.width * 1.08 );
			const svh = 58 / ( count * tall );
			return { lines, short, vw, svh, size: Math.min( vw * 1.6, svh ) };
		} );
		const { lines, short, vw, svh } = walls.reduce( ( best, one ) => ( one.size > best.size ? one : best ) );
		const sizes = { ...fit( s.heading, L, { phoneCap: 24, phoneLines: 5 } ), desktop: { value: `min(${ vw.toFixed( 2 ) }vw, ${ svh.toFixed( 1 ) }svh)`, unit: null }, tablet: { value: Math.round( Math.min( vw, 26 ) * 100 ) / 100, unit: 'vw' } };
		const image = `<img class="wp-image-${ Number( s.media.id ) || 0 }" src="${ esc( s.media.url ) }" alt=""/>`;
		return scene( s, t, L, 'dgs-opener', [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, sizes, html: lines.map( ( line, i ) => `<span class="dgs-brick"><span>${ tidy( line, true ) }${ i < lines.length - 1 ? ' ' : '' }</span>${ i === short ? image : '' }</span>` ).join( '' ), classes: 'dgm-wall' } ), 'dgs-head' ),
			cell( say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), 'dgs-words' ),
			cell( actions( s.buttons, t, L, ctx, { align: 'right' } ), 'dgs-do' ),
		], { pad: [ 32, 28, 24 ], below: [ 56, 48, 40 ] } );
	},

	orbit: ( s, t, L, ctx ) => {
		const photos = withPhoto( s );
		if ( photos.length < 4 ) {
			return as( photos.length > 2 ? 'collage' : 'title', s, t, L, ctx );
		}
		return scene( s, t, L, 'dgs-opener dgm-orbit', [
			photos.map( ( item, i ) => cell( photo( item.media ), `dgs-moon dgs-moon-${ i + 1 } dgm-open` ) ),
			cell( [
				title( s.heading, 'giant', t, L, { level: ctx.level, align: 'center', sizes: fit( s.heading, L, { share: 58, tablet: 62, lines: 3, cap: 8.6 } ), classes: 'dgm-lines' } ),
				say( s.text, 'lead', t, L, { classes: 'dgm-lines', align: 'center' } ),
				actions( s.buttons, t, L, ctx, { align: 'center' } ),
			], 'dgs-core' ),
		], { pad: FLAT } );
	},

	reel: ( s, t, L, ctx ) => {
		const photos = withPhoto( s );
		if ( photos.length < 4 ) {
			return as( photos.length > 2 ? 'collage' : 'title', s, t, L, ctx );
		}
		return scene( s, t, L, 'dgs-opener', [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, sizes: fit( s.heading, L, { share: 92, lines: 2, cap: 9.6 } ), classes: 'dgm-lines' } ), 'dgs-head' ),
			cell( say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), 'dgs-words' ),
			cell( actions( s.buttons, t, L, ctx, { align: 'right' } ), 'dgs-do' ),
			cell( photos.map( ( item ) => photo( item.media ) ), 'dgs-run dgm-run' ),
		], { pad: [ 56, 44, 32 ], below: FLAT } );
	},

	stage: ( s, t, L, ctx ) =>
		scene( s, t, L, 'dgs-opener', [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, sizes: fit( s.heading, L, { share: 90, lines: 2, cap: 11 } ), classes: 'dgm-lines' } ), 'dgs-head' ),
			cell( say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), 'dgs-words' ),
			cell( actions( s.buttons, t, L, ctx, { align: 'right' } ), 'dgs-do' ),
			s.media ? cell( photo( s.media ), 'dgs-wide dgm-grow' ) : null,
		], { pad: [ 72, 56, 40 ] } ),

	split: ( s, t, L, ctx ) =>
		s.media
			? scene( s, t, L, `dgs-opener dgs-to-${ s.layout }`, [
					cell( title( s.heading, 'giant', t, L, { level: ctx.level, sizes: fit( s.heading, L, { share: 43, tablet: 41, lines: 4, cap: 7.4 } ), classes: 'dgm-lines' } ), 'dgs-head' ),
					cell( [ say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), actions( s.buttons, t, L, ctx ) ], 'dgs-words' ),
					cell( photo( s.media, 'dgm-drift' ), 'dgs-half dgm-open' ),
			  ], { pad: FLAT } )
			: as( 'title', s, t, L, ctx ),

	collage: ( s, t, L, ctx ) => {
		const photos = withPhoto( s );
		if ( photos.length < 3 ) {
			return as( 'title', s, t, L, ctx );
		}
		return scene( s, t, L, 'dgs-opener', [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, align: 'center', sizes: fit( s.heading, L, { share: 92, lines: 2, cap: 12.5 } ), classes: 'dgm-lines' } ), 'dgs-head' ),
			cell( photo( photos[ 0 ].media, 'dgm-drift' ), 'dgs-one dgm-open' ),
			cell( [ say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), actions( s.buttons, t, L, ctx ) ], 'dgs-words' ),
			cell( photo( photos[ 1 ].media, 'dgm-drift' ), 'dgs-two dgm-open' ),
			cell( photo( photos[ 2 ].media, 'dgm-drift' ), 'dgs-three dgm-open' ),
		], { pad: [ 56, 44, 32 ] } );
	},

	title: ( s, t, L, ctx ) =>
		scene( s, t, L, 'dgs-opener', [
			cell( title( s.heading, 'giant', t, L, { level: ctx.level, sizes: fit( s.heading, L, { share: 62, lines: 2, cap: 9 } ), classes: 'dgm-lines' } ), 'dgs-head' ),
			cell( [ say( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), actions( s.buttons, t, L, ctx ) ], 'dgs-words' ),
			s.media ? cell( photo( s.media, 'dgm-drift' ), 'dgs-strip dgm-open' ) : null,
		], { pad: [ 96, 72, 48 ] } ),

	manifesto: ( s, t, L ) => {
		// Up to two photographs stand between the words, as high as the letters.
		const photos = withPhoto( s ).slice( 0, 2 );
		const words = tidy( s.text, true ).split( ' ' );
		const places = photos.length > 1 ? [ 0.24, 0.68 ] : [ 0.4 ];
		photos.forEach( ( item, i ) => words.splice( Math.max( 1, Math.round( words.length * places[ i ] ) ), 0, `<img class="wp-image-${ Number( item.media.id ) || 0 }" src="${ esc( item.media.url ) }" alt=""/>` ) );
		return scene( s, t, L, '', [
			s.note ? cell( say( s.note, 'body', t, L, { color: t.heading } ), 'dgs-note' ) : null,
			cell( title( s.text, 'statement', t, L, { classes: 'dgm-lit', html: words.join( ' ' ) } ), 'dgs-words' ),
		] );
	},

	bento: ( s, t, L ) => {
		let figures = 0;
		const spans = { 4: 'a', 5: 'b', 6: 'c' }[ s.items.length ] || 'a';
		const tiles = s.items.map( ( item, i ) => {
			const kind = item.media ? 'photo' : item.value ? 'figure' : 'plain';
			const ground = 'photo' === kind ? L.tones.photo : 'figure' === kind ? ( figures++ ? L.tones.ink : L.tones.accent ) : { ...t, bg: t.card };
			const figure = item.value ? title( `${ item.value }`, 'figure', ground, L, { level: 3, html: `${ esc( plain( item.prefix ) ) }${ esc( item.value ) }${ item.suffix ? `<span style="font-size:0.3em;letter-spacing:0;text-transform:none;margin-left:0.14em">${ esc( plain( item.suffix ) ) }</span>` : '' }`, classes: 'dgs-big dgm-count' } ) : null;
			return cell( [ photo( item.media, 'dgm-drift' ), 'figure' === kind ? figure : null, cellWords( item, ground, L ) ], `dgs-tile dgs-kind-${ kind } dgs-tile-${ i + 1 } ${ 'photo' === kind ? 'dgs-veil dgm-open' : 'dgm-open' }`, 'photo' === kind ? {} : { backgroundColor: ground.bg } );
		} );
		return scene( s, t, L, `dgs-grid-${ spans }`, [ head( s, t, L ), tiles ] );
	},

	panorama: ( s, t, L ) => {
		const p = L.tones.photo;
		if ( ! s.media ) {
			return null;
		}
		if ( ! s.heading ) {
			return scene( s, t, L, '', [ cell( [ photo( s.media ), say( s.text, 'lead', p, L, { classes: 'dgm-lines' } ) ], `dgs-wide dgm-grow ${ s.text ? 'dgs-veil' : '' }` ) ], { pad: FLAT } );
		}
		// The sentence is cut in two, and the photograph opens between its halves.
		const lines = halves( s.heading );
		const longest = lines.reduce( ( a, b ) => ( b.length > a.length ? b : a ) );
		return scene( s, t, L, `dgs-full dgs-from-${ s.tone } dgm-window`, [
			cell( photo( s.media ), 'dgs-back dgs-veil' ),
			cell( title( s.heading, 'giant', p, L, { sizes: fit( longest, L, { share: 74, phone: 84, lines: 1, phoneLines: 2, cap: 10 } ), html: lines.map( ( line ) => `<span>${ tidy( line, true ) }</span>` ).join( ' ' ) } ), 'dgs-head' ),
			s.text ? cell( say( s.text, 'lead', p, L ), 'dgs-words' ) : null,
		], { pad: FLAT } );
	},

	pair: ( s, t, L, ctx ) => {
		const words = [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), cell( [ ...paragraphs( s.text, 'lead', t, L, { classes: 'dgm-lines' } ), actions( s.buttons, t, L, ctx, { quiet: true } ) ], 'dgs-told' ) ];
		if ( ! s.media ) {
			return scene( s, t, L, 'dgs-no-photo', [ cell( words[ 0 ], 'dgs-head' ), cell( words[ 1 ], 'dgs-words' ) ] );
		}
		// The large photograph touches three edges of the scene, the small one stands across its side.
		const detail = withPhoto( s )[ 0 ];
		return scene( s, t, L, `dgs-to-${ s.layout } ${ detail ? 'dgs-has-detail' : '' }`, [
			cell( photo( s.media, 'dgm-drift' ), 'dgs-large' ),
			cell( words[ 0 ], 'dgs-head' ),
			detail ? cell( photo( detail.media, 'dgm-drift' ), 'dgs-detail dgm-float' ) : null,
			cell( words[ 1 ], 'dgs-words' ),
		], { pad: FLAT } );
	},

	chapters: ( s, t, L, ctx ) => {
		const items = withPhoto( s );
		if ( items.length < 3 ) {
			return as( 'index', s, t, L, ctx );
		}
		const p = L.tones.photo;
		const align = 'centered' === s.layout ? 'center' : 'left';
		const sizes = fit( longestTitle( items ), L, { share: 'left' === align ? 56 : 80, phone: 84, lines: 2, phoneLines: 2, cap: 8 } );
		return scene( s, L.tones.ink, L, `dgs-full dgs-to-${ s.layout } dgs-n-${ items.length } dgm-chapters`, [
			items.map( ( item, i ) => [
				cell( photo( item.media ), `dgs-frame dgs-veil dgs-at-${ i + 1 }` ),
				cell( [ title( item.title, 'giant', p, L, { level: 3, sizes, align } ), say( item.text, 'lead', p, L, { align } ) ], `dgs-chapter dgs-at-${ i + 1 }` ),
			] ),
			s.heading ? cell( title( s.heading, 'title', p, L, { align } ), 'dgs-head' ) : null,
		], { pad: FLAT } );
	},

	stack: ( s, t, L, ctx ) => {
		const items = withPhoto( s );
		if ( items.length < 3 ) {
			return as( 'index', s, t, L, ctx );
		}
		const grounds = 'ink' === s.tone ? [ L.tones.tint, L.tones.ink ] : [ L.tones.ink, L.tones.tint ];
		return scene( s, t, L, 'dgm-stack', [
			head( s, t, L ),
			items.map( ( item, i ) => {
				const g = grounds[ i % 2 ];
				return cell(
					block( 'digiblocks/container', { isNested: true, layout: '2-col-equal', contentWidth: size( 100, '', '', '%' ), contentMaxWidth: size( 100, '', '', '%' ), padding: NONE, margin: NONE, columnGap: size( 0, 0, 0 ), rowGap: size( 0, 0, 0 ), customClasses: 'dgs-band-in' }, [
						cell( [ title( item.title, 'display', g, L, { level: 3 } ), item.role ? say( item.role, 'body', g, L, { color: g.heading } ) : null, say( item.text, 'lead', g, L ) ], 'dgs-band-words' ),
						cell( photo( item.media ), 'dgs-band-photo' ),
					] ),
					'dgs-band',
					{ backgroundColor: g.bg }
				);
			} ),
		], { pad: s.heading ? L.pad : FLAT, below: FLAT } );
	},

	rail: ( s, t, L, ctx ) => {
		const items = withPhoto( s );
		if ( items.length < 4 ) {
			return as( 'rows', s, t, L, ctx );
		}
		return scene( s, t, L, 'dgm-rail', [
			cell( [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'lead', t, L ) ], 'dgs-head' ),
			items.map( ( item, i ) => cell( [ photo( item.media ), title( item.title, 'title', t, L, { level: 3 } ), say( item.text, 'body', t, L ) ], `dgs-stop dgs-stop-${ ( i % 3 ) + 1 }` ) ),
		] );
	},

	index: ( s, t, L ) => {
		if ( withPhoto( s ).length < s.items.length ) {
			return scene( s, t, L, 'dgs-no-photo', [
				head( s, t, L, 'title' ),
				s.items.map( ( item ) => cell( [ title( item.title, 'name', t, L, { level: 3 } ), say( item.role, 'body', t, L, { color: t.heading, classes: 'dgs-role' } ), say( item.text, 'body', t, L ) ], 'dgs-line', { borderStyle: 'solid', borderColor: t.line, borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ) } ) ),
			] );
		}
		// The names stand on the photograph of the one being read, which fills the screen.
		const p = L.tones.photo;
		const sizes = fit( longestTitle( s.items ), L, { share: 62, phone: 60, lines: 1, phoneLines: 1, cap: 33 / Math.max( s.items.length, 4 ) } );
		return scene( s, L.tones.ink, L, `dgs-full dgs-to-${ s.layout } dgs-n-${ s.items.length } dgm-index`, [
			s.items.map( ( item ) => cell( photo( item.media ), 'dgs-frame dgs-veil' ) ),
			cell( title( s.heading, 'title', p, L, { align: s.layout } ), 'dgs-head' ),
			s.items.map( ( item ) => cell( [ title( item.title, 'giant', p, L, { level: 3, sizes, align: s.layout } ), cell( [ say( item.role, 'body', p, L, { color: p.heading } ), say( item.text, 'body', p, L ) ], 'dgs-told' ) ], 'dgs-line' ) ),
		], { pad: FLAT } );
	},

	rows: ( s, t, L, ctx ) => {
		const items = withPhoto( s );
		if ( items.length < 2 ) {
			return as( 'index', s, t, L, ctx );
		}
		return scene( s, t, L, '', [
			head( s, t, L ),
			items.map( ( item, i ) => [ cell( photo( item.media, 'dgm-drift' ), `dgs-shot dgs-shot-${ ( i % 4 ) + 1 } dgm-open` ), cell( [ title( item.title, 'name', t, L, { level: 3, classes: 'dgm-lines' } ), say( item.text, 'body', t, L, { classes: 'dgm-lines' } ) ], `dgs-say dgs-say-${ ( i % 4 ) + 1 }` ) ] ),
		] );
	},

	mosaic: ( s, t, L, ctx ) => {
		const items = withPhoto( s );
		if ( items.length < 5 ) {
			return as( 'rows', s, t, L, ctx );
		}
		return scene( s, t, L, `dgs-wall-${ items.length }`, [ head( s, t, L ), items.map( ( item, i ) => cell( [ photo( item.media, 'dgm-open' ), say( item.title, 'small', t, L, { color: t.heading } ) ], `dgs-piece dgs-piece-${ i + 1 }` ) ) ] );
	},

	steps: ( s, t, L ) =>
		scene( s, t, L, `dgs-n-${ s.items.length }`, [
			head( s, t, L ),
			s.items.map( ( item, i ) => cell( [ say( item.role, 'small', t, L, { color: t.accent } ), title( item.title, 'title', t, L, { level: 3 } ), say( item.text, 'body', t, L ) ], `dgs-step dgs-step-${ i + 1 } dgm-draw`, { borderStyle: 'solid', borderColor: t.heading, borderWidth: dims( [ 2, 0, 0, 0 ], [ 2, 0, 0, 0 ], [ 2, 0, 0, 0 ] ) } ) ),
		] ),

	letter: ( s, t, L ) => {
		const by = s.items?.[ 0 ];
		return scene( s, t, L, s.media ? '' : 'dgs-no-photo', [
			s.media ? cell( photo( s.media, 'dgm-drift' ), 'dgs-large dgm-open' ) : null,
			cell( [ ...paragraphs( s.text, s.text.length > 180 ? 'title' : 'statement', t, L, { classes: 'dgm-lines dgs-voice', color: t.heading } ), by?.title ? title( by.title, 'title', t, L, { level: 3 } ) : null, say( by?.role, 'body', t, L ) ], 'dgs-words' ),
		] );
	},

	marquee: ( s, t, L ) => {
		const words = s.items.map( ( item ) => plain( item.title ) );
		const vw = { desktop: { value: 'clamp(64px, 10vw, 190px)', unit: null }, tablet: { value: 13, unit: 'vw' }, mobile: { value: 18, unit: 'vw' } };
		return scene( s, t, L, '', [ cell( title( words.join( ' ' ), 'giant', t, L, { level: 2, sizes: vw, html: words.map( ( word ) => esc( word ) ).join( ' <span class="dgs-dot">/</span> ' ), classes: 'dgm-marquee' } ), 'dgs-line' ) ], { pad: [ 72, 56, 44 ] } );
	},

	pricelist: ( s, t, L ) => {
		const groups = [];
		s.items.forEach( ( item ) => {
			const name = item.role || '';
			const group = groups.find( ( one ) => one.name === name );
			if ( group ) {
				group.items.push( item );
			} else {
				groups.push( { name, items: [ item ] } );
			}
		} );
		const line = ( item ) =>
			cell( [ title( item.title, 'title', t, L, { level: 4 } ), item.price ? title( item.price, 'title', t, L, { level: 4, align: 'right' } ) : null, say( item.text, 'body', t, L ) ], 'dgs-line', { borderStyle: 'solid', borderColor: t.line, borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ) } );
		const list = groups.map( ( group ) =>
			cell(
				[
					group.name ? title( group.name, 'statement', t, L, { level: 3, color: t.accent } ) : null,
					block( 'digiblocks/container', { isNested: true, layout: '1-col', contentWidth: size( 100, '', '', '%' ), contentMaxWidth: size( 100, '', '', '%' ), padding: NONE, margin: NONE, columnGap: size( 0, 0, 0 ), rowGap: size( 0, 0, 0 ), customClasses: 'dgs-lines' }, group.items.map( line ) ),
				],
				'dgs-group'
			)
		);
		return scene( s, t, L, s.media ? `dgs-has-photo dgs-n-${ Math.min( groups.length, 7 ) }` : `dgs-groups-${ Math.min( groups.length, 3 ) }`, [ head( s, t, L ), s.media ? cell( photo( s.media ), 'dgs-large' ) : null, list ] );
	},

	figures: ( s, t, L ) =>
		scene( s, t, L, `dgs-n-${ s.items.length }`, [
			head( s, t, L ),
			s.items.map( ( item, i ) =>
				cell(
					[
						title( item.value, 'figure', t, L, { level: 3, html: `${ esc( plain( item.prefix ) ) }${ esc( item.value || '0' ) }${ item.suffix ? `<span style="font-size:0.3em;letter-spacing:0;text-transform:none;margin-left:0.14em">${ esc( plain( item.suffix ) ) }</span>` : '' }`, classes: 'dgs-big dgm-count' } ),
						say( item.title, 'body', t, L ),
					],
					`dgs-figure-cell dgs-figure-${ i + 1 }`,
					{ borderStyle: 'solid', borderColor: t.line, borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ) }
				)
			),
		] ),

	quote: ( s, t, L ) => {
		const one = s.items[ 0 ];
		return scene( s, t, L, s.media ? '' : 'dgs-no-photo', [ s.media ? cell( photo( s.media, 'dgm-drift' ), 'dgs-detail dgm-open' ) : null, cell( [ title( one.text, 'display', t, L, { classes: 'dgm-lines' } ), say( [ one.title, one.role ].filter( Boolean ).join( ', ' ), 'body', t, L ) ], 'dgs-words' ) ] );
	},

	voices: ( s, t, L ) => scene( s, t, L, `dgs-n-${ s.items.length }`, [ head( s, t, L ), s.items.map( ( item, i ) => cell( [ title( item.text, i ? 'title' : 'statement', t, L, { level: 3 } ), say( [ item.title, item.role ].filter( Boolean ).join( ', ' ), 'body', t, L ) ], `dgs-voice-${ i + 1 }`, { borderStyle: 'solid', borderColor: t.line, borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ) } ) ) ] ),

	compare: ( s, t, L, ctx ) => {
		const lists = s.items.map( ( item ) => ( item.features || [] ).map( pair ) );
		const names = lists[ 0 ]?.map( ( one ) => one[ 0 ] ) || [];
		if ( names.length < 2 || lists.some( ( list ) => list.length !== names.length ) ) {
			return as( 'plans', s, t, L, ctx );
		}
		const rule = { borderStyle: 'solid', borderColor: t.line, borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ) };
		return scene( s, t, L, `dgs-n-${ s.items.length }`, [
			head( s, t, L ),
			cell( [], 'dgs-corner' ),
			s.items.map( ( item ) => cell( [ title( item.title, 'statement', t, L, { level: 3 } ), say( item.text, 'body', t, L ), item.price ? title( item.price, 'title', t, L, { level: 4, color: t.accent } ) : null, item.buttonLabel ? actions( [ { label: item.buttonLabel, link: item.link } ], t, L, ctx, { quiet: true } ) : null ], 'dgs-model' ) ),
			names.map( ( name, r ) => [ cell( say( name, 'body', t, L ), 'dgs-name', rule ), lists.map( ( list ) => cell( say( list[ r ][ 1 ], 'body', t, L, { color: t.heading } ), 'dgs-value', rule ) ) ] ),
		] );
	},

	plans: ( s, t, L, ctx ) =>
		scene( s, t, L, `dgs-n-${ s.items.length }`, [
			head( s, t, L ),
			s.items.map( ( item ) => {
				const g = item.highlighted ? L.tones.ink : { ...t, bg: t.card };
				return cell(
					[
						title( item.title, 'title', g, L, { level: 3 } ),
						item.price ? title( item.price, 'name', g, L, { level: 4 } ) : null,
						say( item.period, 'small', g, L ),
						say( item.text, 'body', g, L ),
						...( item.features || [] ).map( ( feature ) => say( feature, 'body', g, L, { color: g.heading, classes: 'dgs-included' } ) ),
						item.buttonLabel ? actions( [ { label: item.buttonLabel, link: item.link } ], g, L, ctx, { quiet: ! item.highlighted } ) : null,
					],
					'dgs-plan',
					{ backgroundColor: g.bg }
				);
			} ),
		] ),

	questions: ( s, t, L ) =>
		scene( s, t, L, '', [
			cell( [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'body', t, L ) ], 'dgs-side' ),
			cell(
				block( 'digiblocks/faq', {
					items: s.items.map( ( item, i ) => ( { id: `faq-item-${ i + 1 }`, title: esc( item.title ), content: esc( item.text ), isOpen: 0 === i } ) ),
					titleColor: t.heading,
					titleActiveColor: t.heading,
					contentColor: t.text,
					backgroundColor: 'transparent',
					backgroundActiveColor: 'transparent',
					borderColor: t.line,
					iconColor: t.heading,
					iconActiveColor: t.accent,
					layout: 'classic',
					titleTypography: type( 'title', L ),
					contentTypography: type( 'body', L ),
				} ),
				'dgs-list'
			),
		] ),

	facts: ( s, t, L ) =>
		scene( s, t, L, '', [
			cell( [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'body', t, L ) ], 'dgs-side' ),
			s.items.map( ( item ) => cell( [ title( item.title, 'title', t, L, { level: 3 } ), say( item.text, 'body', t, L ) ], 'dgs-line', { borderStyle: 'solid', borderColor: t.line, borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ) } ) ),
		] ),

	visit: ( s, t, L, ctx ) => {
		const lines = [ s.address, s.phone, s.email ].filter( Boolean );
		return scene( s, t, L, s.media ? '' : 'dgs-no-photo', [
			s.media ? cell( photo( s.media, 'dgm-drift' ), 'dgs-large dgm-open' ) : null,
			cell( [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'body', t, L ), ...lines.map( ( line, i ) => say( line, i ? 'body' : 'lead', t, L, { color: t.heading } ) ), actions( s.buttons, t, L, ctx ) ], 'dgs-words' ),
			( s.items || [] ).length ? cell( s.items.map( ( item ) => say( [ item.title, item.text ].filter( Boolean ).join( ', ' ), 'body', t, L, { color: t.heading, classes: 'dgs-included' } ) ), 'dgs-hours' ) : null,
		] );
	},

	reach: ( s, t, L ) => {
		const details = [ s.email, s.phone, s.address ].filter( Boolean );
		const words = [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'lead', t, L ), ...details.map( ( line ) => say( line, 'lead', t, L, { color: t.heading, classes: 'dgs-included' } ) ) ];
		const corner = { sharp: 0, soft: 10, round: 16 }[ L.corners ];
		return scene( s, t, L, s.form ? '' : 'dgs-no-photo', [
			cell( words, 'dgs-side' ),
			s.form
				? cell(
						block( 'digiblocks/forms', {
							backgroundColor: 'transparent',
							padding: NONE,
							textColor: t.heading,
							labelColor: t.heading,
							inputBackgroundColor: 'transparent',
							inputBorderColor: t.line,
							inputFocusBorderColor: t.heading,
							inputBorderRadius: dims( corner, corner, corner ),
							buttonBackgroundColor: t.button.bg,
							buttonTextColor: t.button.color,
							buttonBackgroundHoverColor: t.button.hover,
							buttonTextHoverColor: t.button.hoverColor,
							buttonTypography: { ...font( { sizes: [ 17, 16, 16 ], weight: '500', lineHeight: 1.2 } ), fontFamily: L.body.name },
							borderStyle: 'none',
							fields: [
								{ id: 'name', type: 'text', label: plain( L.words.name ) || __( 'Name', 'digiblocks' ), placeholder: '', required: true, width: 100 },
								{ id: 'email', type: 'email', label: plain( L.words.email ) || __( 'Email', 'digiblocks' ), placeholder: '', required: true, width: 100 },
								{ id: 'message', type: 'textarea', label: plain( L.words.message ) || __( 'Message', 'digiblocks' ), placeholder: '', required: true, width: 100 },
							],
							submitButtonText: plain( L.words.send ) || __( 'Send', 'digiblocks' ),
							successMessage: plain( L.words.thanks ) || __( 'Thank you, your message is sent.', 'digiblocks' ),
							errorMessage: plain( L.words.failure ) || __( 'Your message could not be sent. Please try again.', 'digiblocks' ),
						} ),
						'dgs-list'
				  )
				: null,
		] );
	},

	history: ( s, t, L ) =>
		scene( s, t, L, '', [
			cell( [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'lead', t, L ) ], 'dgs-side' ),
			cell(
				block(
					'digiblocks/timeline',
					{ lineColor: t.line, lineWidth: size( 1 ), timelineAlignment: 'left', itemSpacing: rv( 44, 36, 30 ), margin: NONE },
					s.items.map( ( item ) =>
						block( 'digiblocks/timeline-item', {
							year: plain( item.role ),
							title: esc( item.title ),
							content: esc( item.text ),
							yearColor: t.accent,
							titleColor: t.heading,
							contentColor: t.text,
							backgroundColor: 'transparent',
							markerColor: t.accent,
							markerShadowColor: t.bg,
							markerSize: rv( 11, 11, 10 ),
							padding: NONE,
							yearTypography: type( 'small', L ),
							titleTypography: type( 'name', L ),
							contentTypography: type( 'body', L ),
						} )
					)
				),
				'dgs-list'
			),
		] ),

	journal: ( s, t, L ) =>
		scene( s, t, L, '', [
			...head( s, t, L ),
			cell(
				block( 'digiblocks/posts', {
					postsToShow: 3,
					columns: rv( 3, 2, 1 ),
					cardStyle: false,
					displayReadMoreButton: false,
					metaSettings: { displayAuthor: false, displayDate: true, displayCategories: false, displayComments: false },
					excerptLength: 22,
					imageSize: 'large',
					imageBorderRadius: dims( ...Array( 3 ).fill( { sharp: 0, soft: 10, round: 28 }[ L.corners ] || 0 ) ),
					imageMargin: rv( 22, 20, 18 ),
					itemSpacing: rv( 24, 20, 40 ),
					titleColor: t.heading,
					titleHoverColor: t.accent,
					excerptColor: t.text,
					metaColor: t.text,
					titleTypography: type( 'title', L ),
					contentTypography: type( 'body', L ),
					textTypography: type( 'small', L ),
					margin: NONE,
				} ),
				'dgs-posts'
			),
		] ),

	signup: ( s, t, L ) => {
		const words = [ title( s.heading, 'display', t, L, { classes: 'dgm-lines' } ), say( s.text, 'lead', t, L ) ];
		const field = block( 'digiblocks/newsletter', {
			showTitle: false,
			showDescription: false,
			emailPlaceholder: plain( L.words.email ) || __( 'Your email address', 'digiblocks' ),
			buttonText: esc( s.buttons?.[ 0 ]?.label || '' ) || __( 'Subscribe', 'digiblocks' ),
			successMessage: plain( L.words.subscribed ) || __( 'Thank you, you are on the list.', 'digiblocks' ),
			errorMessage: plain( L.words.failure ) || __( 'Your address could not be sent. Please try again.', 'digiblocks' ),
			inputTextColor: t.heading,
			inputBackgroundColor: 'transparent',
			inputBorderColor: t.line,
			inputPlaceholderColor: t.text,
			buttonTextColor: t.button.color,
			buttonBackgroundColor: t.button.bg,
			buttonTextHoverColor: t.button.hoverColor,
			buttonBackgroundHoverColor: t.button.hover,
			buttonBorderStyle: 'none',
			textTypography: { ...font( { sizes: [ 24, 21, 19 ], weight: '400', lineHeight: 1.3 } ), fontFamily: L.body.name },
			buttonTypography: { ...font( { sizes: [ 17, 16, 16 ], weight: '500', lineHeight: 1.2 } ), fontFamily: L.body.name },
		} );
		const form = [ field, say( s.note, 'small', t, L ) ];
		return s.media
			? scene( s, t, L, 'dgs-has-photo', [ cell( photo( s.media, 'dgm-drift' ), 'dgs-large dgm-open' ), cell( [ ...words, ...form ], 'dgs-words' ) ] )
			: scene( s, t, L, '', [ cell( words, 'dgs-side' ), cell( form, 'dgs-join' ) ] );
	},

	closing: ( s, t, L, ctx ) => {
		const panel = 'paper' === s.tone || 'tint' === s.tone ? L.tones.ink : t;
		return scene( s, L.tones.paper, L, s.media ? 'dgs-has-photo' : '', [
			cell( [ title( s.heading, 'giant', panel, L, { sizes: fit( s.heading, L, { share: s.media ? 46 : 80, lines: s.media ? 4 : 2, cap: s.media ? 6.6 : 8.6 } ), classes: 'dgm-lines' } ), say( s.text, 'lead', panel, L ), actions( s.buttons, panel, L, ctx ), photo( s.media, 'dgm-drift' ) ], 'dgs-panel', { backgroundColor: panel.bg } ),
		], { pad: [ 32, 24, 16 ], below: [ 32, 24, 16 ] } );
	},

	finale: ( s, t, L, ctx ) => {
		if ( ! s.media ) {
			return as( 'closing', s, L.tones.ink, L, ctx );
		}
		const p = L.tones.photo;
		return scene( s, L.tones.ink, L, 'dgs-screen', [
			cell( photo( s.media, 'dgm-drift' ), 'dgs-back dgs-veil' ),
			cell( [ title( s.heading, 'giant', p, L, { align: 'center', sizes: fit( s.heading, L, { share: 82, lines: 2, cap: 10 } ), classes: 'dgm-lines' } ), actions( s.buttons, p, L, ctx, { align: 'center' } ) ], 'dgs-words' ),
		], { pad: FLAT } );
	},
};

/** Words of a tile. */
function cellWords( item, t, L ) {
	return [ title( item.title, 'title', t, L, { level: 3 } ), say( item.text, 'body', t, L ) ];
}

/** Whether a kind of section is a scene. */
export const isScene = ( name ) => !! SCENES[ name ];

/**
 * Blocks of one scene, or null when it has nothing to show.
 *
 * @param {Object} s    Cleaned section.
 * @param {Object} look Values of makeLook().
 * @param {Object} ctx  pretty (permalinks) and level (of the main heading of an opening).
 */
export const buildScene = ( s, look, ctx ) => SCENES[ s.type ]( s, look.tones[ s.tone ] || look.tones.paper, look, ctx );
