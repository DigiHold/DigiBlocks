<?php
/**
 * MCP endpoint: Claude, Cursor, Codex and other AI apps build pages with DigiBlocks.
 *
 * Streamable HTTP, one JSON-RPC message per POST, signed in with a WordPress
 * application password. Same design as DigiAgent's endpoint.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Mcp;

defined( 'ABSPATH' ) || exit;

/**
 * POST /wp-json/digiblocks/v1/mcp.
 */
final class Server {

	public const ROUTE = '/mcp';

	/**
	 * Protocol revisions this server speaks, newest first.
	 */
	private const PROTOCOLS = array( '2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26' );

	/**
	 * Registers the route.
	 */
	public static function routes(): void {
		register_rest_route(
			'digiblocks/v1',
			self::ROUTE,
			array(
				array(
					'methods'             => 'POST',
					'callback'            => array( self::class, 'handle' ),
					'permission_callback' => array( self::class, 'permission' ),
				),
				array(
					'methods'             => 'GET',
					'callback'            => static fn() => new \WP_REST_Response( array( 'message' => 'This MCP endpoint only accepts POST.' ), 405 ),
					'permission_callback' => '__return_true',
				),
			)
		);
	}

	/**
	 * Signed in, MCP turned on, and allowed to edit pages.
	 *
	 * @return true|\WP_Error
	 */
	public static function permission() {
		if ( ! is_user_logged_in() ) {
			return new \WP_Error( 'digiblocks_mcp_auth', __( 'Sign in with a WordPress application password (Authorization: Basic header).', 'digiblocks' ), array( 'status' => 401 ) );
		}
		if ( ! Access::enabled() ) {
			return new \WP_Error( 'digiblocks_mcp_off', __( 'MCP is turned off, so turn it on in DigiBlocks > Settings.', 'digiblocks' ), array( 'status' => 403 ) );
		}
		if ( ! current_user_can( 'edit_pages' ) ) {
			return new \WP_Error( 'digiblocks_mcp_role', __( 'This WordPress user cannot edit pages.', 'digiblocks' ), array( 'status' => 403 ) );
		}
		return true;
	}

	/**
	 * Handles one JSON-RPC message.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public static function handle( \WP_REST_Request $request ): \WP_REST_Response {
		$message = json_decode( $request->get_body(), true );
		// A batch (a JSON list) starts at key 0; a request is an object with named keys.
		if ( ! is_array( $message ) || isset( $message[0] ) || '2.0' !== ( $message['jsonrpc'] ?? null ) || ! is_string( $message['method'] ?? null ) ) {
			return self::error( null, -32600, 'Invalid request' );
		}
		if ( ! array_key_exists( 'id', $message ) ) {
			return new \WP_REST_Response( null, 202 );
		}
		$id     = $message['id'];
		$params = is_array( $message['params'] ?? null ) ? $message['params'] : array();
		switch ( $message['method'] ) {
			case 'initialize':
				$asked = (string) ( $params['protocolVersion'] ?? '' );
				return self::result(
					$id,
					array(
						'protocolVersion' => in_array( $asked, self::PROTOCOLS, true ) ? $asked : self::PROTOCOLS[0],
						'capabilities'    => array( 'tools' => array( 'listChanged' => false ) ),
						'serverInfo'      => array(
							'name'    => 'DigiBlocks',
							'title'   => 'DigiBlocks for ' . wp_specialchars_decode( (string) get_bloginfo( 'name' ), ENT_QUOTES ),
							'version' => DIGIBLOCKS_VERSION,
						),
						'instructions'    => 'DigiBlocks builds the site of this WordPress from scenes, each with its composition, its photographs and its motion. Call get_site_guide first and follow its steps: an art direction, then one create_page per page. Change a draft with read_page and update_section. Pages stay drafts until the owner publishes them.',
					)
				);
			case 'ping':
				return self::result( $id, new \stdClass() );
			case 'tools/list':
				$tools = array();
				foreach ( Tools::all() as $name => $tool ) {
					$tools[] = array(
						'name'        => $name,
						'title'       => $tool['title'],
						'description' => $tool['description'],
						'inputSchema' => $tool['input'],
						'annotations' => array(
							'readOnlyHint'    => (bool) $tool['readonly'],
							'destructiveHint' => false,
						),
					);
				}
				return self::result( $id, array( 'tools' => $tools ) );
			case 'tools/call':
				if ( ! is_string( $params['name'] ?? null ) ) {
					return self::error( $id, -32602, 'Missing tool name' );
				}
				return self::result( $id, Tools::call( $params['name'], is_array( $params['arguments'] ?? null ) ? $params['arguments'] : array() ) );
		}
		return self::error( $id, -32601, 'Method not found' );
	}

	/**
	 * JSON-RPC result.
	 *
	 * @param mixed $id     Request ID.
	 * @param mixed $result Result.
	 */
	private static function result( $id, $result ): \WP_REST_Response {
		return new \WP_REST_Response(
			array(
				'jsonrpc' => '2.0',
				'id'      => $id,
				'result'  => $result,
			)
		);
	}

	/**
	 * JSON-RPC error.
	 *
	 * @param mixed  $id      Request ID.
	 * @param int    $code    Code.
	 * @param string $message Message.
	 */
	private static function error( $id, int $code, string $message ): \WP_REST_Response {
		return new \WP_REST_Response(
			array(
				'jsonrpc' => '2.0',
				'id'      => $id,
				'error'   => array(
					'code'    => $code,
					'message' => $message,
				),
			)
		);
	}
}
