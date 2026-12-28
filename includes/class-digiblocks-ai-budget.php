<?php
/**
 * Spending limit for every paid AI call that DigiBlocks and DigiBlocks Pro send with the site's keys.
 *
 * Before a call, the most it can cost is reserved against a daily and a monthly limit in one
 * conditional database update, so two requests at the same time cannot both pass the limit.
 * After the call, the part that was not spent is given back. When a limit would be passed, the
 * call is refused and nothing is sent to the AI. Calls are also counted per minute and per day,
 * whatever they cost, so a loop stops within a minute even if a price were wrong.
 *
 * @package DigiBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Reserve before, settle after. Amounts are kept in millionths of a dollar.
 */
final class DigiBlocks_AI_Budget {

	/** Daily limit by default, in dollars. */
	const DAY_DEFAULT = 10;

	/** Monthly limit by default, in dollars. */
	const MONTH_DEFAULT = 20;

	/** Highest daily limit an admin can set, in dollars. */
	const DAY_MAX = 500;

	/** Highest monthly limit an admin can set, in dollars. */
	const MONTH_MAX = 5000;

	/** Paid calls allowed in one minute, whatever they cost. */
	const PER_MINUTE = 20;

	/** Paid calls allowed in one day, whatever they cost. */
	const PER_DAY = 400;

	/** Prefix of the counters in the options table. */
	const PREFIX = 'digiblocks_ai_';

	/**
	 * Reserves the most a call can cost, before it is sent.
	 *
	 * @param float $max_cost Most the call can cost, in dollars.
	 * @return array|WP_Error What settle() needs, or why the call is refused.
	 */
	public static function reserve( $max_cost ) {
		$limits = self::limits();
		$micro  = max( 1, (int) ceil( max( 0.0, (float) $max_cost ) * 1000000 ) );
		$keys   = self::keys();
		$steps  = array(
			'minute' => array( $keys['minute'], 1, self::PER_MINUTE ),
			'calls'  => array( $keys['calls'], 1, self::PER_DAY ),
			'day'    => array( $keys['day'], $micro, (int) round( $limits['day'] * 1000000 ) ),
			'month'  => array( $keys['month'], $micro, (int) round( $limits['month'] * 1000000 ) ),
		);
		$done   = array();
		foreach ( $steps as $limit => $step ) {
			if ( ! self::add_within( $step[0], $step[1], $step[2] ) ) {
				foreach ( $done as $undo ) {
					self::change( $undo[0], -$undo[1] );
				}
				return new WP_Error( 'digiblocks_ai_limit', self::refusal( $limit, $limits ), array( 'status' => 429, 'limit' => $limit ) );
			}
			$done[] = $step;
		}
		self::forget_old( $keys );
		return array(
			'micro' => $micro,
			'day'   => $keys['day'],
			'month' => $keys['month'],
		);
	}

	/**
	 * Records what a call really cost and gives back the rest of its reservation.
	 * A cost above the reservation is added in full, so the next calls see it.
	 *
	 * @param array $hold What reserve() returned.
	 * @param float $cost Real cost in dollars, 0 when the AI service did not charge the call.
	 */
	public static function settle( $hold, $cost ) {
		if ( ! is_array( $hold ) || empty( $hold['micro'] ) ) {
			return;
		}
		$diff = (int) ceil( max( 0.0, (float) $cost ) * 1000000 ) - (int) $hold['micro'];
		if ( 0 !== $diff ) {
			self::change( (string) $hold['day'], $diff );
			self::change( (string) $hold['month'], $diff );
		}
	}

	/**
	 * The limits set in DigiBlocks > Settings, in dollars.
	 *
	 * @return array{day: float, month: float}
	 */
	public static function limits() {
		$settings = (array) get_option( 'digiblocks_settings', array() );
		return array(
			'day'   => self::clamp( $settings['ai_limit_day'] ?? self::DAY_DEFAULT, self::DAY_MAX ),
			'month' => self::clamp( $settings['ai_limit_month'] ?? self::MONTH_DEFAULT, self::MONTH_MAX ),
		);
	}

	/**
	 * A limit typed by an admin, kept between 0 (no AI call at all) and the highest allowed.
	 *
	 * @param mixed $value Value.
	 * @param float $max   Highest value.
	 * @return float
	 */
	public static function clamp( $value, $max ) {
		$value = is_numeric( $value ) ? (float) $value : 0.0;
		return round( min( max( $value, 0.0 ), (float) $max ), 2 );
	}

	/**
	 * What was spent today and this month, with the limits, in dollars.
	 *
	 * @return array{day: float, month: float, dayLimit: float, monthLimit: float}
	 */
	public static function status() {
		global $wpdb;
		$keys   = self::keys();
		$limits = self::limits();
		$values = $wpdb->get_results( $wpdb->prepare( "SELECT option_name, option_value FROM {$wpdb->options} WHERE option_name IN (%s, %s)", $keys['day'], $keys['month'] ), OBJECT_K ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery -- Live counters, never cached.
		$spent  = static function ( $key ) use ( $values ) {
			return isset( $values[ $key ] ) ? round( (int) $values[ $key ]->option_value / 1000000, 2 ) : 0.0;
		};
		return array(
			'day'        => $spent( $keys['day'] ),
			'month'      => $spent( $keys['month'] ),
			'dayLimit'   => $limits['day'],
			'monthLimit' => $limits['month'],
		);
	}

	/**
	 * Names of the counters for the current minute, day and month, in the site's time zone.
	 *
	 * @return array{minute: string, calls: string, day: string, month: string}
	 */
	private static function keys() {
		$now = time();
		return array(
			'minute' => self::PREFIX . 'minute_' . (int) floor( $now / 60 ),
			'calls'  => self::PREFIX . 'calls_' . wp_date( 'Y-m-d', $now ),
			'day'    => self::PREFIX . 'day_' . wp_date( 'Y-m-d', $now ),
			'month'  => self::PREFIX . 'month_' . wp_date( 'Y-m', $now ),
		);
	}

	/**
	 * Adds an amount to a counter only if the total stays within the cap, in one statement.
	 *
	 * @param string $name   Counter.
	 * @param int    $amount Amount.
	 * @param int    $cap    Most the counter may hold.
	 * @return bool Whether it was added.
	 */
	private static function add_within( $name, $amount, $cap ) {
		global $wpdb;
		// INSERT IGNORE never overwrites a counter that exists, unlike add_option().
		$wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, '0', 'no')", $name ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$updated = $wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->options} SET option_value = CAST(option_value AS SIGNED) + %d WHERE option_name = %s AND CAST(option_value AS SIGNED) + %d <= %d", $amount, $name, $amount, $cap ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		wp_cache_delete( $name, 'options' );
		return 1 === (int) $updated;
	}

	/**
	 * Adds a positive or negative amount to a counter, never below zero.
	 *
	 * @param string $name   Counter.
	 * @param int    $amount Amount.
	 */
	private static function change( $name, $amount ) {
		global $wpdb;
		$wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, '0', 'no')", $name ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->options} SET option_value = GREATEST(CAST(option_value AS SIGNED) + %d, 0) WHERE option_name = %s", $amount, $name ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		wp_cache_delete( $name, 'options' );
	}

	/**
	 * Deletes the counters of past minutes and days, so the table stays small.
	 *
	 * @param array $keys Current counters.
	 */
	private static function forget_old( $keys ) {
		global $wpdb;
		foreach ( array( 'minute', 'calls', 'day', 'month' ) as $kind ) {
			$wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s AND option_name <> %s", $wpdb->esc_like( self::PREFIX . $kind . '_' ) . '%', $keys[ $kind ] ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		}
	}

	/**
	 * Why a call is refused, for the person who asked for it.
	 *
	 * @param string $limit  minute, calls, day or month.
	 * @param array  $limits Limits in dollars.
	 * @return string
	 */
	private static function refusal( $limit, $limits ) {
		if ( ( 'day' === $limit && $limits['day'] <= 0 ) || ( 'month' === $limit && $limits['month'] <= 0 ) ) {
			return __( 'The AI spending limit is set to $0 in DigiBlocks > Settings, so no AI request is sent.', 'digiblocks' );
		}
		switch ( $limit ) {
			case 'minute':
				/* translators: %d: number of AI calls. */
				return sprintf( __( 'The AI was asked more than %d times in one minute, so DigiBlocks stopped to protect your AI account. Nothing was sent. Wait a minute, then try again.', 'digiblocks' ), self::PER_MINUTE );
			case 'calls':
				/* translators: %d: number of AI calls. */
				return sprintf( __( 'DigiBlocks already sent %d AI requests today, the most it allows in one day, so nothing more is sent until tomorrow.', 'digiblocks' ), self::PER_DAY );
			case 'day':
				/* translators: %s: amount in dollars. */
				return sprintf( __( 'This request could pass your AI spending limit of $%s for today, so nothing was sent. You can change the limit in DigiBlocks > Settings.', 'digiblocks' ), number_format_i18n( $limits['day'], 2 ) );
			default:
				/* translators: %s: amount in dollars. */
				return sprintf( __( 'This request could pass your AI spending limit of $%s for this month, so nothing was sent. You can change the limit in DigiBlocks > Settings.', 'digiblocks' ), number_format_i18n( $limits['month'], 2 ) );
		}
	}
}
