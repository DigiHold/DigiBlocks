<?php
/**
 * Shows the scenes the agent builds, and the header, footer and colors of the site it designs.
 *
 * It works without the agent, so a page made of scenes stays the same where the agent cannot run.
 *
 * @package DigiBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Two copies of the site design are kept: the draft one, seen only in the frame of the Agent screen,
 * and the live one, set when the owner publishes the site.
 */
final class DigiBlocks_Scenes {

	const OPTION = 'digiblocks_site_design';

	/**
	 * Number the fonts of the site design are saved under, far above any real post.
	 */
	const FONTS_ID = 2147483601;

	/**
	 * Marks the page as able to move before anything is painted, unless the visitor asked for less motion.
	 * If the script never starts, the mark goes away and everything shows.
	 */
	const START = '(function(d){if(!matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("dgm");setTimeout(function(){d.classList.contains("dgm-ready")||d.classList.remove("dgm")},4000)}})(document.documentElement);';

	/**
	 * Hooks.
	 */
	public static function register(): void {
		add_action( 'wp_enqueue_scripts', array( self::class, 'design_assets' ), 20 );
		add_action( 'enqueue_block_assets', array( self::class, 'editor_assets' ) );
		add_filter( 'digiblocks_fonts_post_ids', array( self::class, 'fonts' ) );
		add_filter( 'pre_render_block', array( self::class, 'draft_part' ), 10, 2 );
		add_filter( 'body_class', array( self::class, 'body_class' ) );
		add_filter( 'pre_option_blogname', array( self::class, 'draft_name' ) );
		add_filter( 'frontpage_template_hierarchy', array( self::class, 'front_template' ) );
		add_filter( 'render_block_digiblocks/image', array( self::class, 'image' ), 10, 2 );
	}

	/**
	 * The saved designs.
	 *
	 * @return array{draft?: array<string, mixed>, live?: array<string, mixed>, backup?: array<string, mixed>}
	 */
	public static function saved(): array {
		return (array) get_option( self::OPTION, array() );
	}

	/**
	 * Whether this request shows the draft design: a frame of the Agent screen, or the WordPress preview of a page the agent built and nobody published yet.
	 */
	public static function is_draft_view(): bool {
		if ( is_admin() || ! current_user_can( 'edit_pages' ) ) {
			return false;
		}
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only, for people who can edit pages.
		return ! empty( $_GET['digiblocks_design'] ) || self::is_draft_preview();
	}

	/**
	 * Whether WordPress previews an unpublished page made of scenes.
	 */
	private static function is_draft_preview(): bool {
		static $answer = null;
		if ( null === $answer && did_action( 'wp' ) ) {
			$page   = is_preview() ? get_queried_object() : null;
			$answer = $page instanceof WP_Post && 'publish' !== $page->post_status && self::has_scene( parse_blocks( $page->post_content ) );
		}
		return (bool) $answer;
	}

	/**
	 * Whether the page is captured by the agent, without motion.
	 */
	private static function is_still(): bool {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only.
		return ! empty( $_GET['digiblocks_still'] ) && current_user_can( 'edit_pages' );
	}

	/**
	 * The design to show in this request, empty when the site keeps the one of its theme.
	 *
	 * @return array<string, mixed>
	 */
	public static function design(): array {
		$saved = self::saved();
		return (array) ( self::is_draft_view() && ! empty( $saved['draft'] ) ? $saved['draft'] : ( $saved['live'] ?? array() ) );
	}

	/**
	 * Loads the layout and the motion of the scenes, once per page.
	 */
	public static function enqueue(): void {
		wp_enqueue_style( 'digiblocks-scenes', DIGIBLOCKS_PLUGIN_URL . 'assets/css/scenes.css', array(), DIGIBLOCKS_VERSION );
		if ( self::is_still() || wp_script_is( 'digiblocks-scenes' ) ) {
			return;
		}
		wp_enqueue_script(
			'digiblocks-scenes',
			DIGIBLOCKS_PLUGIN_URL . 'assets/js/scenes.js',
			array(),
			DIGIBLOCKS_VERSION,
			array(
				'strategy'  => 'defer',
				'in_footer' => false,
			)
		);
		wp_add_inline_script( 'digiblocks-scenes', self::START, 'before' );
	}

	/**
	 * Whether a list of blocks holds a scene.
	 *
	 * @param array<mixed> $blocks Parsed blocks.
	 */
	public static function has_scene( array $blocks ): bool {
		foreach ( $blocks as $block ) {
			if ( self::is_scene( $block ) || ( ! empty( $block['innerBlocks'] ) && self::has_scene( $block['innerBlocks'] ) ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Whether a block is a scene.
	 *
	 * @param mixed $block Parsed block.
	 */
	private static function is_scene( $block ): bool {
		return is_array( $block ) && 'digiblocks/container' === ( $block['blockName'] ?? '' ) && 0 === strpos( (string) ( $block['attrs']['customClasses'] ?? '' ), 'dgs ' );
	}

	/**
	 * Colors, fonts, header and footer styles of the site design, on every page of the site.
	 */
	public static function design_assets(): void {
		$design = self::design();
		if ( empty( $design['colors'] ) ) {
			return;
		}
		self::enqueue();
		wp_add_inline_style( 'digiblocks-scenes', self::css( $design ) );
	}

	/**
	 * The layout of the scenes in the canvas of the editor.
	 */
	public static function editor_assets(): void {
		if ( is_admin() ) {
			wp_enqueue_style( 'digiblocks-scenes', DIGIBLOCKS_PLUGIN_URL . 'assets/css/scenes.css', array(), DIGIBLOCKS_VERSION );
			$design = (array) ( self::saved()['live'] ?? array() );
			if ( ! empty( $design['colors'] ) ) {
				// These styles also load around the canvas, where the screens of WordPress keep their own look.
				wp_add_inline_style( 'digiblocks-scenes', self::css( $design, '.editor-styles-wrapper' ) );
			}
		}
	}

	/**
	 * CSS variables of a design, and the few rules that give them to the whole page.
	 *
	 * @param array<string, mixed> $design Design.
	 * @param string               $page   Selector of the page.
	 */
	private static function css( array $design, string $page = 'body' ): string {
		$css = '';
		foreach ( (array) $design['colors'] as $name => $color ) {
			$css .= '--dgs-' . sanitize_key( $name ) . ':' . sanitize_hex_color( $color ) . ';';
		}
		foreach ( (array) ( $design['fonts'] ?? array() ) as $name => $font ) {
			$css .= '--dgs-' . sanitize_key( $name ) . ':"' . preg_replace( '/[^A-Za-z0-9 ]/', '', (string) ( $font['family'] ?? '' ) ) . '";--dgs-' . sanitize_key( $name ) . '-weight:' . absint( $font['weight'] ?? 400 ) . ';';
			$css .= '--dgs-' . sanitize_key( $name ) . '-case:' . ( ! empty( $font['upper'] ) ? 'uppercase' : 'none' ) . ';--dgs-' . sanitize_key( $name ) . '-tracking:' . (float) ( $font['tracking'] ?? 0 ) . 'em;';
		}
		$css .= '--dgs-radius:' . absint( $design['radius'] ?? 0 ) . 'px;';
		// The titles of the theme follow the ink of the site, unless a block gives them a color.
		$titles = 'body' === $page ? 'body :is(h1,h2,h3,h4,h5,h6)' : $page . ' :is(.wp-block-post-title,.wp-block-heading):not(.has-text-color)';
		// A block that brings its own background keeps the text color the theme had chosen for it.
		$text  = wp_get_global_styles( array( 'color', 'text' ), array( 'transforms' => array( 'resolve-variables' ) ) );
		$cards = is_string( $text ) && preg_match( '/^[#\w(),.% -]+$/', $text ) ? $page . ' :is(.wp-block-group,.wp-block-columns,.wp-block-column,p).has-background:not(.has-text-color){color:' . $text . '}' : '';
		return ':root{' . $css . '}' . $page . '{background-color:var(--dgs-ground);color:var(--dgs-ink);font-family:var(--dgs-body),sans-serif}' . $page . ' :is(h1,h2,h3,h4):not(.digiblocks-heading-text){font-family:var(--dgs-display),sans-serif;font-weight:var(--dgs-display-weight);text-transform:var(--dgs-display-case)}' . $titles . '{color:inherit}' . $cards;
	}

	/**
	 * Saves the fonts of a design with the ones of the posts, so they load the way the owner chose.
	 *
	 * @param array<string, mixed> $design Design, empty to forget its fonts.
	 */
	public static function save_fonts( array $design ): void {
		$fonts   = DigiBlocks_Fonts::get_instance();
		$content = '';
		foreach ( (array) ( $design['fonts'] ?? array() ) as $font ) {
			$content .= '<!-- wp:digiblocks/text ' . wp_json_encode(
				array(
					'typography' => array(
						'fontFamily' => (string) $font['family'],
						'fontWeight' => (string) $font['weight'],
					),
				)
			) . ' /-->';
		}
		$fonts->process_post_fonts(
			self::FONTS_ID,
			new WP_Post(
				(object) array(
					'ID'           => self::FONTS_ID,
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_content' => $content,
				)
			)
		);
	}

	/**
	 * Adds the fonts of the design to the ones of the page.
	 *
	 * @param list<int> $ids Posts whose fonts load.
	 * @return list<int>
	 */
	public static function fonts( array $ids ): array {
		if ( ! empty( self::design()['fonts'] ) ) {
			$ids[] = self::FONTS_ID;
		}
		return $ids;
	}

	/**
	 * In the frame of the Agent screen, the header and the footer of the theme are the ones of the draft design.
	 *
	 * @param string|null          $html  HTML, null to render the block.
	 * @param array<string, mixed> $block Parsed block.
	 * @return string|null
	 */
	public static function draft_part( $html, $block ) {
		if ( 'core/template-part' !== ( $block['blockName'] ?? '' ) || ! self::is_draft_view() ) {
			return $html;
		}
		$area  = self::area( (array) $block['attrs'] );
		$draft = (string) ( self::saved()['draft'][ $area ] ?? '' );
		if ( '' === $draft ) {
			return $html;
		}
		return '<' . $area . ' class="wp-block-template-part">' . do_blocks( $draft ) . '</' . $area . '>';
	}

	/**
	 * Whether a template part is the header or the footer.
	 *
	 * @param array<string, mixed> $attrs Attributes of the block.
	 */
	public static function area( array $attrs ): string {
		$hint = ( $attrs['tagName'] ?? '' ) . ' ' . ( $attrs['area'] ?? '' ) . ' ' . ( $attrs['slug'] ?? '' );
		return str_contains( $hint, 'header' ) ? 'header' : ( str_contains( $hint, 'footer' ) ? 'footer' : '' );
	}

	/**
	 * Tells the header what stands behind it: a photograph under the whole bar or on one half, or the ground of the first scene.
	 *
	 * @param list<string> $classes Classes of the body.
	 * @return list<string>
	 */
	public static function body_class( array $classes ): array {
		if ( empty( self::design()['colors'] ) || ! is_singular() ) {
			return $classes;
		}
		$post   = get_post();
		$blocks = $post ? array_values( array_filter( parse_blocks( $post->post_content ), static fn( array $block ): bool => null !== $block['blockName'] ) ) : array();
		if ( ! empty( $blocks[0] ) && self::is_scene( $blocks[0] ) ) {
			$scene = (string) $blocks[0]['attrs']['customClasses'];
			if ( str_contains( $scene, 'dgs-cinema' ) || str_contains( $scene, 'dgs-triptych' ) ) {
				$classes[] = 'dgs-over-photo';
			} elseif ( str_contains( $scene, 'dgs-split' ) ) {
				$classes[] = str_contains( $scene, 'dgs-to-left' ) ? 'dgs-over-left' : 'dgs-over-right';
			}
			$tone = (string) ( $blocks[0]['attrs']['metadata']['digiblocksAgent']['section']['tone'] ?? '' );
			if ( in_array( $tone, array( 'tint', 'ink', 'accent' ), true ) ) {
				$classes[] = 'dgs-top-' . $tone;
			}
		}
		return $classes;
	}

	/**
	 * In the frame of the Agent screen, the site has the name of the draft design.
	 *
	 * @param mixed $name Name, false to read the option.
	 * @return mixed
	 */
	public static function draft_name( $name ) {
		if ( ! did_action( 'wp' ) || ! self::is_draft_view() ) {
			return $name;
		}
		$draft = (string) ( self::saved()['draft']['name'] ?? '' );
		return '' !== $draft ? $draft : $name;
	}

	/**
	 * A home page made of scenes keeps the template it was given, even when the theme has one for the front page.
	 *
	 * @param list<string> $templates Templates WordPress looks for.
	 * @return list<string>
	 */
	public static function front_template( array $templates ): array {
		$page = 'page' === get_option( 'show_on_front' ) ? get_post( (int) get_option( 'page_on_front' ) ) : null;
		if ( ! $page || ! self::has_scene( parse_blocks( $page->post_content ) ) ) {
			return $templates;
		}
		$slug = (string) get_page_template_slug( $page );
		return array_values( array_filter( array( '' !== $slug ? $slug . '.php' : '', 'page.php', 'singular.php', 'index.php' ) ) );
	}

	/**
	 * Gives the photographs of the scenes their size and their smaller copies, so a phone never downloads the large one.
	 *
	 * @param string               $html  HTML of the block.
	 * @param array<string, mixed> $block Parsed block.
	 */
	public static function image( string $html, array $block ): string {
		$id = (int) ( $block['attrs']['imageId'] ?? 0 );
		if ( ! $id || 0 !== strpos( (string) ( $block['attrs']['customClasses'] ?? '' ), 'dgs-photo' ) || ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
			return $html;
		}
		$source = wp_get_attachment_image_src( $id, 'full' );
		$tags   = new WP_HTML_Tag_Processor( $html );
		if ( ! $source || ! $tags->next_tag( 'img' ) || null !== $tags->get_attribute( 'srcset' ) ) {
			return $html;
		}
		$tags->set_attribute( 'width', (string) $source[1] );
		$tags->set_attribute( 'height', (string) $source[2] );
		$tags->set_attribute( 'decoding', 'async' );
		$srcset = wp_get_attachment_image_srcset( $id, 'full' );
		if ( $srcset ) {
			$tags->set_attribute( 'srcset', $srcset );
			// WordPress puts auto before it on the photographs that load late, so each one takes the copy of its real width.
			$tags->set_attribute( 'sizes', '100vw' );
		}
		return $tags->get_updated_html();
	}
}
