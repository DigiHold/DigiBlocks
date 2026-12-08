<?php
/**
 * The MCP tools as WordPress abilities, for sites that run the official MCP Adapter.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Mcp;

defined( 'ABSPATH' ) || exit;

/**
 * Nothing depends on it: the DigiBlocks endpoint works without the adapter.
 */
final class Abilities {

	/**
	 * Hooks into the Abilities API when it exists.
	 */
	public static function register(): void {
		add_action( 'wp_abilities_api_categories_init', array( self::class, 'category' ) );
		add_action( 'wp_abilities_api_init', array( self::class, 'abilities' ) );
	}

	/**
	 * Registers the category.
	 */
	public static function category(): void {
		if ( function_exists( 'wp_register_ability_category' ) ) {
			wp_register_ability_category(
				'digiblocks',
				array(
					'label'       => __( 'DigiBlocks', 'digiblocks' ),
					'description' => __( 'Build and change pages with DigiBlocks blocks.', 'digiblocks' ),
				)
			);
		}
	}

	/**
	 * One ability per tool.
	 */
	public static function abilities(): void {
		if ( ! function_exists( 'wp_register_ability' ) ) {
			return;
		}
		foreach ( Tools::all() as $name => $tool ) {
			wp_register_ability(
				'digiblocks/' . str_replace( '_', '-', $name ),
				array(
					'label'               => $tool['title'],
					'description'         => $tool['description'],
					'category'            => 'digiblocks',
					'input_schema'        => $tool['input'],
					'execute_callback'    => static fn( $input = array() ) => Tools::call( $name, is_array( $input ) ? $input : array() )['structuredContent'] ?? new \WP_Error( 'digiblocks_ability', __( 'The DigiBlocks tool could not finish this request.', 'digiblocks' ) ),
					'permission_callback' => static fn(): bool => Access::enabled() && current_user_can( 'edit_pages' ),
					'meta'                => array(
						'annotations' => array(
							'readonly'    => (bool) $tool['readonly'],
							'destructive' => false,
							'idempotent'  => (bool) $tool['readonly'],
						),
						'mcp'         => array( 'public' => true ),
					),
				)
			);
		}
	}
}
