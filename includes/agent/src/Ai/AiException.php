<?php
/**
 * Error from an AI vendor, in a sentence the user can act on.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Ai;

defined( 'ABSPATH' ) || exit;

/**
 * Reason classes: auth, quota, rate_limit, overloaded, network, timeout, validation, config, budget.
 */
final class AiException extends \RuntimeException {

	/**
	 * Constructor.
	 *
	 * @param string $reason_class Reason class.
	 * @param string $message      Sentence for the user.
	 * @param bool   $not_billed   True only when the AI service surely did not charge the request.
	 */
	public function __construct( private string $reason_class, string $message, private bool $not_billed = false ) {
		parent::__construct( $message );
	}

	/**
	 * Whether the AI service surely did not charge the request: refused before any work
	 * (4xx, 503, 529) or never reached. A timeout, a 500, 502 or 504 may have been billed.
	 */
	public function not_billed(): bool {
		return $this->not_billed;
	}

	/**
	 * Reason class.
	 */
	public function reason_class(): string {
		return $this->reason_class;
	}

	/**
	 * Maps an error of the WordPress AI Client.
	 *
	 * @param string    $vendor Vendor name.
	 * @param \WP_Error $error  Error.
	 */
	public static function from_wp_error( string $vendor, \WP_Error $error ): self {
		$data    = $error->get_error_data();
		$status  = is_array( $data ) ? (int) ( $data['status'] ?? 0 ) : 0;
		$message = Http::redact( $error->get_error_message() );
		if ( $status < 400 && 1 === preg_match( '/\b(401|402|403|429|500|502|503|504|529)\b/', $message . ' ' . (string) $error->get_error_code(), $m ) ) {
			$status = (int) $m[1];
		}
		if ( $status < 400 && 1 === preg_match( '/timed out|error 28|could not resolve|connection/i', $message ) ) {
			return self::from_status( $vendor, 0, $message );
		}
		return self::from_status( $vendor, $status >= 400 ? $status : 400, $message );
	}

	/**
	 * Maps an HTTP status.
	 *
	 * @param string $vendor Vendor name.
	 * @param int    $status HTTP status, 0 for a network error.
	 * @param string $detail Vendor error text, already redacted.
	 */
	public static function from_status( string $vendor, int $status, string $detail ): self {
		$detail = mb_substr( wp_strip_all_tags( $detail ), 0, 300 );
		$free   = ( $status >= 400 && $status < 500 ) || 503 === $status || 529 === $status || ( 0 === $status && 1 === preg_match( '/could not resolve|resolve host|connection refused|failed to connect|error 6\b|error 7\b/i', $detail ) );
		if ( 0 === $status && 1 === preg_match( '/timed out|error 28/i', $detail ) ) {
			/* translators: %s: AI vendor name. */
			return new self( 'timeout', sprintf( esc_html__( '%s took too long to answer, so try again in a moment.', 'digiblocks' ), esc_html( $vendor ) ), $free );
		}
		if ( 0 === $status ) {
			/* translators: 1: AI vendor name, 2: network error. */
			return new self( 'network', sprintf( esc_html__( 'Could not reach %1$s: %2$s', 'digiblocks' ), esc_html( $vendor ), esc_html( $detail ) ), $free );
		}
		if ( 401 === $status || 403 === $status ) {
			/* translators: %s: AI vendor name. */
			return new self( 'auth', sprintf( esc_html__( '%s refused the API key, so copy it again from your account and save it in Settings > Connectors.', 'digiblocks' ), esc_html( $vendor ) ), $free );
		}
		if ( 402 === $status ) {
			/* translators: %s: AI vendor name. */
			return new self( 'quota', sprintf( esc_html__( 'Your %s account has no credit left. Add credit on its billing page.', 'digiblocks' ), esc_html( $vendor ) ), $free );
		}
		if ( 429 === $status ) {
			/* translators: %s: AI vendor name. */
			return new self( 'rate_limit', sprintf( esc_html__( '%s is limiting requests right now, so try again in a minute.', 'digiblocks' ), esc_html( $vendor ) ), $free );
		}
		if ( in_array( $status, array( 500, 502, 503, 504, 529 ), true ) ) {
			/* translators: %s: AI vendor name. */
			return new self( 'overloaded', sprintf( esc_html__( '%s is overloaded right now, so try again in a minute.', 'digiblocks' ), esc_html( $vendor ) ), $free );
		}
		/* translators: 1: AI vendor name, 2: HTTP status, 3: vendor error text. */
		return new self( 'validation', sprintf( esc_html__( '%1$s rejected the request (HTTP %2$d): %3$s', 'digiblocks' ), esc_html( $vendor ), $status, esc_html( $detail ) ), $free );
	}
}
