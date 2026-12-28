/**
 * The AI card shared by the Agent screen and the editor panel: which AI and
 * model write the pages and what a page costs. The key itself is typed on
 * the native Settings > Connectors screen, never in DigiBlocks.
 */
import { agentData, errorText, getStatus, saveRoles, usd } from './api';

const { __, sprintf } = window.wp.i18n;
const { useEffect, useState } = window.wp.element;
const { Button, Notice, SelectControl, Spinner } = window.wp.components;

/** Loads the status, and again when the user comes back from Connectors. */
export const useStatus = () => {
	const [ status, setStatus ] = useState( null );
	const [ error, setError ] = useState( '' );
	const load = () =>
		getStatus()
			.then( ( value ) => {
				setStatus( value );
				setError( '' );
			} )
			.catch( ( e ) => setError( errorText( e ) ) );
	useEffect( () => {
		load();
		window.addEventListener( 'focus', load );
		return () => window.removeEventListener( 'focus', load );
	}, [] );
	return { status, setStatus, error, reload: load };
};

/** Text model of a role (research or design) with its prices and label, or null. */
export const roleModel = ( status, role = 'design' ) => {
	const choice = status?.roles?.[ role ];
	const vendor = status?.vendors?.find( ( v ) => v.id === choice?.vendor );
	const model = vendor?.models?.find( ( m ) => m.id === choice?.model );
	return model ? { ...model, vendor: vendor.id, vendorLabel: vendor.label } : null;
};

/** Image choice: an AI model with its price, free photos, or nothing. */
export const imageChoice = ( status ) => {
	const choice = status?.roles?.image || {};
	if ( 'photos' === choice.vendor ) {
		return { value: 'photos', label: __( 'free photos', 'digiblocks' ), price: 0 };
	}
	if ( 'none' === choice.vendor ) {
		return { value: 'none', label: __( 'no images', 'digiblocks' ), price: 0 };
	}
	const model = status?.images?.find( ( m ) => m.vendor === choice.vendor && m.id === choice.model );
	return model ? { value: `${ model.vendor }:${ model.id }`, label: model.label, price: model.price, ai: true } : null;
};

/** How pictures are found: "ai", "photos" or "none". */
export const imageMode = ( status ) => {
	const image = imageChoice( status );
	return image?.ai ? 'ai' : image?.value || 'none';
};

/** The design model in use with its prices, or null (kept for the editor panel). */
export const currentModel = ( status ) => roleModel( status, 'design' );

/** Photographs of a home page and of each other page, on average. */
const PHOTOS = [ 10, 5 ];

/** Pages the agent plans when the owner leaves the choice to it. */
const USUAL_PAGES = 4;

/**
 * Estimated cost of a site: the brief, then for each page its texts, its photographs and its critique.
 *
 * @param {Object}  status Status of the agent.
 * @param {number}  pages  Pages asked for, 0 when the agent chooses.
 * @param {boolean} study  Whether sites of the trade are studied first.
 */
export const runCost = ( status, pages, study = false ) => {
	const count = pages || USUAL_PAGES;
	const design = roleModel( status, 'design' );
	const photo = imageChoice( status )?.price || 0;
	return ( study ? roleModel( status, 'research' )?.research || 0 : 0 ) + ( design?.direction || 0 ) + ( ( design?.page || 0 ) + ( design?.review || 0 ) ) * count + photo * ( PHOTOS[ 0 ] + PHOTOS[ 1 ] * ( count - 1 ) );
};

/** Estimated cost of a site whose texts an AI app already wrote: its photographs and its critiques. */
export const givenCost = ( status, pages ) => ( roleModel( status, 'design' )?.review || 0 ) * pages + ( imageChoice( status )?.price || 0 ) * ( PHOTOS[ 0 ] + PHOTOS[ 1 ] * ( pages - 1 ) );

/**
 * What the AI already cost today and this month, against the limits set in DigiBlocks > Settings,
 * with a warning when a run could pass what is left for today.
 *
 * @param {Object} props          Props.
 * @param {Object} props.spent    Spent and limits, in dollars, from the server.
 * @param {number} props.estimate Cost of the run about to start, 0 when none.
 * @param {boolean} props.canManage Whether this person can change the limits.
 */
export const SpentLine = ( { spent, estimate = 0, canManage = false } ) => {
	if ( ! spent ) {
		return null;
	}
	const left = Math.max( 0, spent.dayLimit - spent.day );
	return (
		<p className="dba-ai__spent">
			{ sprintf( /* translators: 1: spent today, 2: daily limit, 3: spent this month, 4: monthly limit. */ __( 'Your AI spent %1$s today, out of a %2$s daily limit, and %3$s this month, out of %4$s.', 'digiblocks' ), usd( spent.day ), usd( spent.dayLimit ), usd( spent.month ), usd( spent.monthLimit ) ) }{ ' ' }
			{ estimate > left && __( 'This run could pass what is left for today, so the agent will stop when the limit is reached.', 'digiblocks' ) }{ ' ' }
			{ canManage && <a href="admin.php?page=digiblocks-settings">{ __( 'Change the limits', 'digiblocks' ) }</a> }
		</p>
	);
};

/**
 * AI card: which model researches, which one designs, which one draws.
 *
 * @param {Object}  props             Props.
 * @param {Object}  props.state       Result of useStatus.
 * @param {number}  props.cost        Estimated cost of the run about to start.
 * @param {boolean} props.compact     Short version for the editor panel.
 * @param {boolean} props.collapsible One line with a Change link until opened.
 */
export const AiCard = ( { state, cost = 0, compact = false, collapsible = false } ) => {
	const { status, setStatus, error, reload } = state;
	const [ saving, setSaving ] = useState( false );
	const [ saveError, setSaveError ] = useState( '' );
	const [ open, setOpen ] = useState( false );
	if ( error ) {
		return <Notice status="error" isDismissible={ false }>{ error }</Notice>;
	}
	if ( ! status ) {
		return <Spinner />;
	}
	if ( status.unavailable ) {
		return <Notice status="warning" isDismissible={ false }>{ status.unavailable }</Notice>;
	}
	const connected = status.vendors.filter( ( v ) => v.connected );
	if ( ! connected.length ) {
		return (
			<div className="dba-ai dba-ai--empty">
				<p className="dba-ai__title">{ __( 'Connect your AI', 'digiblocks' ) }</p>
				<p>{ __( 'The agent writes with your own AI account: Claude, OpenAI or Gemini. Add its API key in Settings > Connectors, the WordPress screen every plugin shares, then come back here.', 'digiblocks' ) }</p>
				<div className="dba-row">
					<Button variant="primary" href={ agentData().connectorsUrl } target="_blank">
						{ __( 'Open Settings > Connectors', 'digiblocks' ) }
					</Button>
					<Button variant="tertiary" onClick={ reload }>
						{ __( 'I added my key', 'digiblocks' ) }
					</Button>
				</div>
			</div>
		);
	}
	const research = roleModel( status, 'research' );
	const design = roleModel( status, 'design' );
	const image = imageChoice( status );
	const choose = ( role, value ) => {
		setSaving( true );
		setSaveError( '' );
		saveRoles( { [ role ]: value } )
			.then( setStatus )
			.catch( ( e ) => setSaveError( errorText( e ) ) )
			.finally( () => setSaving( false ) );
	};
	const summary =
		research && design && image
			? sprintf( /* translators: 1: research model, 2: design model, 3: image model or "free photos" or "no images". */ __( 'Research with %1$s, design with %2$s, images with %3$s, paid to your own AI account.', 'digiblocks' ), research.label, design.label, image.label )
			: __( 'Choose the models of the agent.', 'digiblocks' );
	if ( compact ) {
		return (
			<p className="dba-ai__line">
				{ design ? sprintf( /* translators: 1: cost of one change, 2: model name. */ __( 'About %1$s a change with %2$s, paid to your AI account.', 'digiblocks' ), usd( design.section ), design.label ) : __( 'Choose the design model on the Agent screen.', 'digiblocks' ) }{ ' ' }
				{ status.canManage && <a href={ agentData().agentUrl }>{ __( 'Change', 'digiblocks' ) }</a> }
			</p>
		);
	}
	if ( collapsible && ! open && research && design && image ) {
		return (
			<>
				<p className="dba-ai__line">
					{ summary }{ ' ' }
					{ status.canManage && (
						<Button variant="link" onClick={ () => setOpen( true ) }>
							{ __( 'Change', 'digiblocks' ) }
						</Button>
					) }
				</p>
				<SpentLine spent={ status.spent } estimate={ cost } canManage={ status.canManage } />
			</>
		);
	}
	const textOptions = ( price, unit ) => [
		{ value: '', label: __( 'Choose a model', 'digiblocks' ), disabled: true },
		...connected.flatMap( ( v ) =>
			v.models.map( ( m ) => ( {
				value: `${ v.id }:${ m.id }`,
				label: sprintf( /* translators: 1: model name, 2: price, 3: what the price is for, 4: "recommended" or nothing. */ __( '%1$s, %2$s %3$s%4$s', 'digiblocks' ), m.label, usd( m[ price ] ), unit, m.recommended ? __( ' (recommended)', 'digiblocks' ) : '' ),
			} ) )
		),
	];
	const value = ( role ) => ( status.roles?.[ role ]?.vendor ? `${ status.roles[ role ].vendor }${ status.roles[ role ].model ? `:${ status.roles[ role ].model }` : '' }` : '' );
	const imageOptions = [
		{ value: '', label: __( 'Choose', 'digiblocks' ), disabled: true },
		...( status.images || [] ).map( ( m ) => ( {
			value: `${ m.vendor }:${ m.id }`,
			label: sprintf( /* translators: 1: model name, 2: price of one image, 3: "recommended" or nothing. */ __( '%1$s, %2$s an image%3$s', 'digiblocks' ), m.label, usd( m.price ), m.recommended ? __( ' (recommended)', 'digiblocks' ) : '' ),
		} ) ),
		...( status.photos ? [ { value: 'photos', label: __( 'Free photos (Unsplash, Pexels or Pixabay)', 'digiblocks' ) } ] : [] ),
		{ value: 'none', label: __( 'No images', 'digiblocks' ) },
	];
	return (
		<div className="dba-ai">
			<div className="dba-ai__choice dba-ai__choice--roles">
				<SelectControl
					__nextHasNoMarginBottom
					label={ __( 'Research', 'digiblocks' ) }
					help={ __( 'Studies sites of the same trade on the web, when you ask for it.', 'digiblocks' ) }
					value={ value( 'research' ) }
					disabled={ ! status.canManage || saving }
					options={ textOptions( 'research', __( 'a research', 'digiblocks' ) ) }
					onChange={ ( v ) => choose( 'research', v ) }
				/>
				<SelectControl
					__nextHasNoMarginBottom
					label={ __( 'Design', 'digiblocks' ) }
					help={ __( 'Writes the brief and every page, then judges its own captures.', 'digiblocks' ) }
					value={ value( 'design' ) }
					disabled={ ! status.canManage || saving }
					options={ textOptions( 'page', __( 'a page', 'digiblocks' ) ) }
					onChange={ ( v ) => choose( 'design', v ) }
				/>
				<SelectControl
					__nextHasNoMarginBottom
					label={ __( 'Images', 'digiblocks' ) }
					help={ __( 'Makes the photographs, saved in your media library.', 'digiblocks' ) }
					value={ value( 'image' ) }
					disabled={ ! status.canManage || saving }
					options={ imageOptions }
					onChange={ ( v ) => choose( 'image', v ) }
				/>
			</div>
			<p className="dba-ai__cost">
				{ ( ! research || ! design || ! image ) && `${ __( 'Choose a model for each role.', 'digiblocks' ) } ` }
				{ sprintf( /* translators: %s: date the prices were checked. */ __( 'The prices were checked on %s.', 'digiblocks' ), status.pricesDate ) }
			</p>
			<SpentLine spent={ status.spent } estimate={ research && design && image ? cost : 0 } canManage={ status.canManage } />
			{ saveError && <Notice status="error" isDismissible={ false }>{ saveError }</Notice> }
			<p className="dba-ai__key">
				<a href={ agentData().connectorsUrl } target="_blank" rel="noreferrer">
					{ __( 'Manage your AI keys in Settings > Connectors', 'digiblocks' ) }
				</a>
			</p>
		</div>
	);
};
