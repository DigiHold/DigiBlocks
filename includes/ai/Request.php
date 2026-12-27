<?php
/**
 * One request to the AI of the site, through the WordPress AI Client.
 *
 * @package DigiBlocks
 */

declare( strict_types=1 );

namespace DigiBlocks\Ai;

use WordPress\AiClient\Messages\DTO\MessagePart;
use WordPress\AiClient\Providers\Http\DTO\RequestOptions;
use WordPress\AiClient\Providers\Models\Contracts\ModelInterface;
use WordPress\AiClient\Providers\Models\DTO\ModelConfig;
use WordPress\AiClient\Providers\Models\DTO\ModelMetadata;
use WordPress\AiClient\Providers\Models\Enums\CapabilityEnum;
use WordPress\AnthropicAiProvider\Models\AnthropicTextGenerationModel;
use WordPress\AnthropicAiProvider\Provider\AnthropicProvider;
use WordPress\GoogleAiProvider\Models\GoogleTextAndImageGenerationModel;
use WordPress\GoogleAiProvider\Models\GoogleTextGenerationModel;
use WordPress\GoogleAiProvider\Provider\GoogleProvider;
use WordPress\OpenAiAiProvider\Models\OpenAiImageGenerationModel;
use WordPress\OpenAiAiProvider\Models\OpenAiTextGenerationModel;
use WordPress\OpenAiAiProvider\Provider\OpenAiProvider;

defined( 'ABSPATH' ) || exit;

/**
 * WordPress finds the key, signs the request and sends it, and the official model of the vendor writes it.
 *
 * The answer comes back as the vendor wrote it, because the AI Client drops what a spending limit needs: the tokens of an
 * answer that was cut, and whether a request that failed was billed.
 *
 * @phpstan-type Ask array{vendor: string, model: string, prompt: string|list<MessagePart>, agent: string, system?: string, max_tokens?: int, options?: array<string, mixed>, timeout?: int, image?: bool, before?: callable(int, list<array<mixed>>): mixed}
 * @phpstan-type Reply array{status: int, data: array<mixed>, replies: list<array<mixed>>, error: string, wait: int, sent: bool}
 */
final class Request {

	/**
	 * Sends a request once.
	 *
	 * @param array $ask vendor and model; prompt, a text or its message parts; agent, the name sent to the vendor in
	 *                   place of the address of the site; options, what is added to the body in the words of the vendor;
	 *                   image, to ask for an image; before, called with the number of answers received, then the answers, before each
	 *                   request leaves, since a turn that searches the web can take several: false ends the turn with
	 *                   the answers it has, and an exception ends it with that exception. The rest is system, max_tokens
	 *                   and timeout in seconds.
	 * @phpstan-param Ask $ask
	 * @return array status, the HTTP status, or 0 without an answer; data, the last answer, and replies, all of them;
	 *               error, why there is no answer; wait, the seconds the vendor asks to wait; sent, false when nothing left.
	 * @phpstan-return Reply
	 * @throws \Throwable What before threw, or an error of the site itself during the request.
	 */
	public static function send( array $ask ): array {
		// The AI Client came with WordPress 7.0. Callers ask Connection::available() first, to say it in the language of the site.
		if ( ! function_exists( 'wp_ai_client_prompt' ) ) {
			return array(
				'status'  => 0,
				'data'    => array(),
				'replies' => array(),
				'error'   => 'The AI needs WordPress 7.0 or newer.',
				'wait'    => 0,
				'sent'    => false,
			);
		}
		$recorder = new Recorder( $ask['before'] ?? null );
		$agent    = static function () use ( $ask ): string {
			return $ask['agent'];
		};
		add_filter( 'http_headers_useragent', $agent );
		try {
			$config = new ModelConfig();
			$config->setCustomOptions( $ask['options'] ?? array() );
			if ( isset( $ask['system'] ) ) {
				$config->setSystemInstruction( $ask['system'] );
			}
			if ( isset( $ask['max_tokens'] ) ) {
				$config->setMaxTokens( $ask['max_tokens'] );
			}
			$options = new RequestOptions();
			$options->setTimeout( (float) ( $ask['timeout'] ?? 60 ) );
			// A second request after a redirect would be a second bill.
			$options->setMaxRedirects( 0 );
			$image  = ! empty( $ask['image'] );
			$prompt = wp_ai_client_prompt( $ask['prompt'] )
				->using_model( self::model( $ask['vendor'], $ask['model'], $image, $recorder ) )
				->using_model_config( $config )
				->using_request_options( $options );
			$result = $image ? $prompt->generate_image_result() : $prompt->generate_text_result();
			$error  = is_wp_error( $result ) ? $result->get_error_message() : '';
		} catch ( \Throwable $e ) {
			$error = $e->getMessage();
		} finally {
			remove_filter( 'http_headers_useragent', $agent );
		}
		return $recorder->reply( $error );
	}

	/**
	 * The official model of a vendor, with its answers recorded. Naming it here saves the download of the list of models.
	 *
	 * @param string   $vendor   Vendor.
	 * @param string   $model    Model.
	 * @param bool     $image    Whether it makes an image.
	 * @param Recorder $recorder Keeps the answers.
	 */
	private static function model( string $vendor, string $model, bool $image, Recorder $recorder ): ModelInterface {
		$about = new ModelMetadata( $model, $model, array( $image ? CapabilityEnum::imageGeneration() : CapabilityEnum::textGeneration() ), array() );
		if ( 'anthropic' === $vendor ) {
			$official = new class( $about, AnthropicProvider::metadata() ) extends AnthropicTextGenerationModel {
				use Recorded;
			};
		} elseif ( 'openai' === $vendor ) {
			$official = $image
				? new class( $about, OpenAiProvider::metadata() ) extends OpenAiImageGenerationModel {
					use Recorded;
				}
				: new class( $about, OpenAiProvider::metadata() ) extends OpenAiTextGenerationModel {
					use Recorded;
				};
		} else {
			$official = $image
				? new class( $about, GoogleProvider::metadata() ) extends GoogleTextAndImageGenerationModel {
					use Recorded;
				}
				: new class( $about, GoogleProvider::metadata() ) extends GoogleTextGenerationModel {
					use Recorded;
				};
		}
		$official->recorder = $recorder;
		return $official;
	}
}
