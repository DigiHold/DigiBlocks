/**
 * Email offer of the PDF guide of agent prompts: on the Agent screen from the first
 * page the agent finishes until it is answered, then a small card in Settings if the
 * first one was declined. The server sends the request to digihold.me, only after
 * the box is ticked.
 */
import { appData } from './shell';

const { __ } = window.wp.i18n;
const { useState } = window.wp.element;
const { Button, CheckboxControl, TextControl } = window.wp.components;
const apiFetch = window.wp.apiFetch;

const call = ( data ) => apiFetch( { path: '/digiblocks/v1/optin', method: 'POST', data } );

const failed = () => __( "The email couldn't be sent, so please try again in a minute.", 'digiblocks' );

let recording = null;

/**
 * Records the first page the agent finished, once per screen load.
 *
 * @return {Promise<boolean>} Whether the first card waits for an answer.
 */
export const recordFirstPage = () => {
	const optin = appData().optin;
	if ( ! optin || '' !== optin.state ) {
		return Promise.resolve( 'first' === optin?.state );
	}
	recording =
		recording ||
		call( { action: 'success' } )
			.then( ( res ) => {
				optin.state = res.state;
				return 'first' === res.state;
			} )
			.catch( () => {
				recording = null;
				return false;
			} );
	return recording;
};

/**
 * The offer: title, line, address, consent, button, "No thanks", privacy line.
 * It shows only if the offer is at its step when the card appears.
 *
 * @param {Object} props      Props.
 * @param {string} props.step "first" after the first finished page, "second" in Settings.
 */
export const OptinCard = ( { step } ) => {
	const optin = appData().optin || {};
	const [ email, setEmail ] = useState( optin.email || '' );
	const [ agreed, setAgreed ] = useState( false );
	const [ busy, setBusy ] = useState( false );
	const [ message, setMessage ] = useState( null );
	const [ closed, setClosed ] = useState( () => step !== optin.state );
	if ( closed ) {
		return null;
	}
	const title = __( 'Want prompts that build better pages?', 'digiblocks' );
	const sent = !! message?.ok;

	const send = async ( event ) => {
		event.preventDefault();
		if ( ! agreed || busy ) {
			return;
		}
		setBusy( true );
		setMessage( null );
		try {
			optin.state = ( await call( { action: 'send', email } ) ).state;
			setMessage( { ok: true, text: __( 'Done, the PDF is on its way, so check your inbox in a few minutes.', 'digiblocks' ) } );
		} catch ( error ) {
			// Messages of the route itself, the server's included; anything else means the site was not reached.
			setMessage( { ok: false, text: String( error?.code || '' ).startsWith( 'digiblocks_optin' ) ? error.message : failed() } );
		}
		setBusy( false );
	};

	const decline = () => {
		optin.state = 'first' === step ? 'second' : 'done';
		setClosed( true );
		call( { action: 'decline' } ).catch( () => {} );
	};

	return (
		<aside className={ `dbx-optin${ 'second' === step ? ' is-small' : '' }` } aria-label={ title }>
			<p className="dbx-optin__title">{ title }</p>
			<p>{ __( 'Get the free PDF guide "Prompts that build good pages with the DigiBlocks agent" by email. You\'ll also get the DigiHold newsletter, the new articles of the blog every Friday and one email when a Digi plugin ships a new version.', 'digiblocks' ) }</p>
			{ ! sent && (
				<form className="dbx-optin__form" onSubmit={ send } noValidate>
					<TextControl __nextHasNoMarginBottom __next40pxDefaultSize type="email" autoComplete="email" label={ __( 'Email address', 'digiblocks' ) } hideLabelFromVision value={ email } onChange={ setEmail } />
					<CheckboxControl __nextHasNoMarginBottom label={ __( 'Yes, send the guide to this address', 'digiblocks' ) } checked={ agreed } onChange={ setAgreed } />
					<div className="dbx-optin__actions">
						<Button variant="primary" type="submit" isBusy={ busy } disabled={ ! agreed || busy }>
							{ __( 'Email me the PDF', 'digiblocks' ) }
						</Button>
						<Button variant="link" className="dbx-optin__no" disabled={ busy } onClick={ decline }>
							{ __( 'No thanks', 'digiblocks' ) }
						</Button>
					</div>
				</form>
			) }
			<p className={ `dbx-optin__message${ message && ! message.ok ? ' is-error' : '' }` } role="status" aria-live="polite">
				{ message?.text }
			</p>
			<p className="dbx-optin__privacy">
				{ __( 'Only this address and the name of this plugin go to digihold.me, nothing about your site, and every email has a link to stop it.', 'digiblocks' ) }{ ' ' }
				<a href="https://digihold.me/privacy-policy/" target="_blank" rel="noopener noreferrer">
					{ __( 'Privacy policy', 'digiblocks' ) }
				</a>
			</p>
		</aside>
	);
};
