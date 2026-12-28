/**
 * Builds a whole site: the brief, then each page with its photographs, one critique from its captures, and the
 * corrections. Everything is saved as drafts.
 */
import { agentData, createDraft, directSite, errorText, isLimitError, research, reviewPage, saveBrief, saveDesign, slugify, updateDraft, writePage, writtenSections } from './api';
import { inspectDraft } from './capture';
import { mainScene, sceneLinks, siteDesign, siteName } from './chrome';
import { markOf, resolveImages } from './images';
import { buildSections } from './recipes';
import { makeTokens } from './tokens';
import { catalog, cleanPage, cleanSection } from './validate';

const { __ } = window.wp.i18n;

/** Pages written at the same time, once the home page has set the tone. */
const AT_ONCE = 2;

/** Photographs the critique can have taken again on a page. */
const AGAIN = 3;

/** Scenes the critique can change on a page: the worst ones, so the rest keeps what the art direction planned. */
const CHANGES = 4;

/** What the scenes are built with: the look, and the words of the contact form in the language of the site. */
const lookOf = ( direction ) => ( { ...direction.look, words: direction.form } );

/** A section as the AI wrote it, without the photographs and the address it was given. */
const bare = ( { media, anchor, items, ...section } ) => ( { ...section, ...( items ? { items: items.map( ( { media: photo, ...item } ) => item ) } : {} ) } );

/** Every photograph of these sections, by the mark of its description. */
const photosOf = ( sections ) => new Map( sections.flatMap( ( section ) => [ section, ...( section.items || [] ) ] ).filter( ( one ) => one.media?.url ).map( ( one ) => [ one.media.mark, one.media ] ) );

/** The layouts the art direction planned, since the photographs are framed for them. */
const withLayouts = ( sections, direction, title ) => {
	const plan = direction.pages.find( ( page ) => page.title === title )?.scenes || [];
	sections.forEach( ( section, i ) => {
		if ( plan[ i ]?.layout && plan[ i ].type === section.type ) {
			section.layout = plan[ i ].layout;
		}
	} );
	return sections;
};

/** Gives the scenes of a site of one page the address the menu leads to. */
const withAnchors = ( sections, direction ) => {
	sceneLinks( direction ).forEach( ( { path, type, at } ) => {
		const section = sections[ at ]?.type === type ? sections[ at ] : sections.find( ( one ) => one.type === type && ! one.anchor );
		if ( section ) {
			section.anchor = path.slice( 2 );
		}
	} );
	return sections;
};

/**
 * Sends every link inside the site to a page that exists: the closest one by its path, or the last page, where people get in touch.
 * On a site of one page, to the scene it names, or to the one of the main button.
 */
const relink = ( sections, pages, direction ) => {
	const scenes = sceneLinks( direction );
	const paths = pages.map( ( page ) => page.path );
	const right = ( link ) => {
		if ( scenes.length && /^(#|\/(?!\/))/.test( link || '' ) ) {
			const slug = slugify( link );
			return ( scenes.find( ( one ) => slugify( one.path ) === slug ) || mainScene( direction, scenes ) ).path;
		}
		if ( ! /^\/(?!\/)/.test( link || '' ) ) {
			return link;
		}
		const [ , path, rest ] = link.match( /^([^?#]*)(.*)$/ );
		const slug = slugify( path );
		const known = paths.find( ( one ) => one === `${ path.replace( /\/+$/, '' ) }/` ) || paths.find( ( one ) => '/' !== one && ( one.includes( slug ) || slug.includes( slugify( one ) ) ) );
		return known ? known + rest : paths[ paths.length - 1 ];
	};
	sections.forEach( ( section ) => {
		( section.buttons || [] ).forEach( ( button ) => ( button.link = right( button.link ) ) );
		( section.items || [] ).forEach( ( item ) => ( item.link = right( item.link ) ) );
	} );
	return sections;
};

/** Path of a page the agent planned, different from the ones already taken. */
const pathOf = ( page, taken ) => {
	let path = '/';
	for ( let i = 1; ! page.home && taken.has( path ); i++ ) {
		path = `/${ slugify( page.title ) }${ i > 1 ? `-${ i }` : '' }/`;
	}
	taken.add( path );
	return path;
};

/**
 * The run of a site an AI app wrote over MCP: its brief and its texts are there, the rest is still to do.
 *
 * @param {Object} direction Art direction the app saved.
 * @param {Array}  waiting   Pages with sections to build, from the server.
 * @return {Object|null} State to start from, or null when these pages do not come from this direction.
 */
export const givenRun = ( direction, waiting ) => {
	const taken = new Set( [ '/' ] );
	const pages = ( direction?.pages || [] )
		.map( ( page ) => ( { title: page.title, goal: page.goal, home: page.home, path: pathOf( page, taken ), id: waiting.find( ( one ) => 'page' === one.type && one.title.toLowerCase() === page.title.toLowerCase() )?.id, given: true, state: 'waiting', cost: 0 } ) )
		.filter( ( page ) => page.id );
	return pages.length && pages[ 0 ].home ? { brief: { state: 'done', cost: 0 }, study: null, direction, name: siteName( direction ), pages, reference: 0 } : null;
};

/** The sections of a page with the corrections of the critique, each one checked again. */
const corrected = ( sections, corrections ) => {
	const photos = photosOf( sections );
	const next = [ ...sections ];
	let count = 0;
	for ( const one of Array.isArray( corrections ) ? corrections.slice( 0, CHANGES ) : [] ) {
		const at = Number( one.section );
		if ( ! sections[ at ] ) {
			continue;
		}
		if ( one.remove ) {
			// A page always keeps its opening, the scenes its menu leads to, and enough of them to be read.
			if ( at > 0 && ! sections[ at ].anchor && next.filter( Boolean ).length > 4 ) {
				next[ at ] = null;
				count++;
			}
			continue;
		}
		const value = cleanSection( one.value );
		if ( ! value ) {
			continue;
		}
		const def = catalog.sections[ value.type ];
		// Without a new photograph, a place keeps the one it had.
		const before = value.type === sections[ at ].type ? sections[ at ] : {};
		value.media = photos.get( markOf( value.image, !! def.image?.cutout ) );
		value.spare = before.media;
		value.anchor = sections[ at ].anchor;
		( value.items || [] ).forEach( ( item, i ) => {
			item.media = photos.get( markOf( item.image ) );
			item.spare = before.items?.[ i ]?.media;
		} );
		next[ at ] = value;
		count++;
	}
	return { sections: next.filter( Boolean ), count };
};

/**
 * One run of the agent. The screen shows `state` after each change, and a step that failed can be asked for again.
 *
 * @param {Object}   wish          What the owner asked for: about, audience, color, study, plan and mode of the images.
 * @param {Object}   from          State of an earlier run, to go on with it.
 * @param {Function} onChange      Receives the state.
 */
export const makeRun = ( wish, from, onChange ) => {
	let state = from || { brief: { state: 'waiting', cost: 0 }, study: wish.study ? { state: 'waiting', cost: 0 } : null, direction: null, name: '', pages: [], reference: 0 };
	const set = ( patch ) => {
		state = { ...state, ...patch };
		onChange( state );
	};
	const setPage = ( path, patch ) => set( { pages: state.pages.map( ( page ) => ( page.path === path ? { ...page, ...patch } : page ) ) } );
	const pageAt = ( path ) => state.pages.find( ( page ) => page.path === path );
	const site = { name: agentData().site?.name || '', about: wish.about, audience: wish.audience || '', style: '' };
	const failed = ( error ) => ( { state: 'error', error: errorText( error ), limit: isLimitError( error ) } );

	const design = () => saveDesign( siteDesign( state.direction, state.pages, state.name ) );

	const study = async () => {
		set( { study: { state: 'working', cost: 0 } } );
		const found = await research( { site, plan: wish.plan, pages: [] } );
		set( { study: { state: 'done', cost: found.usage.cost, searches: found.usage.searches } } );
	};

	const direct = async () => {
		set( { brief: { state: 'working', cost: 0 } } );
		const { answer, usage } = await directSite( { site, plan: wish.plan, color: wish.color || '', study: !! wish.study } );
		const taken = new Set( [ '/' ] );
		const pages = answer.pages.map( ( page ) => ( { title: page.title, goal: page.goal, home: page.home, path: pathOf( page, taken ), state: 'waiting', cost: 0 } ) );
		set( { brief: { state: 'done', cost: usage.cost }, direction: answer, name: siteName( answer ), pages } );
		// The editor and the next pages use the same look.
		agentData().look = lookOf( answer );
		await design();
	};

	const buildPage = async ( path ) => {
		const page = pageAt( path );
		const tokens = makeTokens( { look: lookOf( state.direction ) } );
		const add = ( cost ) => setPage( path, { cost: pageAt( path ).cost + cost } );
		let before = [];
		const photos = { mode: wish.mode, onCost: add, onProgress: ( done, total, missed = [] ) => setPage( path, { photos: [ done, total ], missed: [ ...before, ...missed ] } ) };
		setPage( path, { state: 'writing', error: '', limit: false } );
		let answer = null;
		if ( page.given ) {
			answer = { sections: await writtenSections( page.id ) };
		} else {
			const written = await writePage( { site: { ...site, name: state.name }, title: page.title, goal: page.goal, pages: state.pages.map( ( one ) => ( { title: one.title, path: one.path } ) ) } );
			add( written.usage.cost );
			answer = written.answer;
		}
		let sections = withAnchors( relink( withLayouts( cleanPage( answer ), state.direction, page.title ), state.pages, state.direction ), state.direction );
		if ( ! sections.length ) {
			throw new Error( __( 'The AI answer had no usable section, so try again.', 'digiblocks' ) );
		}
		setPage( path, { state: 'photos', photos: [ 0, 0 ] } );
		const reference = await resolveImages( sections, { ...photos, reference: state.reference } );
		if ( ! state.reference ) {
			set( { reference } );
		}
		setPage( path, { state: 'saving' } );
		let made = buildSections( sections, tokens );
		// The critique counts the sections of the page, so it is only told about the ones that are on it.
		sections = sections.filter( ( section, i ) => made.all[ i ] );
		const draft = page.id ? await updateDraft( page.id, made.blocks, page.given ? { template: agentData().pageTemplate || '' } : {} ) : await createDraft( page.title, made.blocks );
		setPage( path, { id: draft.id, link: draft.link, given: false, state: 'judging' } );
		try {
			const { captures, measured } = await inspectDraft( draft.link );
			const review = await reviewPage( { title: page.title, sections: sections.map( bare ), captures, measured } );
			add( review.usage.cost );
			const { score, verdict, defects = [] } = review.answer;
			setPage( path, { state: 'fixing', score: Number( score ) || null, seen: captures.length > 0, verdict: String( verdict || '' ), defects: defects.map( ( one ) => String( one.defect || '' ) ).filter( Boolean ) } );
			const better = corrected( sections, review.answer.corrections );
			if ( better.count ) {
				before = pageAt( path ).missed;
				relink( better.sections, state.pages, state.direction );
				await resolveImages( better.sections, { ...photos, reference: state.reference, most: AGAIN } );
				made = buildSections( better.sections, tokens );
				await updateDraft( draft.id, made.blocks );
			}
			setPage( path, { state: 'done', fixes: better.count, version: Date.now() } );
		} catch ( error ) {
			// The page is already a complete draft: only its critique is missing.
			setPage( path, { state: 'done', unjudged: errorText( error ), limit: isLimitError( error ), version: Date.now() } );
			if ( isLimitError( error ) ) {
				throw error;
			}
		}
	};

	/** Builds these pages, and stops the whole run at a spending limit since the next calls would only be refused. */
	const buildPages = async ( paths ) => {
		const waiting = [ ...paths ];
		let stopped = false;
		const work = async () => {
			while ( waiting.length && ! stopped ) {
				const path = waiting.shift();
				try {
					await buildPage( path );
				} catch ( error ) {
					if ( 'done' !== pageAt( path ).state ) {
						setPage( path, failed( error ) );
					}
					stopped = stopped || isLimitError( error );
				}
			}
		};
		// The first photograph of the home page is the model of the others, so it goes first.
		if ( ! state.reference && waiting.length > 1 ) {
			const rest = waiting.splice( 1 );
			await work();
			waiting.push( ...rest );
		}
		await Promise.all( Array.from( { length: AT_ONCE }, work ) );
		waiting.forEach( ( path ) => setPage( path, { state: 'stopped' } ) );
	};

	return {
		/** The whole site, from the first step that is not done. */
		start: async () => {
			if ( ! wish.given ) {
				await saveBrief( { about: wish.about, audience: wish.audience || '' } ).catch( () => {} );
			}
			if ( state.study && 'done' !== state.study.state ) {
				try {
					await study();
				} catch ( error ) {
					set( { study: failed( error ) } );
					return;
				}
			}
			if ( 'done' !== state.brief.state ) {
				try {
					await direct();
				} catch ( error ) {
					set( { brief: failed( error ) } );
					return;
				}
			}
			if ( wish.given && state.pages.every( ( page ) => page.given ) ) {
				agentData().look = lookOf( state.direction );
				await design();
			}
			await buildPages( state.pages.filter( ( page ) => 'done' !== page.state ).map( ( page ) => page.path ) );
		},
		/** One page again. */
		again: ( path ) => buildPages( [ path ] ),
		/** Another name for the site, before it goes online. */
		rename: async ( name ) => {
			set( { name } );
			await design();
		},
	};
};
