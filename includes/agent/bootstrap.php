<?php
/**
 * Loads the DigiBlocks agent where WordPress and PHP can run it.
 *
 * The blocks never depend on the agent: on an older WordPress or PHP they
 * keep working and the Agent screen explains what is missing.
 *
 * @package DigiBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Why the agent cannot run on this site, or an empty string when it can.
 *
 * @return string
 */
function digiblocks_agent_unavailable_reason() {
	if ( version_compare( PHP_VERSION, '8.1', '<' ) ) {
		/* translators: %s: PHP version of the site. */
		return sprintf( __( 'The agent needs PHP 8.1 or newer, and this site runs PHP %s. Your host can update it in a few clicks.', 'digiblocks' ), PHP_VERSION );
	}
	if ( ! function_exists( 'wp_supports_ai' ) || ! class_exists( 'WP_Connector_Registry' ) ) {
		return __( 'The agent needs WordPress 7.0 or newer, so update WordPress to use it.', 'digiblocks' );
	}
	if ( ! wp_supports_ai() ) {
		return __( 'AI features are turned off on this site, so the agent cannot run.', 'digiblocks' );
	}
	return '';
}

if ( version_compare( PHP_VERSION, '8.1', '>=' ) && function_exists( 'wp_supports_ai' ) && class_exists( 'WP_Connector_Registry' ) ) {
	spl_autoload_register(
		static function ( $class_name ) {
			if ( 0 !== strpos( $class_name, 'DigiBlocks\\Agent\\' ) ) {
				return;
			}
			$file = __DIR__ . '/src/' . str_replace( '\\', '/', substr( $class_name, strlen( 'DigiBlocks\\Agent\\' ) ) ) . '.php';
			if ( is_readable( $file ) ) {
				require $file;
			}
		}
	);
	\DigiBlocks\Agent\Plugin::register();
}
