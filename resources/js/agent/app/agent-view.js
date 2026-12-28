/**
 * Agent view: "Build my site". The owner says which site they want in a few words, the agent writes the brief,
 * builds every page with its photographs, corrects each one once, and leaves a site ready to go online.
 */
import { agentData, errorText, publishSite, unpublishSite, usd } from '../api';
import { givenRun, makeRun } from '../build';
import { AiCard, givenCost, imageChoice, imageMode, roleModel, runCost, useStatus } from '../ui';
import { finishContent, registerPending } from '../pending';
import { Preview } from './preview';
import { OptinCard } from './optin';
import { appData } from './shell';

const { __, _n, sprintf } = window.wp.i18n;
const { useEffect, useRef, useState } = window.wp.element;
const { Button, CheckboxControl, Notice, RadioControl, TextControl, TextareaControl } = window.wp.components;
const apiFetch = window.wp.apiFetch;

const PAGES = [
	{ title: __( 'Home', 'digiblocks' ), goal: '', on: true },
	{ title: __( 'About', 'digiblocks' ), goal: __( 'Who is behind the site, why they do it, and why visitors can trust them.', 'digiblocks' ), on: true },
	{ title: __( 'Services', 'digiblocks' ), goal: __( 'What is offered, for whom, and how it works.', 'digiblocks' ), on: true },
	{ title: __( 'Pricing', 'digiblocks' ), goal: __( 'The plans or prices, and what each one includes.', 'digiblocks' ), on: false },
	{ title: __( 'FAQ', 'digiblocks' ), goal: __( 'The questions visitors ask before they buy or get in touch.', 'digiblocks' ), on: false },
	{ title: __( 'Contact', 'digiblocks' ), goal: __( 'How to get in touch.', 'digiblocks' ), on: true },
];

/** The last site built in this browser, so closing the tab never loses it. */
const STORE = 'digiblocks-agent-site';

const remembered = () => {
	try {
		const last = JSON.parse( window.localStorage.getItem( STORE ) );
		if ( ! last?.run?.direction ) {
			return null;
		}
		// What was under way when the tab closed is not anymore.
		last.run.pages = last.run.pages.map( ( page ) => ( [ 'done', 'error' ].includes( page.state ) ? page : { ...page, state: 'stopped' } ) );
		return last;
	} catch ( error ) {
		return null;
	}
};

const remember = ( value ) => {
	try {
		if ( value ) {
			window.localStorage.setItem( STORE, JSON.stringify( value ) );
		} else {
			window.localStorage.removeItem( STORE );
		}
	} catch ( error ) {
		// A browser without storage only forgets the site when the tab closes.
	}
};

/** Pages an AI app wrote over MCP, with sections still to build. */
const Waiting = ( { state, onBuild } ) => {
	const pages = state.status?.waiting || [];
	const [ done, setDone ] = useState( {} );
	const [ busy, setBusy ] = useState( false );
	if ( ! pages.length ) {
		return null;
	}
	const site = state.status.brief?.direction && givenRun( state.status.brief.direction, pages );
	const finish = async () => {
		if ( site ) {
			onBuild( site );
			return;
		}
		setBusy( true );
		for ( const page of pages ) {
			const path = `/wp/v2/${ 'post' === page.type ? 'posts' : 'pages' }/${ page.id }`;
			try {
				const post = await apiFetch( { path: `${ path }?context=edit` } );
				await apiFetch( { path, method: 'POST', data: { content: await finishContent( post.content.raw, imageMode( state.status ) ) } } );
				setDone( ( d ) => ( { ...d, [ page.id ]: 'ok' } ) );
			} catch ( error ) {
				setDone( ( d ) => ( { ...d, [ page.id ]: errorText( error ) } ) );
			}
		}
		setBusy( false );
		state.reload();
	};
	return (
		<div className="dbx-waiting">
			<p>
				{ sprintf( /* translators: %d: number of pages. */ _n( 'An AI app wrote %d page that still needs its blocks:', 'An AI app wrote %d pages that still need their blocks:', pages.length, 'digiblocks' ), pages.length ) }{ ' ' }
				{ pages.map( ( page, i ) => (
					<span key={ page.id }>
						{ i > 0 && ', ' }
						<a href={ agentData().editUrl + page.id }>{ page.title || __( '(no title)', 'digiblocks' ) }</a>
						{ done[ page.id ] && ` (${ 'ok' === done[ page.id ] ? __( 'built', 'digiblocks' ) : done[ page.id ] })` }
					</span>
				) ) }
			</p>
			<Button variant="secondary" isBusy={ busy } disabled={ busy } onClick={ finish }>
				{ site ? __( 'Build the site', 'digiblocks' ) : __( 'Build them now', 'digiblocks' ) }
			</Button>
			{ site && <p>{ sprintf( /* translators: %s: cost. */ __( 'DigiBlocks takes the photographs, makes the header and the footer, then judges and corrects each page. About %s on your AI account.', 'digiblocks' ), usd( givenCost( state.status, site.pages.length ) ) ) }</p> }
		</div>
	);
};

/** What a page is going through, in words. */
const stateOf = ( page ) => {
	if ( 'done' === page.state ) {
		if ( page.score ) {
			return page.fixes
				? sprintf( /* translators: 1: score out of 10, 2: number of sections. */ _n( 'The critique gave it %1$s out of 10, then corrected %2$d section.', 'The critique gave it %1$s out of 10, then corrected %2$d sections.', page.fixes, 'digiblocks' ), page.score.toFixed( 1 ), page.fixes )
				: sprintf( /* translators: %s: score out of 10. */ __( 'The critique gave it %s out of 10 and changed nothing.', 'digiblocks' ), page.score.toFixed( 1 ) );
		}
		return sprintf( /* translators: %s: reason. */ __( 'The page is written, but it was not judged. %s', 'digiblocks' ), page.unjudged || '' );
	}
	if ( 'photos' === page.state && page.photos?.[ 1 ] ) {
		return sprintf( /* translators: 1: photographs done, 2: photographs in all. */ __( 'Taking the photographs, %1$d of %2$d', 'digiblocks' ), page.photos[ 0 ], page.photos[ 1 ] );
	}
	return {
		waiting: __( 'Waiting for its turn', 'digiblocks' ),
		writing: __( 'Writing the page', 'digiblocks' ),
		photos: __( 'Taking the photographs', 'digiblocks' ),
		saving: __( 'Saving the draft', 'digiblocks' ),
		judging: __( 'Looking at the page as a visitor would', 'digiblocks' ),
		fixing: __( 'Correcting what the critique found', 'digiblocks' ),
		stopped: __( 'Not written yet', 'digiblocks' ),
		error: page.error,
	}[ page.state ];
};

const Step = ( { title, state, text, children } ) => (
	<li className={ `is-${ state }` }>
		<span className="dbx-steps__title">{ title }</span>
		<span className="dbx-steps__state">{ text }</span>
		{ children }
	</li>
);

/** The brief cut at its empty lines. A short first line without a full stop is the title of what follows. */
const briefBlocks = ( brief ) =>
	String( brief || '' )
		.split( /\n\s*\n/ )
		.map( ( one ) => one.trim() )
		.filter( Boolean )
		.map( ( one ) => {
			const [ first, ...rest ] = one.split( '\n' );
			return first.length < 70 && ! /[.!?;,]$/.test( first ) ? { title: first.replace( /:$/, '' ).trim(), text: rest.join( '\n' ).trim() } : { title: '', text: one };
		} );

/** The brief the agent wrote from the few words of the owner. */
const Brief = ( { direction } ) => {
	const { look } = direction;
	return (
		<div className="dbx-brief">
			<p className="dbx-brief__concept" style={ { background: look.palette.deep || look.palette.ink, color: look.palette.ground } }>
				{ direction.concept }
			</p>
			{ briefBlocks( direction.brief ).map( ( { title, text }, i ) => (
				<div key={ i }>
					{ title && <h3>{ title }</h3> }
					{ text && <p>{ text }</p> }
				</div>
			) ) }
			<dl>
				<dt>{ __( 'Signature', 'digiblocks' ) }</dt>
				<dd>{ direction.signature }</dd>
				<dt>{ __( 'Fonts', 'digiblocks' ) }</dt>
				<dd>{ look.display === look.body ? look.display : `${ look.display }, ${ look.body }` }</dd>
				<dt>{ __( 'Colors', 'digiblocks' ) }</dt>
				<dd className="dbx-brief__colors">
					{ Object.entries( look.palette ).map( ( [ name, color ] ) => (
						<span key={ name } style={ { background: color } } title={ color } />
					) ) }
				</dd>
				<dt>{ __( 'Pages', 'digiblocks' ) }</dt>
				<dd>{ direction.pages.map( ( page ) => page.title ).join( ', ' ) }</dd>
			</dl>
		</div>
	);
};

/** The one step that changes what visitors see, and its undo. */
const Publish = ( { run, engine, state } ) => {
	const site = state.status?.site;
	const [ name, setName ] = useState( run.name );
	const [ theme, setTheme ] = useState( null );
	const [ home, setHome ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	if ( ! site ) {
		return null;
	}
	if ( ! state.status.canManage ) {
		return <p className="dbx-note">{ __( 'An administrator of this site can put it online from this screen.', 'digiblocks' ) }</p>;
	}
	const withTheme = theme ?? site.fresh;
	const withHome = home ?? site.fresh;
	const act = async ( task ) => {
		setBusy( true );
		setError( '' );
		try {
			await task();
			await state.reload();
		} catch ( problem ) {
			setError( errorText( problem ) );
		}
		setBusy( false );
	};
	if ( site.undo ) {
		return (
			<div className="dbx-publish">
				<div className="dba-row">
					<Button variant="primary" href={ site.address } target="_blank">
						{ __( 'See the site', 'digiblocks' ) }
					</Button>
					<Button variant="secondary" isBusy={ busy } disabled={ busy } onClick={ () => act( unpublishSite ) }>
						{ __( 'Undo', 'digiblocks' ) }
					</Button>
				</div>
				{ error && <Notice status="error" isDismissible={ false }>{ error }</Notice> }
			</div>
		);
	}
	return (
		<div className="dbx-publish">
			<TextControl
				__nextHasNoMarginBottom
				label={ __( 'Name of the site', 'digiblocks' ) }
				help={ run.direction.brand.invented ? __( 'The agent made this name up, so write the real one here.', 'digiblocks' ) : undefined }
				value={ name }
				onChange={ setName }
			/>
			<CheckboxControl __nextHasNoMarginBottom label={ sprintf( /* translators: %s: page title. */ __( 'Make %s the home page of the site', 'digiblocks' ), run.pages[ 0 ].title ) } checked={ withHome } onChange={ setHome } />
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ site.block ? __( 'Use this name, header, footer, colors and fonts on the whole site', 'digiblocks' ) : __( 'Use this name, these colors and these fonts on the whole site', 'digiblocks' ) }
				help={ site.block ? undefined : __( 'The header and the footer stay the ones of your theme, because it is not a block theme.', 'digiblocks' ) }
				checked={ withTheme }
				onChange={ setTheme }
			/>
			<Button
				variant="primary"
				isBusy={ busy }
				disabled={ busy }
				onClick={ () =>
					act( async () => {
						if ( name.trim() !== run.name ) {
							await engine().rename( name.trim() );
						}
						await publishSite( { pages: run.pages.filter( ( page ) => page.id ).map( ( { id, path, home: first } ) => ( { id, path, home: first } ) ), home: withHome, theme: withTheme } );
					} )
				}
			>
				{ __( 'Publish the site', 'digiblocks' ) }
			</Button>
			<p className="dbx-note">{ __( 'One click undoes it.', 'digiblocks' ) }</p>
			{ error && <Notice status="error" isDismissible={ false }>{ error }</Notice> }
		</div>
	);
};

const Progress = ( { run, running, engine, state, onRestart } ) => {
	const { brief, study, direction, pages } = run;
	const drafts = pages.filter( ( page ) => page.link && ! [ 'writing', 'photos', 'saving' ].includes( page.state ) );
	const spent = ( brief.cost || 0 ) + ( study?.cost || 0 ) + pages.reduce( ( sum, page ) => sum + ( page.cost || 0 ), 0 );
	const problems = [ brief, study, ...pages ].filter( ( one ) => one && [ 'error', 'stopped' ].includes( one.state ) );
	const limited = ! running && [ brief, study, ...pages ].some( ( one ) => one?.limit );
	const ready = ! running && ! problems.length;
	let title = __( 'The agent is building your site', 'digiblocks' );
	let lead = __( 'Keep this tab open. A site of 4 pages takes about 15 minutes.', 'digiblocks' );
	if ( ready && state.status?.site?.undo ) {
		title = __( 'Your site is online', 'digiblocks' );
		lead = __( 'You can undo it at any time: the pages become drafts again, and the home page, the header, the footer and the name come back as they were.', 'digiblocks' );
	} else if ( ready ) {
		title = __( 'Your site is ready', 'digiblocks' );
		lead = __( 'Everything is still a draft. Read each page, then put the site online.', 'digiblocks' );
	} else if ( limited ) {
		title = __( 'The agent stopped at your AI spending limit', 'digiblocks' );
		lead = __( 'Nothing more was sent to your AI. You can raise the limit in DigiBlocks > Settings, then go on from here.', 'digiblocks' );
	} else if ( ! running ) {
		title = __( 'The site is not finished', 'digiblocks' );
		lead = __( 'What is done is saved. Go on from the step that stopped.', 'digiblocks' );
	}
	// A newsletter needs the service that keeps its list.
	const joins = direction?.pages?.some( ( page ) => page.scenes?.some( ( scene ) => 'signup' === scene.type ) ) && ! state.status?.newsletter;
	const missing = [ ...( direction?.missing || [] ), ...( joins ? [ __( 'The service that keeps your newsletter list, to connect in DigiBlocks > Settings', 'digiblocks' ) ] : [] ) ];
	return (
		<section className={ `dbx-run${ direction ? ' has-preview' : '' }` }>
			<div className="dbx-run__steps">
				<h1>{ title }</h1>
				<p className="dbx-lead">{ lead }</p>
				{ ready && <Publish run={ run } engine={ engine } state={ state } /> }
				{ ! running && problems.length > 0 && (
					<p>
						<Button variant="primary" onClick={ () => engine().start() }>
							{ __( 'Go on', 'digiblocks' ) }
						</Button>
					</p>
				) }
				{ ready && missing.length > 0 && (
					<div className="dbx-missing">
						<h2>{ __( 'Still needed from you', 'digiblocks' ) }</h2>
						<ul>
							{ missing.map( ( item, i ) => (
								<li key={ i }>{ item }</li>
							) ) }
						</ul>
					</div>
				) }
				<ol className="dbx-steps">
					{ study && <Step title={ __( 'Study of the trade', 'digiblocks' ) } state={ study.state } text={ study.error || ( 'done' === study.state ? __( 'The notes are ready', 'digiblocks' ) : __( 'Studying sites of the same trade on the web', 'digiblocks' ) ) } /> }
					<Step title={ __( 'Brief', 'digiblocks' ) } state={ brief.state } text={ brief.error || ( 'done' === brief.state ? __( 'The idea, the look and the plan of every page are decided', 'digiblocks' ) : __( 'Turning your words into a complete brief', 'digiblocks' ) ) } />
					{ pages.map( ( page ) => (
						<Step key={ page.path } title={ page.title } state={ page.state } text={ stateOf( page ) }>
							{ 'done' === page.state && (
								<Button variant="secondary" href={ agentData().editUrl + page.id }>
									{ __( 'Open in the editor', 'digiblocks' ) }
								</Button>
							) }
							{ [ 'error', 'stopped' ].includes( page.state ) && ! running && (
								<Button variant="secondary" onClick={ () => engine().again( page.path ) }>
									{ __( 'Try again', 'digiblocks' ) }
								</Button>
							) }
							{ 'done' === page.state && page.missed?.length > 0 && (
								<p className="dbx-steps__state">{ sprintf( /* translators: 1: number of photographs, 2: reason. */ _n( '%1$d photograph could not be taken. %2$s', '%1$d photographs could not be taken. %2$s', page.missed.length, 'digiblocks' ), page.missed.length, page.missed[ 0 ] ) }</p>
							) }
							{ page.defects?.length > 0 && (
								<details>
									<summary>{ __( 'What the critique said', 'digiblocks' ) }</summary>
									<p>{ page.verdict }</p>
									<ul>
										{ page.defects.map( ( defect, i ) => (
											<li key={ i }>{ defect }</li>
										) ) }
									</ul>
								</details>
							) }
						</Step>
					) ) }
				</ol>
				{ direction && drafts.length > 0 && (
					<details className="dbx-brief-fold">
						<summary>{ __( 'Read the brief', 'digiblocks' ) }</summary>
						<Brief direction={ direction } />
					</details>
				) }
				<p className="dbx-note">{ sprintf( /* translators: %s: amount spent. */ __( 'Spent on your AI account so far: %s.', 'digiblocks' ), usd( spent ) ) }</p>
				{ ! running && (
					<Button variant="tertiary" onClick={ onRestart }>
						{ __( 'Build another site', 'digiblocks' ) }
					</Button>
				) }
			</div>
			{ direction && <aside className="dbx-run__preview">{ drafts.length ? <Preview drafts={ drafts } /> : <Brief direction={ direction } /> }</aside> }
		</section>
	);
};

export const AgentView = () => {
	const state = useStatus();
	const last = useRef( remembered() );
	const [ about, setAbout ] = useState( '' );
	const [ audience, setAudience ] = useState( '' );
	const [ choose, setChoose ] = useState( 'agent' );
	const [ pages, setPages ] = useState( PAGES );
	const [ extra, setExtra ] = useState( '' );
	const [ color, setColor ] = useState( '' );
	const [ study, setStudy ] = useState( false );
	const [ run, setRun ] = useState( last.current?.run || null );
	const [ running, setRunning ] = useState( false );
	const wish = useRef( last.current?.wish || null );

	// Start from what the owner wrote last time.
	useEffect( () => {
		const brief = state.status?.brief;
		if ( brief?.about && ! about ) {
			setAbout( brief.about );
			setAudience( brief.audience );
		}
	}, [ state.status ] );

	// Leaving in the middle of a build stops it, so the browser asks first.
	useEffect( () => {
		if ( ! running ) {
			return undefined;
		}
		const ask = ( event ) => event.preventDefault();
		window.addEventListener( 'beforeunload', ask );
		return () => window.removeEventListener( 'beforeunload', ask );
	}, [ running ] );

	/** The agent on the current site, with each of its tasks shown as running. */
	const engine = ( from = run ) => {
		const made = makeRun( { ...wish.current, mode: imageMode( state.status ) }, from, ( next ) => {
			setRun( next );
			remember( { run: next, wish: wish.current } );
		} );
		const shown =
			( task ) =>
			async ( ...values ) => {
				setRunning( true );
				try {
					await task( ...values );
				} finally {
					setRunning( false );
					state.reload();
				}
			};
		return { start: shown( made.start ), again: shown( made.again ), rename: made.rename };
	};

	const chosen = 'owner' === choose ? pages.filter( ( page ) => page.on && page.title.trim() ) : [];
	const models = roleModel( state.status, 'design' ) && imageChoice( state.status ) && ( ! study || roleModel( state.status, 'research' ) );
	const ready = !! models && about.trim().length >= 8 && ( 'agent' === choose || chosen.length > 0 );
	const cost = runCost( state.status, chosen.length, study );

	const build = () => {
		wish.current = { about: about.trim(), audience: audience.trim(), color, study, plan: chosen.map( ( { title, goal } ) => ( { title, goal } ) ) };
		engine( null ).start();
	};

	if ( ! window.digiBlocksAgent ) {
		return (
			<section className="dbx-run">
				<h1>{ __( 'Build my site', 'digiblocks' ) }</h1>
				<Notice status="warning" isDismissible={ false }>
					{ appData().agentUnavailable || __( 'The agent cannot run on this site.', 'digiblocks' ) }
				</Notice>
				<p className="dbx-note">{ __( 'Your blocks and pages keep working as before, and the Blocks and Settings screens are here as usual.', 'digiblocks' ) }</p>
			</section>
		);
	}

	if ( run ) {
		return (
			<Progress
				run={ run }
				running={ running }
				engine={ engine }
				state={ state }
				onRestart={ () => {
					remember( null );
					setRun( null );
				} }
			/>
		);
	}

	return (
		<div className="dbx-ask">
			<h1>{ __( 'Build my site', 'digiblocks' ) }</h1>
			<p className="dbx-lead">{ __( 'Say which site you want in a few words. The agent writes the brief, takes the photographs, designs every page and corrects its own work, then you put the site online.', 'digiblocks' ) }</p>
			<Waiting
				state={ state }
				onBuild={ ( site ) => {
					registerPending();
					wish.current = { about: site.direction.concept, given: true, plan: [] };
					engine( site ).start();
				} }
			/>
			<TextareaControl
				__nextHasNoMarginBottom
				className="dbx-ask__field"
				label={ __( 'Which site do you want?', 'digiblocks' ) }
				hideLabelFromVision
				placeholder={ __( 'A magnificent site for my spa in Annecy, calm, with beautiful animations', 'digiblocks' ) }
				value={ about }
				rows={ 4 }
				onChange={ setAbout }
			/>
			<div className="dbx-ask__go">
				<Button variant="primary" disabled={ ! ready } onClick={ build }>
					{ __( 'Build my site', 'digiblocks' ) }
				</Button>
				<p>
					{ models
						? sprintf( /* translators: %s: cost. */ __( 'About %s on your AI account, photographs included. Everything stays a draft until you publish it.', 'digiblocks' ), usd( cost ) )
						: __( 'Connect your AI and choose its models first, below.', 'digiblocks' ) }
				</p>
			</div>

			<div className="dbx-group">
				<AiCard state={ state } cost={ cost } collapsible />
			</div>

			<details className="dbx-more">
				<summary>{ __( 'Choose the pages, the color or the visitors yourself', 'digiblocks' ) }</summary>
				<TextControl __nextHasNoMarginBottom label={ __( 'Who is it for?', 'digiblocks' ) } value={ audience } onChange={ setAudience } />
				<RadioControl
					label={ __( 'Pages', 'digiblocks' ) }
					selected={ choose }
					options={ [
						{ label: __( 'The agent chooses them', 'digiblocks' ), value: 'agent' },
						{ label: __( 'I choose them', 'digiblocks' ), value: 'owner' },
					] }
					onChange={ setChoose }
				/>
				{ 'owner' === choose && (
					<div>
						<div className="dbx-pages">
							{ pages.map( ( page, i ) => (
								<CheckboxControl __nextHasNoMarginBottom key={ i } label={ page.title } checked={ page.on } onChange={ ( on ) => setPages( pages.map( ( p, j ) => ( j === i ? { ...p, on } : p ) ) ) } />
							) ) }
						</div>
						<div className="dbx-inline">
							<TextControl __nextHasNoMarginBottom label={ __( 'Another page', 'digiblocks' ) } hideLabelFromVision value={ extra } onChange={ setExtra } placeholder={ __( 'Another page: Portfolio, Menu, Team…', 'digiblocks' ) } />
							<Button
								variant="secondary"
								disabled={ ! extra.trim() }
								onClick={ () => {
									setPages( [ ...pages, { title: extra.trim(), goal: '', on: true } ] );
									setExtra( '' );
								} }
							>
								{ __( 'Add', 'digiblocks' ) }
							</Button>
						</div>
					</div>
				) }
				<div className="dbx-ask__color">
					<CheckboxControl __nextHasNoMarginBottom label={ __( 'Use my color', 'digiblocks' ) } checked={ !! color } onChange={ ( on ) => setColor( on ? '#1f3d36' : '' ) } />
					{ color && <input type="color" aria-label={ __( 'Color of the site', 'digiblocks' ) } value={ color } onChange={ ( event ) => setColor( event.target.value ) } /> }
				</div>
				<CheckboxControl
					__nextHasNoMarginBottom
					label={ __( 'Study sites of the same trade on the web first', 'digiblocks' ) }
					help={ roleModel( state.status, 'research' ) ? sprintf( /* translators: %s: cost. */ __( 'It adds about %s and 2 minutes.', 'digiblocks' ), usd( roleModel( state.status, 'research' ).research ) ) : undefined }
					checked={ study }
					onChange={ setStudy }
				/>
			</details>
			<OptinCard />
		</div>
	);
};
