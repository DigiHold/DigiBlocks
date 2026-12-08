/**
 * DigiBlocks admin app: Agent, Blocks and Settings, in React.
 */
import { Shell } from './app/shell';
import { AgentView } from './app/agent-view';
import { BlocksView } from './app/blocks-view';
import { SettingsView } from './app/settings-view';

const { createRoot, render } = window.wp.element;

const VIEWS = { agent: AgentView, blocks: BlocksView, settings: SettingsView };

// Rendered once the page is parsed, so DigiBlocks Pro can add its screens (AI images, Updates) first:
// wp.hooks.addFilter( 'digiblocks.adminViews', 'digiblocks-pro', ( views ) => ( { ...views, ai: AiView } ) ).
window.wp.domReady( () => {
	const root = document.getElementById( 'digiblocks-admin-app' );
	if ( ! root ) {
		return;
	}
	const views = window.wp.hooks.applyFilters( 'digiblocks.adminViews', VIEWS );
	const view = views[ root.dataset.view ] ? root.dataset.view : 'agent';
	const View = views[ view ];
	const app = (
		<Shell view={ view }>
			<View />
		</Shell>
	);
	if ( createRoot ) {
		createRoot( root ).render( app );
	} else {
		render( app, root );
	}
} );
