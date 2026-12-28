/**
 * Agent panel in the block editor: write the whole page, change the selected
 * section in plain words, or add a section. Every change can be undone.
 */
import { agentData, errorText, usd, writePage, writeSection } from './api';
import { resolveImages } from './images';
import { buildSections, closedPadding, sectionOf } from './recipes';
import { makeTokens } from './tokens';
import { catalog, cleanPage, cleanSection, isSceneType } from './validate';
import { AiCard, currentModel, imageMode, useStatus } from './ui';
import { registerPending } from './pending';

registerPending();

const { __, sprintf } = window.wp.i18n;
const { useState } = window.wp.element;
const { useSelect, useDispatch } = window.wp.data;
const { Button, Notice, PanelBody, RadioControl, SelectControl, Spinner, TextareaControl } = window.wp.components;
const { registerPlugin } = window.wp.plugins;
const { PluginSidebar, PluginSidebarMoreMenuItem } = window.wp.editor?.PluginSidebar ? window.wp.editor : window.wp.editPost;

const ICON = (
	<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
		<path d="M12 2l1.8 4.6L18.5 8l-4.7 1.4L12 14l-1.8-4.6L5.5 8l4.7-1.4L12 2zm6 11l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5zM6 14l.8 2 2 .8-2 .8L6 20l-.8-2.4-2-.8 2-.8L6 14z" />
	</svg>
);

const Panel = () => {
	const state = useStatus();
	const data = agentData();
	const [ goal, setGoal ] = useState( '' );
	const [ mode, setMode ] = useState( 'replace' );
	const [ change, setChange ] = useState( '' );
	const [ newType, setNewType ] = useState( 'split' );
	const [ newText, setNewText ] = useState( '' );
	const [ busy, setBusy ] = useState( '' );
	const [ message, setMessage ] = useState( null );

	const { title, template, postType, blocks, sectionBlock, sectionIndex } = useSelect( ( select ) => {
		const editor = select( 'core/block-editor' );
		const selected = editor.getSelectedBlockClientId();
		const roots = editor.getBlockOrder();
		const top = selected ? [ ...editor.getBlockParents( selected ), selected ][ 0 ] : null;
		const topBlock = top ? editor.getBlock( top ) : null;
		return {
			title: select( 'core/editor' ).getEditedPostAttribute( 'title' ) || '',
			template: select( 'core/editor' ).getEditedPostAttribute( 'template' ) || '',
			postType: select( 'core/editor' ).getCurrentPostType(),
			blocks: roots,
			sectionBlock: sectionOf( topBlock ) ? topBlock : null,
			sectionIndex: top ? roots.indexOf( top ) : -1,
		};
	}, [] );
	const { insertBlocks, replaceBlock, resetBlocks, selectBlock, updateBlockAttributes } = useDispatch( 'core/block-editor' );
	/** The top level block at a position of the page, or null. */
	const blockAt = ( index ) => ( blocks[ index ] ? window.wp.data.select( 'core/block-editor' ).getBlock( blocks[ index ] ) : null );
	const { editPost } = useDispatch( 'core/editor' );

	const brief = state.status?.brief || {};
	const site = { name: data.site?.name || '', about: brief.about || data.site?.tagline || '', audience: brief.audience || '', style: '' };
	const links = ( data.pages || [] ).map( ( p ) => ( { title: p.title, path: p.path } ) );
	const tokens = makeTokens( { brand: brief.brand, preset: brief.preset } );
	const ready = !! currentModel( state.status ) && ! busy;
	/** A photograph of this page, so the next ones belong with it. */
	const firstPhoto = () =>
		window.wp.data
			.select( 'core/block-editor' )
			.getBlocks()
			.map( ( one ) => sectionOf( one )?.media )
			.find( ( media ) => media?.id && ! media.cutout )?.id || 0;
	// Pictures as the owner chose them for the agent; their cost is added to the call's.
	let imageCost = 0;
	const pictures = () => ( { reference: firstPhoto(), mode: imageMode( state.status ), onCost: ( cost ) => ( imageCost += cost ) } );

	const run = async ( label, task ) => {
		setBusy( label );
		setMessage( null );
		imageCost = 0;
		try {
			const cost = ( await task() ) + imageCost;
			setMessage( { status: 'success', text: sprintf( /* translators: %s: cost. */ __( 'The agent finished, and it cost %s. Undo with Ctrl+Z or Cmd+Z if you prefer the previous version.', 'digiblocks' ), usd( cost ) ) } );
		} catch ( error ) {
			setMessage( { status: 'error', text: errorText( error ) } );
		}
		setBusy( '' );
	};

	const writeWholePage = () =>
		run( 'page', async () => {
			const answer = await writePage( { site, title: title || __( 'New page', 'digiblocks' ), goal, pages: links } );
			const sections = cleanPage( answer.answer );
			await resolveImages( sections, pictures() );
			const built = buildSections( sections, tokens );
			if ( ! built.blocks.length ) {
				throw new Error( __( 'The AI answer had no usable section, so try again.', 'digiblocks' ) );
			}
			if ( data.pageTemplate && 'page' === postType && ! template ) {
				editPost( { template: data.pageTemplate } );
			}
			if ( 'replace' === mode || ! blocks.length ) {
				resetBlocks( built.blocks );
			} else {
				insertBlocks( built.blocks );
			}
			return answer.usage.cost;
		} );

	const changeSection = () =>
		run( 'change', async () => {
			const current = sectionOf( sectionBlock );
			const answer = await writeSection( { site, title, section: current, instruction: change, pages: links } );
			const next = cleanSection( answer.answer?.section );
			if ( ! next ) {
				throw new Error( __( 'The AI answer could not be used, so try other words.', 'digiblocks' ) );
			}
			next.media = current.media;
			next.anchor = sectionBlock.attributes.anchor;
			( next.items || [] ).forEach( ( item ) => {
				item.media = ( current.items || [] ).find( ( one ) => one.media && ( one.image?.shot || one.image?.query ) === ( item.image?.shot || item.image?.query ) )?.media;
			} );
			await resolveImages( [ next ], pictures() );
			const built = buildSections( [ next ], tokens, { first: 0 === sectionIndex, before: blockAt( sectionIndex - 1 ), after: blockAt( sectionIndex + 1 ) } );
			replaceBlock( sectionBlock.clientId, built.blocks[ 0 ] );
			selectBlock( built.blocks[ 0 ].clientId );
			setChange( '' );
			return answer.usage.cost;
		} );

	const addSection = () =>
		run( 'add', async () => {
			const answer = await writeSection( { site, title, section: { type: newType }, instruction: newText || catalog.sections[ newType ].use, pages: links } );
			const next = cleanSection( { ...answer.answer?.section, type: answer.answer?.section?.type || newType } );
			if ( ! next ) {
				throw new Error( __( 'The AI answer could not be used, so try other words.', 'digiblocks' ) );
			}
			await resolveImages( [ next ], pictures() );
			const at = sectionIndex >= 0 ? sectionIndex + 1 : blocks.length;
			const before = blockAt( at - 1 );
			const built = buildSections( [ next ], tokens, { first: ! at, before, after: blockAt( at ) } );
			// The section above stops carrying the gap that the new one brings.
			const padding = before && built.blocks[ 0 ] && closedPadding( before, built.blocks[ 0 ], tokens );
			if ( padding ) {
				updateBlockAttributes( before.clientId, { padding } );
			}
			insertBlocks( built.blocks, at );
			setNewText( '' );
			return answer.usage.cost;
		} );

	return (
		<>
			<PanelBody className="dba-panel">
				<AiCard state={ state } compact />
				{ message && (
					<Notice status={ message.status } onRemove={ () => setMessage( null ) }>
						{ message.text }
					</Notice>
				) }
				{ busy && (
					<p className="dba-busy">
						<Spinner /> { __( 'The AI is writing, which takes up to a minute.', 'digiblocks' ) }
					</p>
				) }
			</PanelBody>
			<PanelBody className="dba-panel" title={ __( 'Write this page', 'digiblocks' ) } initialOpen={ ! blocks.length }>
				<TextareaControl
					__nextHasNoMarginBottom
					label={ __( 'What should this page say?', 'digiblocks' ) }
					help={ __( 'The agent uses the page title and what you wrote about your site on the Agent screen.', 'digiblocks' ) }
					value={ goal }
					rows={ 4 }
					onChange={ setGoal }
				/>
				{ blocks.length > 0 && (
					<RadioControl
						selected={ mode }
						options={ [
							{ label: __( 'Replace the page content', 'digiblocks' ), value: 'replace' },
							{ label: __( 'Add below the content', 'digiblocks' ), value: 'append' },
						] }
						onChange={ setMode }
					/>
				) }
				<Button variant="primary" disabled={ ! ready } isBusy={ 'page' === busy } onClick={ writeWholePage }>
					{ __( 'Write the page', 'digiblocks' ) }
				</Button>
			</PanelBody>
			<PanelBody className="dba-panel" title={ __( 'Change a section', 'digiblocks' ) } initialOpen={ !! sectionBlock }>
				{ sectionBlock ? (
					<>
						<p className="dba-label">{ sprintf( /* translators: %s: section name. */ __( 'Selected section: %s', 'digiblocks' ), sectionBlock.attributes.metadata?.name || '' ) }</p>
						<TextareaControl __nextHasNoMarginBottom label={ __( 'What should change?', 'digiblocks' ) } placeholder={ __( 'Make it darker, shorten the text, add a second button…', 'digiblocks' ) } value={ change } rows={ 3 } onChange={ setChange } />
						<Button variant="primary" disabled={ ! ready || ! change.trim() } isBusy={ 'change' === busy } onClick={ changeSection }>
							{ __( 'Change the section', 'digiblocks' ) }
						</Button>
					</>
				) : (
					<p>{ __( 'Click inside a section the agent built to change it in plain words.', 'digiblocks' ) }</p>
				) }
			</PanelBody>
			<PanelBody className="dba-panel" title={ __( 'Add a section', 'digiblocks' ) } initialOpen={ false }>
				<SelectControl __nextHasNoMarginBottom label={ __( 'Kind of section', 'digiblocks' ) } value={ newType } options={ Object.entries( catalog.sections ).filter( ( [ value ] ) => isSceneType( value ) ).map( ( [ value, def ] ) => ( { value, label: def.label } ) ) } onChange={ setNewType } />
				<TextareaControl __nextHasNoMarginBottom label={ __( 'What should it say? (optional)', 'digiblocks' ) } value={ newText } rows={ 3 } onChange={ setNewText } />
				<Button variant="secondary" disabled={ ! ready } isBusy={ 'add' === busy } onClick={ addSection }>
					{ sectionBlock ? __( 'Add after the selected section', 'digiblocks' ) : __( 'Add at the end', 'digiblocks' ) }
				</Button>
			</PanelBody>
		</>
	);
};

registerPlugin( 'digiblocks-agent', {
	icon: ICON,
	render: () => (
		<>
			<PluginSidebarMoreMenuItem target="digiblocks-agent">{ __( 'DigiBlocks Agent', 'digiblocks' ) }</PluginSidebarMoreMenuItem>
			<PluginSidebar name="digiblocks-agent" title={ __( 'DigiBlocks Agent', 'digiblocks' ) }>
				<Panel />
			</PluginSidebar>
		</>
	),
} );
