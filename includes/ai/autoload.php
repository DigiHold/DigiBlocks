<?php
/**
 * Loader of the connection to the WordPress AI Client. Composer's, for the AI provider packages of WordPress, only starts on
 * the few visits that reach the AI.
 *
 * @package DigiBlocks
 */

defined( 'ABSPATH' ) || exit;

spl_autoload_register(
	static function ( $class_name ) {
		if ( preg_match( '~^WordPress\\\\(Anthropic|Google|OpenAi)AiProvider\\\\~', $class_name ) ) {
			( require dirname( __DIR__, 2 ) . '/vendor/autoload.php' )->loadClass( $class_name );
			return;
		}
		if ( 0 !== strpos( $class_name, 'DigiBlocks\\Ai\\' ) ) {
			return;
		}
		$file = __DIR__ . '/' . str_replace( '\\', '/', substr( $class_name, 14 ) ) . '.php';
		if ( is_readable( $file ) ) {
			require $file;
		}
	}
);
