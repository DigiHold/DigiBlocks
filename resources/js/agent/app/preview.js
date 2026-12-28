/**
 * Real preview of the site: the site itself renders each draft inside its theme, with the header, the footer and
 * the fonts of the draft design, in a frame with one tab per page and a desktop or phone width.
 */
import { draftUrl } from '../api';

const { __, _x, sprintf } = window.wp.i18n;
const { useLayoutEffect, useRef, useState } = window.wp.element;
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

/**
 * Preview.
 *
 * @param {Object} props        Props.
 * @param {Array}  props.drafts [ { title, path, link, version } ] of the pages built.
 */
export const Preview = ( { drafts } ) => {
	const [ tab, setTab ] = useState( 0 );
	const [ device, setDevice ] = useState( 'desktop' );
	const [ shown, setShown ] = useState( '' );
	const [ size, setSize ] = useState( { width: 0, height: 0 } );
	const frame = useRef();
	const current = drafts[ Math.min( tab, drafts.length - 1 ) ];
	const url = `${ draftUrl( current.link ) }&v=${ current.version || 0 }`;

	// The frame keeps the page at its real width and scales it down to the panel.
	useLayoutEffect( () => {
		const node = frame.current;
		const measure = () => setSize( { width: node.clientWidth, height: node.clientHeight } );
		measure();
		const observer = new window.ResizeObserver( measure );
		observer.observe( node );
		return () => observer.disconnect();
	}, [] );

	/** The links between the drafts change the tab, since their real addresses exist only once published. */
	const follow = ( event ) => {
		setShown( `${ device }${ url }` );
		const page = event.target.contentDocument;
		page?.addEventListener( 'click', ( click ) => {
			const link = click.target.closest?.( 'a[href]' );
			if ( ! link || link.getAttribute( 'href' ).startsWith( '#' ) ) {
				return;
			}
			click.preventDefault();
			const next = drafts.findIndex( ( draft ) => draft.path === link.getAttribute( 'href' ) );
			if ( next >= 0 ) {
				setTab( next );
			}
		} );
	};

	const width = WIDTH[ device ];
	const scale = size.width ? Math.min( 1, size.width / width ) : 1;
	return (
		<figure className={ `dbx-preview is-${ device }` } aria-label={ __( 'Preview of your drafts', 'digiblocks' ) }>
			<div className="dbx-preview__bar">
				<div className="dbx-preview__tabs" role="tablist" aria-label={ __( 'Pages', 'digiblocks' ) }>
					{ drafts.map( ( p, i ) => (
						<button type="button" role="tab" key={ p.path } aria-selected={ p === current } onClick={ () => setTab( i ) }>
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
				<iframe
					key={ device + url }
					title={ sprintf( /* translators: %s: page title. */ __( 'Preview of the page %s', 'digiblocks' ), current.title ) }
					src={ url }
					onLoad={ follow }
					style={ {
						width,
						height: size.height ? size.height / scale : 800,
						transform: `scale(${ scale })`,
						left: Math.max( 0, ( size.width - width * scale ) / 2 ),
					} }
				/>
				{ shown !== device + url && (
					<div className="dbx-preview__loading">
						<Spinner />
					</div>
				) }
			</div>
		</figure>
	);
};
