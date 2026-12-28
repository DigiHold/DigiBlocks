<?php
/**
 * Puts the site the agent built online, and takes it back.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * The agent only ever makes drafts. This is the one step that changes what visitors see: it needs an
 * administrator, and it keeps everything it replaces so one click brings it back.
 */
final class Site {

	private const NS = 'digiblocks/v1';

	private const PARTS = array( 'header', 'footer' );

	/**
	 * Routes of the design, of the publication and of its undo.
	 */
	public static function routes(): void {
		$can_manage = static fn(): bool => current_user_can( 'manage_options' ) && current_user_can( 'edit_theme_options' );
		$text       = array(
			'type'    => 'string',
			'default' => '',
		);
		register_rest_route(
			self::NS,
			'/agent/design',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'design' ),
				'permission_callback' => static fn(): bool => current_user_can( 'edit_pages' ),
				'args'                => array(
					'name'    => $text,
					'tagline' => $text,
					'colors'  => array(
						'type'     => 'object',
						'required' => true,
					),
					'fonts'   => array(
						'type'     => 'object',
						'required' => true,
					),
					'radius'  => array(
						'type'    => 'integer',
						'default' => 0,
					),
					'header'  => $text,
					'footer'  => $text,
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/publish',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'publish' ),
				'permission_callback' => $can_manage,
				'args'                => array(
					'pages' => array(
						'type'     => 'array',
						'required' => true,
						'maxItems' => 20,
						'items'    => array(
							'type'       => 'object',
							'properties' => array(
								'id'   => array( 'type' => 'integer' ),
								'path' => array( 'type' => 'string' ),
								'home' => array( 'type' => 'boolean' ),
							),
						),
					),
					'home'  => array(
						'type'    => 'boolean',
						'default' => false,
					),
					'theme' => array(
						'type'    => 'boolean',
						'default' => false,
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/unpublish',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'unpublish' ),
				'permission_callback' => $can_manage,
			)
		);
	}

	/**
	 * What the Agent screen shows about the site: whether its header and footer can change, and what is online.
	 *
	 * @return array{block:bool, fresh:bool, live:bool, undo:bool, address:string}
	 */
	public static function state(): array {
		$saved = \DigiBlocks_Scenes::saved();
		return array(
			'block'   => wp_is_block_theme(),
			// A site without a home page of its own is a new site: the agent can offer to set it all up.
			'fresh'   => 'page' !== get_option( 'show_on_front' ) || ! empty( $saved['backup'] ),
			'live'    => ! empty( $saved['live'] ),
			'undo'    => ! empty( $saved['backup'] ),
			'address' => home_url( '/' ),
		);
	}

	/**
	 * Keeps the design as a draft, seen only in the frame of the Agent screen.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public static function design( \WP_REST_Request $request ): \WP_REST_Response {
		$colors = array();
		foreach ( (array) $request['colors'] as $name => $color ) {
			$color = sanitize_hex_color( (string) $color );
			if ( $color ) {
				$colors[ sanitize_key( $name ) ] = $color;
			}
		}
		$fonts = array();
		foreach ( array( 'display', 'body' ) as $use ) {
			$font = (array) ( $request['fonts'][ $use ] ?? array() );
			if ( isset( Direction::fonts()[ $font['family'] ?? '' ] ) ) {
				$fonts[ $use ] = array(
					'family'   => (string) $font['family'],
					'weight'   => absint( $font['weight'] ?? 400 ),
					'upper'    => ! empty( $font['upper'] ),
					'tracking' => max( -0.1, min( 0.3, (float) ( $font['tracking'] ?? 0 ) ) ),
				);
			}
		}
		$saved          = \DigiBlocks_Scenes::saved();
		$saved['draft'] = array(
			'name'    => mb_substr( sanitize_text_field( (string) $request['name'] ), 0, 80 ),
			'tagline' => mb_substr( sanitize_text_field( (string) $request['tagline'] ), 0, 160 ),
			'colors'  => $colors,
			'fonts'   => $fonts,
			'radius'  => min( 60, absint( $request['radius'] ) ),
			'header'  => self::markup( (string) $request['header'] ),
			'footer'  => self::markup( (string) $request['footer'] ),
		);
		update_option( \DigiBlocks_Scenes::OPTION, $saved, true );
		\DigiBlocks_Scenes::save_fonts( $saved['draft'] );
		return new \WP_REST_Response( self::state() );
	}

	/**
	 * Block markup of a header or a footer, as this person could save it in a post.
	 *
	 * @param string $markup Blocks.
	 */
	private static function markup( string $markup ): string {
		return strlen( $markup ) > 40000 ? '' : wp_unslash( wp_filter_post_kses( wp_slash( $markup ) ) );
	}

	/**
	 * Publishes the pages, and when the owner wants it, their home page, header, footer, colors and name.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function publish( \WP_REST_Request $request ) {
		$pages = array();
		foreach ( (array) $request['pages'] as $page ) {
			$post = get_post( (int) ( $page['id'] ?? 0 ) );
			if ( ! $post || 'page' !== $post->post_type || ! current_user_can( 'publish_post', $post->ID ) ) {
				return new \WP_Error( 'digiblocks_agent_publish', __( 'One of these pages no longer exists, so nothing was published. Reload the screen and try again.', 'digiblocks' ), array( 'status' => 409 ) );
			}
			$pages[] = array(
				'post' => $post,
				'path' => (string) ( $page['path'] ?? '' ),
				'home' => ! empty( $page['home'] ),
			);
		}
		$saved = \DigiBlocks_Scenes::saved();
		// A site published twice comes back to what it was before the first time.
		$backup = (array) ( $saved['backup'] ?? array() ) + array(
			'pages' => array(),
			'slugs' => array(),
			'paths' => array(),
			'front' => array( (string) get_option( 'show_on_front' ), (int) get_option( 'page_on_front' ) ),
			'name'  => array( (string) get_option( 'blogname' ), (string) get_option( 'blogdescription' ) ),
			'parts' => array(),
			'live'  => (array) ( $saved['live'] ?? array() ),
		);
		foreach ( $pages as $page ) {
			$backup['pages'] += array( $page['post']->ID => $page['post']->post_status );
			$backup['slugs'] += array( $page['post']->ID => $page['post']->post_name );
			wp_update_post(
				array(
					'ID'          => $page['post']->ID,
					'post_status' => 'publish',
				)
			);
			if ( $page['home'] && $request['home'] ) {
				update_option( 'show_on_front', 'page' );
				update_option( 'page_on_front', $page['post']->ID );
			}
		}

		// The links were written before WordPress gave each page its address.
		$paths = array();
		foreach ( $pages as $page ) {
			$real = wp_make_link_relative( (string) get_permalink( $page['post']->ID ) );
			if ( '' !== $page['path'] && $real !== $page['path'] ) {
				$paths[ $page['path'] ] = $real;
			}
		}
		foreach ( $pages as $page ) {
			$content = self::relink( $page['post']->post_content, $paths );
			if ( $content !== $page['post']->post_content ) {
				wp_update_post(
					wp_slash(
						array(
							'ID'           => $page['post']->ID,
							'post_content' => $content,
						)
					)
				);
			}
		}

		$backup['paths'] = $paths + $backup['paths'];

		$draft = (array) ( $saved['draft'] ?? array() );
		if ( $request['theme'] && array() !== $draft ) {
			foreach ( self::PARTS as $area ) {
				$draft[ $area ] = self::relink( (string) $draft[ $area ], $paths );
				if ( wp_is_block_theme() && '' !== $draft[ $area ] ) {
					$backup['parts'] += self::save_parts( $area, $draft[ $area ] );
				}
			}
			if ( '' !== $draft['name'] ) {
				update_option( 'blogname', $draft['name'] );
				update_option( 'blogdescription', $draft['tagline'] );
			}
			$saved['draft'] = $draft;
			$saved['live']  = $draft;
		}
		$saved['backup'] = $backup;
		update_option( \DigiBlocks_Scenes::OPTION, $saved, true );
		return new \WP_REST_Response(
			self::state() + array(
				'pages' => array_map(
					static fn( array $page ): array => array(
						'id'   => $page['post']->ID,
						'link' => (string) get_permalink( $page['post']->ID ),
						'path' => wp_make_link_relative( (string) get_permalink( $page['post']->ID ) ),
					),
					$pages
				),
			)
		);
	}

	/**
	 * Brings back the site as it was before the agent published it. The pages stay, as drafts.
	 *
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function unpublish() {
		$saved  = \DigiBlocks_Scenes::saved();
		$backup = (array) ( $saved['backup'] ?? array() );
		if ( array() === $backup ) {
			return new \WP_Error( 'digiblocks_agent_undo', __( 'There is nothing to undo.', 'digiblocks' ), array( 'status' => 409 ) );
		}
		update_option( 'show_on_front', $backup['front'][0] );
		update_option( 'page_on_front', $backup['front'][1] );
		// The drafts take back the addresses the agent planned, and leave theirs to the next site.
		$planned = array_flip( (array) ( $backup['paths'] ?? array() ) );
		foreach ( $backup['pages'] as $id => $status ) {
			$post = get_post( (int) $id );
			if ( $post && 'publish' !== $status ) {
				wp_update_post(
					wp_slash(
						array(
							'ID'           => $post->ID,
							'post_status'  => $status,
							'post_name'    => $backup['slugs'][ $id ] ?? $post->post_name,
							'post_content' => self::relink( $post->post_content, $planned ),
						)
					)
				);
			}
		}
		foreach ( self::PARTS as $area ) {
			if ( isset( $saved['draft'][ $area ] ) ) {
				$saved['draft'][ $area ] = self::relink( (string) $saved['draft'][ $area ], $planned );
			}
		}
		foreach ( $backup['parts'] as $id => $content ) {
			if ( null === $content ) {
				wp_delete_post( (int) $id, true );
			} elseif ( get_post( (int) $id ) ) {
				wp_update_post(
					wp_slash(
						array(
							'ID'           => (int) $id,
							'post_content' => $content,
						)
					)
				);
			}
		}
		update_option( 'blogname', $backup['name'][0] );
		update_option( 'blogdescription', $backup['name'][1] );
		$saved['live'] = $backup['live'];
		unset( $saved['backup'] );
		update_option( \DigiBlocks_Scenes::OPTION, $saved, true );
		return new \WP_REST_Response( self::state() );
	}

	/**
	 * Replaces the addresses the agent planned by the real ones, in blocks and in their HTML.
	 *
	 * @param string                $content Blocks.
	 * @param array<string, string> $paths   Real path of each planned path.
	 */
	private static function relink( string $content, array $paths ): string {
		if ( array() === $paths ) {
			return $content;
		}
		$known = implode( '|', array_map( static fn( string $path ): string => preg_quote( $path, '~' ), array_keys( $paths ) ) );
		return (string) preg_replace_callback(
			'~"(' . $known . ')(?=["#?])~',
			static fn( array $found ): string => '"' . $paths[ $found[1] ],
			$content
		);
	}

	/**
	 * Writes the header or the footer in the template parts the templates of the theme show, where the
	 * Site Editor can change it afterwards.
	 *
	 * @param string $area    header or footer.
	 * @param string $content Blocks.
	 * @return array<int, string|null> What each saved part held before, null when it did not exist.
	 */
	private static function save_parts( string $area, string $content ): array {
		$slugs = array();
		foreach ( get_block_templates( array(), 'wp_template' ) as $template ) {
			$slugs = array_merge( $slugs, self::used( parse_blocks( (string) $template->content ), $area ) );
		}
		$before = array();
		foreach ( array_unique( $slugs ) as $slug ) {
			$part = get_block_template( get_stylesheet() . '//' . $slug, 'wp_template_part' );
			if ( $part && $part->wp_id ) {
				$before[ $part->wp_id ] = (string) get_post_field( 'post_content', $part->wp_id, 'raw' );
				wp_update_post(
					wp_slash(
						array(
							'ID'           => $part->wp_id,
							'post_content' => $content,
						)
					)
				);
				continue;
			}
			$id = wp_insert_post(
				wp_slash(
					array(
						'post_type'    => 'wp_template_part',
						'post_status'  => 'publish',
						'post_name'    => $slug,
						'post_title'   => $part ? $part->title : ucfirst( $area ),
						'post_content' => $content,
						'tax_input'    => array(
							'wp_theme'              => array( get_stylesheet() ),
							'wp_template_part_area' => array( $area ),
						),
					)
				)
			);
			if ( $id ) {
				$before[ $id ] = null;
			}
		}
		return $before;
	}

	/**
	 * Slugs of the template parts of an area that a list of blocks shows.
	 *
	 * @param array<mixed> $blocks Parsed blocks.
	 * @param string       $area   header or footer.
	 * @return list<string>
	 */
	private static function used( array $blocks, string $area ): array {
		$slugs = array();
		foreach ( $blocks as $block ) {
			if ( 'core/template-part' === $block['blockName'] && ! empty( $block['attrs']['slug'] ) && $area === \DigiBlocks_Scenes::area( $block['attrs'] ) ) {
				$slugs[] = (string) $block['attrs']['slug'];
			}
			$slugs = array_merge( $slugs, self::used( $block['innerBlocks'], $area ) );
		}
		return $slugs;
	}
}
