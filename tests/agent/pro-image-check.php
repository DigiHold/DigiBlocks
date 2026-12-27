<?php
/**
 * Checks the AI images of DigiBlocks Pro with faked answers of OpenAI, so nothing is paid.
 *
 * Run: wp eval-file wp-content/plugins/digiblocks/tests/agent/pro-image-check.php
 *
 * @package DigiBlocks
 */

// phpcs:disable

use WordPress\AiClient\AiClient;
use WordPress\AiClient\Providers\Http\DTO\ApiKeyRequestAuthentication;

require_once WP_PLUGIN_DIR . '/digiblocks-pro/includes/class-digiblocks-pro-ai-image.php';
$image  = DigiBlocks_Pro_AI_Image::get_instance();
$failed = 0;
$check  = static function ( string $what, $got, $want ) use ( &$failed ): void {
	$ok = $got === $want;
	echo ( $ok ? 'ok      ' : 'FAILED  ' ) . $what . ( $ok ? '' : ': got ' . wp_json_encode( $got ) . ', want ' . wp_json_encode( $want ) ) . "\n";
	$failed += $ok ? 0 : 1;
};
$sent   = array();
$answer = array( 200, array() );
add_filter(
	'pre_http_request',
	static function ( $pre, $args, $url ) use ( &$sent, &$answer ) {
		$sent[] = array( 'url' => $url, 'args' => $args, 'body' => json_decode( (string) $args['body'], true ) );
		return is_wp_error( $answer ) ? $answer : array( 'headers' => array(), 'body' => wp_json_encode( $answer[1] ), 'response' => array( 'code' => $answer[0], 'message' => '' ), 'cookies' => array(), 'filename' => null );
	},
	10,
	3
);
add_filter( 'wp_doing_ajax', '__return_true' );
add_filter( 'wp_die_ajax_handler', static fn() => static function () { throw new Exception( 'end' ); }, 99 );
$booked = static function (): int {
	global $wpdb;
	return (int) array_sum( $wpdb->get_col( "SELECT option_value FROM {$wpdb->options} WHERE option_name LIKE 'digiblocks\\_ai\\_day\\_%'" ) );
};
$ask = static function ( array $post ) use ( $image, &$sent ): array {
	global $wpdb;
	$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE 'digiblocks\\_ai\\_minute%' OR option_name LIKE 'digiblocks\\_ai\\_day%' OR option_name LIKE 'digiblocks\\_ai\\_month\\_%' OR option_name LIKE 'digiblocks\\_ai\\_calls%'" );
	$sent     = array();
	$_POST    = $post + array( 'prompt' => 'A cat', 'nonce' => wp_create_nonce( 'digiblocks_ai_image_nonce' ) );
	$_REQUEST = $_POST;
	ob_start();
	try {
		$image->handle_ai_image_generation();
	} catch ( Exception $e ) {
		unset( $e );
	}
	return (array) json_decode( (string) ob_get_clean(), true );
};
add_filter( 'pre_option_digiblocks_ai_enabled', '__return_true' );
$png = base64_encode( 'PNGBYTES' );

wp_set_current_user( 0 );
$check( 'a visitor pays for nothing', array( $ask( array() )['success'] ?? null, count( $sent ) ), array( false, 0 ) );
wp_set_current_user( 1 );
$check( 'no key, nothing is sent', array( $ask( array() )['data']['message'] ?? '', count( $sent ) ), array( 'AI Image generation is not properly configured.', 0 ) );
AiClient::defaultRegistry()->setProviderRequestAuthentication( 'openai', new ApiKeyRequestAuthentication( 'sk-proj-check-12345678' ) );
$check( 'the key is seen', $image->has_valid_api_key(), true );

$answer = array( 200, array( 'data' => array( array( 'b64_json' => $png ), array( 'b64_json' => $png ) ) ) );
$out    = $ask( array( 'model' => 'gpt-image-1', 'number_of_images' => 2, 'size' => '1536x1024', 'quality' => 'high', 'output_format' => 'webp', 'output_compression' => 60, 'background' => 'transparent', 'image_category' => 'vector' ) );
$check( 'GPT Image gives two images', array( $out['success'], count( $out['data']['images'] ), $out['data']['images'][0]['b64_json'], $out['data']['images'][0]['format'], $out['data']['images'][0]['url'] ), array( true, 2, $png, 'webp', 'data:image/webp;base64,' . $png ) );
$body   = $sent[0]['body'];
ksort( $body );
$check( 'GPT Image body', $body, array( 'background' => 'transparent', 'model' => 'gpt-image-1', 'n' => 2, 'output_compression' => 60, 'output_format' => 'webp', 'prompt' => 'A cat, vector art style', 'quality' => 'high', 'size' => '1536x1024' ) );
$check( 'signed by WordPress, without the address of the site', array( $sent[0]['url'], $sent[0]['args']['headers']['Authorization'] ?? '', $sent[0]['args']['user-agent'], (int) $sent[0]['args']['timeout'], (int) $sent[0]['args']['redirection'] ), array( 'https://api.openai.com/v1/images/generations', 'Bearer sk-proj-check-12345678', 'DigiBlocks Pro/' . DIGIBLOCKS_PRO_VERSION, 450, 0 ) );
$check( 'two images are booked at their highest price', $booked(), 600000 );

$answer = array( 200, array( 'data' => array( array( 'b64_json' => $png, 'revised_prompt' => 'A grey cat' ) ) ) );
$out    = $ask( array( 'model' => 'dall-e-3', 'number_of_images' => 9, 'size' => '1792x1024', 'quality' => 'hd', 'style' => 'natural' ) );
$check( 'DALL-E 3', array( $out['success'], $out['data']['images'][0]['revised_prompt'], $out['data']['images'][0]['format'] ), array( true, 'A grey cat', 'png' ) );
$body   = $sent[0]['body'];
ksort( $body );
$check( 'DALL-E 3 body', $body, array( 'model' => 'dall-e-3', 'n' => 1, 'prompt' => 'A cat', 'quality' => 'hd', 'response_format' => 'b64_json', 'size' => '1792x1024', 'style' => 'natural' ) );
$out    = $ask( array( 'model' => 'dall-e-2', 'number_of_images' => 4, 'size' => '256x256' ) );
$body   = $sent[0]['body'];
ksort( $body );
$check( 'DALL-E 2 body', $body, array( 'model' => 'dall-e-2', 'n' => 4, 'prompt' => 'A cat', 'response_format' => 'b64_json', 'size' => '256x256' ) );

$answer = array( 400, array( 'error' => array( 'message' => 'Bad key sk-proj-check-12345678' ) ) );
$out    = $ask( array() );
$check( 'an error is shown without the key, and costs nothing', array( $out['data']['message'], $booked() ), array( 'Bad key •••', 0 ) );
$answer = new WP_Error( 'http_request_failed', 'cURL error 28: Operation timed out' );
$out    = $ask( array() );
$check( 'a timeout is sent once and stays booked', array( $out['success'], count( $sent ), $booked() ), array( false, 1, 300000 ) );
$answer = new WP_Error( 'http_request_failed', 'cURL error 7: Failed to connect to api.openai.com' );
$ask( array() );
$check( 'a connection that fails costs nothing', $booked(), 0 );
$answer = array( 200, array( 'data' => array() ) );
$check( 'no image', $ask( array() )['data']['message'], 'No images were generated.' );
$check( 'an unknown model is refused', array( $ask( array( 'model' => 'gpt-image-99' ) )['success'], count( $sent ) ), array( false, 0 ) );

// The key of version 1.0.5 and older moves once, and never replaces what is in Connectors.
delete_option( 'connectors_ai_openai_api_key' );
delete_option( 'digiblocks_pro_ai_key_moved' );
update_option( 'digiblocks_ai_api_key', 'sk-old-key-1234567890' );
global $wpdb;
$stored = static fn() => $wpdb->get_var( "SELECT option_value FROM {$wpdb->options} WHERE option_name = 'connectors_ai_openai_api_key'" );
DigiBlocks_Pro_AI_Image::move_key_to_connectors();
$check( 'an old key moves to Connectors', $stored(), 'sk-old-key-1234567890' );
update_option( 'connectors_ai_openai_api_key', '' );
DigiBlocks_Pro_AI_Image::move_key_to_connectors();
$check( 'a key removed there does not come back', (string) $stored(), '' );
delete_option( 'connectors_ai_openai_api_key' );
delete_option( 'digiblocks_ai_api_key' );

echo 0 === $failed ? "ALL OK\n" : "$failed FAILED\n";
exit( 0 === $failed ? 0 : 1 );
