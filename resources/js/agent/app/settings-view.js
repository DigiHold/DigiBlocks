/**
 * Settings view: the same settings and the same saving route as before,
 * grouped by what they change, with native controls.
 */
import { appData } from './shell';
import { OptinCard } from './optin';
import { McpCard } from '../mcp';
import { useStatus } from '../ui';
import { usd } from '../api';

const { __, _x, sprintf } = window.wp.i18n;
const { useState } = window.wp.element;
const { Button, Notice, SelectControl, TextControl, ToggleControl, __experimentalNumberControl: NumberControl } = window.wp.components;
const apiFetch = window.wp.apiFetch;

const secret = ( key, label, help ) => ( { key, label, help, secret: true } );
const text = ( key, label, help ) => ( { key, label, help } );

const PHOTO_FIELDS = {
	unsplash: [ text( 'unsplash_application_id', __( 'Unsplash application ID', 'digiblocks' ) ), secret( 'unsplash_access_key', __( 'Unsplash access key', 'digiblocks' ) ), secret( 'unsplash_secret_key', __( 'Unsplash secret key (optional)', 'digiblocks' ) ) ],
	pexels: [ secret( 'pexels_api_key', __( 'Pexels API key', 'digiblocks' ) ) ],
	pixabay: [ secret( 'pixabay_api_key', __( 'Pixabay API key', 'digiblocks' ) ) ],
};

const TAGS_HELP = __( 'Tags added to each new subscriber, separated by commas.', 'digiblocks' );

const NEWSLETTER_FIELDS = {
	mailchimp: [ secret( 'mailchimp_api_key', __( 'API key', 'digiblocks' ) ), text( 'mailchimp_audience_id', __( 'Audience ID', 'digiblocks' ) ), text( 'mailchimp_tags', __( 'Tags', 'digiblocks' ), TAGS_HELP ), { key: 'mailchimp_double_optin', label: __( 'Ask each subscriber to confirm their email address', 'digiblocks' ), toggle: true } ],
	activecampaign: [ text( 'activecampaign_api_url', __( 'API URL', 'digiblocks' ) ), secret( 'activecampaign_api_key', __( 'API key', 'digiblocks' ) ), text( 'activecampaign_list_id', __( 'List ID', 'digiblocks' ) ), text( 'activecampaign_tags', __( 'Tags', 'digiblocks' ), TAGS_HELP ) ],
	brevo: [ secret( 'brevo_api_key', __( 'API key', 'digiblocks' ) ), text( 'brevo_list_id', __( 'List ID', 'digiblocks' ) ) ],
	klaviyo: [ secret( 'klaviyo_api_key', __( 'Private API key', 'digiblocks' ) ), text( 'klaviyo_list_id', __( 'List ID', 'digiblocks' ) ) ],
	convertkit: [ secret( 'convertkit_api_key', __( 'API key', 'digiblocks' ) ), text( 'convertkit_form_id', __( 'Form ID', 'digiblocks' ) ), text( 'convertkit_tags', __( 'Tags', 'digiblocks' ), TAGS_HELP ) ],
	mailerlite: [ secret( 'mailerlite_api_key', __( 'API key', 'digiblocks' ) ), text( 'mailerlite_group_id', __( 'Group ID', 'digiblocks' ) ) ],
	resend: [ secret( 'resend_api_key', __( 'API key', 'digiblocks' ) ), text( 'resend_segment_id', __( 'Segment ID', 'digiblocks' ), __( 'Optional. With an ID, each subscriber also joins this segment of your contacts.', 'digiblocks' ) ) ],
};

const Field = ( { field, value, onChange } ) => {
	const [ shown, setShown ] = useState( false );
	if ( field.toggle ) {
		return <ToggleControl __nextHasNoMarginBottom label={ field.label } help={ field.help } checked={ !! value } onChange={ onChange } />;
	}
	return (
		<div className="dbx-field">
			<TextControl __nextHasNoMarginBottom label={ field.label } help={ field.help } type={ field.secret && ! shown ? 'password' : 'text' } value={ value ?? '' } onChange={ onChange } autoComplete="off" />
			{ field.secret && value && (
				<Button variant="link" onClick={ () => setShown( ! shown ) }>
					{ shown ? __( 'Hide', 'digiblocks' ) : __( 'Show', 'digiblocks' ) }
				</Button>
			) }
		</div>
	);
};

/** Connect AI apps, only where the agent can run. */
const McpSettings = () => {
	const state = useStatus();
	return (
		<div className="dbx-set">
			<div className="dbx-set__intro">
				<h2>{ __( 'Connect AI apps', 'digiblocks' ) }</h2>
				<p>{ __( 'Let Claude, Cursor or Codex build pages here with the same blocks and rules. They sign in as a separate Editor account and only write drafts.', 'digiblocks' ) }</p>
			</div>
			<div className="dbx-set__fields">
				<McpCard state={ state } bare />
			</div>
		</div>
	);
};

export const SettingsView = () => {
	const [ values, setValues ] = useState( () => ( { content_width: 1200, content_max_width: 90, enable_schema_markup: true, ...( appData().settings || {} ) } ) );
	const [ dirty, setDirty ] = useState( false );
	const [ notice, setNotice ] = useState( null );
	const [ busy, setBusy ] = useState( '' );
	const set = ( key ) => ( value ) => {
		setValues( ( v ) => ( { ...v, [ key ]: value } ) );
		setDirty( true );
	};
	const field = ( f ) => <Field key={ f.key } field={ f } value={ values[ f.key ] } onChange={ set( f.key ) } />;

	const save = () => {
		setBusy( 'save' );
		apiFetch( { path: '/digiblocks/v1/update-settings', method: 'POST', data: values } )
			.then( ( res ) => {
				setDirty( false );
				setNotice( { status: 'success', text: res?.message || __( 'The settings are saved and already apply.', 'digiblocks' ) } );
			} )
			.catch( ( e ) => setNotice( { status: 'error', text: e?.message || __( 'The settings were not saved, so try again.', 'digiblocks' ) } ) )
			.finally( () => setBusy( '' ) );
	};
	const rebuild = () => {
		setBusy( 'rebuild' );
		apiFetch( { path: '/digiblocks/v1/regenerate-assets', method: 'POST' } )
			.then( ( res ) => setNotice( { status: res?.success === false ? 'error' : 'success', text: res?.message || __( 'All the CSS files are rebuilt now.', 'digiblocks' ) } ) )
			.catch( ( e ) => setNotice( { status: 'error', text: e?.message || __( 'The files were not rebuilt, so try again.', 'digiblocks' ) } ) )
			.finally( () => setBusy( '' ) );
	};

	return (
		<section className="dbx-page dbx-settings">
			<header className="dbx-page__head">
				<div>
					<h1>{ __( 'Settings', 'digiblocks' ) }</h1>
					<p className="dbx-lead">{ __( 'These settings apply to every DigiBlocks block on the site. Each block also has its own settings in the editor.', 'digiblocks' ) }</p>
				</div>
			</header>
			{ window.digiBlocksAgent && <McpSettings /> }

			{ notice && (
				<Notice status={ notice.status } onRemove={ () => setNotice( null ) }>
					{ notice.text }
				</Notice>
			) }

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'AI spending limit', 'digiblocks' ) }</h2>
					<p>{ __( 'The agent and the AI images of DigiBlocks Pro use your own AI account. Before each request, DigiBlocks checks that it cannot pass these amounts, and sends nothing if it could.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					<NumberControl __next40pxDefaultSize className="dbx-short" prefix={ <span className="dbx-unit dbx-unit--start">$</span> } label={ __( 'Most per day', 'digiblocks' ) } help={ __( '5 dollars by default. Set 0 to turn every AI request off.', 'digiblocks' ) } min={ 0 } max={ 500 } step={ 0.5 } value={ values.ai_limit_day } onChange={ set( 'ai_limit_day' ) } />
					<NumberControl __next40pxDefaultSize className="dbx-short" prefix={ <span className="dbx-unit dbx-unit--start">$</span> } label={ __( 'Most per month', 'digiblocks' ) } help={ __( '20 dollars by default.', 'digiblocks' ) } min={ 0 } max={ 5000 } step={ 1 } value={ values.ai_limit_month } onChange={ set( 'ai_limit_month' ) } />
					{ appData().aiSpent && (
						<p className="dbx-note">
							{ sprintf( /* translators: 1: spent today, 2: spent this month. */ __( 'Your AI spent %1$s today and %2$s this month.', 'digiblocks' ), usd( appData().aiSpent.day ), usd( appData().aiSpent.month ) ) }
						</p>
					) }
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Page width', 'digiblocks' ) }</h2>
					<p>{ __( 'How wide the content of a full width container can grow.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					<NumberControl __next40pxDefaultSize className="dbx-short" suffix={ <span className="dbx-unit">px</span> } label={ __( 'Content width', 'digiblocks' ) } min={ 600 } max={ 2400 } step={ 10 } value={ values.content_width } onChange={ set( 'content_width' ) } />
					<NumberControl __next40pxDefaultSize className="dbx-short" suffix={ <span className="dbx-unit">%</span> } label={ __( 'Largest share of the screen', 'digiblocks' ) } help={ __( 'Keeps some space on the sides of small screens, 90 percent by default.', 'digiblocks' ) } min={ 50 } max={ 100 } step={ 1 } value={ values.content_max_width } onChange={ set( 'content_max_width' ) } />
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Speed', 'digiblocks' ) }</h2>
					<p>{ __( 'DigiBlocks writes one small CSS file per page when you save the page, so visitors load only the styles that page uses.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					<ToggleControl __nextHasNoMarginBottom label={ __( 'Serve Google Fonts from this site', 'digiblocks' ) } help={ __( 'Fonts are downloaded once and sent by your server instead of Google.', 'digiblocks' ) } checked={ !! values.google_fonts_local } onChange={ set( 'google_fonts_local' ) } />
					<div className="dbx-field">
						<Button variant="secondary" isBusy={ 'rebuild' === busy } disabled={ !! busy } onClick={ rebuild }>
							{ __( 'Rebuild the CSS files', 'digiblocks' ) }
						</Button>
						<p className="dbx-note">{ __( 'Use it after an update, after changing the fonts setting, or when a page looks unstyled.', 'digiblocks' ) }</p>
					</div>
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Search engines', 'digiblocks' ) }</h2>
					<p>{ __( 'Helps Google show your questions and your page path in its results.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					<ToggleControl __nextHasNoMarginBottom label={ __( 'Add structured data to blocks', 'digiblocks' ) } help={ __( 'The FAQ and breadcrumbs blocks then describe themselves to Google. Turn it off if another plugin already does it.', 'digiblocks' ) } checked={ !! values.enable_schema_markup } onChange={ set( 'enable_schema_markup' ) } />
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Free photos', 'digiblocks' ) }</h2>
					<p>{ __( 'Search free photos from the image block, and let the agent add photos to the pages it writes.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					<SelectControl
						__nextHasNoMarginBottom
						label={ __( 'Photo library', 'digiblocks' ) }
						value={ values.image_api_provider || '' }
						options={ [ { value: '', label: _x( 'None', 'photo library', 'digiblocks' ) }, { value: 'unsplash', label: 'Unsplash' }, { value: 'pexels', label: 'Pexels' }, { value: 'pixabay', label: 'Pixabay' } ] }
						onChange={ set( 'image_api_provider' ) }
					/>
					{ ( PHOTO_FIELDS[ values.image_api_provider ] || [] ).map( field ) }
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Maps', 'digiblocks' ) }</h2>
					<p>{ __( 'The Google Map block needs a Google Maps API key from the Google Cloud console.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					{ field( secret( 'google_maps_api_key', __( 'Google Maps API key', 'digiblocks' ) ) ) }
					{ field( text( 'google_maps_map_id', __( 'Map ID (optional)', 'digiblocks' ), __( 'Needed only to show markers on your maps.', 'digiblocks' ) ) ) }
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Spam protection for forms', 'digiblocks' ) }</h2>
					<p>{ __( 'Google reCAPTCHA v3 checks each form sent from the Forms block without bothering visitors.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					{ field( text( 'recaptcha_site_key', __( 'Site key', 'digiblocks' ) ) ) }
					{ field( secret( 'recaptcha_secret_key', __( 'Secret key', 'digiblocks' ) ) ) }
				</div>
			</div>

			<div className="dbx-set">
				<div className="dbx-set__intro">
					<h2>{ __( 'Newsletter', 'digiblocks' ) }</h2>
					<p>{ __( 'Where the Newsletter block sends the email addresses it collects.', 'digiblocks' ) }</p>
				</div>
				<div className="dbx-set__fields">
					<SelectControl
						__nextHasNoMarginBottom
						label={ __( 'Email service', 'digiblocks' ) }
						value={ values.newsletter_platform || '' }
						options={ [
							{ value: '', label: __( 'None', 'digiblocks' ) },
							{ value: 'mailchimp', label: 'Mailchimp' },
							{ value: 'activecampaign', label: 'ActiveCampaign' },
							{ value: 'brevo', label: 'Brevo' },
							{ value: 'klaviyo', label: 'Klaviyo' },
							{ value: 'convertkit', label: 'ConvertKit' },
							{ value: 'mailerlite', label: 'MailerLite' },
							{ value: 'resend', label: 'Resend' },
						] }
						onChange={ set( 'newsletter_platform' ) }
					/>
					{ ( NEWSLETTER_FIELDS[ values.newsletter_platform ] || [] ).map( field ) }
				</div>
			</div>

			{ ! appData().isPro && (
				<div className="dbx-set dbx-locked">
					<div className="dbx-set__intro">
						<h2>
							{ __( 'AI images', 'digiblocks' ) } <span className="dbx-pro-tag">{ __( 'Pro', 'digiblocks' ) }</span>
						</h2>
						<p>{ __( 'Make images with AI inside the editor.', 'digiblocks' ) }</p>
					</div>
					<div className="dbx-set__fields">
						<ToggleControl __nextHasNoMarginBottom disabled label={ __( 'Turn on AI images', 'digiblocks' ) } checked={ false } onChange={ () => {} } />
						<p className="dbx-note">
							<a href="https://digihold.me/pricing/?utm_source=digiblocks&utm_medium=locked-setting" target="_blank" rel="noopener noreferrer">
								{ __( 'Available in DigiBundle', 'digiblocks' ) }
							</a>
						</p>
					</div>
				</div>
			) }

			{ ! appData().isPro && ! appData().upgradeHidden && (
				<aside className="dbx-upgrade" aria-label={ __( 'DigiBlocks Pro', 'digiblocks' ) }>
					<p className="dbx-upgrade__title">{ __( 'DigiBlocks Pro', 'digiblocks' ) }</p>
					<p>{ __( 'For sites that need navigation, posts and shop blocks.', 'digiblocks' ) }</p>
					<p className="dbx-upgrade__price">{ __( 'In DigiBundle with 11 other Pro plugins, from $129 a year, with a full refund within 30 days.', 'digiblocks' ) }</p>
					<div className="dbx-upgrade__actions">
						<Button variant="primary" href="https://digihold.me/pricing/?utm_source=digiblocks&utm_medium=settings" target="_blank" rel="noopener noreferrer">
							{ __( 'See DigiBundle', 'digiblocks' ) }
						</Button>
						<a className="dbx-upgrade__hide" href={ appData().hideUpgradeUrl }>
							{ __( 'Hide this box', 'digiblocks' ) }
						</a>
					</div>
				</aside>
			) }

			<OptinCard step="second" />

			<div className={ `dbx-savebar${ dirty ? ' is-dirty' : '' }` } aria-hidden={ ! dirty }>
				<Button variant="primary" isBusy={ 'save' === busy } disabled={ ! dirty || !! busy } onClick={ save }>
					{ __( 'Save changes', 'digiblocks' ) }
				</Button>
				<span className="dbx-note">{ __( 'You have changes that are not saved yet.', 'digiblocks' ) }</span>
			</div>
		</section>
	);
};
