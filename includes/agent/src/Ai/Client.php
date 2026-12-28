<?php
/**
 * Sends one prompt to the AI the user chose, through the WordPress AI Client,
 * which holds the key saved in Settings > Connectors.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Ai;

use DigiBlocks\Agent\Models;
use DigiBlocks\Ai\Connection;
use DigiBlocks\Ai\Request;
use WordPress\AiClient\Files\DTO\File;
use WordPress\AiClient\Messages\DTO\MessagePart;

defined( 'ABSPATH' ) || exit;

/**
 * Every request is held against the spending limits before it is sent, then settled at its real cost.
 */
final class Client {

	public const VENDORS = array(
		'anthropic' => 'Claude',
		'openai'    => 'OpenAI',
		'google'    => 'Gemini',
	);

	/**
	 * Statuses of a busy service or of a connection that failed, for which a request may be sent again.
	 */
	private const RETRY = array( 0, 429, 503, 529 );

	/**
	 * Input tokens one web search can add to a request, for the most a request can cost.
	 */
	private const SEARCH_TOKENS = 10000;

	/**
	 * Input tokens one image can count for, for the most a request can cost.
	 */
	private const IMAGE_TOKENS = 5000;

	/**
	 * A message with its images, in the form the AI Client reads.
	 *
	 * @param string       $prompt Message.
	 * @param list<string> $images Images as bytes.
	 * @param string       $mime   Their type.
	 * @return string|list<MessagePart>
	 */
	private static function with_images( string $prompt, array $images, string $mime ) {
		if ( array() === $images ) {
			return $prompt;
		}
		// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- The AI Client takes an image as a data address.
		$pieces   = array_map( static fn( string $bytes ): MessagePart => new MessagePart( new File( 'data:' . $mime . ';base64,' . base64_encode( $bytes ), $mime ) ), $images );
		$pieces[] = new MessagePart( $prompt );
		return $pieces;
	}

	/**
	 * Reserves the most a request can cost against the spending limits, before it is sent.
	 *
	 * @param float $max_cost Dollars.
	 * @return array<string, mixed> Reservation for DigiBlocks_AI_Budget::settle().
	 * @throws AiException When a limit would be passed: nothing is sent.
	 */
	private static function hold( float $max_cost ): array {
		$hold = \DigiBlocks_AI_Budget::reserve( $max_cost );
		if ( is_wp_error( $hold ) ) {
			// Too many calls in one minute only asks for patience, the other limits stop the work.
			throw new AiException( 'minute' === ( $hold->get_error_data()['limit'] ?? '' ) ? 'pace' : 'budget', esc_html( $hold->get_error_message() ), true );
		}
		return $hold;
	}

	/**
	 * Sends a request and returns its answers. A request the service surely did not work on is sent again, twice at most.
	 *
	 * @param string               $vendor Vendor.
	 * @param array<string, mixed> $ask    Model, prompt, system, max_tokens and options.
	 * @param callable             $most   Gives the most the next request can cost, from the answers received.
	 * @param callable             $cost   Gives what an answer cost, or null when it does not say.
	 * @param int                  $turns  Most requests, for a turn the service may pause.
	 * @return list<array<mixed>>
	 * @throws AiException On failure.
	 */
	private static function send( string $vendor, array $ask, callable $most, callable $cost, int $turns = 1 ): array {
		$hold          = array();
		$settle        = static function ( array $answer ) use ( &$hold, $cost ): void {
			$spent = $cost( $answer );
			// Without usage figures, the whole reservation stays counted.
			if ( null !== $spent ) {
				\DigiBlocks_AI_Budget::settle( $hold, $spent );
			}
			$hold = array();
		};
		$ask['before'] = static function ( int $answers, array $replies ) use ( &$hold, $settle, $most, $turns ): bool {
			if ( $answers > 0 ) {
				$settle( end( $replies ) );
			}
			if ( $answers >= $turns ) {
				return false;
			}
			if ( array() === $hold ) {
				$hold = self::hold( $most( $replies ) );
			}
			return true;
		};
		$name          = self::VENDORS[ $vendor ];
		for ( $attempt = 1; ; $attempt++ ) {
			$reply = Request::send(
				$ask + array(
					'vendor'  => $vendor,
					'agent'   => 'DigiBlocks/' . DIGIBLOCKS_VERSION,
					'timeout' => 300,
				)
			);
			if ( $reply['status'] >= 200 && $reply['status'] < 300 ) {
				if ( array() !== $hold ) {
					$settle( $reply['data'] );
				}
				return $reply['replies'];
			}
			$detail = Connection::hide( '' !== $reply['error'] ? $reply['error'] : (string) wp_json_encode( $reply['data'] ) );
			$error  = $reply['sent'] ? AiException::from_status( $name, $reply['status'], $detail ) : new AiException( 'config', esc_html( $detail ), true );
			// A timeout, a 500, 502 or 504 may have been billed. A resumed turn is not started again, since its first answers were.
			if ( ! $error->not_billed() || $attempt > 2 || count( $reply['replies'] ) > 1 || ! $reply['sent'] || ! in_array( $reply['status'], self::RETRY, true ) ) {
				if ( $error->not_billed() ) {
					\DigiBlocks_AI_Budget::settle( $hold, 0.0 );
				}
				throw $error;
			}
			$wait = $reply['wait'] > 0 ? $reply['wait'] : ( 1 === $attempt ? 2 : 8 );
			sleep( min( $wait, 20 ) );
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
	 * What a text request really cost, or null when the answer has no usage figures.
	 *
	 * @param string                                             $vendor Vendor.
	 * @param string                                             $model  Model.
	 * @param array{tokens_in:int, tokens_out:int, searches:int} $usage  What usage() read.
	 */
	private static function spent( string $vendor, string $model, array $usage ): ?float {
		return $usage['tokens_in'] + $usage['tokens_out'] > 0 ? Models::ceiling( $vendor, $model, $usage['tokens_in'], $usage['tokens_out'] ) + Models::search_cost( $vendor, $usage['searches'] ) : null;
	}

	/**
	 * Tokens and web searches of an answer.
	 *
	 * @param string       $vendor Vendor.
	 * @param array<mixed> $data   Answer.
	 * @return array{tokens_in:int, tokens_out:int, searches:int}
	 */
	private static function usage( string $vendor, array $data ): array {
		if ( 'google' === $vendor ) {
			$usage = (array) ( $data['usageMetadata'] ?? array() );
			return array(
				'tokens_in'  => (int) ( $usage['promptTokenCount'] ?? 0 ) + (int) ( $usage['toolUsePromptTokenCount'] ?? 0 ),
				'tokens_out' => (int) ( $usage['candidatesTokenCount'] ?? 0 ) + (int) ( $usage['thoughtsTokenCount'] ?? 0 ),
				'searches'   => count( (array) ( $data['candidates'][0]['groundingMetadata']['webSearchQueries'] ?? array() ) ),
			);
		}
		return array(
			'tokens_in'  => (int) ( $data['usage']['input_tokens'] ?? 0 ),
			'tokens_out' => (int) ( $data['usage']['output_tokens'] ?? 0 ),
			'searches'   => 'openai' === $vendor
				? count( array_filter( (array) ( $data['output'] ?? array() ), static fn( $item ): bool => is_array( $item ) && 'web_search_call' === ( $item['type'] ?? '' ) ) )
				: (int) ( $data['usage']['server_tool_use']['web_search_requests'] ?? 0 ),
		);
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
	 * Vendors with a key.
	 *
	 * @return list<string>
	 */
	public static function connected(): array {
		$vendors = array_values( array_filter( array_keys( self::VENDORS ), array( Connection::class, 'has_key' ) ) );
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
	 * @param list<string>              $images     JPEG images shown before the message, as bytes.
	 * @return array{text:string, tokens_in:int, tokens_out:int, truncated:bool}
	 * @throws AiException On failure.
	 */
	public function text( string $vendor, string $model, string $system, string $prompt, ?array $schema, int $max_tokens, array $images = array() ): array {
		/**
		 * Short circuits the AI call, for tests and local development.
		 *
		 * @param array|null $result Result, null to call the AI.
		 * @param array      $args   Vendor, model, system, prompt, schema and images.
		 */
		$fake = apply_filters( 'digiblocks_agent_pre_text', null, compact( 'vendor', 'model', 'system', 'prompt', 'schema', 'images' ) );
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
		self::check( $vendor );
		$options = array();
		if ( null !== $schema && 'anthropic' === $vendor ) {
			$options['output_config'] = array(
				'format' => array(
					'type'   => 'json_schema',
					'schema' => $schema,
				),
			);
		} elseif ( null !== $schema && 'openai' === $vendor ) {
			$options['text'] = array(
				'format' => array(
					'type'   => 'json_schema',
					'name'   => 'digiblocks_page',
					'schema' => $schema,
					'strict' => true,
				),
			);
		} elseif ( null !== $schema ) {
			$options = array(
				'generationConfig.responseMimeType'   => 'application/json',
				'generationConfig.responseJsonSchema' => $schema,
			);
		}
		$ask     = compact( 'model', 'system', 'prompt', 'max_tokens', 'options' );
		$most    = self::most( $vendor, $model, $ask, $max_tokens ) + Models::ceiling( $vendor, $model, count( $images ) * self::IMAGE_TOKENS, 0 );
		$answers = self::send(
			$vendor,
			array( 'prompt' => self::with_images( $prompt, $images, 'image/jpeg' ) ) + $ask,
			static fn(): float => $most,
			static fn( array $answer ): ?float => self::spent( $vendor, $model, self::usage( $vendor, $answer ) )
		);
		if ( self::declined( $vendor, $answers[0] ) ) {
			throw new AiException( 'validation', 'openai' === $vendor ? esc_html__( 'OpenAI declined this request, so describe the page in other words.', 'digiblocks' ) : esc_html__( 'Claude declined this request, so describe the page in other words.', 'digiblocks' ) );
		}
		$usage = self::usage( $vendor, $answers[0] );
		return array(
			'text'       => self::written( $vendor, $answers[0] ),
			'tokens_in'  => $usage['tokens_in'],
			'tokens_out' => $usage['tokens_out'],
			'truncated'  => self::cut( $vendor, $answers[0] ),
		);
	}

	/**
	 * Searches the web with the search tool of the vendor, then answers in plain text. Tool shapes read on
	 * 2026-12-06 in each vendor's documentation.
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
		self::check( $vendor );
		if ( 'anthropic' === $vendor ) {
			$options = array(
				'tools' => array(
					array(
						'type'               => 'web_search_20260318',
						'name'               => 'web_search',
						'max_uses'           => Models::SEARCHES,
						'response_inclusion' => 'excluded',
					),
				),
			);
		} elseif ( 'openai' === $vendor ) {
			$options = array(
				'tools'          => array( array( 'type' => 'web_search' ) ),
				// The web search tool has no limit of its own: this caps every built-in tool call of the answer.
				'max_tool_calls' => Models::SEARCHES,
			);
		} else {
			// No response schema: search and schema do not mix on every model.
			$options = array( 'tools' => array( array( 'googleSearch' => (object) array() ) ) );
		}
		$ask     = compact( 'model', 'system', 'prompt', 'max_tokens', 'options' );
		$answers = self::send(
			$vendor,
			$ask,
			static fn( array $replies ): float => self::most( $vendor, $model, array( $ask, $replies ), $max_tokens, Models::SEARCHES ),
			static fn( array $answer ): ?float => self::spent( $vendor, $model, self::usage( $vendor, $answer ) ),
			// Claude pauses a long turn, and the AI Client resumes it.
			4
		);
		$last = $answers[ count( $answers ) - 1 ];
		if ( 'anthropic' === $vendor && self::declined( $vendor, $last ) ) {
			throw new AiException( 'validation', esc_html__( 'Claude declined this request, so describe the site in other words.', 'digiblocks' ) );
		}
		if ( 'pause_turn' === ( $last['stop_reason'] ?? '' ) ) {
			throw new AiException( 'validation', esc_html__( 'The research took too long, so try again.', 'digiblocks' ) );
		}
		$usage = array_map( static fn( array $answer ): array => self::usage( $vendor, $answer ), $answers );
		return array(
			'text'       => 'anthropic' === $vendor ? self::last_text( (array) ( $last['content'] ?? array() ) ) : self::written( $vendor, $last ),
			'tokens_in'  => (int) array_sum( array_column( $usage, 'tokens_in' ) ),
			'tokens_out' => (int) array_sum( array_column( $usage, 'tokens_out' ) ),
			'searches'   => (int) array_sum( array_column( $usage, 'searches' ) ),
			'truncated'  => self::cut( $vendor, $last ),
		);
	}

	/**
	 * Draws one image.
	 *
	 * @param string $vendor    google or openai.
	 * @param string $model     Image model ID.
	 * @param string $prompt    Description of the image.
	 * @param string $ratio     Shape, like 16:9.
	 * @param string $reference JPEG image that shows the subject to keep, as bytes, empty when there is none.
	 * @return array{bytes:string, mime:string}
	 * @throws AiException On failure.
	 */
	public function image( string $vendor, string $model, string $prompt, string $ratio = '16:9', string $reference = '' ): array {
		/**
		 * Short circuits the image call, for tests and local development.
		 *
		 * @param array|null $result bytes and mime, null to call the AI.
		 * @param array      $args   Vendor, model, prompt and ratio.
		 */
		$fake = apply_filters( 'digiblocks_agent_pre_image', null, compact( 'vendor', 'model', 'prompt', 'ratio' ) );
		if ( is_array( $fake ) && ! empty( $fake['bytes'] ) ) {
			\DigiBlocks_AI_Budget::settle( self::hold( self::most_image( $vendor, $model ) ), Models::image_cost( $vendor, $model ) );
			return array(
				'bytes' => (string) $fake['bytes'],
				'mime'  => (string) ( $fake['mime'] ?? 'image/png' ),
			);
		}
		if ( 'anthropic' === $vendor ) {
			throw new AiException( 'config', esc_html__( 'This AI service does not make images.', 'digiblocks' ) );
		}
		self::check( $vendor );
		// The AI Client asks Gemini for an image by itself.
		$options = 'google' === $vendor
			? array(
				'generationConfig.imageConfig' => array(
					'aspectRatio' => $ratio,
					'imageSize'   => Models::image_size( $vendor, $model ),
				),
			)
			: array(
				'size'               => array(
					'4:5'  => '1024x1536',
					'3:4'  => '1024x1536',
					'9:16' => '1024x1536',
					'1:1'  => '1024x1024',
				)[ $ratio ] ?? '1536x1024',
				'quality'            => 'medium',
				'output_format'      => 'jpeg',
				'output_compression' => 90,
				'n'                  => 1,
			);
		$data    = self::send(
			$vendor,
			array(
				'image'   => true,
				'model'   => $model,
				// Only Gemini takes an image as a model for the next one.
				'prompt'  => self::with_images( $prompt, 'google' === $vendor && '' !== $reference ? array( $reference ) : array(), 'image/jpeg' ),
				'options' => $options,
			),
			static fn(): float => self::most_image( $vendor, $model ),
			// The listed price of OpenAI is for a square image, this one is 1536 pixels wide.
			static fn(): float => ( 'openai' === $vendor ? 1.5 : 1 ) * Models::image_cost( $vendor, $model )
		)[0];
		if ( 'openai' === $vendor ) {
			$found = array( array( 'data' => $data['data'][0]['b64_json'] ?? '' ) );
		} else {
			$found = array_column( array_filter( (array) ( $data['candidates'][0]['content']['parts'] ?? array() ), 'is_array' ), 'inlineData' );
		}
		foreach ( $found as $file ) {
			// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- The API returns the image as base64.
			$bytes = base64_decode( (string) ( $file['data'] ?? '' ), true );
			if ( false !== $bytes && '' !== $bytes ) {
				return array(
					'bytes' => $bytes,
					'mime'  => 'openai' === $vendor ? 'image/jpeg' : (string) ( $file['mimeType'] ?? 'image/png' ),
				);
			}
		}
		if ( 'IMAGE_SAFETY' === ( $data['candidates'][0]['finishReason'] ?? '' ) ) {
			throw new AiException( 'validation', esc_html__( 'Google refused this image description for safety reasons.', 'digiblocks' ) );
		}
		throw new AiException( 'validation', 'openai' === $vendor ? esc_html__( 'OpenAI returned no image.', 'digiblocks' ) : esc_html__( 'Google returned no image.', 'digiblocks' ) );
	}

	/**
	 * Refuses a vendor DigiBlocks does not know or that has no key.
	 *
	 * @param string $vendor Vendor.
	 * @throws AiException When the vendor cannot answer.
	 */
	private static function check( string $vendor ): void {
		if ( ! isset( self::VENDORS[ $vendor ] ) ) {
			throw new AiException( 'config', esc_html__( 'DigiBlocks does not support this AI service.', 'digiblocks' ) );
		}
		if ( ! Connection::has_key( $vendor ) ) {
			/* translators: %s: AI vendor name. */
			throw new AiException( 'config', sprintf( esc_html__( 'There is no API key for %s. Add it in Settings > Connectors.', 'digiblocks' ), esc_html( self::VENDORS[ $vendor ] ) ) );
		}
	}

	/**
	 * Whether the vendor refused to write the text.
	 *
	 * @param string       $vendor Vendor.
	 * @param array<mixed> $data   Answer.
	 */
	private static function declined( string $vendor, array $data ): bool {
		return 'openai' === $vendor ? in_array( 'refusal', array_column( self::pieces( $vendor, $data ), 'type' ), true ) : 'refusal' === ( $data['stop_reason'] ?? '' );
	}

	/**
	 * Whether the output limit cut the text.
	 *
	 * @param string       $vendor Vendor.
	 * @param array<mixed> $data   Answer.
	 */
	private static function cut( string $vendor, array $data ): bool {
		if ( 'google' === $vendor ) {
			return 'MAX_TOKENS' === ( $data['candidates'][0]['finishReason'] ?? '' );
		}
		return 'openai' === $vendor ? 'incomplete' === ( $data['status'] ?? '' ) : 'max_tokens' === ( $data['stop_reason'] ?? '' );
	}

	/**
	 * Text of an answer, without what the model thought.
	 *
	 * @param string       $vendor Vendor.
	 * @param array<mixed> $data   Answer.
	 */
	private static function written( string $vendor, array $data ): string {
		$text = '';
		foreach ( self::pieces( $vendor, $data ) as $piece ) {
			$is_text = 'google' === $vendor ? empty( $piece['thought'] ) : in_array( $piece['type'] ?? '', array( 'text', 'output_text' ), true );
			$text   .= $is_text ? (string) ( $piece['text'] ?? '' ) : '';
		}
		return $text;
	}

	/**
	 * Pieces an answer is made of.
	 *
	 * @param string       $vendor Vendor.
	 * @param array<mixed> $data   Answer.
	 * @return list<array<mixed>>
	 */
	private static function pieces( string $vendor, array $data ): array {
		if ( 'openai' === $vendor ) {
			$pieces = array();
			foreach ( (array) ( $data['output'] ?? array() ) as $item ) {
				if ( is_array( $item ) && 'message' === ( $item['type'] ?? '' ) ) {
					$pieces = array_merge( $pieces, array_values( (array) ( $item['content'] ?? array() ) ) );
				}
			}
		} else {
			$pieces = (array) ( 'google' === $vendor ? $data['candidates'][0]['content']['parts'] ?? array() : $data['content'] ?? array() );
		}
		return array_values( array_filter( $pieces, 'is_array' ) );
	}

	/**
	 * Text of the blocks after the last block of another kind: the answer, without what Claude said before searching.
	 *
	 * @param array<mixed> $blocks Content blocks.
	 */
	private static function last_text( array $blocks ): string {
		$text = '';
		foreach ( $blocks as $block ) {
			if ( is_array( $block ) ) {
				$text = 'text' === ( $block['type'] ?? '' ) ? $text . (string) ( $block['text'] ?? '' ) : '';
			}
		}
		return trim( $text );
	}
}
