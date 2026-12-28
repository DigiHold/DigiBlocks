/**
 * Recipes: each section type becomes DigiBlocks blocks, styled with the
 * design tokens. A section is one top level container that carries its own
 * data in metadata, so the agent can change it later.
 */
import { block, dims, esc, font, icon, rv, size } from './make';
import { buildScene, isBleed, isScene } from './scenes';
import { safeLink, catalog } from './validate';

const { __ } = window.wp.i18n;

const FLEX = { left: 'flex-start', center: 'center', right: 'flex-end' };

/** Text shown as plain text by its block: no markup characters. */
const plain = ( value ) => String( value ?? '' ).replace( /[<>]/g, '' );

const link = ( value, ctx ) => {
	const url = safeLink( value );
	// Paths need pretty permalinks; the home page works either way.
	return url.startsWith( '/' ) && '/' !== url && ! ctx.pretty ? '#' : url;
};

const chunk = ( list, n ) => list.reduce( ( rows, item, i ) => ( i % n ? rows[ rows.length - 1 ].push( item ) : rows.push( [ item ] ), rows ), [] );

const bottom = ( value ) => dims( [ 0, 0, value, 0 ], [ 0, 0, Math.round( value * 0.85 ), 0 ], [ 0, 0, Math.round( value * 0.75 ), 0 ] );

const above = ( desktop, tablet = Math.round( desktop * 0.8 ), mobile = Math.round( desktop * 0.6 ) ) => dims( [ desktop, 0, 0, 0 ], [ tablet, 0, 0, 0 ], [ mobile, 0, 0, 0 ] );

/** The same share of the width on every screen. */
const fixed = ( desktop, tablet = desktop, mobile = tablet ) => ( { width: { desktop: { value: desktop, unit: '%' }, tablet: { value: tablet, unit: '%' }, mobile: { value: mobile, unit: '%' } } } );

/** A headline cut in two lines of about the same length. */
const twoLines = ( text ) => {
	const words = String( text ).trim().split( /\s+/ );
	if ( words.length < 2 ) {
		return [ words.join( ' ' ) ];
	}
	let best = 1;
	for ( let i = 1; i < words.length; i++ ) {
		const gap = ( at ) => Math.abs( words.slice( 0, at ).join( ' ' ).length - words.slice( at ).join( ' ' ).length );
		if ( gap( i ) < gap( best ) ) {
			best = i;
		}
	}
	return [ words.slice( 0, best ).join( ' ' ), words.slice( best ).join( ' ' ) ];
};

/** A heading. `html` holds markup the recipe wrote itself, such as a line break. */
const heading = ( text, level, t, k, { align = 'left', space = 20, maxWidth, sizes, unit = 'px', weight, lineHeight, tracking, html, extra = {} } = {} ) =>
	block( 'digiblocks/heading', {
		content: html || esc( text ),
		headingTag: `h${ level }`,
		textColor: t.heading,
		align: rv( align ),
		typography: font( { sizes: sizes || ( 1 === level ? k.h1 : 2 === level ? k.h2 : k.h3 ), unit, weight: weight || ( 1 === level ? k.weight : k.weight2 ), lineHeight: lineHeight || ( level < 3 ? k.leading : k.leading + 0.12 ), tracking: tracking ?? ( level < 3 ? k.tracking : k.tracking * 0.7 ), trackingUnit: 'em' } ),
		margin: bottom( space ),
		maxWidth: maxWidth ? size( maxWidth ) : undefined,
		...extra,
	} );

const paragraph = ( text, t, k, { align = 'left', lead = false, space = 16, maxWidth, color, sizes, weight = '', lineHeight = 1.5, tracking = '' } = {} ) =>
	block( 'digiblocks/text', {
		content: esc( text ),
		textColor: color || t.text,
		align: rv( ...[].concat( align ) ),
		typography: font( { sizes: sizes || ( lead ? [ k.body[ 0 ] + 2, k.body[ 1 ] + 1, k.body[ 2 ] + 1 ] : k.body ), weight, lineHeight, tracking, trackingUnit: 'em' } ),
		margin: bottom( space ),
		padding: dims( 0, 0, 0 ),
		maxWidth: maxWidth ? size( maxWidth ) : undefined,
	} );

/** The short line above the heading of a hero. */
const eyebrow = ( text, t, align, color ) => ( text ? paragraph( text, t, { body: [ 16, 16, 15 ] }, { align, color: color || t.accent, weight: '600', space: 20, lineHeight: 1.4 } ) : null );

/** The first button is a filled pill, the others are links under a line. With `primary` off, every button is a link. */
const buttons = ( list, t, k, ctx, align = 'left', space = 36, primary = true ) =>
	list?.length
		? block(
				'digiblocks/buttons',
				{ horizontalAlign: rv( FLEX[ align ] ), verticalAlign: rv( 'center' ), buttonSpacing: rv( 22, 20, 16 ), margin: above( space, Math.round( space * 0.85 ), Math.min( space, 24 ) ) },
				list.map( ( item, index ) => {
					const filled = primary && 0 === index;
					return block( 'digiblocks/button', {
						text: esc( item.label ),
						url: link( item.link, ctx ),
						textColor: filled ? t.button.color : t.heading,
						textHoverColor: filled ? t.button.color : t.accent,
						backgroundColor: filled ? t.button.bg : 'transparent',
						backgroundHoverColor: filled ? t.button.hover : 'transparent',
						borderStyle: filled ? 'default' : 'solid',
						borderWidth: dims( [ 0, 0, 2, 0 ], [ 0, 0, 2, 0 ], [ 0, 0, 2, 0 ] ),
						borderColor: filled ? '' : t.heading,
						borderHoverColor: filled ? '' : t.accent,
						borderRadius: filled ? dims( k.buttonRadius, k.buttonRadius, k.buttonRadius ) : dims( 0, 0, 0 ),
						padding: filled ? dims( [ 19, 28, 19, 28 ], [ 17, 24, 17, 24 ], [ 15, 22, 15, 22 ] ) : dims( [ 0, 0, 5, 0 ], [ 0, 0, 5, 0 ], [ 0, 0, 4, 0 ] ),
						buttonTypography: font( { sizes: [ 16, 16, 15 ], weight: '600', lineHeight: 1 } ),
					} );
				} )
		  )
		: null;

/** A photo. With heights, it fills a frame of that height on each screen size. */
const image = ( media, k, heights, extra = {} ) =>
	block( 'digiblocks/image', {
		imageId: media.id,
		imageUrl: media.url,
		altText: plain( media.alt ),
		sizeSlug: 'large',
		objectFit: 'cover',
		dimensionType: heights ? 'custom' : undefined,
		width: heights ? size( 100, 100, 100, '%' ) : undefined,
		height: heights ? size( ...heights ) : undefined,
		borderRadius: dims( k.radius, k.radius, k.radius ),
		...extra,
	} );

const column = ( inner, width, stackOnTablet, extra = {} ) =>
	block(
		'digiblocks/column',
		{
			width: {
				desktop: { value: width, unit: '%' },
				tablet: { value: stackOnTablet || 100 === width ? 100 : '', unit: stackOnTablet || 100 === width ? '%' : '' },
				mobile: { value: 100, unit: '%' },
			},
			...extra,
		},
		[].concat( inner ).filter( Boolean )
	);

const LAYOUT = { 1: '1-col', 2: '2-col-equal', 3: '3-col-equal', 4: '4-col-equal' };

/** Top level container of a section. Its bottom padding is set once the whole page is known. */
const section = ( s, t, k, columns, { width, bleed = false, pad = k.pad, gap = 64, stackOnTablet = true, align, extra = {} } = {} ) =>
	block(
		'digiblocks/container',
		{
			layout: LAYOUT[ columns.length ] || '1-col',
			backgroundColor: t.bg,
			padding: dims( [ pad[ 0 ], '', pad[ 0 ], '' ], [ pad[ 1 ], '', pad[ 1 ], '' ], [ pad[ 2 ], '', pad[ 2 ], '' ] ),
			// Sections touch: the gap a theme puts between blocks would show the page between two tones.
			margin: dims( [ 0, '', 0, '' ], [ 0, '', 0, '' ], [ 0, '', 0, '' ] ),
			contentWidth: bleed ? size( 100, '', '', '%' ) : width ? size( width ) : undefined,
			contentMaxWidth: bleed ? size( 100, '', '', '%' ) : undefined,
			columnGap: size( gap, 40, 32 ),
			rowGap: size( 48, 40, 32 ),
			verticalAlign: rv( align || 'center' ),
			columnVerticalAlign: rv( columns.length > 1 && ! align ? 'center' : 'flex-start' ),
			stackOnTablet: columns.length > 1 && stackOnTablet,
			metadata: { name: catalog.sections[ s.type ]?.label || s.type, digiblocksAgent: { version: 1, section: s } },
			...extra,
		},
		columns
	);

/**
 * A row inside a section. `inset` leaves that share of the width free on each side, which pads a
 * coloured surface without giving it a padding that would widen it. `grid` holds the row to the content width of the site.
 */
const row = ( columns, { gap = [ 64, 40, 0 ], rowGap = [ 20, 16, 14 ], align = 'stretch', stackOnTablet = true, margin, inset = 0, grid = false, k, extra = {} } = {} ) =>
	block(
		'digiblocks/container',
		{
			isNested: true,
			layout: LAYOUT[ columns.length ] || '1-col',
			contentWidth: grid ? size( k.width ) : size( 100, '', '', '%' ),
			contentMaxWidth: size( grid ? 90 : 100 - 2 * inset, '', '', '%' ),
			columnGap: size( ...gap ),
			rowGap: size( ...rowGap ),
			verticalAlign: rv( align ),
			columnVerticalAlign: rv( 'flex-start' ),
			stackOnTablet,
			margin,
			...extra,
		},
		columns
	);

/** Blocks set inside a surface, clear of its edges, above its picture and its veil. */
const inset = ( blocks, share = 100 ) =>
	row( 100 === share ? [ column( blocks, 100 ) ] : [ column( blocks, share, true ), column( [], 100 - share, true ) ], { inset: 6, extra: { position: 'relative', zIndex: 2 } } );

/**
 * A rounded surface: a colour or a photo, with its content set inside.
 *
 * @param {Array}  children Blocks, each already inset.
 * @param {number} width    Share of the row, in percent.
 * @param {Object} k        Tokens.
 * @param {Object} options  background, media, veil (a CSS gradient over the photo), heights, pad, justify, position.
 */
const tile = ( children, width, k, { background, media, veil, heights = [ 460, 420, 380 ], pad = [ 38, 30, 26 ], justify = [ 'flex-end', 'flex-end', 'flex-end' ], position = 'center center', stackOnTablet = true, tablet } = {} ) =>
	column( children, width, stackOnTablet, {
		...( tablet ? fixed( width, tablet, 100 ) : {} ),
		backgroundColor: background,
		backgroundImage: media ? { url: media.url, id: media.id, alt: plain( media.alt ), size: 'full' } : undefined,
		backgroundPosition: media ? position : undefined,
		backgroundSize: media ? 'cover' : undefined,
		backgroundOverlayGradient: media && veil ? veil : undefined,
		backgroundOverlayOpacity: media && veil ? 1 : undefined,
		borderRadius: dims( k.radius, k.radius, k.radius ),
		overflowHidden: true,
		minHeight: size( ...heights ),
		justifyContent: rv( ...justify ),
		padding: dims( [ pad[ 0 ], 0, pad[ 0 ], 0 ], [ pad[ 1 ], 0, pad[ 1 ], 0 ], [ pad[ 2 ], 0, pad[ 2 ], 0 ] ),
	} );

/** Cells in rows of n, each under a thin rule, with no card behind them. A strong cell gets a thick rule in the accent color. */
const ruled = ( cells, n, t, space = 56, strong = () => false ) =>
	chunk( cells, n ).map( ( cellsOfRow, r ) =>
		row(
			cellsOfRow.map( ( cell, i ) => {
				const thick = strong( r * n + i ) ? 3 : 1;
				return column( cell, Math.round( ( 100 / n ) * 100 ) / 100, n > 3, {
					borderStyle: 'solid',
					borderWidth: dims( [ thick, 0, 0, 0 ], [ thick, 0, 0, 0 ], [ thick, 0, 0, 0 ] ),
					borderColor: 3 === thick ? t.accent : t.line,
					padding: dims( [ 28, 0, 0, 0 ], [ 24, 0, 0, 0 ], [ 20, 0, 0, 0 ] ),
				} );
			} ),
			{ gap: [ 40, 28, 0 ], rowGap: [ 40, 32, 28 ], stackOnTablet: n > 3, margin: dims( [ r ? 48 : space, 0, 0, 0 ], [ r ? 40 : Math.round( space * 0.8 ), 0, 0, 0 ], [ r ? 28 : 36, 0, 0, 0 ] ) }
		)
	);

/** Heading of a section on the left, with its intro beside it when there is one. */
const header = ( s, t, k ) => {
	if ( ! s.heading ) {
		return [];
	}
	if ( ! s.text ) {
		return [ heading( s.heading, 2, t, k, { space: 0, maxWidth: 900 } ) ];
	}
	return [ row( [ column( heading( s.heading, 2, t, k, { space: 0 } ), 57, true ), column( paragraph( s.text, t, k, { lead: true, space: 0, maxWidth: 560 } ), 43, true ) ], { gap: [ 56, 40, 0 ], align: 'flex-end' } ) ];
};

const RECIPES = {
	hero: ( s, t, k, ctx ) => {
		const level = ctx.first ? 1 : 2;
		const words = ( tone, align, onPhoto = false ) => [
			eyebrow( s.eyebrow, tone, align, onPhoto ? tone.heading : '' ),
			heading( s.heading, level, tone, k, { align, space: 28, sizes: k.h1, maxWidth: 'center' === align ? 1040 : onPhoto ? 900 : undefined } ),
			s.text ? paragraph( s.text, tone, k, { align, lead: true, space: 0, maxWidth: 'center' === align ? 640 : 520, color: onPhoto ? tone.heading : '' } ) : null,
			buttons( s.buttons, tone, k, ctx, align, 40 ),
		];
		if ( s.media && 'split' === s.layout ) {
			return section( s, t, k, [ column( words( t, 'left' ), 46, true ), column( image( s.media, k, [ 680, 480, 340 ] ), 54, true ) ], { pad: [ 72, 56, 40 ], gap: 72 } );
		}
		if ( s.media ) {
			// Poster: the headline runs the width of the page in two lines, and the picture stands under it.
			// A picture with a transparent ground steps in front of the letters.
			const lines = twoLines( s.heading );
			const longest = Math.max( ...lines.map( ( line ) => line.length ), 7 );
			const vw = ( most ) => Math.round( Math.min( most, ( most * 11.5 ) / longest ) * 10 ) / 10;
			const cut = !! s.media.cutout;
			const title = heading( s.heading, level, t, k, {
				align: 'center',
				space: 0,
				sizes: [ vw( 13.4 ), vw( 14.4 ), vw( 15.6 ) ],
				unit: 'vw',
				lineHeight: 0.84,
				tracking: -0.058,
				html: lines.map( esc ).join( '<br>' ),
				extra: { position: 'relative', zIndex: 1 },
			} );
			const picture = image( s.media, cut ? { ...k, radius: 0 } : k, null, {
				sizeSlug: 'full',
				dimensionType: 'custom',
				width: { desktop: { value: cut ? 74 : 90, unit: '%' }, tablet: { value: cut ? 92 : 90, unit: '%' }, mobile: { value: cut ? 98 : 90, unit: '%' } },
				align: 'center',
				alignTablet: 'center',
				alignMobile: 'center',
				margin: cut ? dims( [ -9.4, 0, 0, 0 ], [ -6, 0, 0, 0 ], [ -5, 0, 0, 0 ], 'vw' ) : above( 48 ),
				position: 'relative',
				zIndex: 2,
			} );
			const foot = s.text || s.buttons?.length ? row( [ column( s.text ? paragraph( s.text, t, k, { lead: true, space: 0, maxWidth: 560 } ) : null, 60, true ), column( buttons( s.buttons, t, k, ctx, 'right', 0 ), 40, true ) ], { grid: true, k, align: 'center', margin: above( 40 ) } ) : null;
			return section( s, t, k, [ column( [ title, picture, foot ], 100 ) ], { bleed: true, pad: [ 8, 8, 8 ] } );
		}
		return section( s, t, k, [ column( words( t, 'center' ), 100 ) ], { pad: k.pad.map( ( p ) => p + 24 ) } );
	},

	features: ( s, t, k ) => {
		// A grid of rounded tiles: a photo when the item has one, a big figure on a dark or a coloured tile, or words on a plain tile.
		let figures = 0;
		const tiles = s.items.map( ( item ) => {
			const kind = item.media ? 'photo' : item.value ? [ 'dark', 'brand' ][ figures++ % 2 ] : 'plain';
			const tone = 'photo' === kind || 'dark' === kind ? k.tones.dark : 'brand' === kind ? k.tones.brand : t;
			const figure =
				item.value && 'photo' !== kind
					? heading( '', 3, tone, k, {
							space: 0,
							sizes: [ 124, 92, 80 ],
							weight: k.weight,
							lineHeight: 0.86,
							tracking: -0.06,
							html: `${ esc( plain( item.prefix ) ) }${ esc( item.value ) }${ item.suffix ? `<span style="font-size:0.3em;letter-spacing:-0.02em;margin-left:0.16em">${ esc( plain( item.suffix ) ) }</span>` : '' }`,
					  } )
					: null;
			const words = [ heading( item.title, 3, tone, k, { space: item.text ? 12 : 0, maxWidth: 440 } ), item.text ? paragraph( item.text, tone, k, { sizes: [ 17, 16, 16 ], lineHeight: 1.45, space: 0, maxWidth: 420, color: 'photo' === kind ? '#ffffff' : '' } ) : null ];
			return { kind, tone, children: figure ? [ inset( figure ), inset( words ) ] : [ inset( words ) ], media: item.media, spread: !! figure };
		} );
		// Rows of two then three tiles, with uneven widths so the grid never reads as a row of cards.
		const spans = { 1: [ [ 12 ] ], 2: [ [ 7, 5 ] ], 3: [ [ 5, 4, 3 ] ], 4: [ [ 7, 5 ], [ 5, 7 ] ], 5: [ [ 7, 5 ], [ 5, 4, 3 ] ], 6: [ [ 7, 5 ], [ 4, 4, 4 ] ], 7: [ [ 7, 5 ], [ 5, 4, 3 ], [ 5, 7 ] ], 8: [ [ 7, 5 ], [ 4, 4, 4 ], [ 5, 4, 3 ] ] }[ tiles.length ] || [ [ 12 ] ];
		let at = 0;
		const rows = spans.map( ( rowSpans, r ) => {
			// A row of words alone stays low: a tall tile needs a photo or a figure to fill it.
			const wordsOnly = tiles.slice( at, at + rowSpans.length ).every( ( one ) => 'plain' === one.kind );
			return row(
				rowSpans.map( ( span ) => {
					const one = tiles[ at++ ];
					const tall = 0 === r && rowSpans.length < 3;
					return tile( one.children, Math.round( ( span / 12 ) * 10000 ) / 100, k, {
						background: 'plain' === one.kind ? t.card : one.tone.bg,
						media: one.media,
						veil: 'linear-gradient(to top, rgba(8,10,20,0.78) 0%, rgba(8,10,20,0) 58%)',
						heights: wordsOnly ? [ 240, 220, 120 ] : [ tall ? 560 : 460, tall ? 460 : 420, { photo: 440, plain: 120 }[ one.kind ] ?? ( tall ? 360 : 340 ) ],
						justify: one.spread ? [ 'space-between', 'space-between', 'space-between' ] : [ 'flex-end', 'flex-end', 'flex-end' ],
						tablet: rowSpans.length > 2 ? ( 5 === span ? 100 : 49 ) : 100,
					} );
				} ),
				// Not stretched: a stretched row sets one vertical alignment on all its columns, and each tile keeps its own.
				{ gap: [ 16, 0, 0 ], rowGap: [ 16, 16, 16 ], align: 'flex-start', stackOnTablet: false, margin: dims( [ r ? 16 : 56, 0, 0, 0 ], [ r ? 16 : 44, 0, 0, 0 ], [ r ? 16 : 32, 0, 0, 0 ] ), extra: { flexWrap: rv( 'nowrap', 'wrap', 'wrap' ), horizontalAlign: rv( 'flex-start', 'space-between', 'flex-start' ), stackOnMobile: true } }
			);
		} );
		return section( s, t, k, [ column( [ ...header( s, t, k ), ...rows ], 100 ) ] );
	},

	content: ( s, t, k, ctx ) => {
		const paragraphs = s.text.split( /\n\s*\n/ ).filter( Boolean );
		const bullets = s.items?.length
			? block( 'digiblocks/icon-list', {
					items: s.items.map( ( item, i ) => ( { id: `item-${ i + 1 }`, content: esc( item.title ), iconSource: 'library', icon: icon( 'check' ), customSvg: '', linkEnabled: false, linkUrl: '', linkOpenInNewTab: false, linkRel: '' } ) ),
					iconColor: t.accent,
					textColor: t.heading,
					iconSize: size( 16 ),
					itemSpace: size( 14 ),
					margin: dims( [ 12, 0, 0, 0 ], [ 10, 0, 0, 0 ], [ 8, 0, 0, 0 ] ),
			  } )
			: null;
		const text = [ heading( s.heading, 2, t, k, { space: 24 } ), ...paragraphs.map( ( p ) => paragraph( p, t, k ) ), bullets, buttons( s.buttons, t, k, ctx, 'left', 28 ) ];
		if ( ! s.media ) {
			return section( s, t, k, [ column( text, 100 ) ], { width: 820 } );
		}
		const columns = [ column( text, 44, true ), column( image( s.media, k, [ 580, 440, 320 ] ), 56, true ) ];
		return section( s, t, k, 'image-left' === s.layout ? columns.reverse() : columns, { gap: 80 } );
	},

	menu: ( s, t, k ) => {
		// Name on the left, price on the right, as on a printed menu. The pair stays on one line on a phone.
		const fixed = ( share ) => ( { width: { desktop: { value: share, unit: '%' }, tablet: { value: share, unit: '%' }, mobile: { value: share, unit: '%' } } } );
		const cells = s.items.map( ( item ) => [
			row( [ column( heading( item.title, 3, t, k, { space: 0, sizes: [ 24, 22, 21 ] } ), 76, false, fixed( 76 ) ), column( item.price ? heading( item.price, 3, t, k, { align: 'right', space: 0, sizes: [ 24, 22, 21 ] } ) : null, 24, false, fixed( 24 ) ) ], { gap: [ 16, 16, 12 ], align: 'flex-end', stackOnTablet: false, extra: { stackOnMobile: false, flexWrap: rv( 'nowrap', 'nowrap', 'nowrap' ) } } ),
			item.text ? paragraph( item.text, t, k, { sizes: [ 17, 16, 16 ], space: 0, maxWidth: 420 } ) : null,
		] );
		return section( s, t, k, [ column( [ ...header( s, t, k ), ...ruled( cells, 2, t, 56 ) ], 100 ) ] );
	},

	photo: ( s, t, k, ctx ) => {
		if ( ! s.media ) {
			return null;
		}
		if ( ! s.heading && ! s.text ) {
			return section( s, t, k, [ column( image( s.media, k, [ 600, 460, 320 ] ), 100 ) ] );
		}
		// The words sit in the left half of the photo, in the tone that reads on it.
		const tone = s.media.dark ? k.tones.dark : t;
		const words = [ s.heading ? heading( s.heading, 2, tone, k, { space: s.text ? 22 : 0, sizes: [ Math.round( k.h2[ 0 ] * 0.8 ), k.h2[ 1 ], k.h2[ 2 ] ] } ) : null, s.text ? paragraph( s.text, tone, k, { lead: true, space: 0, color: tone.heading } ) : null, buttons( s.buttons, tone, k, ctx, 'left', 28, false ) ];
		return section( s, t, k, [
			tile( [ inset( words, 46 ) ], 100, k, {
				media: s.media,
				veil: s.media.dark ? 'linear-gradient(to right, rgba(8,10,20,0.62) 0%, rgba(8,10,20,0) 62%)' : '',
				heights: [ 470, 640, 560 ],
				pad: [ 64, 48, 32 ],
				justify: [ 'center', 'flex-start', 'flex-start' ],
				position: '80% center',
			} ),
		] );
	},

	stats: ( s, t, k, ctx ) => {
		const share = Math.round( 10000 / s.items.length ) / 100;
		// A figure and its unit never part: the space between them does not break.
		const cells = s.items.map( ( item ) =>
			column(
				[ heading( `${ plain( item.prefix ) }${ item.value || '0' }${ item.suffix ? '\u00a0' + plain( item.suffix ) : '' }`, 3, t, k, { space: 6, sizes: [ 36, 32, 28 ] } ), paragraph( item.title, t, k, { sizes: [ 14, 14, 13 ], space: 0, lineHeight: 1.4 } ) ],
				share,
				false,
				fixed( share, share, 50 )
			)
		);
		const figures = row( cells, { gap: [ 36, 36, 0 ], rowGap: [ 24, 24, 24 ], stackOnTablet: false, extra: { stackOnMobile: false, flexWrap: rv( 'nowrap', 'nowrap', 'wrap' ) } } );
		if ( ! s.text && ! s.buttons?.length ) {
			return section( s, t, k, [ column( [ ...header( s, t, k ), figures ], 100 ) ], { pad: ctx.afterHero ? [ 40, 32, 28 ] : k.pad } );
		}
		// Beside the figures, one line and one button: a price and the way to buy, for instance.
		const action = row(
			[
				column( s.text ? paragraph( s.text, t, k, { align: [ 'right', 'left', 'left' ], color: t.heading, weight: '700', sizes: [ 21, 20, 18 ], lineHeight: 1.25, space: 0 } ) : null, 52, false, fixed( 52, 52, 50 ) ),
				column( buttons( s.buttons, t, k, ctx, 'right', 0 ), 48, false, fixed( 48, 48, 50 ) ),
			],
			{ gap: [ 22, 22, 12 ], align: 'center', stackOnTablet: false, extra: { stackOnMobile: false } }
		);
		// The two groups keep a width of their own and sit on one line while the page is wide enough.
		// On a narrower screen the second one goes under the first, so no figure is ever squeezed.
		const group = ( px ) => ( { width: { desktop: { value: px, unit: 'px' }, tablet: { value: 100, unit: '%' }, mobile: { value: 100, unit: '%' } } } );
		const body = row( [ column( figures, 100, true, group( 166 * s.items.length ) ), column( action, 100, true, group( 420 ) ) ], {
			gap: [ 40, 32, 0 ],
			rowGap: [ 28, 28, 28 ],
			align: 'flex-end',
			extra: { flexWrap: rv( 'wrap', 'wrap', 'wrap' ), horizontalAlign: rv( 'space-between', 'flex-start', 'flex-start' ) },
		} );
		return section( s, t, k, [ column( [ ...header( s, t, k ), body ], 100 ) ], { pad: ctx.afterHero ? [ 40, 32, 28 ] : k.pad } );
	},

	testimonials: ( s, t, k ) => {
		const person = ( item ) => [ paragraph( item.title, t, k, { space: 2, color: t.heading, sizes: [ 17, 16, 16 ], weight: '600', lineHeight: 1.4 } ), item.role ? paragraph( item.role, t, k, { space: 0, sizes: [ 16, 15, 15 ], lineHeight: 1.4 } ) : null ];
		if ( 1 === s.items.length ) {
			// One voice gets the whole width, set large.
			return section( s, t, k, [ column( [ paragraph( s.items[ 0 ].text, t, k, { color: t.heading, sizes: [ 74, 50, 34 ], weight: '600', lineHeight: 1.03, tracking: k.tracking, space: 36, maxWidth: 1120 } ), ...person( s.items[ 0 ] ) ], 100 ) ] );
		}
		const cells = s.items.map( ( item ) => [ paragraph( item.text, t, k, { color: t.heading, sizes: [ 22, 20, 19 ], lineHeight: 1.45, space: 24 } ), ...person( item ) ] );
		return section( s, t, k, [ column( [ ...header( s, t, k ), ...ruled( cells, Math.min( cells.length, 3 ), t ) ], 100 ) ] );
	},

	pricing: ( s, t, k, ctx ) => {
		const pairs = s.items.map( ( plan ) => ( plan.features || [] ).map( ( feature ) => feature.split( /:\s*(.+)/ ) ) );
		const labels = pairs[ 0 ]?.map( ( pair ) => pair[ 0 ] ) || [];
		const comparable = s.items.length > 1 && s.items.length < 4 && labels.length > 1 && pairs.every( ( list ) => list.length === labels.length && list.every( ( pair, i ) => pair.length > 1 && pair[ 0 ] === labels[ i ] ) );
		if ( comparable ) {
			// Plans that list the same things, each as "Name: value", become a comparison table.
			const side = 28;
			const share = Math.round( ( ( 100 - side ) / s.items.length ) * 100 ) / 100;
			const line = ( cells, { first = false, last = false } = {} ) =>
				row(
					cells.map( ( cell, i ) => column( cell, i ? share : side, false, fixed( i ? share : side, i ? share : side, i ? Math.round( 6600 / s.items.length ) / 100 : 34 ) ) ),
					{
						gap: [ 0, 0, 0 ],
						stackOnTablet: false,
						extra: {
							stackOnMobile: false,
							borderStyle: first ? 'none' : 'solid',
							borderWidth: dims( [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 1, 0, 0, 0 ] ),
							borderColor: last ? t.heading : t.line,
							padding: dims( [ first ? 0 : last ? 28 : 20, 0, first ? 28 : 20, 0 ], [ first ? 0 : last ? 24 : 18, 0, first ? 24 : 18, 0 ], [ first ? 0 : last ? 20 : 14, 0, first ? 20 : 14, 0 ] ),
						},
					}
				);
			const rows = [
				line( [ [], ...s.items.map( ( plan ) => [ heading( plan.title, 3, t, k, { space: plan.text ? 10 : 0, sizes: [ 36, 28, 20 ] } ), plan.text ? paragraph( plan.text, t, k, { sizes: [ 16, 15, 14 ], space: 0, lineHeight: 1.3 } ) : null ] ) ], { first: true } ),
				...labels.map( ( label, r ) => line( [ paragraph( label, t, k, { sizes: [ 17, 16, 14 ], space: 0, lineHeight: 1.4 } ), ...pairs.map( ( list ) => paragraph( list[ r ][ 1 ], t, k, { color: t.heading, weight: '500', sizes: [ 16, 15, 13 ], space: 0, lineHeight: 1.4 } ) ) ] ) ),
				line( [ [], ...s.items.map( ( plan ) => [ heading( plan.price, 3, t, k, { space: 16, sizes: [ 40, 32, 24 ] } ), buttons( [ { label: plan.buttonLabel || __( 'Choose this plan', 'digiblocks' ), link: plan.link } ], t, k, ctx, 'left', 0 ) ] ) ], { last: true } ),
			];
			return section( s, t, k, [ column( [ ...header( s, t, k ), row( [ column( rows, 100 ) ], { margin: above( 56, 44, 32 ) } ) ], 100 ) ] );
		}
		// Plans stand side by side under rules. The one to notice gets the thick rule and the filled button.
		const plans = s.items.map( ( plan ) => [
			paragraph( plan.title, t, k, { color: t.heading, sizes: [ 17, 17, 16 ], weight: '600', space: 24, lineHeight: 1.3 } ),
			heading( plan.price, 3, t, k, { space: plan.period ? 6 : 20, sizes: [ 56, 46, 40 ] } ),
			plan.period ? paragraph( plan.period, t, k, { sizes: [ 15, 15, 14 ], space: 20, lineHeight: 1.4 } ) : null,
			plan.text ? paragraph( plan.text, t, k, { sizes: [ 16, 16, 15 ], space: 0 } ) : null,
			plan.features?.length
				? block( 'digiblocks/icon-list', {
						items: plan.features.map( ( feature, i ) => ( { id: `item-${ i + 1 }`, content: esc( feature ), iconSource: 'library', icon: icon( 'check' ), customSvg: '', linkEnabled: false, linkUrl: '', linkOpenInNewTab: false, linkRel: '' } ) ),
						iconColor: t.accent,
						textColor: t.heading,
						iconSize: size( 15 ),
						itemSpace: size( 12 ),
						margin: above( 28, 24, 20 ),
				  } )
				: null,
			buttons( [ { label: plan.buttonLabel || __( 'Choose this plan', 'digiblocks' ), link: plan.link } ], t, k, ctx, 'left', 32, !! plan.highlighted ),
		] );
		return section( s, t, k, [ column( [ ...header( s, t, k ), ...ruled( plans, Math.min( plans.length, 4 ), t, 56, ( i ) => !! s.items[ i ]?.highlighted ) ], 100 ) ] );
	},

	faq: ( s, t, k ) =>
		section(
			s,
			t,
			k,
			[
				column( [ heading( s.heading, 2, t, k, { space: s.text ? 20 : 0, sizes: k.h2.map( ( value ) => Math.round( value * 0.74 ) ) } ), s.text ? paragraph( s.text, t, k, { space: 0 } ) : null ], 40, true ),
				column(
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
						titleTypography: font( { sizes: [ 22, 20, 19 ], weight: '600', lineHeight: 1.25, tracking: -0.02, trackingUnit: 'em' } ),
						contentTypography: font( { sizes: [ 18, 17, 16 ], lineHeight: 1.5 } ),
					} ),
					60,
					true
				),
			],
			{ gap: 56, align: 'flex-start' }
		),

	cta: ( s, t, k, ctx ) => {
		// A rounded surface in the strong tone, set in the page: the heading on the left, the line and the buttons on the right.
		const title = heading( s.heading, 2, t, k, { space: 0, sizes: [ Math.round( k.h2[ 0 ] * 1.22 ), Math.round( k.h2[ 1 ] * 1.1 ), k.h2[ 2 ] + 4 ] } );
		const action = [ s.text ? paragraph( s.text, t, k, { lead: true, space: 0, maxWidth: 480 } ) : null, buttons( s.buttons, t, k, ctx, 'left', s.text ? 30 : 0 ) ];
		const inside = row( [ column( title, 58, true ), column( action, 42, true ) ], { inset: 6, gap: [ 56, 40, 0 ], rowGap: [ 28, 28, 24 ], align: 'flex-end', extra: { position: 'relative', zIndex: 2 } } );
		return section( { ...s }, k.tones.light, k, [ tile( [ inside ], 100, k, { background: t.bg, heights: [ 0, 0, 0 ], pad: [ 96, 64, 44 ], justify: [ 'center', 'center', 'center' ] } ) ] );
	},

	timeline: ( s, t, k ) =>
		section( s, t, k, [
			column(
				[
					...header( s, t, k ),
					block(
						'digiblocks/timeline',
						{ lineColor: t.line, lineWidth: size( 1 ), timelineAlignment: 'center', itemSpacing: rv( 16, 16, 14 ), margin: dims( [ 56, 0, 0, 0 ], [ 44, 0, 0, 0 ], [ 32, 0, 0, 0 ] ) },
						s.items.map( ( item, i ) =>
							// Each step is a rounded tile like the others of the page, with its date set large.
							block( 'digiblocks/timeline-item', {
								isEvenPosition: 1 === i % 2,
								year: plain( item.role ),
								title: esc( item.title ),
								content: esc( item.text ),
								yearColor: t.heading,
								titleColor: t.heading,
								contentColor: t.text,
								backgroundColor: t.card,
								markerColor: k.brand,
								markerShadowColor: t.bg,
								markerSize: rv( 14, 14, 12 ),
								borderRadius: dims( k.radius, k.radius, k.radius ),
								padding: dims( [ 32, 36, 34, 36 ], [ 28, 30, 30, 30 ], [ 24, 24, 26, 24 ] ),
								yearTypography: font( { sizes: [ 56, 46, 40 ], weight: k.weight, lineHeight: 1, tracking: -0.05, trackingUnit: 'em' } ),
								titleTypography: font( { sizes: [ 24, 22, 21 ], weight: k.weight2, lineHeight: 1.2, tracking: -0.02, trackingUnit: 'em' } ),
								contentTypography: font( { sizes: [ 17, 16, 16 ], lineHeight: 1.45 } ),
							} )
						)
					),
				],
				100
			),
		] ),

	posts: ( s, t, k ) =>
		section( s, t, k, [
			column(
				[
					...header( s, t, k ),
					// Picture, title, a few words and the date: no card behind them, no author, no button.
					block( 'digiblocks/posts', {
						postsToShow: s.columns || 3,
						columns: rv( s.columns || 3, 2, 1 ),
						cardStyle: false,
						displayReadMoreButton: false,
						metaSettings: { displayAuthor: false, displayDate: true, displayCategories: false, displayComments: false },
						excerptLength: 30,
						imageSize: 'large',
						imageBorderRadius: dims( k.radius, k.radius, k.radius ),
						imageMargin: rv( 22, 20, 18 ),
						itemSpacing: rv( 16, 16, 40 ),
						titleColor: t.heading,
						titleHoverColor: t.accent,
						excerptColor: t.text,
						metaColor: t.text,
						titleTypography: font( { sizes: [ 26, 23, 22 ], weight: k.weight2, lineHeight: 1.12, tracking: -0.025, trackingUnit: 'em' } ),
						contentTypography: font( { sizes: [ 17, 16, 16 ], lineHeight: 1.45 } ),
						textTypography: font( { sizes: [ 14, 14, 14 ], lineHeight: 1.4 } ),
						margin: dims( [ 56, 0, 0, 0 ], [ 44, 0, 0, 0 ], [ 32, 0, 0, 0 ] ),
					} ),
				],
				100
			),
		] ),

	contact: ( s, t, k ) => {
		const details = [
			s.email && { icon: 'envelope', text: s.email, url: /^\[/.test( s.email ) ? '' : `mailto:${ s.email }` },
			s.phone && { icon: 'phone', text: s.phone, url: /^\[/.test( s.phone ) ? '' : `tel:${ s.phone.replace( /[^0-9+]/g, '' ) }` },
			s.address && { icon: 'location-dot', text: s.address, url: '' },
		].filter( Boolean );
		const list = details.length
			? block( 'digiblocks/icon-list', {
					items: details.map( ( d, i ) => ( { id: `item-${ i + 1 }`, content: esc( d.text ), iconSource: 'library', icon: icon( d.icon ), customSvg: '', linkEnabled: !! d.url, linkUrl: d.url, linkOpenInNewTab: false, linkRel: '' } ) ),
					iconColor: t.accent,
					textColor: t.heading,
					iconSize: size( 18 ),
					itemSpace: size( 18 ),
					margin: dims( [ 32, 0, 0, 0 ], [ 28, 0, 0, 0 ], [ 22, 0, 0, 0 ] ),
			  } )
			: null;
		const text = column( [ heading( s.heading, 2, t, k, { space: 20 } ), s.text ? paragraph( s.text, t, k, { space: 0, maxWidth: 480 } ) : null, list ], s.form ? 44 : 100, true );
		if ( ! s.form ) {
			return section( s, t, k, [ text ], { width: 820 } );
		}
		const form = block( 'digiblocks/forms', {
			backgroundColor: 'transparent',
			padding: dims( 0, 0, 0 ),
			textColor: t.heading,
			labelColor: t.heading,
			inputBackgroundColor: 'transparent',
			inputBorderColor: t.line,
			inputFocusBorderColor: t.heading,
			buttonBackgroundColor: t.button.bg,
			buttonTextColor: t.button.color,
			buttonBackgroundHoverColor: t.button.hover,
			buttonTextHoverColor: t.button.color,
			buttonTypography: font( { sizes: [ 16, 16, 15 ], weight: '600', lineHeight: 1.2 } ),
			submitButtonText: __( 'Send', 'digiblocks' ),
		} );
		return section( s, t, k, [ text, column( form, 56, true ) ], { gap: 80, align: 'flex-start' } );
	},
};

/** The section data a container carries, or null when it is not an agent section. */
export const sectionOf = ( blockData ) => ( 'digiblocks/container' === blockData?.name && blockData.attributes?.metadata?.digiblocksAgent?.section ) || null;

/** The ground a section shares with its neighbours, or an empty text when it keeps its own space. */
const groundOf = ( blockData, tokens ) => {
	const section = sectionOf( blockData );
	const color = blockData?.attributes?.backgroundColor || '';
	if ( ! section ) {
		return '';
	}
	if ( isScene( section.type ) ) {
		return isBleed( section.type ) ? '' : color;
	}
	return color === tokens.base && ! blockData.attributes.backgroundImage?.url ? color : '';
};

/** Whether two sections stand on the same ground, so one gap between them is enough. */
const sameGround = ( one, two, tokens ) => !! groundOf( one, tokens ) && groundOf( one, tokens ) === groundOf( two, tokens );

const DEVICES = [ 'desktop', 'tablet', 'mobile' ];
const under = ( padding, values ) => Object.fromEntries( DEVICES.map( ( device, i ) => [ device, { ...padding[ device ], bottom: values[ i ] } ] ) );

/**
 * The padding a section takes once `follower` comes right after it, or null when it keeps its own.
 * Two sections on the same ground are one gap apart: the second one brings it.
 *
 * @param {Object} blockData A section already on the page.
 * @param {Object} follower  The block that now follows it.
 * @param {Object} tokens    Design tokens.
 * @return {Object|null} Padding attribute.
 */
export const closedPadding = ( blockData, follower, tokens ) => ( sameGround( blockData, follower, tokens ) ? under( blockData.attributes.padding, [ 0, 0, 0 ] ) : null );

/**
 * Blocks of a list of sections that follow each other.
 *
 * @param {Array}  sections Cleaned sections, images resolved in `media`.
 * @param {Object} tokens   Design tokens.
 * @param {Object} options  first: whether the first section opens the page. before, after: the blocks
 *                          already on the page around these sections. last: whether they end the page
 *                          when no block follows (false when what follows is not known).
 * @return {{blocks: Array, skipped: Array, all: Array}} Blocks, the sections that could not be built,
 *                          and one block or null per section given.
 */
export const buildSections = ( sections, tokens, { first = true, before = null, after = null, last = true } = {} ) => {
	const ctx = { pretty: false !== window.digiBlocksAgent?.site?.pretty };
	const skipped = [];
	const all = sections.map( ( s, i ) => {
		try {
			const previous = i ? sections[ i - 1 ] : sectionOf( before );
			if ( isScene( s.type ) ) {
				const made = buildScene( s, tokens.look, { ...ctx, level: first && 0 === i ? 1 : 2 } ) || null;
				if ( made && s.anchor ) {
					made.attributes.anchor = s.anchor;
				}
				return made;
			}
			return RECIPES[ s.type ]( s, tokens.tones[ s.tone ] || tokens.tones.light, tokens, { ...ctx, first: first && 0 === i && 'hero' === s.type, afterHero: 'hero' === previous?.type } ) || null;
		} catch ( error ) {
			skipped.push( { type: s.type, message: error.message } );
			return null;
		}
	} );
	const blocks = all.filter( Boolean );
	// Two sections on the same ground are never two gaps apart: the first one gives up the space under it.
	// It keeps it when it ends the page, or when what follows has its own ground.
	blocks.forEach( ( made, i ) => {
		if ( ! groundOf( made, tokens ) ) {
			return;
		}
		const next = blocks[ i + 1 ] || after;
		if ( next && sameGround( made, next, tokens ) ) {
			made.attributes.padding = under( made.attributes.padding, [ 0, 0, 0 ] );
		} else if ( ! next && last && ! isScene( sectionOf( made ).type ) ) {
			made.attributes.padding = under( made.attributes.padding, tokens.pad );
		}
	} );
	return { blocks, skipped, all };
};
