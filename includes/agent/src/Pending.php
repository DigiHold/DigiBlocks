<?php
/**
 * Sections written by an AI app over MCP, waiting for the browser to build them.
 *
 * A server has no browser, so it cannot run the save code of a block. A page
 * written over MCP therefore holds one `digiblocks/agent-section` block per
 * section, with the section data only. The first time the page opens in the
 * editor, or when the owner clicks Finish on the Agent screen, the browser
 * turns each one into real DigiBlocks blocks with the same recipes as the
 * built-in agent. No block is ever written twice.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * The placeholder block and the guards around it.
 */
final class Pending {

	public const BLOCK = 'digiblocks/agent-section';

	/**
	 * Hooks.
	 */
	public static function register(): void {
		add_action( 'init', array( self::class, 'block' ) );
		add_filter( 'wp_insert_post_data', array( self::class, 'keep_draft' ), 10, 2 );
	}

	/**
	 * Registers the placeholder block. Visitors never see it.
	 */
	public static function block(): void {
		register_block_type(
			self::BLOCK,
			array(
				'api_version'     => 3,
				'attributes'      => array(
					'section' => array(
						'type'    => 'object',
						'default' => array(),
					),
				),
				'supports'        => array(
					'inserter' => false,
					'html'     => false,
				),
				'render_callback' => static fn(): string => current_user_can( 'edit_pages' )
					? '<p class="digiblocks-agent-pending">' . esc_html__( 'This section was written by an AI app and is built the first time you open the page in the editor.', 'digiblocks' ) . '</p>'
					: '',
			)
		);
	}

	/**
	 * A page with sections still to build stays a draft.
	 *
	 * @param array<string, mixed> $data    Post data about to be saved.
	 * @param array<string, mixed> $postarr Raw post data.
	 * @return array<string, mixed>
	 */
	public static function keep_draft( array $data, array $postarr ): array {
		unset( $postarr );
		if ( in_array( $data['post_status'] ?? '', array( 'publish', 'future' ), true ) && str_contains( (string) ( $data['post_content'] ?? '' ), '<!-- wp:' . self::BLOCK . ' ' ) ) {
			$data['post_status'] = 'draft';
		}
		return $data;
	}

	/**
	 * Block markup of a section waiting to be built.
	 *
	 * @param array<string, mixed> $section Section data.
	 */
	public static function markup( array $section ): string {
		return serialize_block(
			array(
				'blockName'    => self::BLOCK,
				'attrs'        => array( 'section' => $section ),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);
	}

	/**
	 * Pages that still hold sections to build.
	 *
	 * @return list<array{id:int, type:string, title:string}>
	 */
	public static function pages(): array {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- A content search no WP_Query argument offers, run only on the Agent screen.
		$ids   = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type IN ('page','post') AND post_status IN ('draft','pending','private') AND post_content LIKE %s LIMIT 50", '%' . $wpdb->esc_like( '<!-- wp:' . self::BLOCK . ' ' ) . '%' ) );
		$pages = array();
		foreach ( $ids as $id ) {
			if ( current_user_can( 'edit_post', (int) $id ) ) {
				$pages[] = array(
					'id'    => (int) $id,
					'type'  => (string) get_post_type( (int) $id ),
					'title' => get_the_title( (int) $id ),
				);
			}
		}
		return $pages;
	}
}
