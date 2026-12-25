/**
 * Agent view: "Build my site". The owner describes the site, picks the pages
 * and a style while a live preview shows the real blocks, and the agent
 * writes each page as a draft.
 */
import { agentData, createDraft, errorText, isLimitError, research, resolveImages, saveBrief, slugify, usd, writePage } from '../api';
import { buildSections } from '../recipes';
import { PRESETS, makeTokens, themeBrand, themePalette } from '../tokens';
import { cleanPage } from '../validate';
import { AiCard, imageChoice, imageMode, roleModel, runCost, useStatus } from '../ui';
import { finishContent } from '../pending';
import { Preview } from './preview';
import { OptinCard, recordFirstPage } from './optin';
import { appData } from './shell';

const { __, _x, _n, sprintf } = window.wp.i18n;
const { useEffect, useState } = window.wp.element;
const { Button, CheckboxControl, Notice, TextControl, TextareaControl } = window.wp.components;
const apiFetch = window.wp.apiFetch;

const DEFAULT_PAGES = [
	{ title: __( 'Home', 'digiblocks' ), goal: __( 'Present the site in a few seconds and lead each visitor to the right page.', 'digiblocks' ), on: true, home: true },
	{ title: __( 'About', 'digiblocks' ), goal: __( 'Who is behind the site, why they do it, and why visitors can trust them.', 'digiblocks' ), on: true },
	{ title: __( 'Services', 'digiblocks' ), goal: __( 'What is offered, for whom, and how it works.', 'digiblocks' ), on: true },
	{ title: __( 'Pricing', 'digiblocks' ), goal: __( 'The plans or prices, and what each one includes.', 'digiblocks' ), on: false },
	{ title: __( 'FAQ', 'digiblocks' ), goal: __( 'The questions visitors ask before they buy or get in touch.', 'digiblocks' ), on: false },
	{ title: __( 'Contact', 'digiblocks' ), goal: __( 'How to get in touch, with a contact form.', 'digiblocks' ), on: true },
];

const STYLES = [
	{ id: 'modern', label: __( 'Modern', 'digiblocks' ), text: __( 'Clean lines, rounded corners, calm spacing.', 'digiblocks' ) },
	{ id: 'bold', label: _x( 'Bold', 'style of a page', 'digiblocks' ), text: __( 'Large headings, sharp corners, strong contrast.', 'digiblocks' ) },
	{ id: 'soft', label: __( 'Soft', 'digiblocks' ), text: __( 'Round shapes, lighter headings, gentle tones.', 'digiblocks' ) },
];

const STEP_LABEL = {
	waiting: __( 'Waiting for its turn', 'digiblocks' ),
	stopped: __( 'Not written, because the AI spending limit was reached', 'digiblocks' ),
	researching: __( 'Studying sites of the same trade on the web', 'digiblocks' ),
	planned: __( 'Design plan ready', 'digiblocks' ),
	writing: __( 'The AI is writing this page', 'digiblocks' ),
	images: __( 'Adding the images of this page', 'digiblocks' ),
	saving: __( 'Saving the draft', 'digiblocks' ),
	done: __( 'Draft ready to review', 'digiblocks' ),
	error: __( 'This page was not built', 'digiblocks' ),
};

/** Pages an AI app wrote over MCP, with sections still to build. */
const Waiting = ( { state } ) => {
	const pages = state.status?.waiting || [];
	const [ done, setDone ] = useState( {} );
	const [ busy, setBusy ] = useState( false );
	if ( ! pages.length ) {
		return null;
	}
	const finish = async () => {
		setBusy( true );
		for ( const page of pages ) {
			const path = `/wp/v2/${ 'post' === page.type ? 'posts' : 'pages' }/${ page.id }`;
			try {
				const post = await apiFetch( { path: `${ path }?context=edit` } );
				await apiFetch( { path, method: 'POST', data: { content: await finishContent( post.content.raw ) } } );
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
				{ __( 'Build them now', 'digiblocks' ) }
			</Button>
		</div>
	);
};

/** What the research step says once done. */
const planned = ( p ) =>
	p.web
		? sprintf( /* translators: %d: number of web searches. */ _n( 'Design plan ready, after %d web search', 'Design plan ready, after %d web searches', p.searches, 'digiblocks' ), p.searches )
		: __( 'Design plan ready, written without the web search', 'digiblocks' );

const Progress = ( { progress, running, offer, onRetry, onBack } ) => {
	const spent = progress.reduce( ( sum, p ) => sum + ( p.cost || 0 ), 0 );
	const drafts = progress.filter( ( p ) => 'done' === p.state && p.link );
	const limited = ! running && progress.some( ( p ) => p.limit || 'stopped' === p.state );
	let title = running ? __( 'The agent is building your pages', 'digiblocks' ) : __( 'Your pages are ready to review', 'digiblocks' );
	let lead = running ? __( 'Keep this tab open while it works, each page takes about a minute.', 'digiblocks' ) : __( 'Every page is a draft, so open each one, replace the text in [square brackets] with your real details, then publish it.', 'digiblocks' );
	if ( limited ) {
		title = __( 'The agent stopped at your AI spending limit', 'digiblocks' );
		lead = __( 'Nothing more was sent to your AI. You can raise the limit in DigiBlocks > Settings, then try the pages that were not written.', 'digiblocks' );
	}
	return (
		<section className={ `dbx-run${ drafts.length && ! running ? ' has-preview' : '' }` }>
			<div className="dbx-run__steps">
			<h1>{ title }</h1>
			<p className="dbx-lead">{ lead }</p>
			<ol className="dbx-steps">
				{ progress.map( ( p, i ) => (
					<li key={ i } className={ `is-${ p.state }` }>
						<span className="dbx-steps__title">{ p.title }</span>
						<span className="dbx-steps__state">{ p.error || ( 'planned' === p.state ? planned( p ) : STEP_LABEL[ p.state ] ) }</span>
						{ 'done' === p.state && (
							<Button variant="secondary" href={ agentData().editUrl + p.id }>
								{ __( 'Open in the editor', 'digiblocks' ) }
							</Button>
						) }
						{ ( 'error' === p.state || 'stopped' === p.state ) && ! running && (
							<Button variant="secondary" onClick={ () => onRetry( i ) }>
								{ __( 'Try again', 'digiblocks' ) }
							</Button>
						) }
					</li>
				) ) }
			</ol>
			<p className="dbx-note">{ sprintf( /* translators: %s: amount spent. */ __( 'Spent on your AI account so far: %s.', 'digiblocks' ), usd( spent ) ) }</p>
			{ offer && drafts.length > 0 && ! running && <OptinCard step="first" /> }
			{ ! running && (
				<Button variant="tertiary" onClick={ onBack }>
					{ __( 'Back to the agent', 'digiblocks' ) }
				</Button>
			) }
			</div>
			{ drafts.length > 0 && ! running && (
				<aside className="dbx-run__preview">
					<Preview drafts={ drafts.map( ( p ) => ( { title: p.title, link: p.link } ) ) } />
				</aside>
			) }
		</section>
	);
};

export const AgentView = () => {
	const state = useStatus();
	const data = agentData();
	const siteName = data.site?.name || '';
	const [ about, setAbout ] = useState( '' );
	const [ audience, setAudience ] = useState( '' );
	const [ pages, setPages ] = useState( DEFAULT_PAGES );
	const [ extra, setExtra ] = useState( '' );
	const [ preset, setPreset ] = useState( 'modern' );
	const [ brand, setBrand ] = useState( themeBrand() );
	const [ progress, setProgress ] = useState( null );
	const [ running, setRunning ] = useState( false );
	const [ offer, setOffer ] = useState( false );

	// Start from what the owner wrote last time.
	useEffect( () => {
		const brief = state.status?.brief;
		if ( brief && ! about && brief.about ) {
			setAbout( brief.about );
			setAudience( brief.audience );
			setPreset( PRESETS[ brief.preset ] ? brief.preset : 'modern' );
			if ( brief.brand ) {
				setBrand( brief.brand );
			}
		}
	}, [ state.status ] );

	const chosen = pages.filter( ( p ) => p.on && p.title.trim() );
	const models = roleModel( state.status, 'research' ) && roleModel( state.status, 'design' ) && imageChoice( state.status );
	const ready = !! models && about.trim().length >= 20 && chosen.length > 0 && ! running;
	const update = ( index, patch ) => setProgress( ( list ) => list.map( ( item, i ) => ( i === index ? { ...item, ...patch } : item ) ) );

	const build = async ( only = null ) => {
		setRunning( true );
		const plan = chosen.map( ( p ) => ( { ...p, slug: p.home ? 'home' : slugify( p.title ) } ) );
		const links = [
			...plan.map( ( p ) => ( { title: p.title, path: p.home ? '/' : `/${ p.slug }/` } ) ),
			...( data.pages || [] ).filter( ( p ) => ! plan.some( ( q ) => q.title.toLowerCase() === p.title.toLowerCase() ) ).map( ( p ) => ( { title: p.title, path: p.path } ) ),
		];
		const site = { name: siteName, about: about.trim(), audience: audience.trim(), style: STYLES.find( ( s ) => s.id === preset )?.text || '' };
		const tokens = makeTokens( { brand, preset } );
		const mode = imageMode( state.status );
		// Step 0 is the research, then one step per page.
		if ( null === only ) {
			setProgress( [ { title: __( 'Research', 'digiblocks' ), state: 'waiting' }, ...plan.map( ( p ) => ( { title: p.title, state: 'waiting' } ) ) ] );
			await saveBrief( { about: site.about, audience: site.audience, preset, brand } ).catch( () => {} );
		}
		if ( null === only || 0 === only ) {
			try {
				update( 0, { state: 'researching', error: '', limit: false } );
				const found = await research( { site, plan: plan.map( ( p ) => ( { title: p.title, goal: p.goal } ) ), pages: links } );
				update( 0, { state: 'planned', cost: found.usage.cost, web: found.usage.web, searches: found.usage.searches } );
			} catch ( error ) {
				// No page is written with an old plan: the research can be tried again alone.
				update( 0, { state: 'error', error: errorText( error ), limit: isLimitError( error ) } );
				setRunning( false );
				return;
			}
		}
		for ( const [ i, page ] of plan.entries() ) {
			const index = i + 1;
			const skip = null !== only && ( 0 === only ? 'done' === progress?.[ index ]?.state : only !== index );
			if ( skip ) {
				continue;
			}
			try {
				update( index, { state: 'writing', error: '', limit: false } );
				const answer = await writePage( { site, title: page.title, goal: page.goal, pages: links } );
				const sections = cleanPage( answer.answer );
				if ( ! sections.length ) {
					throw new Error( __( 'The AI answer had no usable section, so try again.', 'digiblocks' ) );
				}
				let cost = answer.usage.cost;
				update( index, { state: 'images', cost } );
				await resolveImages( sections, {
					mode,
					onCost: ( value ) => {
						cost += value;
						update( index, { cost } );
					},
				} );
				update( index, { state: 'saving' } );
				const saved = await createDraft( page.title, buildSections( sections, tokens ).blocks );
				update( index, { state: 'done', id: saved.id, link: saved.link } );
				recordFirstPage().then( ( first ) => first && setOffer( true ) );
			} catch ( error ) {
				update( index, { state: 'error', error: errorText( error ), limit: isLimitError( error ) } );
				// A spending limit stops the whole run: the next pages would only be refused.
				if ( isLimitError( error ) ) {
					plan.slice( i + 1 ).forEach( ( p, j ) => update( index + 1 + j, { state: 'stopped' } ) );
					break;
				}
			}
		}
		setRunning( false );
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

	if ( progress ) {
		return <Progress progress={ progress } running={ running } offer={ offer } onRetry={ build } onBack={ () => setProgress( null ) } />;
	}

	return (
		<>
			<div className="dbx-agent">
				<div className="dbx-agent__form">
					<h1>{ __( 'Build my site', 'digiblocks' ) }</h1>
					<p className="dbx-lead">{ __( 'Describe your site and the DigiBlocks agent writes its pages with your colors and your words, as drafts you approve.', 'digiblocks' ) }</p>
					<Waiting state={ state } />
					<OptinCard step="first" />

					<div className="dbx-group">
						<TextareaControl
							__nextHasNoMarginBottom
							className="dbx-primary"
							label={ __( 'What is your site about?', 'digiblocks' ) }
							help={ __( 'Who you are, what you offer, where, and what makes you different, because real details make better pages.', 'digiblocks' ) }
							value={ about }
							rows={ 6 }
							onChange={ setAbout }
						/>
						<TextControl __nextHasNoMarginBottom label={ __( 'Who is it for? (optional)', 'digiblocks' ) } value={ audience } onChange={ setAudience } />
					</div>

					<div className="dbx-group">
						<h2>{ __( 'Pages', 'digiblocks' ) }</h2>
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

					<div className="dbx-group">
						<h2>{ __( 'Style', 'digiblocks' ) }</h2>
						<div className="dbx-styles" role="radiogroup" aria-label={ __( 'Style', 'digiblocks' ) }>
							{ STYLES.map( ( s ) => (
								<button type="button" key={ s.id } role="radio" aria-checked={ preset === s.id } className={ preset === s.id ? 'is-selected' : '' } onClick={ () => setPreset( s.id ) }>
									<span className="dbx-spec" aria-hidden="true" style={ { borderRadius: Math.min( PRESETS[ s.id ].radius, 14 ) } }>
										<b style={ { fontWeight: PRESETS[ s.id ].weight, fontSize: Math.round( PRESETS[ s.id ].h1[ 0 ] * 0.42 ), letterSpacing: PRESETS[ s.id ].tracking } }>Aa</b>
										<i style={ { background: makeTokens( { brand, preset: s.id } ).tones.light.button.bg, borderRadius: Math.min( PRESETS[ s.id ].buttonRadius, 12 ) } } />
									</span>
									<strong title={ s.text }>{ s.label }</strong>
								</button>
							) ) }
						</div>
						<p className="dbx-label">{ __( 'Main color', 'digiblocks' ) }</p>
						<div className="dbx-swatches">
							{ themePalette().map( ( c ) => (
								<button type="button" key={ c.slug || c.color } className={ brand.toLowerCase() === c.color.toLowerCase() ? 'is-selected' : '' } style={ { background: c.color } } aria-label={ c.name } aria-pressed={ brand.toLowerCase() === c.color.toLowerCase() } onClick={ () => setBrand( c.color ) } />
							) ) }
							<label className="dbx-swatches__custom">
								<input type="color" className={ themePalette().some( ( c ) => c.color.toLowerCase() === brand.toLowerCase() ) ? 'is-plus' : 'is-selected' } aria-label={ __( 'Other color', 'digiblocks' ) } value={ /^#[0-9a-f]{6}$/i.test( brand ) ? brand : '#2563eb' } onChange={ ( e ) => setBrand( e.target.value ) } />
								{ __( 'Other color', 'digiblocks' ) }
							</label>
						</div>
					</div>

					<div className="dbx-group">
						<h2>{ __( 'AI', 'digiblocks' ) }</h2>
						<AiCard state={ state } pages={ chosen.length } collapsible />
					</div>

				</div>

				<aside className="dbx-agent__side">
					<Preview siteName={ siteName } about={ about } audience={ audience } pages={ chosen } preset={ preset } brand={ brand } />
				</aside>
			</div>
			<div className="dbx-action">
				<p className="dbx-action__text">
					{ about.trim().length < 20
						? __( 'Write at least one sentence about your site to start.', 'digiblocks' )
						: models
						? sprintf( /* translators: 1: number of pages, 2: cost. */ _n( '%1$d page, about %2$s in all with the research and the images. The agent only creates drafts and never writes code.', '%1$d pages, about %2$s in all with the research and the images. The agent only creates drafts and never writes code.', chosen.length, 'digiblocks' ), chosen.length, usd( runCost( state.status, chosen.length ) ) )
						: __( 'Connect your AI and choose its models first, in the AI section.', 'digiblocks' ) }
				</p>
				<Button variant="primary" disabled={ ! ready } onClick={ () => build() }>
					{ sprintf( /* translators: %d: number of pages. */ _n( 'Build %d page', 'Build %d pages', chosen.length, 'digiblocks' ), chosen.length ) }
				</Button>
			</div>
		</>
	);
};
