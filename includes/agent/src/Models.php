<?php
/**
 * Which AI and which model the agent uses for each role, and what a run costs.
 *
 * Three roles: research (searches the web, then writes the design plan),
 * design (writes the pages) and image (draws the photos).
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

use DigiBlocks\Agent\Ai\Client;

defined( 'ABSPATH' ) || exit;

/**
 * Prices come from prices.json: text in USD per million tokens, images per image, search per search.
 */
final class Models {

	public const OPTION = 'digiblocks_agent';

	public const ROLES = array( 'research', 'design', 'image' );

	/**
	 * Searches allowed in one research.
	 */
	public const SEARCHES = 5;

	/**
	 * Tokens one call uses: what is sent and what comes back. Research counts the
	 * search results the model reads, kept short by the vendors' filtering.
	 */
	private const USE = array(
		'direction' => array( 10000, 5000 ),
		'page'      => array( 9000, 5500 ),
		'review'    => array( 30000, 5000 ),
		'section'   => array( 9000, 1000 ),
		'research'  => array( 20000, 1500 ),
	);

	/**
	 * Parsed price file.
	 *
	 * @var array<string, mixed>|null
	 */
	private static ?array $prices = null;

	/**
	 * The price file.
	 *
	 * @return array<string, mixed>
	 */
	public static function prices(): array {
		if ( null === self::$prices ) {
			$raw          = file_get_contents( __DIR__ . '/../prices.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local bundled file.
			$data         = json_decode( (string) $raw, true );
			self::$prices = is_array( $data ) ? $data : array();
		}
		return self::$prices;
	}

	/**
	 * Recommended model of a vendor for text or images.
	 *
	 * @param string $vendor Vendor.
	 * @param string $kind   text or image.
	 */
	public static function recommended( string $vendor, string $kind = 'text' ): string {
		return (string) ( self::prices()['recommended'][ $vendor ][ $kind ] ?? '' );
	}

	/**
	 * The AI and model of a role. A saved choice whose AI lost its key is never
	 * replaced by another AI: the vendor comes back empty and the screen asks again.
	 *
	 * @param string $role research, design or image.
	 * @return array{vendor:string, model:string} For images the vendor can also be photos or none.
	 */
	public static function choice( string $role ): array {
		$connected = Client::connected();
		$saved     = self::saved()[ $role ] ?? '';
		$none      = array(
			'vendor' => '',
			'model'  => '',
		);
		if ( 'image' === $role ) {
			if ( 'photos' === $saved || 'none' === $saved ) {
				return array(
					'vendor' => $saved,
					'model'  => '',
				);
			}
			if ( '' !== $saved ) {
				[ $vendor, $model ] = self::split( $saved );
				return in_array( $vendor, $connected, true ) && isset( self::prices()['image'][ $saved ] ) ? compact( 'vendor', 'model' ) : $none;
			}
			foreach ( $connected as $vendor ) {
				$model = self::recommended( $vendor, 'image' );
				if ( '' !== $model ) {
					return compact( 'vendor', 'model' );
				}
			}
			return array(
				'vendor' => Plugin::image_search_ready() ? 'photos' : 'none',
				'model'  => '',
			);
		}
		if ( '' !== $saved ) {
			[ $vendor, $model ] = self::split( $saved );
			return in_array( $vendor, $connected, true ) && isset( self::prices()['text'][ $saved ] ) ? compact( 'vendor', 'model' ) : $none;
		}
		$vendor = $connected[0] ?? '';
		return array(
			'vendor' => $vendor,
			'model'  => '' === $vendor ? '' : self::recommended( $vendor ),
		);
	}

	/**
	 * AI of the design role, used by page and section calls.
	 */
	public static function vendor(): string {
		return self::choice( 'design' )['vendor'];
	}

	/**
	 * Model of the design role.
	 */
	public static function model(): string {
		return self::choice( 'design' )['model'];
	}

	/**
	 * Text models of a vendor with the price of each kind of call.
	 *
	 * @param string $vendor Vendor.
	 * @return list<array{id:string, label:string, research:float, direction:float, page:float, review:float, section:float, recommended:bool}>
	 */
	public static function list( string $vendor ): array {
		$models = array();
		foreach ( (array) ( self::prices()['text'] ?? array() ) as $key => $price ) {
			if ( ! str_starts_with( (string) $key, $vendor . ':' ) ) {
				continue;
			}
			$id       = substr( (string) $key, strlen( $vendor ) + 1 );
			$models[] = array(
				'id'          => $id,
				'label'       => (string) $price['label'],
				'research'    => round( self::cost( $vendor, $id, ...self::USE['research'] ) + self::search_cost( $vendor, self::SEARCHES ), 4 ),
				'direction'   => self::cost( $vendor, $id, ...self::USE['direction'] ),
				'page'        => self::cost( $vendor, $id, ...self::USE['page'] ),
				'review'      => self::cost( $vendor, $id, ...self::USE['review'] ),
				'section'     => self::cost( $vendor, $id, ...self::USE['section'] ),
				'recommended' => self::recommended( $vendor ) === $id,
			);
		}
		return $models;
	}

	/**
	 * Image models of the AIs with a key.
	 *
	 * @return list<array{id:string, vendor:string, label:string, price:float, recommended:bool}>
	 */
	public static function images(): array {
		$models = array();
		foreach ( (array) ( self::prices()['image'] ?? array() ) as $key => $price ) {
			[ $vendor, $id ] = self::split( (string) $key );
			if ( ! in_array( $vendor, Client::connected(), true ) ) {
				continue;
			}
			$models[] = array(
				'id'          => $id,
				'vendor'      => $vendor,
				'label'       => (string) $price['label'],
				'price'       => self::image_cost( $vendor, $id ),
				'recommended' => self::recommended( $vendor, 'image' ) === $id,
			);
		}
		return $models;
	}

	/**
	 * Cost in USD of a text call.
	 *
	 * @param string $vendor     Vendor.
	 * @param string $model      Model.
	 * @param int    $tokens_in  Tokens sent.
	 * @param int    $tokens_out Tokens received.
	 */
	public static function cost( string $vendor, string $model, int $tokens_in, int $tokens_out ): float {
		$price = self::prices()['text'][ $vendor . ':' . $model ] ?? null;
		if ( ! is_array( $price ) ) {
			return 0.0;
		}
		return round( ( $tokens_in * (float) $price['in'] + $tokens_out * (float) $price['out'] ) / 1000000, 4 );
	}

	/**
	 * Cost of a text request for the spending limits, not rounded: at this model's price, or at the
	 * highest price of the list (never below $10 and $50 per million tokens) when the model is not in it.
	 *
	 * @param string $vendor     Vendor.
	 * @param string $model      Model.
	 * @param int    $tokens_in  Input tokens.
	 * @param int    $tokens_out Output tokens.
	 */
	public static function ceiling( string $vendor, string $model, int $tokens_in, int $tokens_out ): float {
		$price = self::prices()['text'][ $vendor . ':' . $model ] ?? null;
		if ( ! is_array( $price ) ) {
			$all   = (array) ( self::prices()['text'] ?? array() );
			$price = array(
				'in'  => max( array_merge( array( 10.0 ), array_map( static fn( $p ): float => (float) ( $p['in'] ?? 0 ), array_values( $all ) ) ) ),
				'out' => max( array_merge( array( 50.0 ), array_map( static fn( $p ): float => (float) ( $p['out'] ?? 0 ), array_values( $all ) ) ) ),
			);
		}
		return ( max( 0, $tokens_in ) * (float) $price['in'] + max( 0, $tokens_out ) * (float) $price['out'] ) / 1000000;
	}

	/**
	 * Size of the images of a model: 2K where it has it.
	 *
	 * @param string $vendor Vendor.
	 * @param string $model  Model.
	 */
	public static function image_size( string $vendor, string $model ): string {
		return isset( self::prices()['image'][ $vendor . ':' . $model ]['2K'] ) ? '2K' : '1K';
	}

	/**
	 * Cost in USD of one image.
	 *
	 * @param string $vendor Vendor.
	 * @param string $model  Model.
	 */
	public static function image_cost( string $vendor, string $model ): float {
		return (float) ( self::prices()['image'][ $vendor . ':' . $model ][ self::image_size( $vendor, $model ) ] ?? 0 );
	}

	/**
	 * Cost in USD of web searches.
	 *
	 * @param string $vendor Vendor.
	 * @param int    $count  Searches.
	 */
	public static function search_cost( string $vendor, int $count ): float {
		return round( $count * (float) ( self::prices()['search'][ $vendor ] ?? 0 ), 4 );
	}

	/**
	 * Saves the roles. Each value must be in the lists; the keys of the previous version stay for a way back.
	 *
	 * @param array<string, string> $roles research, design and image as vendor:model, image also photos or none.
	 */
	public static function save_roles( array $roles ): bool {
		$option = (array) get_option( self::OPTION, array() );
		foreach ( self::ROLES as $role ) {
			$value = (string) ( $roles[ $role ] ?? '' );
			if ( '' === $value ) {
				continue;
			}
			[ $vendor ] = self::split( $value );
			$valid      = 'image' === $role
				? ( 'none' === $value || ( 'photos' === $value && Plugin::image_search_ready() ) || ( isset( Client::VENDORS[ $vendor ] ) && isset( self::prices()['image'][ $value ] ) ) )
				: ( isset( Client::VENDORS[ $vendor ] ) && isset( self::prices()['text'][ $value ] ) );
			if ( ! $valid ) {
				return false;
			}
			$option[ $role ] = $value;
		}
		update_option( self::OPTION, $option, false );
		return true;
	}

	/**
	 * Saved roles; the single choice of the previous version counts for research and design.
	 *
	 * @return array{research:string, design:string, image:string}
	 */
	private static function saved(): array {
		$option = (array) get_option( self::OPTION, array() );
		$old    = ! empty( $option['vendor'] ) && ! empty( $option['model'] ) ? $option['vendor'] . ':' . $option['model'] : '';
		return array(
			'research' => (string) ( $option['research'] ?? $old ),
			'design'   => (string) ( $option['design'] ?? $old ),
			'image'    => (string) ( $option['image'] ?? '' ),
		);
	}

	/**
	 * Splits vendor:model.
	 *
	 * @param string $value Value.
	 * @return array{0:string, 1:string}
	 */
	private static function split( string $value ): array {
		$parts = explode( ':', $value, 2 );
		return array( $parts[0], $parts[1] ?? '' );
	}
}
