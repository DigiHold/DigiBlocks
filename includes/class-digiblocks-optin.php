<?php
/**
 * Email offer of the free plugin: the PDF guide of agent prompts.
 *
 * The Agent screen offers it once the site has a page built with DigiBlocks. The address goes to digihold.me
 * only when the admin ticks the box and clicks the button, from the server, never the browser.
 *
 * @package DigiBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * The offer and its REST route.
 */
final class DigiBlocks_Optin {

	/** Route of digihold.me that emails the guide. */
	const ENDPOINT = 'https://digihold.me/wp-json/digihold/v1/guide';

	/** Guide asked for. */
	const GUIDE = 'digiblocks-agent-prompts';

	/**
	 * Hooks.
	 */
	public static function register() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	/**
	 * Default address for the admin app, or null when the card doesn't show to the current user.
	 *
	 * @return array|null
	 */
	public static function data() {
		return DigiBlocks_Offer::shows( array( __CLASS__, 'built' ) ) ? array( 'email' => (string) get_option( 'admin_email' ) ) : null;
	}

	/**
	 * Whether this is the Agent screen of a site with a page built with DigiBlocks, by the agent or by hand.
	 *
	 * @return bool
	 */
	public static function built() {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- Asked only while the offer waits for its first page.
		return 'toplevel_page_digiblocks' === get_current_screen()->id && $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type IN ( 'page', 'post' ) AND post_status IN ( 'publish', 'draft' ) AND post_content LIKE %s LIMIT 1", '%<!-- wp:digiblocks/%' ) );
	}

	/**
	 * POST digiblocks/v1/optin: decline answers "No thanks", send asks digihold.me for the guide.
	 */
	public static function routes() {
		register_rest_route(
			'digiblocks/v1',
			'/optin',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'handle' ),
				'permission_callback' => array( 'DigiBlocks_Offer', 'waits' ),
				'args'                => array(
					'action' => array(
						'type'     => 'string',
						'required' => true,
						'enum'     => array( 'decline', 'send' ),
					),
					'email'  => array(
						'type'              => 'string',
						'default'           => '',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);
	}

	/**
	 * Closes the offer here and in the other Digi plugins, after the guide is asked for or "No thanks".
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle( $request ) {
		$sent = 'send' === $request['action'] ? self::send( (string) $request['email'] ) : true;
		if ( is_wp_error( $sent ) ) {
			return $sent;
		}
		DigiBlocks_Offer::close();
		return new WP_REST_Response( null, 204 );
	}

	/**
	 * Asks digihold.me to email the guide to this address.
	 *
	 * @param string $email Address typed by the admin.
	 * @return true|WP_Error
	 */
	private static function send( $email ) {
		if ( ! is_email( $email ) ) {
			return new WP_Error( 'digiblocks_optin_email', __( 'Please check the email address and try again.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		// The default user agent of WordPress holds the address of the site, this one only names the plugin.
		$response = wp_remote_post(
			self::ENDPOINT,
			array(
				'timeout'    => 10,
				'user-agent' => 'DigiBlocks/' . DIGIBLOCKS_VERSION,
				'headers'    => array( 'Content-Type' => 'application/json' ),
				'body'       => wp_json_encode(
					array(
						'email'  => $email,
						'guide'  => self::GUIDE,
						'source' => 'digiblocks',
					)
				),
			)
		);
		$body     = json_decode( (string) wp_remote_retrieve_body( $response ), true );
		if ( 200 === (int) wp_remote_retrieve_response_code( $response ) && ! empty( $body['ok'] ) ) {
			return true;
		}
		$message = is_array( $body ) && ! empty( $body['message'] ) ? sanitize_text_field( (string) $body['message'] ) : __( "The email couldn't be sent, so please try again in a minute.", 'digiblocks' );
		return new WP_Error( 'digiblocks_optin_send', $message, array( 'status' => 502 ) );
	}
}
