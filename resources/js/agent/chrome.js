/**
 * The header and the footer of the site, made of WordPress blocks so the Site Editor can change them,
 * with the colors and fonts every page shares.
 */
import { agentData, slugify } from './api';
import { makeLook } from './look';

const { __ } = window.wp.i18n;

const html = ( text ) => String( text ?? '' ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );

/** Attributes in a block comment, escaped the way WordPress does it. */
const attrs = ( value ) => JSON.stringify( value ).replace( /--/g, '\\u002d\\u002d' ).replace( /</g, '\\u003c' ).replace( />/g, '\\u003e' ).replace( /&/g, '\\u0026' ).replace( /\\"/g, '\\u0022' );

const group = ( classes, inner ) => `<!-- wp:group ${ attrs( { className: classes, layout: { type: 'default' } } ) } -->\n<div class="wp-block-group ${ classes }">${ inner }</div>\n<!-- /wp:group -->`;

const paragraph = ( text, classes = '' ) => ( text ? `<!-- wp:paragraph${ classes ? ` ${ attrs( { className: classes } ) }` : '' } -->\n<p${ classes ? ` class="${ classes }"` : '' }>${ text }</p>\n<!-- /wp:paragraph -->` : '' );

const link = ( { title, path } ) => `<!-- wp:navigation-link ${ attrs( { label: html( title ), kind: 'custom', url: path, isTopLevelLink: true } ) } /-->`;

const button = ( label, path ) =>
	label ? `<!-- wp:buttons -->\n<div class="wp-block-buttons"><!-- wp:button -->\n<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="${ html( path ) }">${ html( label ) }</a></div>\n<!-- /wp:button --></div>\n<!-- /wp:buttons -->` : '';

/** The page the main button leads to: the one made to get in touch or to book, otherwise the last one. */
const target = ( pages ) => pages.find( ( page ) => /contact|reserv|réserv|book|rendez|visit|devis|quote|order|command|kontakt|contatt|contatto|prenot/i.test( page.title ) ) || pages[ pages.length - 1 ];

/**
 * Links to the scenes of a site of one page, in the order of the page. Empty when the site has several pages.
 * The forms and the address have theirs even when the menu does not name them, since buttons lead there.
 *
 * @param {Object} direction Art direction.
 * @return {Array} title (empty out of the menu), path, type and place of each scene.
 */
export const sceneLinks = ( direction ) => {
	const pages = direction?.pages || [];
	const links = 1 === pages.length ? pages[ 0 ].scenes.map( ( { menu, type }, at ) => ( { title: menu, path: `/#${ slugify( menu || type ) }`, type, at } ) ).filter( ( one ) => one.title || [ 'signup', 'reach', 'visit' ].includes( one.type ) ) : [];
	return links.filter( ( one, i ) => i === links.findIndex( ( other ) => other.path === one.path ) );
};

/** The scene the main button leads to on a site of one page: the planned one, otherwise a form, otherwise the last one. */
export const mainScene = ( direction, links ) =>
	links.find( ( one ) => one.path === `/#${ slugify( direction.actionTo ) }` ) || [ 'reach', 'signup', 'visit' ].map( ( type ) => links.find( ( one ) => one.type === type ) ).find( Boolean ) || links[ links.length - 1 ];

/**
 * The draft design of the site.
 *
 * @param {Object} direction Art direction.
 * @param {Array}  pages     Pages with their title and planned path, the home page first.
 * @param {string} name      Name of the site.
 * @return {Object} What the design route takes.
 */
export const siteDesign = ( direction, pages, name ) => {
	const L = makeLook( direction.look, {} );
	const { paper, tint, ink, accent } = L.tones;
	const { header, footer } = direction.look;
	const scenes = sceneLinks( direction );
	const named = scenes.filter( ( one ) => one.title );
	const inner = scenes.length ? named : pages.filter( ( page ) => ! page.home );
	const last = scenes.length ? mainScene( direction, scenes ) : target( inner );
	const contact = direction.contact || {};
	const phone = contact.phone && `<a href="tel:${ html( contact.phone.replace( /[^+\d]/g, '' ) ) }">${ html( contact.phone ) }</a>`;
	const email = contact.email && `<a href="mailto:${ html( contact.email ) }">${ html( contact.email ) }</a>`;
	const details = [ contact.address && html( contact.address ), phone, email, contact.hours && html( contact.hours ) ].filter( Boolean );
	// The button already leads to its page, so the menu does not say it twice when it is long.
	const menu = inner.length > 4 && direction.action ? inner.filter( ( page ) => page !== last ) : inner;
	return {
		name,
		tagline: direction.brand?.tagline || '',
		colors: { ground: paper.bg, tint: tint.bg, ink: paper.heading, accent: accent.bg, 'on-accent': accent.heading, 'on-button': paper.button.color, deep: ink.bg, light: ink.heading },
		fonts: {
			display: { family: L.display.name, weight: Number( L.display.weight ), upper: L.display.upper, tracking: L.display.tracking },
			body: { family: L.body.name, weight: 400 },
		},
		radius: { sharp: 0, soft: 10, round: 28 }[ L.corners ] || 0,
		header: group( `dgs-header dgs-header-${ header } dgs-buttons-${ L.buttons }${ L.lit ? ' dgs-header-lit' : '' }`, `<!-- wp:site-title {"level":0} /-->\n\n${ menu.length ? `<!-- wp:navigation {"overlayMenu":"${ 'sign' === header ? 'always' : 'mobile' }","layout":{"type":"flex"}} -->\n${ menu.map( link ).join( '\n' ) }\n<!-- /wp:navigation -->` : '' }\n\n${ last ? button( direction.action, last.path ) : '' }` ),
		footer: group(
			`dgs-footer${ 'paper' === footer ? ' dgs-footer-paper' : '' }`,
			group(
				'dgs-footer-top',
				[
					paragraph( html( direction.closing || direction.brand?.tagline || name ), 'dgs-footer-line' ),
					`<!-- wp:list -->\n<ul class="wp-block-list">${ ( named.length ? named : pages ).map( ( page ) => `<!-- wp:list-item -->\n<li><a href="${ html( page.path ) }">${ html( page.title ) }</a></li>\n<!-- /wp:list-item -->` ).join( '' ) }</ul>\n<!-- /wp:list -->`,
					details.length ? group( 'dgs-footer-contact', details.map( ( one ) => paragraph( one ) ).join( '\n\n' ) ) : '',
				]
					.filter( Boolean )
					.join( '\n\n' )
			) +
				'\n\n' +
				group( 'dgs-footer-end', `<!-- wp:site-title {"level":0} /-->\n\n${ paragraph( html( direction.brand?.tagline ) ) }` )
		),
	};
};

/** Name of the site: the one of the direction, or the one WordPress has. */
export const siteName = ( direction ) => direction?.brand?.name || agentData().site?.name || __( 'My site', 'digiblocks' );
