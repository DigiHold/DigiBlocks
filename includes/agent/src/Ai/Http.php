<?php
/**
 * JSON over HTTP for the AI vendors, with safe retries and secrets kept out of messages.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Ai;

defined( 'ABSPATH' ) || exit;

/**
 * Wraps wp_safe_remote_request.
 */
class Http {

	private const RETRY = array( 0, 429, 500, 502, 503, 504, 529 );

	/**
	 * Sends a request, retries transient failures twice.
	 *
	 * @param string               $method Method.
	 * @param string               $url    URL.
	 * @param array<string, mixed> $args   Arguments for wp_safe_remote_request.
	 * @return array{status:int, body:string, error:string, retry_after:int}
	 */
	public function request( string $method, string $url, array $args = array() ): array {
		$args    = array_merge(
			array(
				'timeout'    => 60,
				'user-agent' => 'DigiBlocks/' . DIGIBLOCKS_VERSION . '; ' . home_url( '/' ),
			),
			$args,
			array( 'method' => $method )
		);
		$attempt = 0;
		while ( true ) {
			$result   = wp_safe_remote_request( $url, $args );
			$response = is_wp_error( $result )
				? array(
					'status'      => 0,
					'body'        => '',
					'error'       => $result->get_error_message(),
					'retry_after' => 0,
				)
				: array(
					'status'      => (int) wp_remote_retrieve_response_code( $result ),
					'body'        => (string) wp_remote_retrieve_body( $result ),
					'error'       => '',
					'retry_after' => (int) wp_remote_retrieve_header( $result, 'retry-after' ),
				);
			// A paid POST is sent again only when the service surely did not work on it: refused as
			// too busy, or never reached. A timeout, a 500, 502 or 504 may have been billed.
			$unbilled = 'POST' !== $method
				|| in_array( $response['status'], array( 429, 503, 529 ), true )
				|| ( 0 === $response['status'] && 1 === preg_match( '/could not resolve|resolve host|connection refused|failed to connect|error 6\b|error 7\b/i', $response['error'] ) );
			if ( ! in_array( $response['status'], self::RETRY, true ) || $attempt >= 2 || ! $unbilled ) {
				return $response;
			}
			++$attempt;
			sleep( max( 1, min( $response['retry_after'] ? $response['retry_after'] : ( 1 === $attempt ? 2 : 8 ), 20 ) ) );
		}
	}

	/**
	 * POSTs JSON and decodes the answer.
	 *
	 * @param string                $url     URL.
	 * @param array<mixed>          $body    Body.
	 * @param array<string, string> $headers Headers.
	 * @param string                $vendor  Vendor name for errors.
	 * @return array<mixed>
	 * @throws AiException On failure.
	 */
	public function post_json( string $url, array $body, array $headers, string $vendor ): array {
		$response = $this->request(
			'POST',
			$url,
			array(
				'timeout' => 300,
				'headers' => array_merge( array( 'Content-Type' => 'application/json' ), $headers ),
				'body'    => (string) wp_json_encode( $body ),
			)
		);
		return self::decode( $response, $vendor );
	}

	/**
	 * Decoded body of a successful response.
	 *
	 * @param array{status:int, body:string, error:string} $response Response.
	 * @param string                                       $vendor   Vendor name for errors.
	 * @return array<mixed>
	 * @throws AiException On failure.
	 */
	public static function decode( array $response, string $vendor ): array {
		if ( $response['status'] < 200 || $response['status'] >= 300 ) {
			$error = AiException::from_status( $vendor, $response['status'], self::redact( '' !== $response['error'] ? $response['error'] : $response['body'] ) );
			throw $error;
		}
		$data = json_decode( $response['body'], true );
		return is_array( $data ) ? $data : array();
	}

	/**
	 * Removes secrets from a text before it is shown.
	 *
	 * @param string $text Text.
	 */
	public static function redact( string $text ): string {
		return (string) preg_replace(
			array(
				'/(authorization|x-api-key|x-goog-api-key)(["\']?\s*[:=]\s*["\']?)[^"\'\s,}]+(\s+[^"\'\s,}]+)?/i',
				'/([?&](?:apikey|api_key|key|access_token)=)[^&\s"]+/i',
				'/\b(sk-[A-Za-z0-9_\-]{8,}|AIza[0-9A-Za-z_\-]{20,})/',
			),
			array( '$1$2[redacted]', '$1[redacted]', '[redacted]' ),
			$text
		);
	}
}
