/**
 * "Connect AI apps": turns MCP on and gives the setup for Claude Code,
 * Cursor, VS Code and Gemini CLI. Shown to administrators only.
 */
import { agentData, errorText } from './api';

const { __ } = window.wp.i18n;
const { useState } = window.wp.element;
const { Button, Notice, SelectControl, ToggleControl } = window.wp.components;
const apiFetch = window.wp.apiFetch;

const APPS = [
	{ id: 'claude_code_local', label: __( 'Claude Code (recommended)', 'digiblocks' ), how: __( 'Run this command in your terminal. Pages come out complete, because your computer builds the blocks with the code of this site.', 'digiblocks' ) },
	{ id: 'codex_local', label: 'Codex', how: __( 'Run this command in your terminal. Pages come out complete, because your computer builds the blocks with the code of this site.', 'digiblocks' ) },
	{ id: 'desktop_local', label: __( 'Claude Desktop or Cursor', 'digiblocks' ), how: __( 'Paste this in claude_desktop_config.json, or in Cursor > Settings > MCP (mcp.json).', 'digiblocks' ) },
	{ id: 'vscode_local', label: 'VS Code', how: __( 'Paste this in the .vscode/mcp.json file of your project.', 'digiblocks' ) },
	{ id: 'claude_code', label: __( 'Claude Code, without Node', 'digiblocks' ), how: __( 'It connects over HTTP, and pages are finished the first time you open them in the editor.', 'digiblocks' ) },
	{ id: 'cursor', label: __( 'Cursor, without Node', 'digiblocks' ), how: __( 'It connects over HTTP, and pages are finished the first time you open them in the editor.', 'digiblocks' ) },
	{ id: 'gemini_cli', label: 'Gemini CLI', how: __( 'It connects over HTTP, and pages are finished the first time you open them in the editor.', 'digiblocks' ) },
];

const call = ( action ) => apiFetch( { path: `/${ agentData().rest }/mcp`, method: 'POST', data: { action } } );

export const McpCard = ( { state, bare = false } ) => {
	const mcp = state.status?.mcp;
	const [ setup, setSetup ] = useState( null );
	const [ app, setApp ] = useState( 'claude_code_local' );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ copied, setCopied ] = useState( false );
	if ( ! mcp ) {
		return null;
	}
	const run = ( action ) => {
		setBusy( true );
		setError( '' );
		call( action )
			.then( ( value ) => {
				state.setStatus( { ...state.status, mcp: { enabled: value.enabled, endpoint: value.endpoint } } );
				setSetup( value.snippets ? value : null );
			} )
			.catch( ( e ) => setError( errorText( e ) ) )
			.finally( () => setBusy( false ) );
	};
	const chosen = APPS.find( ( a ) => a.id === app );
	const code = setup?.snippets?.[ app ] || '';
	return (
		<section className={ bare ? 'dba-mcp-bare' : 'dba-card dba-card--mcp' }>
			{ ! bare && <h2>{ __( 'Connect AI apps', 'digiblocks' ) }</h2> }
			{ ! bare && <p className="dbx-note">{ __( 'They sign in as a separate Editor account and only write drafts, which you review and publish.', 'digiblocks' ) }</p> }
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Let AI apps build pages (MCP)', 'digiblocks' ) }
				checked={ mcp.enabled }
				disabled={ busy }
				onChange={ ( on ) => run( on ? 'on' : 'off' ) }
			/>
			{ mcp.enabled && (
				<div className="dba-mcp">
					<p className="dba-note">
						{ __( 'Address:', 'digiblocks' ) } <code>{ mcp.endpoint }</code>
					</p>
					{ ! setup && (
						<Button variant="secondary" isBusy={ busy } disabled={ busy } onClick={ () => run( 'password' ) }>
							{ __( 'Create the connection', 'digiblocks' ) }
						</Button>
					) }
					{ setup && (
						<>
							<SelectControl __nextHasNoMarginBottom label={ __( 'Your app', 'digiblocks' ) } value={ app } options={ APPS.map( ( a ) => ( { value: a.id, label: a.label } ) ) } onChange={ setApp } />
							<p className="dba-note">{ chosen.how }</p>
							<pre className="dba-code">{ code }</pre>
							<div className="dba-row">
								<Button
									variant="primary"
									onClick={ () => {
										window.navigator.clipboard?.writeText( code ).then( () => setCopied( true ) );
									} }
								>
									{ copied ? __( 'Copied', 'digiblocks' ) : __( 'Copy', 'digiblocks' ) }
								</Button>
							</div>
							<Notice status="warning" isDismissible={ false }>
								{ __( 'This holds a password and is shown only once. Creating the connection again replaces it, and turning MCP off revokes it.', 'digiblocks' ) }
							</Notice>
						</>
					) }
				</div>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
		</section>
	);
};
