<?php
/**
 * Real preview of a page that does not exist yet: the site itself renders the
 * blocks inside its theme, with its header, footer, fonts and the CSS DigiBlocks
 * writes for those blocks, exactly as a visitor would see the page.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * The blocks wait 10 minutes in a transient of the user; the front end serves
 * them as a virtual page to that user only.
 */
final class Preview {

	private const QUERY = 'digiblocks_agent_preview';

	private const NONCE = 'digiblocks_agent_preview';

	/**
	 * ID of the virtual page, far above any real post so no meta or cache of a real post is read.
	 */
	private const ID = 2147483600;

	/**
	 * Cookie banners of common consent plugins, which would cover the page in the agent's frame.
	 */
	private const BANNERS = '#digiconsent-cookie-banner,#digiconsent-settings-modal,.cky-consent-container,.cky-overlay,.cky-btn-revisit-wrapper,#cookie-law-info-bar,#cookie-law-info-again,#cmplz-cookiebanner-container,#cmplz-manage-consent,#cookie-notice,#BorlabsCookieBox,#BorlabsCookieWidget,#moove_gdpr_cookie_info_bar,#iubenda-cs-banner,#CybotCookiebotDialog,#CybotCookiebotDialogBodyUnderlay';

	/**
	 * The page being previewed in this request.
	 *
	 * @var \WP_Post|null
	 */
	private static ?\WP_Post $post = null;

	/**
	 * Hooks.
	 */
	public static function register(): void {
		add_action( 'rest_api_init', array( self::class, 'route' ) );
		add_action( 'parse_request', array( self::class, 'start' ) );
	}

	/**
	 * POST digiblocks/v1/agent/preview: stores the blocks and returns the address that shows them.
	 */
	public static function route(): void {
		register_rest_route(
			'digiblocks/v1',
			'/agent/preview',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'store' ),
				'permission_callback' => static fn(): bool => current_user_can( 'edit_pages' ),
				'args'                => array(
					'content' => array(
						'type'     => 'string',
						'required' => true,
					),
					'title'   => array(
						'type'              => 'string',
						'default'           => '',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);
	}

	/**
	 * Stores the blocks of the current user.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function store( \WP_REST_Request $request ) {
		$content = (string) $request['content'];
		if ( strlen( $content ) > 500000 ) {
			return new \WP_Error( 'digiblocks_agent_preview_size', __( 'This page is too long to preview.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		// The same filter as a post saved by this user, so the preview never shows what the page could not hold.
		set_transient(
			self::QUERY . '_' . get_current_user_id(),
			array(
				'content' => wp_kses_post( $content ),
				'title'   => (string) $request['title'],
			),
			10 * MINUTE_IN_SECONDS
		);
		return new \WP_REST_Response(
			array(
				'url' => add_query_arg(
					array(
						self::QUERY => 1,
						'_wpnonce'  => wp_create_nonce( self::NONCE ),
						'v'         => substr( md5( $content ), 0, 8 ),
					),
					home_url( '/' )
				),
			)
		);
	}

	/**
	 * On the preview address, serves the stored blocks as a page of the site.
	 *
	 * @param \WP $wp Request.
	 */
	public static function start( \WP $wp ): void {
		// A draft shown in the agent's frame: the page alone, without the admin bar. Display only, so no nonce.
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		if ( ! empty( $_GET['digiblocks_frame'] ) && current_user_can( 'edit_pages' ) ) {
			add_filter( 'show_admin_bar', '__return_false' );
			add_action( 'wp_head', array( self::class, 'hide_banners' ), 100 );
		}
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Checked just below.
		if ( empty( $_GET[ self::QUERY ] ) || is_admin() ) {
			return;
		}
		$nonce = isset( $_GET['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ) : '';
		if ( ! current_user_can( 'edit_pages' ) || ! wp_verify_nonce( $nonce, self::NONCE ) ) {
			wp_die( esc_html__( 'This preview is only for the person who made it. Open it again from the DigiBlocks agent.', 'digiblocks' ), '', array( 'response' => 403 ) );
		}
		$stored = get_transient( self::QUERY . '_' . get_current_user_id() );
		if ( ! is_array( $stored ) ) {
			wp_die( esc_html__( 'This preview has expired. Open it again from the DigiBlocks agent.', 'digiblocks' ), '', array( 'response' => 410 ) );
		}
		self::$post = new \WP_Post(
			(object) array(
				'ID'                => self::ID,
				'post_type'         => 'page',
				'post_status'       => 'publish',
				'post_title'        => (string) $stored['title'],
				'post_name'         => 'digiblocks-preview',
				'post_content'      => (string) $stored['content'],
				'post_excerpt'      => '',
				'post_author'       => get_current_user_id(),
				'post_parent'       => 0,
				'post_date'         => current_time( 'mysql' ),
				'post_date_gmt'     => current_time( 'mysql', true ),
				'post_modified'     => current_time( 'mysql' ),
				'post_modified_gmt' => current_time( 'mysql', true ),
				'comment_status'    => 'closed',
				'ping_status'       => 'closed',
				'menu_order'        => 0,
				'filter'            => 'raw',
			)
		);
		wp_cache_set( self::ID, self::$post, 'posts' );
		$wp->query_vars = array();
		add_action( 'pre_get_posts', array( self::class, 'as_page' ) );
		add_filter( 'posts_pre_query', array( self::class, 'posts' ), 10, 2 );
		add_filter( 'get_post_metadata', array( self::class, 'template' ), 10, 3 );
		add_filter( 'redirect_canonical', '__return_false' );
		add_filter( 'show_admin_bar', '__return_false' );
		add_filter( 'wp_robots', 'wp_robots_no_robots' );
		add_action( 'wp_head', array( self::class, 'hide_banners' ), 100 );
		// DigiBlocks loads the CSS and JS files of a page on wp_enqueue_scripts: write them first, for this content.
		add_action( 'wp_enqueue_scripts', array( self::class, 'assets' ), 1 );
	}

	/**
	 * The main query becomes a single page.
	 *
	 * @param \WP_Query $query Query.
	 */
	public static function as_page( \WP_Query $query ): void {
		if ( ! $query->is_main_query() ) {
			return;
		}
		$query->is_home       = false;
		$query->is_front_page = false;
		$query->is_archive    = false;
		$query->is_404        = false;
		$query->is_page       = true;
		$query->is_singular   = true;
		$query->set( 'page_id', self::ID );
	}

	/**
	 * The main query returns the virtual page without asking the database.
	 *
	 * @param array<mixed>|null $posts Posts, null to query.
	 * @param \WP_Query         $query Query.
	 * @return array<mixed>|null
	 */
	public static function posts( $posts, \WP_Query $query ) {
		if ( ! $query->is_main_query() || null === self::$post ) {
			return $posts;
		}
		$query->found_posts   = 1;
		$query->max_num_pages = 1;
		return array( self::$post );
	}

	/**
	 * The virtual page uses the template the agent gives its drafts: the one without a title when the theme has it.
	 *
	 * @param mixed  $value    Value.
	 * @param int    $post_id  Post.
	 * @param string $meta_key Key.
	 * @return mixed
	 */
	public static function template( $value, $post_id, $meta_key ) {
		if ( self::ID !== (int) $post_id ) {
			return $value;
		}
		if ( '' === (string) $meta_key ) {
			return array();
		}
		return '_wp_page_template' === $meta_key ? array( Plugin::template_without_title() ) : array( '' );
	}

	/**
	 * Hides cookie banners in the agent's frame only; visitors still see them on the site.
	 */
	public static function hide_banners(): void {
		echo '<style id="digiblocks-agent-frame">' . esc_html( self::BANNERS ) . '{display:none!important}</style>' . "\n";
	}

	/**
	 * Writes the CSS and JS of the previewed blocks, as saving a page would.
	 */
	public static function assets(): void {
		if ( null !== self::$post && class_exists( '\DigiBlocks' ) ) {
			\DigiBlocks::get_instance()->generate_block_assets( self::ID, self::$post, true );
		}
	}
}
