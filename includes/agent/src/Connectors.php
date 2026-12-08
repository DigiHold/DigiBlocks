<?php
/**
 * Lets the user type an AI key on the native Settings > Connectors screen.
 *
 * Core only takes a key for Claude, OpenAI or Gemini when the vendor's
 * provider plugin is installed. When none is, the agent takes over the card
 * (unless another plugin such as DigiAgent already did), so the key can be
 * typed there and is saved in the core option, shared by every plugin.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

use DigiBlocks\Agent\Ai\Client;
use WordPress\AiClient\AiClient;

defined( 'ABSPATH' ) || exit;

/**
 * Same approach as DigiAgent, checked against core 7.1 wp-includes/connectors.php.
 */
final class Connectors {

	/**
	 * Cards taken over during this request.
	 *
	 * @var list<string>
	 */
	private static array $adopted = array();

	/**
	 * Hooks.
	 */
	public static function register(): void {
		add_action( 'wp_connectors_init', array( self::class, 'adopt' ) );
		add_filter( 'rest_post_dispatch', array( self::class, 'check_typed_keys' ), 11, 3 );
	}

	/**
	 * Takes over the AI cards no provider plugin and no other plugin handles.
	 *
	 * @param \WP_Connector_Registry $registry Core registry.
	 */
	public static function adopt( \WP_Connector_Registry $registry ): void {
		if ( ! function_exists( 'wp_supports_ai' ) || ! wp_supports_ai() ) {
			return;
		}
		$plugin = array(
			'file'      => plugin_basename( DIGIBLOCKS_PLUGIN_FILE ),
			'is_active' => static fn(): bool => true,
		);
		foreach ( array_keys( Client::VENDORS ) as $id ) {
			if ( ! $registry->is_registered( $id ) || self::has_provider_plugin( $id ) ) {
				continue;
			}
			$connector = $registry->unregister( $id );
			if ( ! is_array( $connector ) ) {
				continue;
			}
			if ( 'ai_provider' === ( $connector['type'] ?? '' ) ) {
				$connector['plugin'] = $plugin;
				$connector['type']   = 'digiblocks_ai';
				self::$adopted[]     = $id;
			}
			$registry->register( $id, $connector );
		}
	}

	/**
	 * Checks a key typed on Settings > Connectors and clears it when the vendor refuses it, as core does.
	 *
	 * @param \WP_REST_Response $response Response of the settings route.
	 * @param \WP_REST_Server   $server   Server.
	 * @param \WP_REST_Request  $request  Request.
	 */
	public static function check_typed_keys( \WP_REST_Response $response, \WP_REST_Server $server, \WP_REST_Request $request ): \WP_REST_Response {
		$data = $response->get_data();
		if ( array() === self::$adopted || '/wp/v2/settings' !== $request->get_route() || ! in_array( $request->get_method(), array( 'POST', 'PUT' ), true ) || $response->is_error() || ! is_array( $data ) || ! current_user_can( 'manage_options' ) ) {
			return $response;
		}
		foreach ( self::$adopted as $id ) {
			$setting = "connectors_ai_{$id}_api_key";
			$typed   = $request->get_param( $setting );
			$key     = is_string( $typed ) ? sanitize_text_field( $typed ) : '';
			// A masked value sent back unchanged is not a new key.
			if ( '' === $key || str_contains( $key, "\u{2022}" ) || empty( $data[ $setting ] ) ) {
				continue;
			}
			if ( ! ( new Client() )->key_works( $id, $key ) ) {
				update_option( $setting, '' );
				$data[ $setting ] = '';
			}
		}
		$response->set_data( $data );
		return $response;
	}

	/**
	 * Whether an official AI Client provider plugin handles this vendor.
	 *
	 * @param string $id Vendor.
	 */
	private static function has_provider_plugin( string $id ): bool {
		try {
			return class_exists( AiClient::class ) && AiClient::defaultRegistry()->hasProvider( $id );
		} catch ( \Throwable $e ) {
			return false;
		}
	}
}
