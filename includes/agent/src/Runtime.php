<?php
/**
 * Describes the scripts the block editor runs, in order, so the local MCP
 * server (npx digiblocks-mcp) can run the same code in Node and save pages
 * whose blocks were built by their own save code, exactly as in the editor.
 *
 * Nothing runs on the server here: the route only lists script addresses and
 * the data WordPress prints next to them.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * GET digiblocks/v1/agent/runtime.
 */
final class Runtime {

	public const HANDLE = 'digiblocks-agent-runtime';

	/**
	 * Ordered scripts with their inline data, and a hash of the whole list.
	 */
	public static function describe(): \WP_REST_Response {
		// The editor scripts of DigiBlocks and DigiBlocks Pro, as the block editor loads them.
		do_action( 'enqueue_block_editor_assets' );
		wp_enqueue_script(
			self::HANDLE,
			DIGIBLOCKS_PLUGIN_URL . 'assets/js/agent/runtime.js',
			array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-i18n', 'wp-data', 'digiblocks-globals' ),
			DIGIBLOCKS_VERSION,
			true
		);
		wp_set_script_translations( self::HANDLE, 'digiblocks', DIGIBLOCKS_PLUGIN_DIR . 'languages' );
		wp_localize_script( self::HANDLE, 'digiBlocksAgent', Plugin::data() );

		$scripts = wp_scripts();
		$scripts->all_deps( $scripts->queue );
		$list = array();
		foreach ( $scripts->to_do as $handle ) {
			$script = $scripts->registered[ $handle ] ?? null;
			if ( ! $script instanceof \_WP_Dependency ) {
				continue;
			}
			$src = is_string( $script->src ) ? $script->src : '';
			if ( '' !== $src && ! preg_match( '#^(https?:)?//#', $src ) ) {
				$src = site_url( $src );
			}
			$version = null === $script->ver ? '' : ( false === $script->ver ? (string) get_bloginfo( 'version' ) : (string) $script->ver );
			$list[]  = array(
				'handle' => $handle,
				'src'    => '' === $src ? '' : add_query_arg( 'ver', rawurlencode( $version ), $src ),
				'data'   => (string) $scripts->get_data( $handle, 'data' ),
				'before' => trim( (string) $scripts->print_translations( $handle, false ) . "\n" . implode( "\n", array_filter( (array) $scripts->get_data( $handle, 'before' ), 'is_string' ) ) ),
				'after'  => implode( "\n", array_filter( (array) $scripts->get_data( $handle, 'after' ), 'is_string' ) ),
			);
		}
		$brief = (array) get_option( Rest::BRIEF, array() );
		return new \WP_REST_Response(
			array(
				'version'   => DIGIBLOCKS_VERSION,
				'wordpress' => get_bloginfo( 'version' ),
				'hash'      => md5( (string) wp_json_encode( wp_list_pluck( $list, 'src' ) ) ),
				'scripts'   => $list,
				'style'     => array(
					'brand'  => (string) ( $brief['brand'] ?? '' ),
					'preset' => (string) ( $brief['preset'] ?? 'modern' ),
					'look'   => Direction::look(),
				),
			)
		);
	}
}
