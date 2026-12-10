/**
 * Creates DigiBlocks blocks with createBlock, so each one is saved by its own
 * save code exactly as if a person had inserted it. Attribute objects are
 * merged onto the block's defaults, and every block gets a unique id.
 */
const isObject = ( value ) => value && 'object' === typeof value && ! Array.isArray( value );

const merge = ( base, over ) => {
	if ( ! isObject( base ) || ! isObject( over ) ) {
		return over;
	}
	const out = { ...base };
	for ( const [ key, value ] of Object.entries( over ) ) {
		out[ key ] = isObject( value ) && isObject( base[ key ] ) ? merge( base[ key ], value ) : value;
	}
	return out;
};

/** A new id in the format the blocks give themselves in the editor. */
export const newId = () => {
	window.digiBlocksUsedIds = window.digiBlocksUsedIds || new Set();
	let id = '';
	while ( id.length !== 14 || window.digiBlocksUsedIds.has( id ) ) {
		id = 'digi-' + Math.random().toString( 36 ).slice( 2, 11 );
	}
	window.digiBlocksUsedIds.add( id );
	return id;
};

/**
 * One block.
 *
 * @param {string} name       Block name.
 * @param {Object} attributes Attributes, objects merged onto the defaults.
 * @param {Array}  inner      Inner blocks.
 */
export const block = ( name, attributes = {}, inner = [] ) => {
	const type = window.wp.blocks.getBlockType( name );
	if ( ! type ) {
		throw new Error( `The block ${ name } is not active on this site.` );
	}
	const values = {};
	for ( const [ key, value ] of Object.entries( attributes ) ) {
		if ( undefined === value || ! type.attributes?.[ key ] ) {
			continue;
		}
		values[ key ] = merge( type.attributes[ key ].default, value );
	}
	if ( type.attributes?.id && ! values.id ) {
		values.id = newId();
	}
	return window.wp.blocks.createBlock( name, values, inner );
};

/** Escapes text from the AI before it goes in a block saved as HTML. */
export const esc = ( value ) => String( value ?? '' ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' );

/** { desktop, tablet, mobile } with plain values. */
export const rv = ( desktop, tablet = '', mobile = '' ) => ( { desktop, tablet, mobile } );

/** { desktop, tablet, mobile } of { value, unit }. */
export const size = ( desktop, tablet = '', mobile = '', unit = 'px' ) => ( {
	desktop: { value: desktop, unit },
	tablet: { value: tablet, unit: '' === tablet ? '' : unit },
	mobile: { value: mobile, unit: '' === mobile ? '' : unit },
} );

const sides = ( value, unit ) => {
	const [ top, right, bottom, left ] = Array.isArray( value ) ? value : null === value || undefined === value ? [ '', '', '', '' ] : [ value, value, value, value ];
	return { top, right, bottom, left, unit, isLinked: false };
};

/** Padding, margin, radius or border width for the three screen sizes. */
export const dims = ( desktop, tablet, mobile, unit = 'px' ) => ( {
	desktop: sides( desktop, unit ),
	tablet: sides( tablet, unit ),
	mobile: sides( mobile, unit ),
} );

/**
 * Typography object.
 *
 * @param {Object} options Sizes as [desktop, tablet, mobile] in `unit`, weight, line height, tracking in `trackingUnit`, transform.
 */
export const font = ( { sizes, unit = 'px', weight = '', lineHeight = '', tracking = '', trackingUnit = 'px', transform = 'none' } ) => ( {
	fontSize: size( sizes[ 0 ], sizes[ 1 ] ?? '', sizes[ 2 ] ?? '', unit ),
	fontWeight: weight,
	textTransform: transform,
	lineHeight: { desktop: { value: lineHeight, unit: 'em' }, tablet: { value: '', unit: 'em' }, mobile: { value: '', unit: 'em' } },
	letterSpacing: { desktop: { value: tracking, unit: trackingUnit }, tablet: { value: '', unit: trackingUnit }, mobile: { value: '', unit: trackingUnit } },
} );

/** Icon value in the format of the icon picker. */
export const icon = ( id ) => {
	const icons = window.digiBlocksAgent?.icons || {};
	const data = icons[ id ] || icons[ 'circle-check' ] || Object.values( icons )[ 0 ];
	if ( ! data ) {
		return null;
	}
	return {
		id: icons[ id ] ? id : 'circle-check',
		name: data.label,
		svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ data.width } ${ data.height }" width="1em" height="1em">
            <path d="${ data.path }"></path>
        </svg>`,
		style: 'solid',
		categories: [],
	};
};
