<?php
/**
 * Checks what the agent sends to Claude, OpenAI and Gemini and what it books, with faked answers, so nothing is paid.
 *
 * Run: npx wp-env run cli --env-cwd=wp-content/plugins/digiblocks wp eval-file tests/agent/client-check.php
 *
 * @package DigiBlocks
 */

// phpcs:disable

use DigiBlocks\Agent\Ai\AiException;
use DigiBlocks\Agent\Ai\Client;
use DigiBlocks\Agent\Models;
use DigiBlocks\Ai\Connection;
use WordPress\AiClient\AiClient;
use WordPress\AiClient\Providers\Http\DTO\ApiKeyRequestAuthentication;

remove_all_filters( 'digiblocks_agent_pre_text' );
remove_all_filters( 'digiblocks_agent_pre_image' );
remove_all_filters( 'digiblocks_agent_connected_vendors' );

$failed = 0;
$check  = static function ( string $what, $got, $want ) use ( &$failed ): void {
	$ok = is_float( $want ) ? abs( (float) $got - $want ) < 0.00001 : $got === $want;
	echo ( $ok ? 'ok      ' : 'FAILED  ' ) . $what . ( $ok ? '' : ': got ' . wp_json_encode( $got ) . ', want ' . wp_json_encode( $want ) ) . "\n";
	$failed += $ok ? 0 : 1;
};
$sent   = array();
$answer = array();
add_filter(
	'pre_http_request',
	static function ( $pre, $args, $url ) use ( &$sent, &$answer ) {
		$sent[] = array( 'url' => $url, 'args' => $args, 'body' => json_decode( (string) $args['body'], true ) );
		$next   = array_shift( $answer ) ?? array( 500, array() );
		if ( is_wp_error( $next ) ) {
			return $next;
		}
		return array( 'headers' => $next[2] ?? array(), 'body' => wp_json_encode( $next[1] ), 'response' => array( 'code' => $next[0], 'message' => '' ), 'cookies' => array(), 'filename' => null );
	},
	10,
	3
);
$booked = static function (): float {
	global $wpdb;
	$sum = 0;
	foreach ( $wpdb->get_col( "SELECT option_value FROM {$wpdb->options} WHERE option_name LIKE 'digiblocks\\_ai\\_day\\_%'" ) as $value ) {
		$sum += (int) $value;
	}
	return $sum / 1000000;
};
// The real counters of the site come back at the end.
global $wpdb;
$counters = $wpdb->get_results( "SELECT option_name, option_value FROM {$wpdb->options} WHERE option_name LIKE 'digiblocks\\_ai\\_%'" );
$fresh = static function () use ( &$sent, &$answer ): void {
	global $wpdb;
	$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE 'digiblocks\\_ai\\_%'" );
	$sent   = array();
	$answer = array();
};
$refused = static function ( callable $call ): string {
	try {
		$call();
	} catch ( AiException $e ) {
		return $e->reason_class() . ': ' . $e->getMessage();
	}
	return 'no error';
};
$keys   = array( 'anthropic' => 'sk-ant-check-12345678', 'openai' => 'sk-proj-check-12345678', 'google' => 'AIzaCheck12345678901234567' );
$client = new Client();
$claude = Models::recommended( 'anthropic' );
$gpt    = Models::recommended( 'openai' );
$gemini = Models::recommended( 'google' );
$schema = array( 'type' => 'object', 'properties' => array( 'a' => array( 'type' => 'string' ) ), 'required' => array( 'a' ), 'additionalProperties' => false );
$fresh();

$registry = AiClient::defaultRegistry();
foreach ( array_keys( Client::VENDORS ) as $vendor ) {
	$check( "$vendor is registered", $registry->hasProvider( $vendor ), true );
}
$check( 'no key gives a clear message', $refused( static fn() => $client->text( 'openai', $gpt, 'S', 'P', null, 100 ) ), 'config: There is no API key for OpenAI. Add it in Settings &gt; Connectors.' === $refused( static fn() => $client->text( 'openai', $gpt, 'S', 'P', null, 100 ) ) ? 'config: There is no API key for OpenAI. Add it in Settings &gt; Connectors.' : 'config: There is no API key for OpenAI. Add it in Settings > Connectors.' );
foreach ( $keys as $vendor => $key ) {
	$registry->setProviderRequestAuthentication( $vendor, new ApiKeyRequestAuthentication( $key ) );
}
$check( 'the three AIs are connected', Client::connected(), array( 'anthropic', 'openai', 'google' ) );

// Text.
$fresh();
$answer = array( array( 200, array( 'content' => array( array( 'type' => 'thinking', 'thinking' => 'x' ), array( 'type' => 'text', 'text' => '{"a":"1"}' ) ), 'stop_reason' => 'end_turn', 'usage' => array( 'input_tokens' => 1000, 'output_tokens' => 500 ) ) ) );
$out    = $client->text( 'anthropic', $claude, 'SYS', 'USER', $schema, 4000 );
$check( 'Claude text', $out, array( 'text' => '{"a":"1"}', 'tokens_in' => 1000, 'tokens_out' => 500, 'truncated' => false ) );
$check( 'Claude address', $sent[0]['url'], 'https://api.anthropic.com/v1/messages' );
$check( 'Claude key is signed by WordPress', array_change_key_case( $sent[0]['args']['headers'] )['x-api-key'] ?? '', $keys['anthropic'] );
$check( 'Claude body', array( $sent[0]['body']['system'], $sent[0]['body']['max_tokens'], $sent[0]['body']['messages'][0]['content'][0]['text'], $sent[0]['body']['output_config']['format']['schema'] ), array( 'SYS', 4000, 'USER', $schema ) );
$check( 'the vendor never gets the address of the site', $sent[0]['args']['user-agent'], 'DigiBlocks/' . DIGIBLOCKS_VERSION );
$check( 'no redirect and a long wait', array( (int) $sent[0]['args']['redirection'], (int) $sent[0]['args']['timeout'] ), array( 0, 300 ) );
$check( 'Claude text is booked at its cost', $booked(), Models::ceiling( 'anthropic', $claude, 1000, 500 ) );

$fresh();
$answer = array( array( 200, array( 'status' => 'incomplete', 'output' => array( array( 'type' => 'reasoning' ), array( 'type' => 'message', 'content' => array( array( 'type' => 'output_text', 'text' => 'Hel' ), array( 'type' => 'output_text', 'text' => 'lo' ) ) ) ), 'usage' => array( 'input_tokens' => 10, 'output_tokens' => 20 ) ) ) );
$out    = $client->text( 'openai', $gpt, 'SYS', 'USER', $schema, 4000 );
$check( 'OpenAI text, cut', $out, array( 'text' => 'Hello', 'tokens_in' => 10, 'tokens_out' => 20, 'truncated' => true ) );
$check( 'OpenAI body', array( $sent[0]['url'], $sent[0]['body']['instructions'], $sent[0]['body']['max_output_tokens'], $sent[0]['body']['text']['format']['name'], $sent[0]['body']['text']['format']['strict'] ), array( 'https://api.openai.com/v1/responses', 'SYS', 4000, 'digiblocks_page', true ) );
$check( 'OpenAI text is booked at its cost', $booked(), Models::ceiling( 'openai', $gpt, 10, 20 ) );

$fresh();
$answer = array( array( 200, array( 'candidates' => array( array( 'content' => array( 'parts' => array( array( 'text' => 'hmm', 'thought' => true ), array( 'text' => 'Bonjour' ) ) ), 'finishReason' => 'STOP' ) ), 'usageMetadata' => array( 'promptTokenCount' => 30, 'candidatesTokenCount' => 5, 'thoughtsTokenCount' => 7 ) ) ) );
$out    = $client->text( 'google', $gemini, 'SYS', 'USER', $schema, 4000 );
$check( 'Gemini text', $out, array( 'text' => 'Bonjour', 'tokens_in' => 30, 'tokens_out' => 12, 'truncated' => false ) );
$check( 'Gemini body', array( str_contains( $sent[0]['url'], $keys['google'] ), $sent[0]['body']['generationConfig']['maxOutputTokens'], $sent[0]['body']['generationConfig']['responseMimeType'], $sent[0]['body']['generationConfig']['responseJsonSchema'] ), array( false, 4000, 'application/json', $schema ) );
$check( 'Gemini text is booked at its cost', $booked(), Models::ceiling( 'google', $gemini, 30, 12 ) );

// Images shown to the model before the message, and the ratio and example of an image.
$fresh();
$answer = array( array( 200, array( 'content' => array( array( 'type' => 'text', 'text' => 'seen' ) ), 'usage' => array( 'input_tokens' => 10, 'output_tokens' => 10 ) ) ) );
$client->text( 'anthropic', $claude, 'S', 'LOOK', null, 100, array( 'JPEG1', 'JPEG2' ) );
$check( 'Claude sees the captures', array_map( static fn( $b ) => array( $b['type'], $b['source']['data'] ?? $b['text'] ), $sent[0]['body']['messages'][0]['content'] ), array( array( 'image', base64_encode( 'JPEG1' ) ), array( 'image', base64_encode( 'JPEG2' ) ), array( 'text', 'LOOK' ) ) );
$fresh();
$answer = array( array( 200, array( 'candidates' => array( array( 'content' => array( 'parts' => array( array( 'inlineData' => array( 'mimeType' => 'image/png', 'data' => base64_encode( 'P' ) ) ) ) ), 'finishReason' => 'STOP' ) ) ) ) );
$client->image( 'google', Models::recommended( 'google', 'image' ), 'A cat', '4:5', 'JPEG1' );
$pieces = $sent[0]['body']['contents'][0]['parts'];
$check( 'Gemini gets the example and the ratio', array( $sent[0]['body']['generationConfig']['imageConfig']['aspectRatio'], count( $pieces ), in_array( base64_encode( 'JPEG1' ), array_map( static fn( $b ) => $b['inlineData']['data'] ?? '', $pieces ), true ) ), array( '4:5', 2, true ) );

// Refusals and errors.
$fresh();
$answer = array( array( 200, array( 'content' => array(), 'stop_reason' => 'refusal', 'usage' => array( 'input_tokens' => 9, 'output_tokens' => 1 ) ) ) );
$check( 'Claude declines', str_starts_with( $refused( static fn() => $client->text( 'anthropic', $claude, 'S', 'P', null, 100 ) ), 'validation: Claude declined' ), true );
$fresh();
$answer = array( array( 401, array( 'error' => array( 'message' => 'bad key ' . $keys['openai'] ) ) ) );
$check( 'a refused key', str_starts_with( $refused( static fn() => $client->text( 'openai', $gpt, 'S', 'P', null, 100 ) ), 'auth: OpenAI refused the API key' ), true );
$check( 'a refused key costs nothing', array( $booked() < 0.000001, count( $sent ) ), array( true, 1 ) );
$fresh();
$answer = array( array( 400, array( 'error' => array( 'message' => 'bad ' . $keys['openai'] ) ) ) );
$message = $refused( static fn() => $client->text( 'openai', $gpt, 'S', 'P', null, 100 ) );
$check( 'an error never shows the key', array( str_contains( $message, 'validation: OpenAI rejected the request (HTTP 400)' ), str_contains( $message, 'check-1234' ) ), array( true, false ) );
$fresh();
$answer = array( array( 429, array(), array( 'retry-after' => '1' ) ), array( 200, array( 'content' => array( array( 'type' => 'text', 'text' => 'ok' ) ), 'usage' => array( 'input_tokens' => 10, 'output_tokens' => 10 ) ) ) );
$check( 'a busy service is asked again', array( $client->text( 'anthropic', $claude, 'S', 'P', null, 100 )['text'], count( $sent ) ), array( 'ok', 2 ) );
$check( 'and booked once', $booked(), Models::ceiling( 'anthropic', $claude, 10, 10 ) );
$fresh();
$answer = array( new WP_Error( 'http_request_failed', 'cURL error 28: Operation timed out after 300000 milliseconds' ) );
$check( 'a timeout is not sent again', array( str_starts_with( $refused( static fn() => $client->text( 'anthropic', $claude, 'S', 'P', null, 100 ) ), 'timeout:' ), count( $sent ), $booked() > 0 ), array( true, 1, true ) );
$fresh();
$answer = array( array( 500, array() ) );
$check( 'an error 500 is not sent again and stays booked', array( str_starts_with( $refused( static fn() => $client->text( 'google', $gemini, 'S', 'P', null, 100 ) ), 'overloaded:' ), count( $sent ), $booked() > 0 ), array( true, 1, true ) );

// Research.
$fresh();
$pause  = array( 'content' => array( array( 'type' => 'text', 'text' => 'I search.' ), array( 'type' => 'server_tool_use', 'id' => 'srvtoolu_1', 'name' => 'web_search', 'input' => array( 'query' => 'x' ) ) ), 'stop_reason' => 'pause_turn', 'usage' => array( 'input_tokens' => 100, 'output_tokens' => 10, 'server_tool_use' => array( 'web_search_requests' => 2 ) ) );
$end    = array( 'content' => array( array( 'type' => 'text', 'text' => 'Before.' ), array( 'type' => 'web_search_tool_result', 'tool_use_id' => 'srvtoolu_1', 'content' => array() ), array( 'type' => 'text', 'text' => 'The ' ), array( 'type' => 'text', 'text' => 'plan. ' ) ), 'stop_reason' => 'end_turn', 'usage' => array( 'input_tokens' => 200, 'output_tokens' => 20, 'server_tool_use' => array( 'web_search_requests' => 1 ) ) );
$answer = array( array( 200, $pause ), array( 200, $end ) );
$out    = $client->research( 'anthropic', $claude, 'SYS', 'USER', 2000 );
$check( 'Claude research over two requests', $out, array( 'text' => 'The plan.', 'tokens_in' => 300, 'tokens_out' => 30, 'searches' => 3, 'truncated' => false ) );
$check( 'Claude search tool', $sent[0]['body']['tools'][0], array( 'type' => 'web_search_20260318', 'name' => 'web_search', 'max_uses' => Models::SEARCHES, 'response_inclusion' => 'excluded' ) );
$check( 'the paused answer goes back unchanged', $sent[1]['body']['messages'][1]['content'] ?? null, $pause['content'] );
$check( 'Claude research is booked at its cost', $booked(), Models::ceiling( 'anthropic', $claude, 300, 30 ) + Models::search_cost( 'anthropic', 3 ) );
$fresh();
$answer = array_fill( 0, 8, array( 200, $pause ) );
$check( 'a research that never ends stops after four requests', array( $refused( static fn() => $client->research( 'anthropic', $claude, 'S', 'P', 2000 ) ), count( $sent ) ), array( 'validation: The research took too long, so try again.', 4 ) );
$check( 'its four requests are booked', $booked(), 4 * ( Models::ceiling( 'anthropic', $claude, 100, 10 ) + Models::search_cost( 'anthropic', 2 ) ) );
$fresh();
$answer = array( array( 200, $pause ), array( 529, array() ), array( 200, $end ) );
$check( 'a resumed research is not started again', array( str_starts_with( $refused( static fn() => $client->research( 'anthropic', $claude, 'S', 'P', 2000 ) ), 'overloaded:' ), count( $sent ) ), array( true, 2 ) );
$check( 'only its first request is booked', $booked(), Models::ceiling( 'anthropic', $claude, 100, 10 ) + Models::search_cost( 'anthropic', 2 ) );
$fresh();
$answer = array( array( 200, array( 'status' => 'completed', 'output' => array( array( 'type' => 'web_search_call' ), array( 'type' => 'web_search_call' ), array( 'type' => 'message', 'content' => array( array( 'type' => 'output_text', 'text' => 'Plan' ) ) ) ), 'usage' => array( 'input_tokens' => 50, 'output_tokens' => 5 ) ) ) );
$out    = $client->research( 'openai', $gpt, 'SYS', 'USER', 2000 );
$check( 'OpenAI research', $out, array( 'text' => 'Plan', 'tokens_in' => 50, 'tokens_out' => 5, 'searches' => 2, 'truncated' => false ) );
$check( 'OpenAI search tool with its limit', array( $sent[0]['body']['tools'], $sent[0]['body']['max_tool_calls'] ), array( array( array( 'type' => 'web_search' ) ), Models::SEARCHES ) );
$check( 'OpenAI research is booked at its cost', $booked(), Models::ceiling( 'openai', $gpt, 50, 5 ) + Models::search_cost( 'openai', 2 ) );
$fresh();
$answer = array( array( 200, array( 'candidates' => array( array( 'content' => array( 'parts' => array( array( 'text' => 'Plan' ) ) ), 'finishReason' => 'STOP', 'groundingMetadata' => array( 'webSearchQueries' => array( 'a', 'b', 'c' ) ) ) ), 'usageMetadata' => array( 'promptTokenCount' => 40, 'toolUsePromptTokenCount' => 60, 'candidatesTokenCount' => 5 ) ) ) );
$out    = $client->research( 'google', $gemini, 'SYS', 'USER', 2000 );
$check( 'Gemini research', $out, array( 'text' => 'Plan', 'tokens_in' => 100, 'tokens_out' => 5, 'searches' => 3, 'truncated' => false ) );
$check( 'Gemini search tool', str_contains( (string) $sent[0]['args']['body'], '"googleSearch":{}' ), true );

// Images.
$png = base64_encode( 'PNGBYTES' );
$fresh();
$model  = Models::recommended( 'google', 'image' );
$answer = array( array( 200, array( 'candidates' => array( array( 'content' => array( 'parts' => array( array( 'text' => 'here' ), array( 'inlineData' => array( 'mimeType' => 'image/webp', 'data' => $png ) ) ) ), 'finishReason' => 'STOP' ) ) ) ) );
$check( 'Gemini image', $client->image( 'google', $model, 'A cat' ), array( 'bytes' => 'PNGBYTES', 'mime' => 'image/webp' ) );
$check( 'Gemini image body', array( $sent[0]['body']['generationConfig']['responseModalities'], $sent[0]['body']['generationConfig']['imageConfig'], $sent[0]['body']['contents'][0]['parts'][0]['text'] ), array( array( 'Image' ), array( 'aspectRatio' => '16:9', 'imageSize' => '2K' ), 'A cat' ) );
$check( 'Gemini image is booked at its price', $booked(), (float) Models::image_cost( 'google', $model ) );
$fresh();
$answer = array( array( 200, array( 'candidates' => array( array( 'finishReason' => 'IMAGE_SAFETY' ) ) ) ) );
$check( 'Gemini refuses an image', str_starts_with( $refused( static fn() => $client->image( 'google', $model, 'A cat' ) ), 'validation: Google refused' ), true );
$fresh();
$model  = Models::recommended( 'openai', 'image' );
$answer = array( array( 200, array( 'data' => array( array( 'b64_json' => $png ) ) ) ) );
$check( 'OpenAI image', $client->image( 'openai', $model, 'A cat' ), array( 'bytes' => 'PNGBYTES', 'mime' => 'image/jpeg' ) );
$check( 'OpenAI image body', array_intersect_key( $sent[0]['body'], array_flip( array( 'model', 'prompt', 'size', 'quality', 'output_format', 'output_compression', 'n' ) ) ) == array( 'model' => $model, 'prompt' => 'A cat', 'size' => '1536x1024', 'quality' => 'medium', 'output_format' => 'jpeg', 'output_compression' => 90, 'n' => 1 ), true );
$check( 'OpenAI image is booked at its price', $booked(), 1.5 * Models::image_cost( 'openai', $model ) );

// Too many calls in one minute.
$fresh();
for ( $i = 0; $i < DigiBlocks_AI_Budget::PER_MINUTE; $i++ ) {
	DigiBlocks_AI_Budget::reserve( 0.0001 );
}
$check( 'the call after them is asked to wait', array( str_starts_with( $refused( static fn() => $client->text( 'anthropic', $claude, 'S', 'P', null, 100 ) ), 'pace:' ), count( $sent ) ), array( true, 0 ) );

// The spending limit.
$fresh();
$limits = static fn( $settings ) => array( 'ai_limit_day' => 0 ) + (array) $settings;
add_filter( 'option_digiblocks_settings', $limits );
add_filter( 'default_option_digiblocks_settings', $limits );
$check( 'nothing is sent past the limit', array( str_starts_with( $refused( static fn() => $client->text( 'anthropic', $claude, 'S', 'P', null, 100 ) ), 'budget:' ), count( $sent ), $booked() < 0.000001 ), array( true, 0, true ) );
$check( 'nor for an image', array( str_starts_with( $refused( static fn() => $client->image( 'openai', $model, 'A cat' ) ), 'budget:' ), count( $sent ) ), array( true, 0 ) );
remove_filter( 'option_digiblocks_settings', $limits );
remove_filter( 'default_option_digiblocks_settings', $limits );
$fresh();
foreach ( $counters as $counter ) {
	add_option( $counter->option_name, $counter->option_value, '', false );
}

echo 0 === $failed ? "ALL OK\n" : "$failed FAILED\n";
exit( 0 === $failed ? 0 : 1 );
