<?php
/**
 * The frame of the Agent screen: the site itself shows a draft inside its theme, alone.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * Removes from the frame what belongs to the visit and not to the page.
 */
final class Preview {

	/**
	 * Cookie banners of common consent plugins, which would cover the page in the agent's frame.
	 */
	private const BANNERS = '#digiconsent-cookie-banner,#digiconsent-settings-modal,.cky-consent-container,.cky-overlay,.cky-btn-revisit-wrapper,#cookie-law-info-bar,#cookie-law-info-again,#cmplz-cookiebanner-container,#cmplz-manage-consent,#cookie-notice,#BorlabsCookieBox,#BorlabsCookieWidget,#moove_gdpr_cookie_info_bar,#iubenda-cs-banner,#CybotCookiebotDialog,#CybotCookiebotDialogBodyUnderlay';

	/**
	 * Hooks.
	 */
	public static function register(): void {
		add_action( 'parse_request', array( self::class, 'start' ) );
	}

	/**
	 * A draft shown in the agent's frame: the page alone, without the admin bar.
	 */
	public static function start(): void {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only.
		if ( ! empty( $_GET['digiblocks_frame'] ) && current_user_can( 'edit_pages' ) ) {
			add_filter( 'show_admin_bar', '__return_false' );
			add_action( 'wp_head', array( self::class, 'hide_banners' ), 100 );
		}
	}

	/**
	 * Hides cookie banners in the agent's frame only; visitors still see them on the site.
	 */
	public static function hide_banners(): void {
		echo '<style id="digiblocks-agent-frame">' . esc_html( self::BANNERS ) . '{display:none!important}</style>' . "\n";
	}
}
