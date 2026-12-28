<?php
/**
 * What an AI app can do on the site over MCP: read how pages are built,
 * read the pages, write a page and change it section by section.
 *
 * AI apps write sections in the format of catalog.json, the same one the
 * built-in agent uses. Pages are always drafts, and a published page is
 * never changed.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Mcp;

use DigiBlocks\Agent\Direction;
use DigiBlocks\Agent\Pending;
use DigiBlocks\Agent\Prompts;

defined( 'ABSPATH' ) || exit;

/**
 * Tools, each with its input schema and callback.
 */
final class Tools {

	/**
	 * Every tool.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	public static function all(): array {
		$page_id = array(
			'type'        => 'integer',
			'description' => 'ID of the page, from list_pages.',
		);
		$index   = array(
			'type'        => 'integer',
			'minimum'     => 0,
			'description' => 'Position of the section in the page, from read_page, starting at 0.',
		);
		$section = array(
			'type'        => 'object',
			'description' => 'One section in the format given by get_site_guide.',
		);
		$html    = array(
			'type'        => 'string',
			'description' => 'Set only by the local DigiBlocks MCP server: the section already built as blocks. Leave it out.',
		);
		$object  = static fn( array $properties, array $required ): array => array(
			'type'                 => 'object',
			'properties'           => $properties ? $properties : new \stdClass(),
			'required'             => $required,
			'additionalProperties' => false,
		);
		return array(
			'get_site_guide'   => array(
				'title'       => 'Get the site guide',
				'description' => 'Call this first. Returns the site, its language and pages, the steps to build a site, the rules every page follows, the exact format of a section, and the art direction already saved.',
				'input'       => $object( array(), array() ),
				'readonly'    => true,
				'callback'    => array( self::class, 'guide' ),
			),
			'get_design_guide' => array(
				'title'       => 'Get the art direction guide',
				'description' => 'Call this before you build a site. Returns how to turn the request of the owner into an art direction (idea, signature, colors, typefaces, photographs, plan of every page) and the format save_art_direction takes.',
				'input'       => $object( array(), array() ),
				'readonly'    => true,
				'callback'    => array( self::class, 'design_guide' ),
			),
			'save_art_direction' => array(
				'title'       => 'Save the art direction',
				'description' => 'Saves the art direction of the site you are about to build, in the format of get_design_guide. The header, the footer, the colors, the typefaces and the photographs of the pages all come from it. It replaces the one saved before, and changes nothing visitors see.',
				'input'       => $object(
					array(
						'direction' => array(
							'type'        => 'object',
							'description' => 'The art direction, in the format given by get_design_guide.',
						),
					),
					array( 'direction' )
				),
				'readonly'    => false,
				'callback'    => array( self::class, 'save_direction' ),
			),
			'list_pages'       => array(
				'title'       => 'List pages',
				'description' => 'Lists the pages of the site with their status, edit link and number of sections.',
				'input'       => $object( array(), array() ),
				'readonly'    => true,
				'callback'    => array( self::class, 'list_pages' ),
			),
			'read_page'        => array(
				'title'       => 'Read a page',
				'description' => 'Returns the sections of a page with their data. Blocks the agent did not build are listed by name only.',
				'input'       => $object( array( 'page_id' => $page_id ), array( 'page_id' ) ),
				'readonly'    => true,
				'callback'    => array( self::class, 'read_page' ),
			),
			'create_page'      => array(
				'title'       => 'Create a page',
				'description' => 'Creates a draft page from a list of sections. The owner reviews it and publishes it.',
				'input'       => $object(
					array(
						'title'    => array( 'type' => 'string' ),
						'sections' => array(
							'type'  => 'array',
							'items' => $section,
						),
						'html'     => array(
							'type'        => 'array',
							'items'       => $html,
							'description' => 'Set only by the local DigiBlocks MCP server: each section already built as blocks, in the same order. Leave it out.',
						),
					),
					array( 'title', 'sections' )
				),
				'readonly'    => false,
				'callback'    => array( self::class, 'create_page' ),
			),
			'update_section'   => array(
				'title'       => 'Change a section',
				'description' => 'Replaces one section of a draft page with a new version of it.',
				'input'       => $object(
					array(
						'page_id' => $page_id,
						'index'   => $index,
						'section' => $section,
						'html'    => $html,
					),
					array( 'page_id', 'index', 'section' )
				),
				'readonly'    => false,
				'callback'    => array( self::class, 'update_section' ),
			),
			'add_section'      => array(
				'title'       => 'Add a section',
				'description' => 'Adds a section to a draft page, at the given position or at the end.',
				'input'       => $object(
					array(
						'page_id' => $page_id,
						'index'   => $index,
						'section' => $section,
						'html'    => $html,
					),
					array( 'page_id', 'section' )
				),
				'readonly'    => false,
				'callback'    => array( self::class, 'add_section' ),
			),
			'remove_section'   => array(
				'title'       => 'Remove a section',
				'description' => 'Removes one section from a draft page.',
				'input'       => $object(
					array(
						'page_id' => $page_id,
						'index'   => $index,
					),
					array( 'page_id', 'index' )
				),
				'readonly'    => false,
				'callback'    => array( self::class, 'remove_section' ),
			),
			'undo_last_change' => array(
				'title'       => 'Undo the last change',
				'description' => 'Puts a draft page back as it was before the last change.',
				'input'       => $object( array( 'page_id' => $page_id ), array( 'page_id' ) ),
				'readonly'    => false,
				'callback'    => array( self::class, 'undo' ),
			),
		);
	}

	/**
	 * Runs a tool and wraps its answer for MCP.
	 *
	 * @param string               $name Tool.
	 * @param array<string, mixed> $args Arguments.
	 * @return array<string, mixed>
	 */
	public static function call( string $name, array $args ): array {
		$tool = self::all()[ $name ] ?? null;
		if ( null === $tool || ! current_user_can( 'edit_pages' ) ) {
			return self::error( 'Unknown tool, or this WordPress user cannot edit pages.' );
		}
		try {
			$data = call_user_func( $tool['callback'], $args );
		} catch ( \Throwable $e ) {
			return self::error( wp_strip_all_tags( $e->getMessage() ) );
		}
		return array(
			'content'           => array(
				array(
					'type' => 'text',
					'text' => (string) wp_json_encode( $data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ),
				),
			),
			'structuredContent' => $data,
			'isError'           => false,
		);
	}

	/**
	 * The guide: site, pages, rules and section format.
	 *
	 * @return array<string, mixed>
	 */
	public static function guide(): array {
		$schema = Prompts::scenes_schema( 'section' );
		return array(
			'site'           => array(
				'name'     => wp_specialchars_decode( (string) get_bloginfo( 'name' ), ENT_QUOTES ),
				'tagline'  => wp_specialchars_decode( (string) get_bloginfo( 'description' ), ENT_QUOTES ),
				'language' => get_locale(),
				'home'     => home_url( '/' ),
			),
			'steps'          => array(
				'To build a site, call get_design_guide, decide the whole art direction from what the owner said, and send it with save_art_direction. The answer gives the path of each page, for the links.',
				'Then call create_page once per page of the plan, with exactly its title and its scenes in their order. Write the complete text of every scene, and describe every photograph in full in shot: the site has it taken by the image AI of the owner.',
				'Then tell the owner to open DigiBlocks > Agent and click Build the site: DigiBlocks takes the photographs, makes the blocks, the header and the footer, has each page judged once and corrects it, then offers to publish. Give them the list of what is missing.',
				'To change a draft, call read_page, then update_section, add_section or remove_section.',
				'Never invent facts and never write placeholders: write around what the owner did not give.',
			),
			'art_direction'  => Direction::lines(),
			'rules'          => Prompts::scenes_system(),
			'section_format' => $schema['properties']['section'],
			'pages'          => self::list_pages()['pages'],
		);
	}

	/**
	 * How an art direction is made, and its format.
	 *
	 * @return array<string, mixed>
	 */
	public static function design_guide(): array {
		return array(
			'rules'  => Prompts::direction_system() . "\n" . implode( "\n", Direction::table() ),
			'format' => Prompts::direction_schema(),
		);
	}

	/**
	 * Keeps the art direction an app decided, checked like the one of the built-in agent.
	 *
	 * @param array<string, mixed> $args direction.
	 * @return array<string, mixed>
	 * @throws \InvalidArgumentException When it misses its pages or its colors.
	 */
	public static function save_direction( array $args ): array {
		$direction = Direction::clean( (array) ( $args['direction'] ?? array() ) );
		if ( array() === $direction ) {
			throw new \InvalidArgumentException( 'The art direction needs its look with at least three colors as hex, and its pages with their scenes. Call get_design_guide for the format.' );
		}
		Direction::save( $direction );
		return array(
			'saved' => true,
			'pages' => array_map(
				static fn( array $page ): array => array(
					'title'  => $page['title'],
					'path'   => $page['home'] ? '/' : '/' . sanitize_title( $page['title'] ) . '/',
					'scenes' => $page['scenes'],
				),
				$direction['pages']
			),
			'next'  => 'Call create_page for each of these pages, with the same title and the scenes in this order.',
		);
	}

	/**
	 * Pages of the site.
	 *
	 * @return array{pages: list<array<string, mixed>>}
	 */
	public static function list_pages(): array {
		$pages = array();
		$posts = get_posts(
			array(
				'post_type'   => 'page',
				'post_status' => array( 'publish', 'draft', 'pending', 'private', 'future' ),
				'numberposts' => 100,
				'orderby'     => 'menu_order title',
				'order'       => 'ASC',
			)
		);
		foreach ( $posts as $post ) {
			$sections = self::sections( $post->post_content );
			$pages[]  = array(
				'id'               => $post->ID,
				'title'            => get_the_title( $post ),
				'status'           => $post->post_status,
				'path'             => wp_make_link_relative( (string) get_permalink( $post ) ),
				'edit_url'         => get_edit_post_link( $post->ID, 'raw' ),
				'sections'         => count( $sections ),
				'waiting_to_build' => count( array_filter( $sections, static fn( array $s ): bool => ! empty( $s['waiting'] ) ) ),
			);
		}
		return array( 'pages' => $pages );
	}

	/**
	 * A page as sections.
	 *
	 * @param array<string, mixed> $args page_id.
	 * @return array<string, mixed>
	 */
	public static function read_page( array $args ): array {
		$post = self::page( $args, false );
		return array(
			'id'       => $post->ID,
			'title'    => get_the_title( $post ),
			'status'   => $post->post_status,
			'sections' => self::sections( $post->post_content ),
		);
	}

	/**
	 * Creates a draft page.
	 *
	 * @param array<string, mixed> $args title, sections.
	 * @return array<string, mixed>
	 * @throws \InvalidArgumentException When the request does not fit the page.
	 * @throws \RuntimeException When WordPress cannot save the page.
	 */
	public static function create_page( array $args ): array {
		$title    = sanitize_text_field( (string) ( $args['title'] ?? '' ) );
		$sections = array_map( array( self::class, 'check' ), array_slice( (array) ( $args['sections'] ?? array() ), 0, 12 ) );
		if ( '' === $title || array() === $sections ) {
			throw new \InvalidArgumentException( 'A page needs a title and at least one section.' );
		}
		$id = wp_insert_post(
			wp_slash(
				array(
					'post_type'    => 'page',
					'post_status'  => 'draft',
					'post_title'   => $title,
					'post_content' => implode(
						"\n\n",
						array_map(
							static fn( array $section, $index ): string => self::built( $args['html'][ $index ] ?? '', $section ) ?? Pending::markup( $section ),
							$sections,
							array_keys( $sections )
						)
					),
				)
			),
			true
		);
		if ( is_wp_error( $id ) ) {
			throw new \RuntimeException( esc_html( $id->get_error_message() ) );
		}
		return array(
			'id'       => $id,
			'status'   => 'draft',
			'edit_url' => get_edit_post_link( $id, 'raw' ),
			'next'     => 'When every page is written, tell the owner to open DigiBlocks > Agent and click Build the site.',
		);
	}

	/**
	 * Replaces one section.
	 *
	 * @param array<string, mixed> $args page_id, index, section.
	 * @return array<string, mixed>
	 */
	public static function update_section( array $args ): array {
		return self::change(
			$args,
			static function ( array $blocks, int $i ) use ( $args ): array {
				$next = self::check( $args['section'] ?? null );
				$old  = $blocks[ $i ]['attrs']['metadata']['digiblocksAgent']['section'] ?? $blocks[ $i ]['attrs']['section'] ?? array();
				// Keep the photo already in the media library when the section asks for the same one.
				if ( ! empty( $old['media'] ) && ( $old['image']['query'] ?? '' ) === ( $next['image']['query'] ?? '' ) ) {
					$next['media'] = $old['media'];
				}
				$built        = self::built( (string) ( $args['html'] ?? '' ), $next );
				$blocks[ $i ] = null !== $built ? parse_blocks( $built )[0] : self::block( $next );
				return $blocks;
			}
		);
	}

	/**
	 * Adds a section.
	 *
	 * @param array<string, mixed> $args page_id, index, section.
	 * @return array<string, mixed>
	 */
	public static function add_section( array $args ): array {
		$args['index'] = $args['index'] ?? PHP_INT_MAX;
		return self::change(
			$args,
			static function ( array $blocks, int $i ) use ( $args ): array {
				$section = self::check( $args['section'] ?? null );
				$built   = self::built( (string) ( $args['html'] ?? '' ), $section );
				array_splice( $blocks, min( $i, count( $blocks ) ), 0, array( null !== $built ? parse_blocks( $built )[0] : self::block( $section ) ) );
				return $blocks;
			},
			true
		);
	}

	/**
	 * Removes a section.
	 *
	 * @param array<string, mixed> $args page_id, index.
	 * @return array<string, mixed>
	 */
	public static function remove_section( array $args ): array {
		return self::change(
			$args,
			static function ( array $blocks, int $i ): array {
				array_splice( $blocks, $i, 1 );
				return $blocks;
			}
		);
	}

	/**
	 * Restores the revision before the current content.
	 *
	 * @param array<string, mixed> $args page_id.
	 * @return array<string, mixed>
	 * @throws \RuntimeException When WordPress cannot save the page.
	 */
	public static function undo( array $args ): array {
		$post      = self::page( $args, true );
		$revisions = array_values( wp_get_post_revisions( $post->ID, array( 'order' => 'DESC' ) ) );
		foreach ( $revisions as $revision ) {
			if ( $revision->post_content !== $post->post_content ) {
				wp_restore_post_revision( $revision->ID );
				return self::read_page( $args );
			}
		}
		throw new \RuntimeException( 'There is no earlier version of this page.' );
	}

	/**
	 * Applies a change to the top level blocks of a draft page.
	 *
	 * @param array<string, mixed> $args   page_id, index.
	 * @param callable             $change Receives the blocks and the index, returns the new blocks.
	 * @param bool                 $adding Whether the index may equal the number of sections.
	 * @return array<string, mixed>
	 * @throws \InvalidArgumentException When the request does not fit the page.
	 * @throws \RuntimeException When WordPress cannot save the page.
	 */
	private static function change( array $args, callable $change, bool $adding = false ): array {
		$post   = self::page( $args, true );
		$blocks = array_values( array_filter( parse_blocks( $post->post_content ), static fn( array $b ): bool => null !== $b['blockName'] ) );
		$index  = (int) ( $args['index'] ?? -1 );
		if ( $index < 0 || ( ! $adding && $index >= count( $blocks ) ) ) {
			throw new \InvalidArgumentException( 'There is no section at this position. Call read_page to see the positions.' );
		}
		$blocks = $change( $blocks, $index );
		// A revision of the page as it is now, so undo_last_change can bring it back.
		wp_save_post_revision( $post->ID );
		$result = wp_update_post(
			wp_slash(
				array(
					'ID'           => $post->ID,
					'post_content' => implode( "\n\n", array_map( 'serialize_block', $blocks ) ),
				)
			),
			true
		);
		if ( is_wp_error( $result ) ) {
			throw new \RuntimeException( esc_html( $result->get_error_message() ) );
		}
		return self::read_page( $args );
	}

	/**
	 * A section already built by the local MCP server, or null.
	 *
	 * Accepted only when it is exactly one DigiBlocks container that carries
	 * its section data, the shape the agent's recipes produce. A scene waits
	 * for the browser, which has its photographs taken.
	 *
	 * @param mixed                $html    Block markup.
	 * @param array<string, mixed> $section The section it was built from.
	 */
	private static function built( $html, array $section ): ?string {
		if ( Prompts::is_scene( (string) $section['type'] ) || ! is_string( $html ) || '' === trim( $html ) || strlen( $html ) > 300000 ) {
			return null;
		}
		$blocks = array_values( array_filter( parse_blocks( $html ), static fn( array $b ): bool => null !== $b['blockName'] ) );
		if ( 1 !== count( $blocks ) || 'digiblocks/container' !== $blocks[0]['blockName'] || ! is_array( $blocks[0]['attrs']['metadata']['digiblocksAgent']['section'] ?? null ) ) {
			return null;
		}
		return trim( $html );
	}

	/**
	 * Parsed block of a section waiting to be built.
	 *
	 * @param array<string, mixed> $section Section.
	 * @return array<string, mixed>
	 */
	private static function block( array $section ): array {
		return parse_blocks( Pending::markup( $section ) )[0];
	}

	/**
	 * A page the user may read, or change when $write is true.
	 *
	 * @param array<string, mixed> $args  page_id.
	 * @param bool                 $write Whether the page will be changed.
	 * @throws \InvalidArgumentException When the request does not fit the page.
	 */
	private static function page( array $args, bool $write ): \WP_Post {
		$post = get_post( (int) ( $args['page_id'] ?? 0 ) );
		if ( ! $post instanceof \WP_Post || ! in_array( $post->post_type, array( 'page', 'post' ), true ) || ! current_user_can( 'edit_post', $post->ID ) ) {
			throw new \InvalidArgumentException( 'No page with this ID that this user can edit.' );
		}
		if ( $write && in_array( $post->post_status, array( 'publish', 'future', 'private' ), true ) ) {
			throw new \InvalidArgumentException( 'This page is published. The agent never changes a published page: ask the owner to switch it back to draft, or create a new page.' );
		}
		return $post;
	}

	/**
	 * Light check of a section: a known type and a reasonable size. The browser cleans every field before building.
	 *
	 * @param mixed $section Section.
	 * @return array<string, mixed>
	 * @throws \InvalidArgumentException When the request does not fit the page.
	 */
	private static function check( $section ): array {
		$types = array_keys( (array) Prompts::catalog()['sections'] );
		if ( ! is_array( $section ) || ! in_array( $section['type'] ?? '', $types, true ) ) {
			throw new \InvalidArgumentException( 'Each section needs a type among: ' . esc_html( implode( ', ', $types ) ) . '.' );
		}
		if ( strlen( (string) wp_json_encode( $section ) ) > 20000 ) {
			throw new \InvalidArgumentException( 'A section is too long.' );
		}
		$allowed = array_keys( (array) Prompts::schema( 'section' )['properties']['section']['properties'] + (array) Prompts::scenes_schema( 'section' )['properties']['section']['properties'] );
		return array_intersect_key( $section, array_flip( $allowed ) );
	}

	/**
	 * Sections of a content, with their data.
	 *
	 * @param string $content Post content.
	 * @return list<array<string, mixed>>
	 */
	private static function sections( string $content ): array {
		$sections = array();
		foreach ( array_values( array_filter( parse_blocks( $content ), static fn( array $b ): bool => null !== $b['blockName'] ) ) as $i => $block ) {
			$data       = Pending::BLOCK === $block['blockName'] ? ( $block['attrs']['section'] ?? array() ) : ( $block['attrs']['metadata']['digiblocksAgent']['section'] ?? null );
			$sections[] = is_array( $data )
				? array(
					'index'   => $i,
					'type'    => (string) ( $data['type'] ?? '' ),
					'waiting' => Pending::BLOCK === $block['blockName'],
					'data'    => array_diff_key( $data, array( 'media' => true ) ),
				)
				: array(
					'index' => $i,
					'type'  => 'other',
					'block' => $block['blockName'],
				);
		}
		return $sections;
	}

	/**
	 * Tool error.
	 *
	 * @param string $message Message.
	 * @return array<string, mixed>
	 */
	private static function error( string $message ): array {
		return array(
			'content' => array(
				array(
					'type' => 'text',
					'text' => $message,
				),
			),
			'isError' => true,
		);
	}
}
