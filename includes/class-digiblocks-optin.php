<?php
/**
 * Email offer of the free plugin: the PDF guide of agent prompts.
 *
 * From the first page the agent finishes, the Agent screen offers it until the
 * admin answers, then the Settings screen offers it once more if the first card
 * was declined. Only admins see it, never while DigiBlocks Pro is active. The
 * address goes to digihold.me only when the admin ticks the box and clicks the
 * button, from the server, never the browser.
 *
 * @package DigiBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * State of the offer and its REST route.
 */
final class DigiBlocks_Optin {

	/** Option holding the state: first (a page was finished), second (first card declined), done. */
	const OPTION = 'digiblocks_optin';

	/** Route of digihold.me that emails the guide. */
	const ENDPOINT = 'https://digihold.me/wp-json/digihold/v1/guide';

	/** Guide asked for. */
	const GUIDE = 'digiblocks-agent-prompts';

	/** What "No thanks" leads to, from each card. */
	const DECLINED = array(
		'first'  => 'second',
		'second' => 'done',
	);

	/**
	 * Hooks.
	 */
	public static function register() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	/**
	 * Whether the offer may show to the current user.
	 *
	 * @return bool
	 */
	public static function allowed() {
		return current_user_can( 'manage_options' ) && ! defined( 'DIGIBLOCKS_PRO_VERSION' );
	}

	/**
	 * State and default address for the admin app, or null when the offer must not show.
	 *
	 * @return array|null
	 */
	public static function data() {
		if ( ! self::allowed() ) {
			return null;
		}
		return array(
			'state' => (string) get_option( self::OPTION, '' ),
			'email' => (string) get_option( 'admin_email' ),
		);
	}

	/**
	 * POST digiblocks/v1/optin: success records the first finished page, decline answers
	 * "No thanks", send asks digihold.me for the guide.
	 */
	public static function routes() {
		register_rest_route(
			'digiblocks/v1',
			'/optin',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'handle' ),
				'permission_callback' => array( __CLASS__, 'allowed' ),
				'args'                => array(
					'action' => array(
						'type'     => 'string',
						'required' => true,
						'enum'     => array( 'success', 'decline', 'send' ),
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
	 * Moves the state, or sends the request.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle( $request ) {
		$state = (string) get_option( self::OPTION, '' );
		switch ( $request['action'] ) {
			case 'success':
				// Only the first finished page opens the offer.
				return self::save( '' === $state ? 'first' : $state );
			case 'decline':
				return self::save( isset( self::DECLINED[ $state ] ) ? self::DECLINED[ $state ] : $state );
			default:
				return self::send( (string) $request['email'] );
		}
	}

	/**
	 * Stores the state and returns it.
	 *
	 * @param string $state New state.
	 * @return WP_REST_Response
	 */
	private static function save( $state ) {
		update_option( self::OPTION, $state, false );
		return new WP_REST_Response( array( 'state' => $state ) );
	}

	/**
	 * Asks digihold.me to email the guide to this address.
	 *
	 * @param string $email Address typed by the admin.
	 * @return WP_REST_Response|WP_Error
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
			return self::save( 'done' );
		}
		$message = is_array( $body ) && ! empty( $body['message'] ) ? sanitize_text_field( (string) $body['message'] ) : __( "The email couldn't be sent, so please try again in a minute.", 'digiblocks' );
		return new WP_Error( 'digiblocks_optin_send', $message, array( 'status' => 502 ) );
	}
}
