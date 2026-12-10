/**
 * Checks what the AI answered against the catalog: unknown sections and
 * fields are dropped, texts are cut to their limit, lists to their size,
 * icons and tones to the allowed values. Nothing the AI writes runs as code.
 */
import catalog from '../../../includes/agent/catalog.json';

const L = catalog.limits;
const DEFAULT_LAYOUT = { hero: 'centered', content: 'image-right' };

const text = ( value, max ) =>
	String( value ?? '' )
		.replace( /\r/g, '' )
		.replace( /[ \t]+/g, ' ' )
		.replace( /\n{3,}/g, '\n\n' )
		.trim()
		.slice( 0, max );

const bool = ( value ) => true === value || 'true' === value;

/** A link the site can use, or #. */
export const safeLink = ( value ) => {
	const link = text( value, L.link );
	return /^(#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test( link ) ? link : '#';
};

const ITEM_FIELDS = {
	icon: ( v ) => ( catalog.icons.includes( v ) ? v : 'circle-check' ),
	title: ( v ) => text( v, L.title ),
	text: ( v ) => text( v, L.itemText ),
	role: ( v ) => text( v, L.role ),
	value: ( v ) => text( String( v ?? '' ).replace( /[^0-9.]/g, '' ), L.value ),
	prefix: ( v ) => text( v, L.prefix ),
	suffix: ( v ) => text( v, L.suffix ),
	price: ( v ) => text( v, L.price ),
	period: ( v ) => text( v, L.period ),
	features: ( v ) => ( Array.isArray( v ) ? v : [] ).map( ( f ) => text( f, L.feature ) ).filter( Boolean ).slice( 0, 8 ),
	buttonLabel: ( v ) => text( v, L.buttonLabel ),
	link: ( v ) => safeLink( v ),
	highlighted: bool,
	image: ( v ) => ( { query: text( v?.query, L.query ), alt: text( v?.alt, L.alt ) } ),
};

/** Whether the blocks a section needs are active (Pro sections need DigiBlocks Pro). */
export const sectionAvailable = ( type ) => !! catalog.sections[ type ] && ( catalog.sections[ type ].requires || [] ).every( ( name ) => window.wp.blocks.getBlockType( name ) );

/**
 * One section, cleaned, or null when nothing usable is left.
 *
 * @param {Object} raw Section from the AI.
 * @return {Object|null} Section.
 */
export const cleanSection = ( raw ) => {
	const def = raw && catalog.sections[ raw.type ];
	if ( ! def || ! sectionAvailable( raw.type ) ) {
		return null;
	}
	const section = {
		type: raw.type,
		tone: catalog.tones[ raw.tone ] ? raw.tone : 'light',
	};
	for ( const field of Object.keys( def.fields ) ) {
		const value = raw[ field ];
		if ( 'layout' === field ) {
			section.layout = catalog.layouts.includes( value ) ? value : DEFAULT_LAYOUT[ raw.type ] || 'centered';
		} else if ( 'buttons' === field ) {
			section.buttons = ( Array.isArray( value ) ? value : [] )
				.map( ( b ) => ( { label: text( b?.label, L.label ), link: safeLink( b?.link ) } ) )
				.filter( ( b ) => b.label )
				.slice( 0, 'content' === raw.type ? 1 : 2 );
		} else if ( 'image' === field ) {
			section.image = { query: text( value?.query, L.query ), alt: text( value?.alt, L.alt ) };
		} else if ( 'columns' === field ) {
			section.columns = Math.min( 4, Math.max( 2, parseInt( value, 10 ) || 3 ) );
		} else if ( 'form' === field ) {
			section.form = bool( value );
		} else {
			section[ field ] = text( value, L[ field ] || L.text );
		}
	}
	if ( def.items ) {
		section.items = ( Array.isArray( raw.items ) ? raw.items : [] )
			.map( ( item ) => Object.fromEntries( Object.keys( def.items.fields ).map( ( field ) => [ field, ITEM_FIELDS[ field ]( item?.[ field ] ) ] ) ) )
			.filter( ( item ) => item.title || item.text || item.value )
			.slice( 0, def.items.max );
		if ( def.items.min > 0 && ! section.items.length ) {
			return null;
		}
	}
	if ( [ 'hero', 'cta' ].includes( raw.type ) && ! section.heading ) {
		return null;
	}
	return section;
};

/**
 * A page answer, cleaned. The first section is always a hero.
 *
 * @param {Object} answer Answer from the AI.
 * @return {Array} Sections.
 */
export const cleanPage = ( answer ) => {
	const sections = ( Array.isArray( answer?.sections ) ? answer.sections : [] ).map( cleanSection ).filter( Boolean ).slice( 0, 9 );
	const hero = sections.findIndex( ( s ) => 'hero' === s.type );
	if ( hero > 0 ) {
		sections.unshift( sections.splice( hero, 1 )[ 0 ] );
	}
	return sections;
};

export { catalog };
