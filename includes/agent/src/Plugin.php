<?php
/**
 * Hooks of the agent: the Agent screen, the editor panel and the REST routes.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * Entry point, loaded by bootstrap.php only where the agent can run.
 */
final class Plugin {

	/**
	 * Registers the hooks.
	 */
	public static function register(): void {
		Pending::register();
		Preview::register();
		Mcp\Abilities::register();
		add_action( 'rest_api_init', array( Rest::class, 'routes' ) );
		add_action( 'rest_api_init', array( Site::class, 'routes' ) );
		add_action( 'rest_api_init', array( Mcp\Server::class, 'routes' ) );
		add_action( 'admin_enqueue_scripts', array( self::class, 'admin_assets' ), 20 );
		add_action( 'enqueue_block_editor_assets', array( self::class, 'editor_assets' ) );
	}

	/**
	 * Agent data for the DigiBlocks admin app, which the main plugin loads.
	 */
	public static function admin_assets(): void {
		if ( ! wp_script_is( 'digiblocks-admin-app', 'enqueued' ) ) {
			return;
		}
		wp_localize_script( 'digiblocks-admin-app', 'digiBlocksAgent', self::data() );
	}

	/**
	 * The agent panel in the block editor, for pages and posts.
	 */
	public static function editor_assets(): void {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || ! in_array( $screen->post_type, array( 'page', 'post' ), true ) || ! current_user_can( 'edit_pages' ) ) {
			return;
		}
		wp_enqueue_script( 'digiblocks-agent-editor', DIGIBLOCKS_PLUGIN_URL . 'assets/js/agent/editor.js', array_merge( self::asset( 'editor' ), array( 'wp-plugins', 'wp-editor', 'digiblocks-globals' ) ), DIGIBLOCKS_VERSION, true );
		wp_enqueue_style( 'digiblocks-agent', DIGIBLOCKS_PLUGIN_URL . 'assets/css/admin/agent.css', array(), DIGIBLOCKS_VERSION );
		wp_localize_script( 'digiblocks-agent-editor', 'digiBlocksAgent', self::data() );
		wp_set_script_translations( 'digiblocks-agent-editor', 'digiblocks', DIGIBLOCKS_PLUGIN_DIR . 'languages' );
	}

	/**
	 * Script dependencies shared by both screens.
	 *
	 * @param string $entry admin or editor.
	 * @return list<string>
	 */
	private static function asset( string $entry ): array {
		unset( $entry );
		return array( 'wp-element', 'wp-components', 'wp-data', 'wp-api-fetch', 'wp-blocks', 'wp-block-editor', 'wp-i18n' );
	}

	/**
	 * Data the browser and the local MCP server need: site, theme colors, icons, image search, links.
	 *
	 * @return array<string, mixed>
	 */
	public static function data(): array {
		$settings = (array) get_option( 'digiblocks_settings', array() );
		$palette  = wp_get_global_settings( array( 'color', 'palette' ) );
		$styles   = wp_get_global_styles( array( 'color' ) );
		$pages    = array();
		foreach ( get_pages( array( 'number' => 50 ) ) as $page ) {
			$pages[] = array(
				'id'    => $page->ID,
				'title' => get_the_title( $page ),
				'path'  => wp_make_link_relative( (string) get_permalink( $page ) ),
			);
		}
		return array(
			'rest'          => 'digiblocks/v1/agent',
			'connectorsUrl' => admin_url( 'options-connectors.php' ),
			'agentUrl'      => admin_url( 'admin.php?page=digiblocks' ),
			'editUrl'       => admin_url( 'post.php?action=edit&post=' ),
			'site'          => array(
				'name'    => get_bloginfo( 'name' ),
				'tagline' => get_bloginfo( 'description' ),
				'pretty'  => '' !== (string) get_option( 'permalink_structure' ),
				'home'    => home_url( '/' ),
			),
			'pages'         => $pages,
			// The art direction the scenes are built with, null before the first site.
			'look'          => Direction::look(),
			'theme'         => array(
				'palette'    => is_array( $palette ) ? ( ! empty( $palette['theme'] ) ? $palette['theme'] : ( $palette['default'] ?? array() ) ) : array(),
				'background' => is_array( $styles ) ? (string) ( $styles['background'] ?? '' ) : '',
				'text'       => is_array( $styles ) ? (string) ( $styles['text'] ?? '' ) : '',
			),
			'pageTemplate'  => self::template_without_title(),
			'themeCss'      => self::theme_css(),
			'contentWidth'  => ! empty( $settings['content_width'] ) ? (int) $settings['content_width'] : 1200,
			'icons'         => self::icons(),
			'images'        => array(
				'available' => self::image_search_ready( $settings ),
				'nonce'     => wp_create_nonce( 'digiblocks_image_search_nonce' ),
				'ajaxUrl'   => admin_url( 'admin-ajax.php' ),
			),
		);
	}

	/**
	 * The theme's global styles and font faces, so the preview of the Agent
	 * screen uses the same colors and fonts as the site.
	 */
	private static function theme_css(): string {
		$css = (string) wp_get_global_stylesheet();
		if ( function_exists( 'wp_print_font_faces' ) ) {
			ob_start();
			wp_print_font_faces();
			$css .= wp_strip_all_tags( (string) ob_get_clean() );
		}
		return $css;
	}

	/**
	 * A page template of the theme that hides the page title, since every
	 * agent page opens with its own hero. Empty when the theme has none.
	 */
	public static function template_without_title(): string {
		$templates = array_keys( wp_get_theme()->get_page_templates( null, 'page' ) );
		foreach ( array( 'no-title-and-spacing', 'page-no-title', 'no-title' ) as $slug ) {
			if ( in_array( $slug, $templates, true ) ) {
				return $slug;
			}
		}
		foreach ( $templates as $slug ) {
			if ( str_contains( (string) $slug, 'no-title' ) ) {
				return (string) $slug;
			}
		}
		return '';
	}

	/**
	 * Paths of the icons the agent may use, from the plugin's Font Awesome file.
	 *
	 * @return array<string, array{label:string, width:int, height:int, path:string}>
	 */
	private static function icons(): array {
		$cache_key = 'digiblocks_agent_icons_' . DIGIBLOCKS_VERSION;
		$icons     = get_transient( $cache_key );
		if ( is_array( $icons ) ) {
			return $icons;
		}
		$raw   = file_get_contents( DIGIBLOCKS_PLUGIN_DIR . 'includes/icons/all-icons.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local bundled file.
		$all   = json_decode( (string) $raw, true );
		$icons = array();
		foreach ( (array) ( Prompts::catalog()['icons'] ?? array() ) as $id ) {
			$data = is_array( $all ) ? ( $all[ $id ] ?? null ) : null;
			$svg  = is_array( $data ) && ! empty( $data['svg'] ) ? reset( $data['svg'] ) : null;
			if ( is_array( $svg ) && ! empty( $svg['path'] ) ) {
				$icons[ $id ] = array(
					'label'  => (string) ( $data['label'] ?? $id ),
					'width'  => (int) ( $svg['width'] ?? 512 ),
					'height' => (int) ( $svg['height'] ?? 512 ),
					'path'   => (string) $svg['path'],
				);
			}
		}
		set_transient( $cache_key, $icons, WEEK_IN_SECONDS );
		return $icons;
	}

	/**
	 * Whether the photo search of DigiBlocks has a provider and its key.
	 *
	 * @param array<string, mixed>|null $settings DigiBlocks settings, read from the option when null.
	 */
	public static function image_search_ready( ?array $settings = null ): bool {
		$settings = $settings ?? (array) get_option( 'digiblocks_settings', array() );
		$keys     = array(
			'unsplash' => 'unsplash_access_key',
			'pexels'   => 'pexels_api_key',
			'pixabay'  => 'pixabay_api_key',
		);
		$provider = (string) ( $settings['image_api_provider'] ?? '' );
		return isset( $keys[ $provider ] ) && ! empty( $settings[ $keys[ $provider ] ] );
	}
}
