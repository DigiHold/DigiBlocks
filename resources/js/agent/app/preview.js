/**
 * Real preview of the site: the site itself renders the page inside its theme,
 * with its header, footer and fonts, in a frame with one tab per page and a
 * desktop or phone width. Before a build it shows a sample made from what the
 * owner typed (no AI call); after a build, the drafts themselves.
 */
import { previewPage } from '../api';
import { buildSections } from '../recipes';
import { makeTokens } from '../tokens';
import { cleanSection } from '../validate';

const { __, _x, sprintf } = window.wp.i18n;
const { useEffect, useLayoutEffect, useRef, useState } = window.wp.element;
const { Button, Spinner } = window.wp.components;
const { SVG, Path } = window.wp.primitives;

// Paths of the desktop and mobile icons of WordPress (@wordpress/icons).
const DESKTOP = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path d="M20.5 16h-.7V8c0-1.1-.9-2-2-2H6.2c-1.1 0-2 .9-2 2v8h-.7c-.8 0-1.5.7-1.5 1.5h20c0-.8-.7-1.5-1.5-1.5zM5.7 8c0-.3.2-.5.5-.5h11.6c.3 0 .5.2.5.5v7.6H5.7V8z" />
	</SVG>
);
const MOBILE = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path d="M15 4H9c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h6c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm.5 14c0 .3-.2.5-.5.5H9c-.3 0-.5-.2-.5-.5V6c0-.3.2-.5.5-.5h6c.3 0 .5.2.5.5v12zm-4.5-.5h2V16h-2v1.5z" />
	</SVG>
);

const WIDTH = { desktop: 1440, phone: 390 };

const ICONS = { about: 'user', services: 'briefcase', pricing: 'tag', faq: 'comments', contact: 'envelope', blog: 'pen', portfolio: 'image', team: 'users', menu: 'utensils' };
const iconFor = ( title ) => ICONS[ title.toLowerCase() ] || 'circle-check';

/** A short headline from what the owner wrote: the first sentence, nine words at most. */
const headline = ( about, siteName ) => {
	const first = ( about.split( /[.!?\n]/ )[ 0 ] || '' ).trim().split( /\s+/ );
	return first.length > 1 ? first.slice( 0, 9 ).join( ' ' ).replace( /[,;:]+$/, '' ) : siteName || __( 'Your site name', 'digiblocks' );
};

/** Sections that show the chosen page with the owner's own words. */
const sample = ( page, { siteName, about, audience, pages } ) => {
	const others = pages.filter( ( p ) => ! p.home && p.title !== page.title );
	const cta = { type: 'cta', tone: 'brand', heading: siteName || __( 'Your site name', 'digiblocks' ), text: '', buttons: others.slice( -1 ).map( ( p ) => ( { label: p.title, link: '#' } ) ) };
	if ( page.home ) {
		return [
			{ type: 'hero', tone: 'light', layout: 'centered', heading: headline( about, siteName ), text: audience || ( about.split( /(?<=[.!?])\s+/ )[ 1 ] || '' ).slice( 0, 180 ), buttons: others.slice( 0, 2 ).map( ( p ) => ( { label: p.title, link: '#' } ) ) },
			others.length > 1 && { type: 'features', tone: 'muted', heading: siteName || __( 'Your site name', 'digiblocks' ), columns: Math.min( 3, others.length ), items: others.slice( 0, 6 ).map( ( p ) => ( { icon: iconFor( p.title ), title: p.title, text: p.goal } ) ) },
			cta,
		].filter( Boolean );
	}
	return [
		{ type: 'hero', tone: 'light', layout: 'centered', heading: page.title, text: page.goal, buttons: [] },
		{ type: 'content', tone: 'muted', heading: siteName || page.title, text: about || __( 'What you tell the agent about your site becomes the text of your pages.', 'digiblocks' ) },
		cta,
	];
};

/** Draft address with WordPress's own preview flag. */
const draftUrl = ( link ) => `${ link }${ link.includes( '?' ) ? '&' : '?' }preview=true&digiblocks_frame=1`;

/**
 * Preview.
 *
 * @param {Object} props        Sample mode: siteName, about, audience, pages, preset, brand.
 * @param {Array}  props.drafts Draft mode: [ { title, link } ] of the pages built.
 */
export const Preview = ( { siteName, about = '', audience = '', pages = [], preset, brand, drafts = null } ) => {
	const tabs = drafts || pages;
	const [ tab, setTab ] = useState( 0 );
	const [ device, setDevice ] = useState( 'desktop' );
	const [ url, setUrl ] = useState( '' );
	const [ loading, setLoading ] = useState( true );
	const [ size, setSize ] = useState( { width: 0, height: 0 } );
	const frame = useRef();
	const shown = useRef( '' );
	const current = tabs[ Math.min( tab, tabs.length - 1 ) ] || { title: __( 'Home', 'digiblocks' ), home: true, goal: '' };

	// The frame keeps the page at its real width and scales it down to the panel.
	useLayoutEffect( () => {
		const node = frame.current;
		if ( ! node ) {
			return undefined;
		}
		const measure = () => setSize( { width: node.clientWidth, height: node.clientHeight } );
		measure();
		const observer = new window.ResizeObserver( measure );
		observer.observe( node );
		return () => observer.disconnect();
	}, [] );

	useEffect( () => {
		if ( drafts ) {
			if ( draftUrl( current.link ) !== shown.current ) {
				shown.current = draftUrl( current.link );
				setLoading( true );
				setUrl( shown.current );
			}
			return undefined;
		}
		const timer = setTimeout( () => {
			const sections = sample( current, { siteName, about: about.trim(), audience: audience.trim(), pages } ).map( cleanSection ).filter( Boolean );
			const blocks = buildSections( sections, makeTokens( { brand, preset } ) ).blocks;
			previewPage( window.wp.blocks.serialize( blocks ), current.title )
				.then( ( answer ) => {
					// The same blocks give the same address: the frame stays as it is.
					if ( answer.url !== shown.current ) {
						shown.current = answer.url;
						setLoading( true );
						setUrl( answer.url );
					}
				} )
				.catch( () => setLoading( false ) );
		}, 700 );
		return () => clearTimeout( timer );
	}, [ siteName, about, audience, pages, preset, brand, current.title, current.link ] );

	const width = WIDTH[ device ];
	const scale = size.width ? Math.min( 1, size.width / width ) : 1;
	return (
		<figure className={ `dbx-preview is-${ device }` } aria-label={ drafts ? __( 'Preview of your drafts', 'digiblocks' ) : __( 'Preview of your site with this style', 'digiblocks' ) }>
			<div className="dbx-preview__bar">
				<div className="dbx-preview__tabs" role="tablist" aria-label={ __( 'Pages', 'digiblocks' ) }>
					{ tabs.map( ( p, i ) => (
						<button type="button" role="tab" key={ `${ p.title }-${ i }` } aria-selected={ p.title === current.title } onClick={ () => setTab( i ) }>
							{ p.title }
						</button>
					) ) }
				</div>
				<div className="dbx-preview__devices">
					<Button icon={ DESKTOP } label={ __( 'Desktop', 'digiblocks' ) } isPressed={ 'desktop' === device } onClick={ () => setDevice( 'desktop' ) } size="compact" />
					<Button icon={ MOBILE } label={ _x( 'Phone', 'device', 'digiblocks' ) } isPressed={ 'phone' === device } onClick={ () => setDevice( 'phone' ) } size="compact" />
				</div>
			</div>
			<div className="dbx-preview__page" ref={ frame }>
				{ url && (
					<iframe
						key={ device }
						title={ sprintf( /* translators: %s: page title. */ __( 'Preview of the page %s', 'digiblocks' ), current.title ) }
						src={ url }
						onLoad={ () => setLoading( false ) }
						style={ {
							width,
							height: size.height ? size.height / scale : 800,
							transform: `scale(${ scale })`,
							left: Math.max( 0, ( size.width - width * scale ) / 2 ),
						} }
					/>
				) }
				{ loading && (
					<div className="dbx-preview__loading">
						<Spinner />
					</div>
				) }
			</div>
		</figure>
	);
};
