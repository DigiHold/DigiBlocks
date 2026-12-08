/**
 * Frame of the DigiBlocks admin: name, navigation, a quiet line of links.
 * Each view is its own WordPress screen, so the menu and the browser history
 * behave as everywhere else in the admin.
 */
const { __ } = window.wp.i18n;

export const appData = () => window.digiBlocksApp || {};

export const Shell = ( { view, children } ) => {
	const { urls = {} } = appData();
	const links = [
		{ id: 'agent', label: __( 'Agent', 'digiblocks' ), url: urls.agent },
		{ id: 'blocks', label: __( 'Blocks', 'digiblocks' ), url: urls.blocks },
		{ id: 'settings', label: __( 'Settings', 'digiblocks' ), url: urls.settings },
		urls.aiImages && { id: 'ai', label: __( 'AI images', 'digiblocks' ), url: urls.aiImages },
		urls.license && { id: 'license', label: __( 'Updates', 'digiblocks' ), url: urls.license },
	].filter( Boolean );
	return (
		<div className="dbx">
			<header className="dbx-bar">
				<span className="dbx-name">DigiBlocks</span>
				<nav className="dbx-nav" aria-label={ __( 'DigiBlocks screens', 'digiblocks' ) }>
					{ links.map( ( link ) => (
						<a key={ link.id } href={ link.url } className={ view === link.id ? 'is-current' : '' } aria-current={ view === link.id ? 'page' : undefined }>
							{ link.label }
						</a>
					) ) }
				</nav>
				<span className="dbx-help">
					<a href={ urls.docs } target="_blank" rel="noreferrer">
						{ __( 'Documentation', 'digiblocks' ) }
					</a>
					<a href={ urls.support } target="_blank" rel="noreferrer">
						{ __( 'Support', 'digiblocks' ) }
					</a>
				</span>
			</header>
			<main className="dbx-main">{ children }</main>
		</div>
	);
};
