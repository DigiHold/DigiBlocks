<?php
/**
 * Sends one prompt to the AI the user chose, with the user's own key.
 *
 * The WordPress AI Client handles the call when the vendor's provider plugin
 * is active. Otherwise the vendor is called directly with the key saved in
 * Settings > Connectors.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Ai;

use DigiBlocks\Agent\Models;
use WordPress\AiClient\AiClient;

defined( 'ABSPATH' ) || exit;

/**
 * Request shapes read on 2026-12-05 for DigiAgent: Anthropic Messages with
 * structured outputs, OpenAI Responses, Gemini generateContent.
 */
final class Client {

	public const VENDORS = array(
		'anthropic' => 'Claude',
		'openai'    => 'OpenAI',
		'google'    => 'Gemini',
	);

	private const ANTHROPIC = 'https://api.anthropic.com/v1/'; // phpcs:ignore PluginCheck.CodeAnalysis.AIProvider.DirectIntegration -- Fallback only: the WordPress AI Client is used whenever the vendor's provider plugin is active.
	private const OPENAI    = 'https://api.openai.com/v1/'; // phpcs:ignore PluginCheck.CodeAnalysis.AIProvider.DirectIntegration -- Fallback only, see above.
	private const GEMINI    = 'https://generativelanguage.googleapis.com/v1beta/'; // phpcs:ignore PluginCheck.CodeAnalysis.AIProvider.DirectIntegration -- Fallback only, see above.

	/**
	 * Constructor.
	 *
	 * @param Http $http HTTP client.
	 */
	/**
	 * Input tokens one web search can add to a request, for the most a request can cost.
	 */
	private const SEARCH_TOKENS = 10000;

	public function __construct( private Http $http = new Http() ) {}

	/**
	 * Reserves the most a request can cost against the spending limits, before it is sent.
	 *
	 * @param float $max_cost Dollars.
	 * @return array<string, mixed> Reservation for spent() or send().
	 * @throws AiException When a limit would be passed: nothing is sent.
	 */
	private static function hold( float $max_cost ): array {
		$hold = \DigiBlocks_AI_Budget::reserve( $max_cost );
		if ( is_wp_error( $hold ) ) {
			throw new AiException( 'budget', esc_html( $hold->get_error_message() ), true );
		}
		return $hold;
	}

	/**
	 * Sends a request held by hold(). When the service surely did not charge it, the reservation is given back.
	 *
	 * @param array<string, mixed>  $hold    Reservation.
	 * @param string                $url     URL.
	 * @param array<mixed>          $body    Body.
	 * @param array<string, string> $headers Headers.
	 * @param string                $vendor  Vendor name for errors.
	 * @return array<mixed>
	 * @throws AiException On failure.
	 */
	private function send( array $hold, string $url, array $body, array $headers, string $vendor ): array {
		try {
			return $this->http->post_json( $url, $body, $headers, $vendor );
		} catch ( AiException $e ) {
			if ( $e->not_billed() ) {
				\DigiBlocks_AI_Budget::settle( $hold, 0.0 );
			}
			throw $e;
		}
	}

	/**
	 * Most a text request can cost: its whole body read as input, the longest answer allowed, and its searches.
	 *
	 * @param string       $vendor     Vendor.
	 * @param string       $model      Model.
	 * @param array<mixed> $body       Body sent.
	 * @param int          $max_tokens Output limit.
	 * @param int          $searches   Most web searches.
	 */
	private static function most( string $vendor, string $model, array $body, int $max_tokens, int $searches = 0 ): float {
		$tokens_in = (int) ceil( strlen( (string) wp_json_encode( $body ) ) / 3 ) + $searches * self::SEARCH_TOKENS;
		return Models::ceiling( $vendor, $model, $tokens_in, $max_tokens ) + Models::search_cost( $vendor, max( $searches, 0 ) );
	}

	/**
	 * Records what a text request really cost. Without usage figures, the whole reservation stays counted.
	 *
	 * @param array<string, mixed> $hold       Reservation.
	 * @param string               $vendor     Vendor.
	 * @param string               $model      Model.
	 * @param int                  $tokens_in  Input tokens.
	 * @param int                  $tokens_out Output tokens.
	 * @param int                  $searches   Web searches.
	 */
	private static function spent( array $hold, string $vendor, string $model, int $tokens_in, int $tokens_out, int $searches = 0 ): void {
		if ( $tokens_in + $tokens_out > 0 ) {
			\DigiBlocks_AI_Budget::settle( $hold, Models::ceiling( $vendor, $model, $tokens_in, $tokens_out ) + Models::search_cost( $vendor, $searches ) );
		}
	}

	/**
	 * Most an image can cost: twice its listed price, or 50 cents when it has none.
	 *
	 * @param string $vendor Vendor.
	 * @param string $model  Model.
	 */
	private static function most_image( string $vendor, string $model ): float {
		$price = Models::image_cost( $vendor, $model );
		return $price > 0 ? 2 * $price : 0.5;
	}

	/**
	 * API key of a vendor: environment variable, constant, then the Connectors option, like core.
	 *
	 * @param string $vendor anthropic, openai or google.
	 */
	public static function key( string $vendor ): string {
		$name = strtoupper( $vendor ) . '_API_KEY';
		$env  = getenv( $name );
		if ( is_string( $env ) && '' !== $env ) {
			return $env;
		}
		if ( defined( $name ) && is_string( constant( $name ) ) && '' !== constant( $name ) ) {
			return (string) constant( $name );
		}
		$stored = get_option( "connectors_ai_{$vendor}_api_key", '' );
		return is_string( $stored ) ? $stored : '';
	}

	/**
	 * Vendors with a key.
	 *
	 * @return list<string>
	 */
	public static function connected(): array {
		$vendors = array_values( array_filter( array_keys( self::VENDORS ), static fn( string $v ): bool => '' !== self::key( $v ) ) );
		/**
		 * Filters the AI vendors the agent can use.
		 *
		 * @param list<string> $vendors Vendors with a key.
		 */
		return (array) apply_filters( 'digiblocks_agent_connected_vendors', $vendors );
	}

	/**
	 * Generates text, as JSON when a schema is given.
	 *
	 * @param string                    $vendor     Vendor.
	 * @param string                    $model      Model ID.
	 * @param string                    $system     System instruction.
	 * @param string                    $prompt     User message.
	 * @param array<string, mixed>|null $schema     JSON schema of the answer.
	 * @param int                       $max_tokens Output limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	public function text( string $vendor, string $model, string $system, string $prompt, ?array $schema, int $max_tokens ): array {
		/**
		 * Short circuits the AI call, for tests and local development.
		 *
		 * @param array|null $result Result, null to call the AI.
		 * @param array      $args   Vendor, model, system, prompt and schema.
		 */
		$fake = apply_filters( 'digiblocks_agent_pre_text', null, compact( 'vendor', 'model', 'system', 'prompt', 'schema' ) );
		if ( is_array( $fake ) ) {
			// A fake answer counts like a real one, so the limits can be tested without paying.
			$hold = self::hold( self::most( $vendor, $model, compact( 'system', 'prompt', 'schema' ), $max_tokens ) );
			$fake = $fake + array(
				'text'       => '',
				'tokens_in'  => 0,
				'tokens_out' => 0,
				'truncated'  => false,
			);
			\DigiBlocks_AI_Budget::settle( $hold, Models::ceiling( $vendor, $model, (int) $fake['tokens_in'], (int) $fake['tokens_out'] ) );
			return $fake;
		}
		$name = self::VENDORS[ $vendor ] ?? $vendor;
		if ( self::ai_client_ready( $vendor ) ) {
			return $this->via_ai_client( $vendor, $name, $model, $system, $prompt, $schema, $max_tokens );
		}
		$key = self::key( $vendor );
		if ( '' === $key ) {
			/* translators: %s: AI vendor name. */
			throw new AiException( 'config', sprintf( esc_html__( 'There is no API key for %s. Add it in Settings > Connectors.', 'digiblocks' ), esc_html( $name ) ) );
		}
		return match ( $vendor ) {
			'anthropic' => $this->anthropic( $key, $model, $system, $prompt, $schema, $max_tokens ),
			'openai'    => $this->openai( $key, $model, $system, $prompt, $schema, $max_tokens ),
			'google'    => $this->gemini( $key, $model, $system, $prompt, $schema, $max_tokens ),
			default     => throw new AiException( 'config', esc_html__( 'DigiBlocks does not support this AI service.', 'digiblocks' ) ),
		};
	}

	/**
	 * Searches the web, then answers in plain text. Always a direct call: the
	 * WordPress AI Client has no web tools. Tool shapes read on 2026-12-06 in each
	 * vendor's documentation.
	 *
	 * @param string $vendor     Vendor.
	 * @param string $model      Model ID.
	 * @param string $system     System instruction.
	 * @param string $prompt     User message.
	 * @param int    $max_tokens Output limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, searches:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	public function research( string $vendor, string $model, string $system, string $prompt, int $max_tokens ): array {
		$schema = null;
		$web    = true;
		$fake   = apply_filters( 'digiblocks_agent_pre_text', null, compact( 'vendor', 'model', 'system', 'prompt', 'schema', 'web' ) );
		$empty  = array(
			'text'       => '',
			'tokens_in'  => 0,
			'tokens_out' => 0,
			'searches'   => 0,
			'truncated'  => false,
		);
		if ( is_array( $fake ) ) {
			$hold = self::hold( self::most( $vendor, $model, compact( 'system', 'prompt' ), $max_tokens, Models::SEARCHES ) );
			$fake = $fake + $empty;
			\DigiBlocks_AI_Budget::settle( $hold, Models::ceiling( $vendor, $model, (int) $fake['tokens_in'], (int) $fake['tokens_out'] ) + Models::search_cost( $vendor, (int) $fake['searches'] ) );
			return $fake;
		}
		$key = self::key( $vendor );
		if ( '' === $key ) {
			/* translators: %s: AI vendor name. */
			throw new AiException( 'config', sprintf( esc_html__( 'There is no API key for %s. Add it in Settings > Connectors.', 'digiblocks' ), esc_html( self::VENDORS[ $vendor ] ?? $vendor ) ) );
		}
		return match ( $vendor ) {
			'anthropic' => $this->anthropic_research( $key, $model, $system, $prompt, $max_tokens ),
			'openai'    => $this->openai_research( $key, $model, $system, $prompt, $max_tokens ),
			'google'    => $this->gemini_research( $key, $model, $system, $prompt, $max_tokens ),
			default     => throw new AiException( 'config', esc_html__( 'DigiBlocks does not support this AI service.', 'digiblocks' ) ),
		};
	}

	/**
	 * Draws one landscape image.
	 *
	 * @param string $vendor google or openai.
	 * @param string $model  Image model ID.
	 * @param string $prompt Description of the image.
	 * @return array{bytes:string, mime:string}
	 * @throws AiException On failure.
	 */
	public function image( string $vendor, string $model, string $prompt ): array {
		/**
		 * Short circuits the image call, for tests and local development.
		 *
		 * @param array|null $result bytes and mime, null to call the AI.
		 * @param array      $args   Vendor, model and prompt.
		 */
		$fake = apply_filters( 'digiblocks_agent_pre_image', null, compact( 'vendor', 'model', 'prompt' ) );
		if ( is_array( $fake ) && ! empty( $fake['bytes'] ) ) {
			\DigiBlocks_AI_Budget::settle( self::hold( self::most_image( $vendor, $model ) ), Models::image_cost( $vendor, $model ) );
			return array(
				'bytes' => (string) $fake['bytes'],
				'mime'  => (string) ( $fake['mime'] ?? 'image/png' ),
			);
		}
		$key = self::key( $vendor );
		if ( '' === $key ) {
			/* translators: %s: AI vendor name. */
			throw new AiException( 'config', sprintf( esc_html__( 'There is no API key for %s. Add it in Settings > Connectors.', 'digiblocks' ), esc_html( self::VENDORS[ $vendor ] ?? $vendor ) ) );
		}
		return match ( $vendor ) {
			'google' => $this->gemini_image( $key, $model, $prompt ),
			'openai' => $this->openai_image( $key, $model, $prompt ),
			default  => throw new AiException( 'config', esc_html__( 'This AI service does not make images.', 'digiblocks' ) ),
		};
	}

	/**
	 * Checks a key by listing the vendor's models, which costs nothing.
	 *
	 * @param string $vendor Vendor.
	 * @param string $key    Key.
	 */
	public function key_works( string $vendor, string $key ): bool {
		$request = match ( $vendor ) {
			'anthropic' => array(
				self::ANTHROPIC . 'models?limit=1',
				array(
					'x-api-key'         => $key,
					'anthropic-version' => '2026-10-21',
				),
			),
			'openai'    => array( self::OPENAI . 'models', array( 'Authorization' => 'Bearer ' . $key ) ),
			default     => array( self::GEMINI . 'models?pageSize=1', array( 'x-goog-api-key' => $key ) ),
		};
		$response = $this->http->request( 'GET', $request[0], array( 'headers' => $request[1] ) );
		// Only a refusal means a bad key: a network error must not delete a good one.
		return ! in_array( $response['status'], array( 400, 401, 403 ), true );
	}

	/**
	 * Whether the WordPress AI Client can serve this vendor.
	 *
	 * @param string $vendor Vendor.
	 */
	public static function ai_client_ready( string $vendor ): bool {
		if ( ! function_exists( 'wp_ai_client_prompt' ) || ! function_exists( 'wp_supports_ai' ) || ! wp_supports_ai() || ! class_exists( AiClient::class ) ) {
			return false;
		}
		try {
			$registry = AiClient::defaultRegistry();
			return $registry->hasProvider( $vendor ) && $registry->isProviderConfigured( $vendor );
		} catch ( \Throwable $e ) {
			return false;
		}
	}

	/**
	 * Call through the WordPress AI Client (method names from core 7.1).
	 *
	 * @param string                    $vendor     Vendor.
	 * @param string                    $name       Vendor name.
	 * @param string                    $model      Model.
	 * @param string                    $system     System.
	 * @param string                    $prompt     Prompt.
	 * @param array<string, mixed>|null $schema     Schema.
	 * @param int                       $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function via_ai_client( string $vendor, string $name, string $model, string $system, string $prompt, ?array $schema, int $max_tokens ): array {
		$builder = wp_ai_client_prompt( $prompt )
			->using_provider( $vendor )
			->using_model_preference( $model )
			->using_system_instruction( $system )
			->using_max_tokens( $max_tokens );
		if ( null !== $schema ) {
			$builder = $builder->as_json_response( $schema );
		}
		$hold   = self::hold( self::most( $vendor, $model, compact( 'system', 'prompt', 'schema' ), $max_tokens ) );
		$result = $builder->generate_text_result();
		if ( is_wp_error( $result ) ) {
			$error = AiException::from_wp_error( $name, $result );
			if ( $error->not_billed() ) {
				\DigiBlocks_AI_Budget::settle( $hold, 0.0 );
			}
			throw $error;
		}
		$usage = $result->getTokenUsage();
		self::spent( $hold, $vendor, $model, (int) $usage->getPromptTokens(), (int) $usage->getCompletionTokens() );
		$truncated = false;
		try {
			$candidate = method_exists( $result, 'getCandidates' ) ? ( $result->getCandidates()[0] ?? null ) : null;
			$truncated = is_object( $candidate ) && method_exists( $candidate, 'getFinishReason' ) && $candidate->getFinishReason()->isLength();
		} catch ( \Throwable $e ) {
			$truncated = false;
		}
		return array(
			'text'       => $result->toText(),
			'tokens_in'  => $usage->getPromptTokens(),
			'tokens_out' => $usage->getCompletionTokens(),
			'truncated'  => $truncated,
		);
	}

	/**
	 * Anthropic Messages API.
	 *
	 * @param string                    $key        Key.
	 * @param string                    $model      Model.
	 * @param string                    $system     System.
	 * @param string                    $prompt     Prompt.
	 * @param array<string, mixed>|null $schema     Schema.
	 * @param int                       $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function anthropic( string $key, string $model, string $system, string $prompt, ?array $schema, int $max_tokens ): array {
		$body = array(
			'model'      => $model,
			'max_tokens' => $max_tokens,
			'system'     => $system,
			'messages'   => array(
				array(
					'role'    => 'user',
					'content' => $prompt,
				),
			),
		);
		if ( null !== $schema ) {
			$body['output_config'] = array(
				'format' => array(
					'type'   => 'json_schema',
					'schema' => $schema,
				),
			);
		}
		$hold = self::hold( self::most( 'anthropic', $model, $body, $max_tokens ) );
		$data = $this->send(
			$hold,
			self::ANTHROPIC . 'messages',
			$body,
			array(
				'x-api-key'         => $key,
				'anthropic-version' => '2026-10-21',
			),
			'Claude'
		);
		self::spent( $hold, 'anthropic', $model, (int) ( $data['usage']['input_tokens'] ?? 0 ), (int) ( $data['usage']['output_tokens'] ?? 0 ) );
		if ( 'refusal' === ( $data['stop_reason'] ?? '' ) ) {
			throw new AiException( 'validation', esc_html__( 'Claude declined this request, so describe the page in other words.', 'digiblocks' ) );
		}
		$text = '';
		foreach ( (array) ( $data['content'] ?? array() ) as $block ) {
			if ( is_array( $block ) && 'text' === ( $block['type'] ?? '' ) ) {
				$text .= (string) $block['text'];
			}
		}
		return array(
			'text'       => $text,
			'tokens_in'  => (int) ( $data['usage']['input_tokens'] ?? 0 ),
			'tokens_out' => (int) ( $data['usage']['output_tokens'] ?? 0 ),
			'truncated'  => 'max_tokens' === ( $data['stop_reason'] ?? '' ),
		);
	}

	/**
	 * OpenAI Responses API.
	 *
	 * @param string                    $key        Key.
	 * @param string                    $model      Model.
	 * @param string                    $system     System.
	 * @param string                    $prompt     Prompt.
	 * @param array<string, mixed>|null $schema     Schema.
	 * @param int                       $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function openai( string $key, string $model, string $system, string $prompt, ?array $schema, int $max_tokens ): array {
		$body = array(
			'model'             => $model,
			'instructions'      => $system,
			'input'             => $prompt,
			'max_output_tokens' => $max_tokens,
		);
		if ( null !== $schema ) {
			$body['text'] = array(
				'format' => array(
					'type'   => 'json_schema',
					'name'   => 'digiblocks_page',
					'schema' => $schema,
					'strict' => true,
				),
			);
		}
		$hold = self::hold( self::most( 'openai', $model, $body, $max_tokens ) );
		$data = $this->send( $hold, self::OPENAI . 'responses', $body, array( 'Authorization' => 'Bearer ' . $key ), 'OpenAI' );
		self::spent( $hold, 'openai', $model, (int) ( $data['usage']['input_tokens'] ?? 0 ), (int) ( $data['usage']['output_tokens'] ?? 0 ) );
		$text = '';
		foreach ( (array) ( $data['output'] ?? array() ) as $item ) {
			foreach ( is_array( $item ) && 'message' === ( $item['type'] ?? '' ) ? (array) ( $item['content'] ?? array() ) : array() as $part ) {
				if ( is_array( $part ) && 'refusal' === ( $part['type'] ?? '' ) ) {
					throw new AiException( 'validation', esc_html__( 'OpenAI declined this request, so describe the page in other words.', 'digiblocks' ) );
				}
				if ( is_array( $part ) && 'output_text' === ( $part['type'] ?? '' ) ) {
					$text .= (string) $part['text'];
				}
			}
		}
		return array(
			'text'       => $text,
			'tokens_in'  => (int) ( $data['usage']['input_tokens'] ?? 0 ),
			'tokens_out' => (int) ( $data['usage']['output_tokens'] ?? 0 ),
			'truncated'  => 'incomplete' === ( $data['status'] ?? '' ),
		);
	}

	/**
	 * Gemini generateContent. The key goes in a header, never in the URL.
	 *
	 * @param string                    $key        Key.
	 * @param string                    $model      Model.
	 * @param string                    $system     System.
	 * @param string                    $prompt     Prompt.
	 * @param array<string, mixed>|null $schema     Schema.
	 * @param int                       $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function gemini( string $key, string $model, string $system, string $prompt, ?array $schema, int $max_tokens ): array {
		$config = array( 'maxOutputTokens' => $max_tokens );
		if ( null !== $schema ) {
			$config['responseMimeType']   = 'application/json';
			$config['responseJsonSchema'] = $schema;
		}
		$body  = array(
			'systemInstruction' => array( 'parts' => array( array( 'text' => $system ) ) ),
			'contents'          => array(
				array(
					'role'  => 'user',
					'parts' => array( array( 'text' => $prompt ) ),
				),
			),
			'generationConfig'  => $config,
		);
		$hold  = self::hold( self::most( 'google', $model, $body, $max_tokens ) );
		$data  = $this->send( $hold, self::GEMINI . 'models/' . rawurlencode( $model ) . ':generateContent', $body, array( 'x-goog-api-key' => $key ), 'Gemini' );
		$usage = (array) ( $data['usageMetadata'] ?? array() );
		self::spent( $hold, 'google', $model, (int) ( $usage['promptTokenCount'] ?? 0 ), (int) ( $usage['candidatesTokenCount'] ?? 0 ) + (int) ( $usage['thoughtsTokenCount'] ?? 0 ) );
		$text  = '';
		$parts = (array) ( $data['candidates'][0]['content']['parts'] ?? array() );
		foreach ( $parts as $part ) {
			if ( is_array( $part ) && isset( $part['text'] ) && empty( $part['thought'] ) ) {
				$text .= (string) $part['text'];
			}
		}
		return array(
			'text'       => $text,
			'tokens_in'  => (int) ( $usage['promptTokenCount'] ?? 0 ),
			'tokens_out' => (int) ( $usage['candidatesTokenCount'] ?? 0 ) + (int) ( $usage['thoughtsTokenCount'] ?? 0 ),
			'truncated'  => 'MAX_TOKENS' === ( $data['candidates'][0]['finishReason'] ?? '' ),
		);
	}

	/**
	 * Claude with the web search tool. A paused turn is sent back unchanged so the server resumes it.
	 *
	 * @param string $key        Key.
	 * @param string $model      Model.
	 * @param string $system     System.
	 * @param string $prompt     Prompt.
	 * @param int    $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, searches:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function anthropic_research( string $key, string $model, string $system, string $prompt, int $max_tokens ): array {
		$messages = array(
			array(
				'role'    => 'user',
				'content' => $prompt,
			),
		);
		$total    = array(
			'tokens_in'  => 0,
			'tokens_out' => 0,
			'searches'   => 0,
		);
		// At most 4 turns, each held against the limits before it is sent.
		for ( $turn = 0; $turn < 4; $turn++ ) {
			$body                 = array(
				'model'      => $model,
				'max_tokens' => $max_tokens,
				'system'     => $system,
				'messages'   => $messages,
				'tools'      => array(
					array(
						'type'               => 'web_search_20260318',
						'name'               => 'web_search',
						'max_uses'           => Models::SEARCHES,
						'response_inclusion' => 'excluded',
					),
				),
			);
			$hold                 = self::hold( self::most( 'anthropic', $model, $body, $max_tokens, Models::SEARCHES ) );
			$data                 = $this->send(
				$hold,
				self::ANTHROPIC . 'messages',
				$body,
				array(
					'x-api-key'         => $key,
					'anthropic-version' => '2026-10-21',
				),
				'Claude'
			);
			$searches             = (int) ( $data['usage']['server_tool_use']['web_search_requests'] ?? 0 );
			self::spent( $hold, 'anthropic', $model, (int) ( $data['usage']['input_tokens'] ?? 0 ), (int) ( $data['usage']['output_tokens'] ?? 0 ), $searches );
			$total['tokens_in']  += (int) ( $data['usage']['input_tokens'] ?? 0 );
			$total['tokens_out'] += (int) ( $data['usage']['output_tokens'] ?? 0 );
			$total['searches']   += $searches;
			if ( 'refusal' === ( $data['stop_reason'] ?? '' ) ) {
				throw new AiException( 'validation', esc_html__( 'Claude declined this request, so describe the site in other words.', 'digiblocks' ) );
			}
			if ( 'pause_turn' === ( $data['stop_reason'] ?? '' ) ) {
				$messages[] = array(
					'role'    => 'assistant',
					'content' => (array) ( $data['content'] ?? array() ),
				);
				continue;
			}
			return array( 'text' => self::last_text( (array) ( $data['content'] ?? array() ), 'type', 'text', 'text' ), 'truncated' => 'max_tokens' === ( $data['stop_reason'] ?? '' ) ) + $total;
		}
		throw new AiException( 'validation', esc_html__( 'The research took too long, so try again.', 'digiblocks' ) );
	}

	/**
	 * OpenAI Responses with the web search tool.
	 *
	 * @param string $key        Key.
	 * @param string $model      Model.
	 * @param string $system     System.
	 * @param string $prompt     Prompt.
	 * @param int    $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, searches:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function openai_research( string $key, string $model, string $system, string $prompt, int $max_tokens ): array {
		$body     = array(
			'model'             => $model,
			'instructions'      => $system,
			'input'             => $prompt,
			'max_output_tokens' => $max_tokens,
			'tools'             => array( array( 'type' => 'web_search' ) ),
			// The web search tool has no limit of its own: this caps every built-in tool call of the answer.
			'max_tool_calls'    => Models::SEARCHES,
		);
		$hold     = self::hold( self::most( 'openai', $model, $body, $max_tokens, Models::SEARCHES ) );
		$data     = $this->send( $hold, self::OPENAI . 'responses', $body, array( 'Authorization' => 'Bearer ' . $key ), 'OpenAI' );
		$text     = '';
		$searches = 0;
		foreach ( (array) ( $data['output'] ?? array() ) as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			if ( 'web_search_call' === ( $item['type'] ?? '' ) ) {
				++$searches;
			}
			foreach ( 'message' === ( $item['type'] ?? '' ) ? (array) ( $item['content'] ?? array() ) : array() as $part ) {
				if ( is_array( $part ) && 'output_text' === ( $part['type'] ?? '' ) ) {
					$text .= (string) $part['text'];
				}
			}
		}
		self::spent( $hold, 'openai', $model, (int) ( $data['usage']['input_tokens'] ?? 0 ), (int) ( $data['usage']['output_tokens'] ?? 0 ), $searches );
		return array(
			'text'       => $text,
			'tokens_in'  => (int) ( $data['usage']['input_tokens'] ?? 0 ),
			'tokens_out' => (int) ( $data['usage']['output_tokens'] ?? 0 ),
			'searches'   => $searches,
			'truncated'  => 'incomplete' === ( $data['status'] ?? '' ),
		);
	}

	/**
	 * Gemini generateContent grounded with Google Search. No response schema: search and schema do not mix on every model.
	 *
	 * @param string $key        Key.
	 * @param string $model      Model.
	 * @param string $system     System.
	 * @param string $prompt     Prompt.
	 * @param int    $max_tokens Limit.
	 * @return array{text:string, tokens_in:int, tokens_out:int, searches:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	private function gemini_research( string $key, string $model, string $system, string $prompt, int $max_tokens ): array {
		$body  = array(
			'systemInstruction' => array( 'parts' => array( array( 'text' => $system ) ) ),
			'contents'          => array(
				array(
					'role'  => 'user',
					'parts' => array( array( 'text' => $prompt ) ),
				),
			),
			'tools'             => array( array( 'googleSearch' => (object) array() ) ),
			'generationConfig'  => array( 'maxOutputTokens' => $max_tokens ),
		);
		$hold  = self::hold( self::most( 'google', $model, $body, $max_tokens, Models::SEARCHES ) );
		$data  = $this->send( $hold, self::GEMINI . 'models/' . rawurlencode( $model ) . ':generateContent', $body, array( 'x-goog-api-key' => $key ), 'Gemini' );
		$usage = (array) ( $data['usageMetadata'] ?? array() );
		self::spent( $hold, 'google', $model, (int) ( $usage['promptTokenCount'] ?? 0 ) + (int) ( $usage['toolUsePromptTokenCount'] ?? 0 ), (int) ( $usage['candidatesTokenCount'] ?? 0 ) + (int) ( $usage['thoughtsTokenCount'] ?? 0 ), count( (array) ( $data['candidates'][0]['groundingMetadata']['webSearchQueries'] ?? array() ) ) );
		$text  = '';
		$parts = (array) ( $data['candidates'][0]['content']['parts'] ?? array() );
		foreach ( $parts as $part ) {
			if ( is_array( $part ) && isset( $part['text'] ) && empty( $part['thought'] ) ) {
				$text .= (string) $part['text'];
			}
		}
		return array(
			'text'       => $text,
			'tokens_in'  => (int) ( $usage['promptTokenCount'] ?? 0 ) + (int) ( $usage['toolUsePromptTokenCount'] ?? 0 ),
			'tokens_out' => (int) ( $usage['candidatesTokenCount'] ?? 0 ) + (int) ( $usage['thoughtsTokenCount'] ?? 0 ),
			'searches'   => count( (array) ( $data['candidates'][0]['groundingMetadata']['webSearchQueries'] ?? array() ) ),
			'truncated'  => 'MAX_TOKENS' === ( $data['candidates'][0]['finishReason'] ?? '' ),
		);
	}

	/**
	 * Gemini image, 16:9 (request shape of DigiAgent, read on 2026-12-05).
	 *
	 * @param string $key    Key.
	 * @param string $model  Model.
	 * @param string $prompt Prompt.
	 * @return array{bytes:string, mime:string}
	 * @throws AiException On failure.
	 */
	private function gemini_image( string $key, string $model, string $prompt ): array {
		$hold = self::hold( self::most_image( 'google', $model ) );
		$data = $this->send(
			$hold,
			self::GEMINI . 'models/' . rawurlencode( $model ) . ':generateContent',
			array(
				'contents'         => array( array( 'parts' => array( array( 'text' => $prompt ) ) ) ),
				'generationConfig' => array(
					'responseModalities' => array( 'IMAGE' ),
					'imageConfig'        => array(
						'aspectRatio' => '16:9',
						'imageSize'   => '1K',
					),
				),
			),
			array( 'x-goog-api-key' => $key ),
			'Gemini'
		);
		\DigiBlocks_AI_Budget::settle( $hold, Models::image_cost( 'google', $model ) );
		foreach ( (array) ( $data['candidates'][0]['content']['parts'] ?? array() ) as $part ) {
			if ( is_array( $part ) && isset( $part['inlineData']['data'] ) ) {
				// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- The API returns the image as base64.
				$bytes = base64_decode( (string) $part['inlineData']['data'], true );
				if ( false !== $bytes && '' !== $bytes ) {
					return array(
						'bytes' => $bytes,
						'mime'  => (string) ( $part['inlineData']['mimeType'] ?? 'image/png' ),
					);
				}
			}
		}
		if ( 'IMAGE_SAFETY' === ( $data['candidates'][0]['finishReason'] ?? '' ) ) {
			throw new AiException( 'validation', esc_html__( 'Google refused this image description for safety reasons.', 'digiblocks' ) );
		}
		throw new AiException( 'validation', esc_html__( 'Google returned no image.', 'digiblocks' ) );
	}

	/**
	 * OpenAI image, 1536 by 1024 in JPEG (request shape of DigiAgent, read on 2026-12-05).
	 *
	 * @param string $key    Key.
	 * @param string $model  Model.
	 * @param string $prompt Prompt.
	 * @return array{bytes:string, mime:string}
	 * @throws AiException On failure.
	 */
	private function openai_image( string $key, string $model, string $prompt ): array {
		$hold = self::hold( self::most_image( 'openai', $model ) );
		$data = $this->send(
			$hold,
			self::OPENAI . 'images/generations',
			array(
				'model'              => $model,
				'prompt'             => $prompt,
				'size'               => '1536x1024',
				'quality'            => 'medium',
				'output_format'      => 'jpeg',
				'output_compression' => 90,
				'n'                  => 1,
			),
			array( 'Authorization' => 'Bearer ' . $key ),
			'OpenAI'
		);
		// The listed price is for a square image, this one is 1536 pixels wide.
		\DigiBlocks_AI_Budget::settle( $hold, 1.5 * Models::image_cost( 'openai', $model ) );
		// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- The API returns the image as base64.
		$bytes = base64_decode( (string) ( $data['data'][0]['b64_json'] ?? '' ), true );
		if ( false === $bytes || '' === $bytes ) {
			throw new AiException( 'validation', esc_html__( 'OpenAI returned no image.', 'digiblocks' ) );
		}
		return array(
			'bytes' => $bytes,
			'mime'  => 'image/jpeg',
		);
	}

	/**
	 * Text of the blocks after the last block of another kind: the answer, without what the model said before searching.
	 *
	 * @param array<mixed> $blocks Content blocks.
	 * @param string       $type   Key holding the block type.
	 * @param string       $kind   Type of a text block.
	 * @param string       $field  Key holding the text.
	 */
	private static function last_text( array $blocks, string $type, string $kind, string $field ): string {
		$text = '';
		foreach ( $blocks as $block ) {
			if ( ! is_array( $block ) ) {
				continue;
			}
			if ( $kind !== ( $block[ $type ] ?? '' ) ) {
				$text = '';
				continue;
			}
			$text .= (string) ( $block[ $field ] ?? '' );
		}
		return trim( $text );
	}
}
