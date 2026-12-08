/**
 * Recipes: each section type becomes DigiBlocks blocks, styled with the
 * design tokens. A section is one top level container that carries its own
 * data in metadata, so the agent can change it later.
 */
import { block, dims, esc, font, icon, rv, size } from './make';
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

const heading = ( text, level, t, k, align = 'left', space = 20 ) =>
	block( 'digiblocks/heading', {
		content: esc( text ),
		headingTag: `h${ level }`,
		textColor: t.heading,
		align: rv( align ),
		typography: font( { sizes: 1 === level ? k.h1 : 2 === level ? k.h2 : [ k.h3, k.h3, 18 ], weight: level < 3 ? k.weight : '600', lineHeight: 1 === level ? 1.1 : 1.2, tracking: level < 3 ? k.tracking : '' } ),
		margin: bottom( space ),
		maxWidth: 'center' === align ? size( 1 === level ? 880 : 760 ) : undefined,
	} );

const paragraph = ( text, t, k, align = 'left', { lead = false, space = 16, maxWidth } = {} ) =>
	block( 'digiblocks/text', {
		content: esc( text ),
		textColor: t.text,
		align: rv( align ),
		typography: font( { sizes: lead ? [ k.body[ 0 ] + 2, k.body[ 1 ] + 1, k.body[ 2 ] ] : k.body, lineHeight: 1.65 } ),
		margin: bottom( space ),
		padding: dims( 0, 0, 0 ),
		maxWidth: maxWidth ? size( maxWidth ) : undefined,
	} );

const eyebrow = ( text, t, align ) =>
	text
		? block( 'digiblocks/text', {
				content: esc( text ),
				textColor: t.accent,
				align: rv( align ),
				typography: font( { sizes: [ 14, 14, 13 ], weight: '600', tracking: 1.5, transform: 'uppercase', lineHeight: 1.4 } ),
				margin: bottom( 14 ),
				padding: dims( 0, 0, 0 ),
		  } )
		: null;

const buttons = ( list, t, k, ctx, align = 'left', top = 32 ) =>
	list?.length
		? block(
				'digiblocks/buttons',
				{ horizontalAlign: rv( FLEX[ align ] ), margin: dims( [ top, 0, 0, 0 ], [ top, 0, 0, 0 ], [ 24, 0, 0, 0 ] ) },
				list.map( ( item, i ) =>
					block( 'digiblocks/button', {
						text: esc( item.label ),
						url: link( item.link, ctx ),
						textColor: i ? t.heading : t.button.color,
						textHoverColor: i ? t.heading : t.button.color,
						backgroundColor: i ? 'transparent' : t.button.bg,
						backgroundHoverColor: i ? t.card : t.button.hover,
						borderStyle: i ? 'solid' : 'default',
						borderWidth: dims( 2, 2, 2 ),
						borderColor: i ? t.line : '',
						borderHoverColor: i ? t.heading : '',
						borderRadius: dims( k.buttonRadius, k.buttonRadius, k.buttonRadius ),
						padding: dims( [ 14, 28, 14, 28 ], [ 13, 24, 13, 24 ], [ 12, 22, 12, 22 ] ),
						buttonTypography: font( { sizes: [ 16, 16, 15 ], weight: '600', lineHeight: 1.2 } ),
					} )
				)
		  )
		: null;

const image = ( media, k ) =>
	block( 'digiblocks/image', {
		imageId: media.id,
		imageUrl: media.url,
		altText: plain( media.alt ),
		sizeSlug: 'large',
		objectFit: 'cover',
		borderRadius: dims( k.radius, k.radius, k.radius ),
	} );

const column = ( inner, width, stackOnTablet ) =>
	block(
		'digiblocks/column',
		{
			width: {
				desktop: { value: width, unit: '%' },
				tablet: { value: stackOnTablet || 100 === width ? 100 : '', unit: stackOnTablet || 100 === width ? '%' : '' },
				mobile: { value: 100, unit: '%' },
			},
		},
		inner.filter( Boolean )
	);

const LAYOUT = { 1: '1-col', 2: '2-col-equal', 3: '3-col-equal', 4: '4-col-equal' };

/** Top level container of a section. */
const section = ( s, t, k, columns, { width, pad = k.pad, gap = 64, stackOnTablet = true } = {} ) =>
	block(
		'digiblocks/container',
		{
			layout: LAYOUT[ columns.length ] || '1-col',
			backgroundColor: t.bg,
			padding: dims( [ pad[ 0 ], '', pad[ 0 ], '' ], [ pad[ 1 ], '', pad[ 1 ], '' ], [ pad[ 2 ], '', pad[ 2 ], '' ] ),
			contentWidth: width ? size( width ) : undefined,
			columnGap: size( gap, 40, 32 ),
			rowGap: size( 40, 40, 32 ),
			columnVerticalAlign: rv( columns.length > 1 ? 'center' : 'flex-start' ),
			stackOnTablet: columns.length > 1 && stackOnTablet,
			metadata: { name: catalog.sections[ s.type ]?.label || s.type, digiblocksAgent: { version: 1, section: s } },
		},
		columns
	);

/** Cards in rows of n, inside a section. */
const grid = ( cells, n, top = 48 ) =>
	chunk( cells, n ).map( ( row, r ) =>
		block(
			'digiblocks/container',
			{
				isNested: true,
				layout: LAYOUT[ n ],
				contentWidth: size( 100, '', '', '%' ),
				contentMaxWidth: size( 100, '', '', '%' ),
				columnGap: size( 24, 20, 16 ),
				rowGap: size( 24, 20, 16 ),
				columnVerticalAlign: rv( 'flex-start' ),
				stackOnTablet: n > 3,
				margin: dims( [ r ? 24 : top, 0, 0, 0 ], [ r ? 20 : top, 0, 0, 0 ], [ r ? 16 : 32, 0, 0, 0 ] ),
			},
			row.map( ( cell ) => column( [ cell ], Math.round( ( 100 / n ) * 100 ) / 100, n > 3 ) )
		)
	);

/** Eyebrow, heading and intro of a section. */
const header = ( s, t, k, align = 'center' ) => [ eyebrow( s.eyebrow, t, align ), s.heading ? heading( s.heading, 2, t, k, align, s.text ? 16 : 8 ) : null, s.text ? paragraph( s.text, t, k, align, { maxWidth: 'center' === align ? 680 : undefined, space: 0 } ) : null ];

const RECIPES = {
	hero: ( s, t, k, ctx ) => {
		const level = ctx.first ? 1 : 2;
		if ( 'split' === s.layout && s.media ) {
			const text = column( [ eyebrow( s.eyebrow, t, 'left' ), heading( s.heading, level, t, k, 'left', 24 ), paragraph( s.text, t, k, 'left', { lead: true, space: 0 } ), buttons( s.buttons, t, k, ctx, 'left' ) ], 50, true );
			return section( s, t, k, [ text, column( [ image( s.media, k ) ], 50, true ) ], { pad: k.pad.map( ( p ) => p + 16 ) } );
		}
		return section( s, t, k, [ column( [ eyebrow( s.eyebrow, t, 'center' ), heading( s.heading, level, t, k, 'center', 24 ), paragraph( s.text, t, k, 'center', { lead: true, space: 0, maxWidth: 680 } ), buttons( s.buttons, t, k, ctx, 'center' ) ], 100 ) ], { pad: k.pad.map( ( p ) => p + 32 ) } );
	},

	features: ( s, t, k ) => {
		const cells = s.items.map( ( item ) =>
			block( 'digiblocks/icon-box', {
				iconValue: icon( item.icon ),
				title: esc( item.title ),
				content: esc( item.text ),
				iconLayout: rv( 'above' ),
				align: rv( 'flex-start' ),
				justifyContent: rv( 'flex-start' ),
				iconColor: t.accent,
				iconSize: size( 28 ),
				iconBackgroundColor: 'transparent',
				titleColor: t.heading,
				textColor: t.text,
				backgroundColor: t.card,
				padding: dims( 32, 28, 24 ),
				borderRadius: dims( k.radius, k.radius, k.radius ),
				titleTypography: font( { sizes: [ k.h3, k.h3, 18 ], weight: '600', lineHeight: 1.3 } ),
				contentTypography: font( { sizes: [ 16, 16, 15 ], lineHeight: 1.6 } ),
				titleMargin: dims( [ 16, 0, 8, 0 ], [ 14, 0, 8, 0 ], [ 12, 0, 6, 0 ] ),
				contentMargin: dims( 0, 0, 0 ),
			} )
		);
		// Avoid a last row with a single card: 4 cards go 2 by 2, 5 or 7 go 3 then the rest.
		let per = Math.min( s.columns || 3, cells.length );
		if ( cells.length > per && 1 === cells.length % per ) {
			per = 4 === cells.length ? 2 : Math.min( 4, per + 1 );
		}
		return section( s, t, k, [ column( [ ...header( s, t, k ), ...grid( cells, per ) ], 100 ) ] );
	},

	content: ( s, t, k, ctx ) => {
		const paragraphs = s.text.split( /\n\s*\n/ ).filter( Boolean );
		const bullets = s.items?.length
			? block( 'digiblocks/icon-list', {
					items: s.items.map( ( item, i ) => ( { id: `item-${ i + 1 }`, content: esc( item.title ), iconSource: 'library', icon: icon( 'circle-check' ), customSvg: '', linkEnabled: false, linkUrl: '', linkOpenInNewTab: false, linkRel: '' } ) ),
					iconColor: t.accent,
					textColor: t.text,
					iconSize: size( 20 ),
					itemSpace: size( 12 ),
			  } )
			: null;
		const text = [ eyebrow( s.eyebrow, t, 'left' ), heading( s.heading, 2, t, k, 'left', 20 ), ...paragraphs.map( ( p ) => paragraph( p, t, k, 'left' ) ), bullets, buttons( s.buttons, t, k, ctx, 'left', 24 ) ];
		if ( ! s.media ) {
			return section( s, t, k, [ column( text, 100 ) ], { width: 860 } );
		}
		const columns = [ column( text, 50, true ), column( [ image( s.media, k ) ], 50, true ) ];
		return section( s, t, k, 'image-left' === s.layout ? columns.reverse() : columns );
	},

	stats: ( s, t, k ) => {
		const cells = s.items.map( ( item ) =>
			block( 'digiblocks/counter', {
				startNumber: '0',
				endNumber: item.value || '0',
				decimalPlaces: ( String( item.value ).split( '.' )[ 1 ] || '' ).length,
				counterPrefix: plain( item.prefix ),
				counterSuffix: plain( item.suffix ),
				title: plain( item.title ),
				description: '',
				counterColor: t.heading,
				titleColor: t.text,
				typography: font( { sizes: [ 52, 44, 40 ], weight: k.weight, lineHeight: 1.1 } ),
				align: 'center',
				backgroundColor: 'transparent',
			} )
		);
		return section( s, t, k, [ column( [ ...header( s, t, k ), ...grid( cells, cells.length, s.heading ? 40 : 0 ) ], 100 ) ] );
	},

	testimonials: ( s, t, k ) => {
		const count = s.items.length;
		const columns = Math.min( count, 3 );
		return section( s, t, k, [
			column(
				[
					...header( s, t, k ),
					block( 'digiblocks/testimonials', {
						testimonials: s.items.map( ( item, i ) => ( { id: `testimonial-${ i + 1 }`, name: esc( item.title ), position: esc( item.role ), company: '', content: esc( item.text ), imageUrl: '', imageId: '', rating: 5 } ) ),
						columns: rv( columns, Math.min( count, 2 ), 1 ),
						autoplay: false,
						showArrows: count > columns,
						showDots: count > columns,
						showRating: false,
						backgroundColor: t.card,
						nameColor: t.heading,
						contentColor: t.text,
						quoteIconColor: t.line,
						margin: dims( [ 48, 0, 0, 0 ], [ 40, 0, 0, 0 ], [ 32, 0, 0, 0 ] ),
					} ),
				],
				100
			),
		] );
	},

	pricing: ( s, t, k, ctx ) =>
		section( s, t, k, [
			column(
				[
					...header( s, t, k ),
					block( 'digiblocks/pricing-table', {
						tables: s.items.map( ( plan, i ) => ( {
							id: `table-${ i + 1 }-${ Date.now().toString( 36 ) }`,
							title: esc( plan.title ),
							price: esc( plan.price ),
							period: esc( plan.period ),
							description: esc( plan.text ),
							iconValue: null,
							features: plan.features.map( ( feature ) => ( { text: esc( feature ), enabled: true } ) ),
							buttonText: esc( plan.buttonLabel || __( 'Choose this plan', 'digiblocks' ) ),
							buttonUrl: link( plan.link, ctx ),
							buttonOpenInNewTab: false,
							buttonRel: '',
							isHighlighted: plan.highlighted,
							ribbonText: __( 'Popular', 'digiblocks' ),
							backgroundColor: '',
							headerBackgroundColor: '',
							textColor: '',
							buttonBackgroundColor: '',
							buttonTextColor: '',
						} ) ),
						columns: s.items.length,
						showRibbon: s.items.some( ( plan ) => plan.highlighted ),
						tableTextColor: t.heading,
						tableBackgroundColor: t.card,
						headerBackgroundColor: t.card,
						buttonBackgroundColor: t.button.bg,
						buttonTextColor: t.button.color,
						ribbonBackgroundColor: k.brand,
						ribbonTextColor: k.tones.brand.heading,
						buttonRadius: Math.min( k.buttonRadius, 40 ),
						margin: dims( [ 48, 0, 0, 0 ], [ 40, 0, 0, 0 ], [ 32, 0, 0, 0 ] ),
					} ),
				],
				100
			),
		] ),

	faq: ( s, t, k ) =>
		section(
			s,
			t,
			k,
			[
				column(
					[
						...header( s, t, k ),
						block( 'digiblocks/faq', {
							items: s.items.map( ( item, i ) => ( { id: `faq-item-${ i + 1 }`, title: esc( item.title ), content: esc( item.text ), isOpen: 0 === i } ) ),
							titleColor: t.heading,
							titleActiveColor: t.accent,
							contentColor: t.text,
							backgroundColor: t.card,
							backgroundActiveColor: t.card,
							iconColor: t.heading,
							iconActiveColor: t.accent,
							layout: 'boxed',
							margin: dims( [ 40, 0, 0, 0 ], [ 32, 0, 0, 0 ], [ 28, 0, 0, 0 ] ),
						} ),
					],
					100
				),
			],
			{ width: 900 }
		),

	cta: ( s, t, k, ctx ) => section( s, t, k, [ column( [ heading( s.heading, 2, t, k, 'center', s.text ? 16 : 8 ), s.text ? paragraph( s.text, t, k, 'center', { lead: true, space: 0, maxWidth: 640 } ) : null, buttons( s.buttons, t, k, ctx, 'center' ) ], 100 ) ], { width: 900 } ),

	timeline: ( s, t, k ) =>
		section( s, t, k, [
			column(
				[
					...header( s, t, k ),
					block(
						'digiblocks/timeline',
						{ lineColor: t.line, timelineAlignment: 'center', margin: dims( [ 48, 0, 0, 0 ], [ 40, 0, 0, 0 ], [ 32, 0, 0, 0 ] ) },
						s.items.map( ( item, i ) =>
							block( 'digiblocks/timeline-item', {
								isEvenPosition: 1 === i % 2,
								year: plain( item.role ),
								title: esc( item.title ),
								content: esc( item.text ),
								yearColor: t.accent,
								titleColor: t.heading,
								contentColor: t.text,
								backgroundColor: t.card,
								markerColor: k.brand,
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
					block( 'digiblocks/posts', {
						postsToShow: s.columns || 3,
						columns: rv( s.columns || 3, 2, 1 ),
						titleColor: t.heading,
						excerptColor: t.text,
						metaColor: t.text,
						catBackgroundColor: k.brand,
						catColor: k.tones.brand.heading,
						buttonBackgroundColor: t.button.bg,
						buttonTextColor: t.button.color,
						cardBackgroundColor: t.card,
						margin: dims( [ 48, 0, 0, 0 ], [ 40, 0, 0, 0 ], [ 32, 0, 0, 0 ] ),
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
					iconSize: size( 20 ),
					itemSpace: size( 16 ),
					margin: dims( [ 28, 0, 0, 0 ], [ 24, 0, 0, 0 ], [ 20, 0, 0, 0 ] ),
			  } )
			: null;
		const text = column( [ heading( s.heading, 2, t, k, 'left', 16 ), s.text ? paragraph( s.text, t, k, 'left', { space: 0 } ) : null, list ], s.form ? 50 : 100, true );
		if ( ! s.form ) {
			return section( s, t, k, [ text ], { width: 860 } );
		}
		const form = block( 'digiblocks/forms', {
			backgroundColor: t.card,
			textColor: t.heading,
			labelColor: t.heading,
			inputBackgroundColor: k.base,
			buttonBackgroundColor: t.button.bg,
			buttonTextColor: t.button.color,
			submitButtonText: __( 'Send', 'digiblocks' ),
		} );
		return section( s, t, k, [ text, column( [ form ], 50, true ) ] );
	},
};

/**
 * Blocks of a list of sections.
 *
 * @param {Array}  sections Cleaned sections, images resolved in `media`.
 * @param {Object} tokens   Design tokens.
 * @param {Object} options  first: whether the first section opens the page.
 * @return {{blocks: Array, skipped: Array}} Blocks, and the sections that could not be built.
 */
export const buildSections = ( sections, tokens, { first = true } = {} ) => {
	const ctx = { pretty: false !== window.digiBlocksAgent?.site?.pretty };
	const blocks = [];
	const skipped = [];
	sections.forEach( ( s, i ) => {
		try {
			blocks.push( RECIPES[ s.type ]( s, tokens.tones[ s.tone ] || tokens.tones.light, tokens, { ...ctx, first: first && 0 === i && 'hero' === s.type } ) );
		} catch ( error ) {
			skipped.push( { type: s.type, message: error.message } );
		}
	} );
	return { blocks, skipped };
};

/** The section data a container carries, or null when it is not an agent section. */
export const sectionOf = ( blockData ) => ( 'digiblocks/container' === blockData?.name && blockData.attributes?.metadata?.digiblocksAgent?.section ) || null;
