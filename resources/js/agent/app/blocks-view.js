/**
 * Blocks view: every DigiBlocks block, grouped by what it is for, with a
 * switch to hide the ones a site never uses from the editor. Changes save
 * on their own.
 */
import { appData } from './shell';

const { __, _x, sprintf } = window.wp.i18n;
const { useEffect, useRef, useState } = window.wp.element;
const { Button, FormToggle, SearchControl, __experimentalToggleGroupControl: ToggleGroupControl, __experimentalToggleGroupControlOption: ToggleGroupControlOption } = window.wp.components;
const apiFetch = window.wp.apiFetch;

const GROUPS = [
	{ id: 'layout', label: __( 'Layout', 'digiblocks' ), names: [ 'container', 'row', 'column', 'spacer', 'separator' ] },
	{ id: 'content', label: __( 'Text and media', 'digiblocks' ), names: [ 'heading', 'text', 'image', 'icon', 'icon-list', 'table', 'lottie', 'google-map', 'social-icons', 'social-share' ] },
	{ id: 'sections', label: __( 'Sections', 'digiblocks' ), names: [ 'buttons', 'button', 'icon-box', 'image-box', 'call-to-action', 'pricing-table', 'testimonials', 'team', 'counter', 'countdown', 'progress-bar', 'timeline', 'timeline-item', 'faq', 'accordion', 'forms', 'newsletter', 'money-back' ] },
	{ id: 'site', label: __( 'Header, footer and templates', 'digiblocks' ), test: ( name ) => ! /^(digi|woo)-/.test( name ) },
	{ id: 'shop', label: __( 'Shop', 'digiblocks' ), test: ( name ) => /^(digi|woo)-/.test( name ) },
];

const groupOf = ( name ) => ( GROUPS.find( ( g ) => g.names?.includes( name ) ) || GROUPS.find( ( g ) => g.test?.( name ) ) ).id;

const Icon = ( { icon } ) =>
	icon?.path ? (
		<svg className="dbx-icon" viewBox={ `0 0 ${ icon.viewbox }` } aria-hidden="true" focusable="false">
			<path d={ icon.path } />
		</svg>
	) : (
		<span className="dbx-icon" aria-hidden="true" />
	);

export const BlocksView = () => {
	const [ blocks, setBlocks ] = useState( () => appData().blocks || [] );
	const [ search, setSearch ] = useState( '' );
	const [ filter, setFilter ] = useState( 'all' );
	const [ saved, setSaved ] = useState( '' );
	const timer = useRef( null );
	const first = useRef( true );

	useEffect( () => {
		if ( first.current ) {
			first.current = false;
			return;
		}
		setSaved( __( 'Saving…', 'digiblocks' ) );
		clearTimeout( timer.current );
		timer.current = setTimeout( () => {
			apiFetch( { path: '/digiblocks/v1/update-blocks', method: 'POST', data: Object.fromEntries( blocks.map( ( b ) => [ b.name, b.active ] ) ) } )
				.then( () => setSaved( __( 'Saved', 'digiblocks' ) ) )
				.catch( () => setSaved( __( 'Not saved, check your connection and try again.', 'digiblocks' ) ) );
		}, 600 );
	}, [ blocks ] );

	const set = ( names, active ) => setBlocks( ( list ) => list.map( ( b ) => ( names.includes( b.name ) ? { ...b, active } : b ) ) );
	const term = search.trim().toLowerCase();
	const shown = blocks.filter( ( b ) => ( ! term || `${ b.title } ${ b.description }`.toLowerCase().includes( term ) ) && ( 'all' === filter || ( 'on' === filter ) === b.active ) );
	const off = blocks.filter( ( b ) => ! b.active ).length;

	return (
		<section className="dbx-page">
			<header className="dbx-page__head">
				<div>
					<h1>{ __( 'Blocks', 'digiblocks' ) }</h1>
					<p className="dbx-lead">
						{ off
							? sprintf( /* translators: 1: blocks on, 2: blocks hidden. */ __( '%1$d blocks are in the editor and %2$d are hidden. Visitors still see hidden blocks on your pages, but show one again before you edit a page that uses it.', 'digiblocks' ), blocks.length - off, off )
							: sprintf( /* translators: %d: number of blocks. */ __( 'All %d blocks are in the editor. Hide the ones you never use to keep the inserter short.', 'digiblocks' ), blocks.length ) }
					</p>
				</div>
				<span className="dbx-saved" aria-live="polite">
					{ saved }
				</span>
			</header>
			<div className="dbx-blockspage">
				<aside className="dbx-rail">
					<SearchControl __nextHasNoMarginBottom label={ __( 'Search blocks', 'digiblocks' ) } value={ search } onChange={ setSearch } />
					<ToggleGroupControl __nextHasNoMarginBottom __next40pxDefaultSize isBlock label={ __( 'Show', 'digiblocks' ) } hideLabelFromVision value={ filter } onChange={ ( value ) => setFilter( value || 'all' ) }>
						<ToggleGroupControlOption value="all" label={ __( 'All', 'digiblocks' ) } />
						<ToggleGroupControlOption value="on" label={ _x( 'Shown', 'filter of the list of blocks', 'digiblocks' ) } />
						<ToggleGroupControlOption value="off" label={ _x( 'Hidden', 'filter of the list of blocks', 'digiblocks' ) } />
					</ToggleGroupControl>
					<nav aria-label={ __( 'Block families', 'digiblocks' ) }>
						{ GROUPS.map( ( group ) => {
							const count = shown.filter( ( b ) => groupOf( b.name ) === group.id ).length;
							return count ? (
								<a key={ group.id } href={ `#dbx-group-${ group.id }` }>
									{ group.label } <span>{ count }</span>
								</a>
							) : null;
						} ) }
					</nav>
				</aside>
				<div className="dbx-blockspage__list">
					{ GROUPS.map( ( group ) => {
						const items = shown.filter( ( b ) => groupOf( b.name ) === group.id );
						if ( ! items.length ) {
							return null;
						}
						const allOn = items.every( ( b ) => b.active );
						return (
							<div className="dbx-blocks" key={ group.id } id={ `dbx-group-${ group.id }` }>
								<div className="dbx-blocks__head">
									<h2>{ group.label }</h2>
								<span className="dbx-note">{ sprintf( /* translators: 1: blocks shown, 2: blocks in the family. */ __( '%1$d of %2$d shown', 'digiblocks' ), items.filter( ( b ) => b.active ).length, items.length ) }</span>
									<Button variant="link" onClick={ () => set( items.map( ( b ) => b.name ), ! allOn ) }>
										{ allOn ? __( 'Hide all', 'digiblocks' ) : __( 'Show all', 'digiblocks' ) }
									</Button>
								</div>
								<ul>
									{ items.map( ( b ) => (
										<li key={ b.name } className={ b.active ? '' : 'is-off' }>
											<Icon icon={ b.icon } />
											<span className="dbx-blocks__text">
												<strong>
													{ b.title }
													{ b.pro && <em className="dbx-pro">Pro</em> }
												</strong>
												<span>{ b.description }</span>
											</span>
											<FormToggle aria-label={ sprintf( /* translators: %s: block name. */ __( 'Show %s in the editor', 'digiblocks' ), b.title ) } checked={ b.active } onChange={ () => set( [ b.name ], ! b.active ) } />
										</li>
									) ) }
								</ul>
							</div>
						);
					} ) }
				</div>
			</div>
		</section>
	);
};
