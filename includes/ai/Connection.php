<?php
/**
 * The AI providers of the WordPress AI Client.
 *
 * @package DigiBlocks
 */

declare( strict_types=1 );

namespace DigiBlocks\Ai;

use WordPress\AiClient\AiClient;
use WordPress\AiClient\Common\Contracts\CachesDataInterface;
use WordPress\AiClient\Providers\Http\DTO\ApiKeyRequestAuthentication;
use WordPress\AnthropicAiProvider\Provider\AnthropicProvider;
use WordPress\GoogleAiProvider\Provider\GoogleProvider;
use WordPress\OpenAiAiProvider\Provider\OpenAiProvider;

defined( 'ABSPATH' ) || exit;

/**
 * WordPress ships its AI Client without a provider, so DigiBlocks brings the three official packages. Once a provider is
 * registered, WordPress shows its card on Settings > Connectors, checks and stores the key typed there, and signs the
 * requests. DigiBlocks only asks whether a key is there.
 */
final class Connection {

	/**
	 * Official provider class of each vendor.
	 */
	private const CLASSES = array(
		'anthropic' => AnthropicProvider::class,
		'openai'    => OpenAiProvider::class,
		'google'    => GoogleProvider::class,
	);

	/**
	 * Hooks after the official provider plugins (priority 5) and before WordPress lists its connectors (priority 15).
	 */
	public static function register(): void {
		add_action(
			'init',
			static function (): void {
				if ( self::may_need_ai() ) {
					self::add_missing();
				}
			},
			8
		);
		foreach ( self::CLASSES as $vendor => $provider ) {
			// WordPress checks a new key by listing the models. That list is cached without the key, so a wrong key would pass on a site with an object cache.
			$forget = static function () use ( $provider ): void {
				$models = self::available() ? $provider::modelMetadataDirectory() : null;
				if ( $models instanceof CachesDataInterface ) {
					$models->invalidateCaches();
				}
			};
			add_action( "add_option_connectors_ai_{$vendor}_api_key", $forget );
			add_action( "update_option_connectors_ai_{$vendor}_api_key", $forget );
		}
	}

	/**
	 * Registers the providers that no other plugin registered.
	 */
	public static function add_missing(): void {
		if ( ! self::available() ) {
			return;
		}
		$registry = AiClient::defaultRegistry();
		foreach ( self::CLASSES as $vendor => $provider ) {
			if ( ! $registry->hasProvider( $vendor ) ) {
				$registry->registerProvider( $provider );
			}
		}
	}

	/**
	 * Whether this WordPress has the AI Client, which came with 7.0.
	 */
	public static function available(): bool {
		return function_exists( 'wp_ai_client_prompt' ) && function_exists( 'wp_supports_ai' ) && class_exists( AiClient::class );
	}

	/**
	 * Whether WordPress holds a key for a vendor.
	 *
	 * @param string $vendor anthropic, openai or google.
	 */
	public static function has_key( string $vendor ): bool {
		if ( ! isset( self::CLASSES[ $vendor ] ) || ! self::available() || ! wp_supports_ai() ) {
			return false;
		}
		$registry = AiClient::defaultRegistry();
		$auth     = $registry->hasProvider( $vendor ) ? $registry->getProviderRequestAuthentication( $vendor ) : null;
		// A host that sets an empty environment variable gives an empty key.
		return $auth instanceof ApiKeyRequestAuthentication ? '' !== $auth->getApiKey() : null !== $auth;
	}

	/**
	 * Takes all that looks like a key out of a message a vendor or a server wrote, since some repeat the key they refuse.
	 *
	 * @param string $text Message, whole: half a key is not found.
	 */
	public static function hide( string $text ): string {
		return (string) preg_replace( '~\b(?:sk-|AIza|AQ\.)[\w.-]{8,}|(?<=Bearer )\S+|(?<=api-key: )\S+~i', '•••', $text );
	}

	/**
	 * Whether this request can reach the AI. A page view never does, and WordPress runs one query per registered provider to find its key.
	 */
	private static function may_need_ai(): bool {
		$uri    = isset( $_SERVER['REQUEST_URI'] ) ? sanitize_url( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		$method = isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_key( $_SERVER['REQUEST_METHOD'] ) : '';
		return is_admin() || wp_doing_cron() || ( defined( 'WP_CLI' ) && WP_CLI ) || 'post' === $method || false !== strpos( $uri, 'rest_route=' ) || false !== strpos( $uri, '/' . rest_get_url_prefix() . '/' );
	}
}
