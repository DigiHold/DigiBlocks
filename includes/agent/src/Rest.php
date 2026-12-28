<?php
/**
 * REST routes of the agent: its state, the choice of AI, and the two AI calls.
 *
 * The server only asks the AI and returns its answer. The browser checks the
 * answer against the catalog and builds the blocks with their real save code.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

use DigiBlocks\Agent\Ai\AiException;
use DigiBlocks\Agent\Ai\Client;

defined( 'ABSPATH' ) || exit;

/**
 * Routes under digiblocks/v1/agent.
 */
final class Rest {

	private const NS = 'digiblocks/v1';

	public const BRIEF = 'digiblocks_agent_brief';

	/** Characters kept of what the owner writes: a detailed request of several pages fits. */
	private const ABOUT = 12000;

	/**
	 * Registers the routes.
	 */
	public static function routes(): void {
		$can_build  = static fn(): bool => current_user_can( 'edit_pages' );
		$can_manage = static fn(): bool => current_user_can( 'manage_options' );
		$text       = array(
			'type'              => 'string',
			'default'           => '',
			'sanitize_callback' => 'sanitize_textarea_field',
		);

		register_rest_route(
			self::NS,
			'/agent/status',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'status' ),
				'permission_callback' => $can_build,
			)
		);
		register_rest_route(
			self::NS,
			'/agent/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'settings' ),
				'permission_callback' => $can_manage,
				'args'                => array_fill_keys(
					Models::ROLES,
					array(
						'type'              => 'string',
						'default'           => '',
						'sanitize_callback' => 'sanitize_text_field',
					)
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/runtime',
			array(
				'methods'             => 'GET',
				'callback'            => array( Runtime::class, 'describe' ),
				'permission_callback' => $can_build,
			)
		);
		register_rest_route(
			self::NS,
			'/agent/mcp',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'mcp' ),
				'permission_callback' => $can_manage,
				'args'                => array(
					'action' => array(
						'type'     => 'string',
						'required' => true,
						'enum'     => array( 'on', 'off', 'password' ),
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/brief',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'brief' ),
				'permission_callback' => $can_build,
				'args'                => array(
					'about'    => $text,
					'audience' => $text,
					'preset'   => array(
						'type' => 'string',
						'enum' => array( 'modern', 'bold', 'soft' ),
					),
					'brand'    => array(
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_hex_color',
					),
				),
			)
		);
		$site_args = array(
			'site'  => array(
				'type'       => 'object',
				'default'    => array(),
				'properties' => array(
					'name'     => array( 'type' => 'string' ),
					'about'    => array( 'type' => 'string' ),
					'audience' => array( 'type' => 'string' ),
					'style'    => array( 'type' => 'string' ),
				),
			),
			'pages' => array(
				'type'    => 'array',
				'default' => array(),
				'items'   => array(
					'type'       => 'object',
					'properties' => array(
						'title' => array( 'type' => 'string' ),
						'path'  => array( 'type' => 'string' ),
					),
				),
			),
		);
		register_rest_route(
			self::NS,
			'/agent/page',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'page' ),
				'permission_callback' => $can_build,
				'args'                => $site_args + array(
					'title' => array( 'required' => true ) + $text,
					'goal'  => $text,
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/direct',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'direct' ),
				'permission_callback' => $can_build,
				'args'                => $site_args + array(
					'plan'  => array(
						'type'    => 'array',
						'default' => array(),
						'items'   => array(
							'type'       => 'object',
							'properties' => array(
								'title' => array( 'type' => 'string' ),
								'goal'  => array( 'type' => 'string' ),
							),
						),
					),
					'color' => array(
						'type'              => 'string',
						'default'           => '',
						'sanitize_callback' => 'sanitize_hex_color',
					),
					'study' => array(
						'type'    => 'boolean',
						'default' => false,
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/review',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'review' ),
				'permission_callback' => $can_build,
				'args'                => array(
					'title'    => array( 'required' => true ) + $text,
					'sections' => array(
						'type'     => 'array',
						'required' => true,
						'maxItems' => 14,
					),
					'captures' => array(
						'type'     => 'array',
						'default'  => array(),
						'maxItems' => 14,
						'items'    => array( 'type' => 'string' ),
					),
					'measured' => array(
						'type'     => 'array',
						'default'  => array(),
						'maxItems' => 20,
						'items'    => array( 'type' => 'string' ),
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/section',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'section' ),
				'permission_callback' => $can_build,
				'args'                => $site_args + array(
					'title'       => $text,
					'instruction' => array( 'required' => true ) + $text,
					'section'     => array(
						'type'     => 'object',
						'required' => true,
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/research',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'research' ),
				'permission_callback' => $can_build,
				'args'                => $site_args + array(
					'plan' => array(
						'type'     => 'array',
						'default'  => array(),
						'items'    => array(
							'type'       => 'object',
							'properties' => array(
								'title' => array( 'type' => 'string' ),
								'goal'  => array( 'type' => 'string' ),
							),
						),
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/agent/image',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'image' ),
				'permission_callback' => static fn(): bool => current_user_can( 'edit_pages' ) && current_user_can( 'upload_files' ),
				'args'                => array(
					'query'     => $text,
					'alt'       => $text,
					'shot'      => $text,
					'type'      => $text,
					'item'      => array(
						'type'    => 'boolean',
						'default' => false,
					),
					'reference' => array(
						'type'    => 'integer',
						'default' => 0,
					),
				),
			)
		);
	}

	/**
	 * Whether an AI is ready, which one, its models and what they cost.
	 */
	public static function status(): \WP_REST_Response {
		$vendor = Models::vendor();
		return new \WP_REST_Response(
			array(
				'unavailable' => digiblocks_agent_unavailable_reason(),
				'vendors'     => array_map(
					static fn( string $id ): array => array(
						'id'        => $id,
						'label'     => Client::VENDORS[ $id ],
						'connected' => in_array( $id, Client::connected(), true ),
						'models'    => Models::list( $id ),
					),
					array_keys( Client::VENDORS )
				),
				'vendor'      => $vendor,
				'model'       => Models::model(),
				'roles'       => array_combine( Models::ROLES, array_map( array( Models::class, 'choice' ), Models::ROLES ) ),
				'images'      => Models::images(),
				'photos'      => Plugin::image_search_ready(),
				'pricesDate'  => (string) ( Models::prices()['checked_on'] ?? '' ),
				'canManage'   => current_user_can( 'manage_options' ),
				'brief'       => self::stored_brief(),
				'waiting'     => Pending::pages(),
				'newsletter'  => '' !== (string) ( ( (array) get_option( 'digiblocks_settings', array() ) )['newsletter_platform'] ?? '' ),
				'site'        => Site::state(),
				'mcp'         => current_user_can( 'manage_options' ) ? Mcp\Access::state() : null,
				'spent'       => \DigiBlocks_AI_Budget::status(),
			)
		);
	}

	/**
	 * Turns MCP on or off, or creates the password AI apps sign in with.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function mcp( \WP_REST_Request $request ) {
		$action = (string) $request['action'];
		if ( 'password' !== $action ) {
			Mcp\Access::set( 'on' === $action );
			return new \WP_REST_Response( Mcp\Access::state() );
		}
		try {
			return new \WP_REST_Response( Mcp\Access::state() + Mcp\Access::new_password() );
		} catch ( \RuntimeException $e ) {
			return new \WP_Error( 'digiblocks_agent_mcp', html_entity_decode( $e->getMessage(), ENT_QUOTES ), array( 'status' => 400 ) );
		}
	}

	/**
	 * Saves what the owner said about the site and the style, for the editor panel.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public static function brief( \WP_REST_Request $request ): \WP_REST_Response {
		$kept = self::stored_brief();
		// The notes of the last research and the art direction stay with the brief.
		update_option(
			self::BRIEF,
			array(
				'about'    => self::clip( (string) $request['about'], self::ABOUT ),
				'audience' => self::clip( (string) $request['audience'], 400 ),
				'preset'   => (string) ( $request['preset'] ?? $kept['preset'] ),
				'brand'    => (string) ( $request['brand'] ?? $kept['brand'] ),
			) + array_intersect_key( (array) get_option( self::BRIEF, array() ), array_flip( array( 'plan', 'planModel', 'planDate', 'direction', 'made', 'openings' ) ) ),
			false
		);
		return new \WP_REST_Response( self::stored_brief() );
	}

	/**
	 * The saved brief.
	 *
	 * @return array{about:string, audience:string, preset:string, brand:string, plan:string, planModel:string, planDate:string, direction:array<string, mixed>}
	 */
	private static function stored_brief(): array {
		$brief = (array) get_option( self::BRIEF, array() );
		return array(
			'about'     => (string) ( $brief['about'] ?? '' ),
			'audience'  => (string) ( $brief['audience'] ?? '' ),
			'preset'    => (string) ( $brief['preset'] ?? 'modern' ),
			'brand'     => (string) ( $brief['brand'] ?? '' ),
			'plan'      => (string) ( $brief['plan'] ?? '' ),
			'planModel' => (string) ( $brief['planModel'] ?? '' ),
			'planDate'  => (string) ( $brief['planDate'] ?? '' ),
			'direction' => Direction::stored(),
		);
	}

	/**
	 * Saves the choice of AI and model.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function settings( \WP_REST_Request $request ) {
		$roles = array();
		foreach ( Models::ROLES as $role ) {
			$roles[ $role ] = (string) $request[ $role ];
		}
		if ( ! Models::save_roles( $roles ) ) {
			return new \WP_Error( 'digiblocks_agent_model', __( 'This model is not in the list.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		return self::status();
	}

	/**
	 * Writes a whole page as a list of sections.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function page( \WP_REST_Request $request ) {
		$page = array(
			'title' => self::clip( (string) $request['title'], 120 ),
			'goal'  => self::clip( (string) $request['goal'], 600 ),
		);
		$types = array_column( Direction::plan( $page['title'] )['scenes'] ?? array(), 'type' );
		return self::ask( Prompts::scenes_system( $types ), Prompts::page( self::site( $request ), $page, self::pages( $request ) ), Prompts::scenes_schema( 'page', $types ), 24000 );
	}

	/**
	 * Changes one section, or writes a new one.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function section( \WP_REST_Request $request ) {
		$section = (array) $request['section'];
		if ( strlen( (string) wp_json_encode( $section ) ) > 30000 ) {
			return new \WP_Error( 'digiblocks_agent_size', __( 'This section is too long for the agent.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		$prompt = Prompts::section( self::site( $request ), self::clip( (string) $request['title'], 120 ), $section, self::clip( (string) $request['instruction'], 600 ), self::pages( $request ) );
		// A section of a page built before the scenes keeps its kind.
		return Prompts::is_scene( (string) ( $section['type'] ?? '' ) )
			? self::ask( Prompts::scenes_system(), $prompt, Prompts::scenes_schema( 'section' ), 8000 )
			: self::ask( Prompts::system(), $prompt, Prompts::schema( 'section' ), 6000 );
	}

	/**
	 * Turns the few words of the owner into the art direction of the whole site.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function direct( \WP_REST_Request $request ) {
		$site = self::site( $request );
		if ( '' === $site['about'] ) {
			return new \WP_Error( 'digiblocks_agent_about', __( 'Say in a few words which site you want.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		$asked  = self::asked( $request );
		$study  = $request['study'] ? self::stored_brief()['plan'] : '';
		$answer = self::ask( Prompts::direction_system(), Prompts::direction( $site, $asked, (string) $request['color'], $study ), Prompts::direction_schema(), 24000 );
		if ( is_wp_error( $answer ) ) {
			return $answer;
		}
		$data      = $answer->get_data();
		$direction = Direction::clean( (array) $data['answer'], array_column( $asked, 'title' ) );
		if ( array() === $direction ) {
			return new \WP_Error( 'digiblocks_agent_direction', __( 'The brief came back incomplete, so try again.', 'digiblocks' ), array( 'status' => 502 ) );
		}
		Direction::save( $direction );
		$data['answer'] = $direction;
		$answer->set_data( $data );
		return $answer;
	}

	/**
	 * Has a page judged from its captures by an AI that did not see it being made, and returns its corrections.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function review( \WP_REST_Request $request ) {
		$sections = array_values( (array) $request['sections'] );
		if ( strlen( (string) wp_json_encode( $sections ) ) > 120000 ) {
			return new \WP_Error( 'digiblocks_agent_size', __( 'This page is too long for the agent.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		$captures = array();
		foreach ( (array) $request['captures'] as $capture ) {
			// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- The browser sends each capture as base64.
			$bytes = base64_decode( (string) preg_replace( '#^data:image/jpeg;base64,#', '', (string) $capture ), true );
			// Only a real JPEG of a reasonable size leaves the site.
			$info = false !== $bytes && strlen( $bytes ) < 3000000 ? getimagesizefromstring( $bytes ) : false;
			if ( is_array( $info ) && 'image/jpeg' === $info['mime'] ) {
				$captures[] = $bytes;
			}
		}
		$measured = array_map( static fn( $line ): string => self::clip( sanitize_text_field( (string) $line ), 300 ), (array) $request['measured'] );
		return self::ask( Prompts::review_system(), Prompts::review( self::stored_brief()['about'], self::clip( (string) $request['title'], 120 ), $sections, $measured ), Prompts::review_schema(), 24000, $captures );
	}

	/**
	 * Pages the owner chose, with what each must do.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return list<array{title:string, goal:string}>
	 */
	private static function asked( \WP_REST_Request $request ): array {
		$asked = array();
		foreach ( array_slice( (array) $request['plan'], 0, 12 ) as $page ) {
			$title = self::clip( sanitize_text_field( (string) ( $page['title'] ?? '' ) ), 120 );
			if ( '' !== $title ) {
				$asked[] = array(
					'title' => $title,
					'goal'  => self::clip( sanitize_textarea_field( (string) ( $page['goal'] ?? '' ) ), 600 ),
				);
			}
		}
		return $asked;
	}

	/**
	 * Studies sites of the same trade on the web, then writes the design plan of every page asked.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function research( \WP_REST_Request $request ) {
		$choice = Models::choice( 'research' );
		if ( '' === $choice['vendor'] ) {
			return new \WP_Error( 'digiblocks_agent_no_ai', __( 'Choose the research model on the Agent screen first.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		$asked = self::asked( $request );
		if ( function_exists( 'set_time_limit' ) ) {
			set_time_limit( 300 ); // phpcs:ignore Squiz.PHP.DiscouragedFunctions.Discouraged -- Searches and an answer take more than the default 30 seconds.
		}
		$client = new Client();
		$prompt = Prompts::research( self::site( $request ), $asked, self::pages( $request ) );
		$web    = true;
		try {
			$result = $client->research( $choice['vendor'], $choice['model'], Prompts::research_system(), $prompt, 8000 );
		} catch ( AiException $e ) {
			if ( in_array( $e->reason_class(), array( 'budget', 'pace' ), true ) ) {
				return self::failed( $e );
			}
			// The web tool can be off for a key or a model: the plan is then written from what the model knows, once.
			$web = false;
			try {
				$result = $client->text( $choice['vendor'], $choice['model'], Prompts::research_system() . "\nThe web search is not available this time, so plan from what you know.", $prompt, null, 8000 ) + array( 'searches' => 0 );
			} catch ( AiException $again ) {
				return self::failed( $again );
			}
		}
		$plan = self::clip( (string) $result['text'], 8000 );
		if ( '' === $plan ) {
			return new \WP_Error( 'digiblocks_agent_empty', __( 'The research came back empty, so try again.', 'digiblocks' ), array( 'status' => 502 ) );
		}
		update_option(
			self::BRIEF,
			array(
				'plan'      => $plan,
				'planModel' => $choice['vendor'] . ':' . $choice['model'],
				'planDate'  => current_time( 'mysql' ),
			) + (array) get_option( self::BRIEF, array() ),
			false
		);
		return new \WP_REST_Response(
			array(
				'plan'  => $plan,
				'usage' => array(
					'model'    => $choice['model'],
					'web'      => $web,
					'searches' => (int) $result['searches'],
					'cost'     => round( Models::cost( $choice['vendor'], $choice['model'], (int) $result['tokens_in'], (int) $result['tokens_out'] ) + Models::search_cost( $choice['vendor'], (int) $result['searches'] ), 4 ),
				),
			)
		);
	}

	/**
	 * Draws the photograph of a section with the image model and saves it in the media library.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function image( \WP_REST_Request $request ) {
		$choice = Models::choice( 'image' );
		if ( ! isset( Client::VENDORS[ $choice['vendor'] ] ) ) {
			return new \WP_Error( 'digiblocks_agent_no_image', __( 'Choose an image model on the Agent screen first.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		if ( function_exists( 'set_time_limit' ) ) {
			set_time_limit( 300 ); // phpcs:ignore Squiz.PHP.DiscouragedFunctions.Discouraged -- An image can take more than the default 30 seconds.
		}
		$asked = array(
			'query' => self::clip( sanitize_text_field( (string) $request['query'] ), 300 ),
			'alt'   => self::clip( sanitize_text_field( (string) $request['alt'] ), 200 ),
			'shot'  => self::clip( sanitize_text_field( (string) $request['shot'] ), 1200 ),
		);
		if ( '' === $asked['query'] . $asked['shot'] ) {
			return new \WP_Error( 'digiblocks_agent_image', __( 'Say what the image shows.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		$scene     = Prompts::scenes()[ (string) $request['type'] ] ?? array();
		$slot      = (array) ( $scene[ $request['item'] ? 'itemImage' : 'image' ] ?? array() );
		$ratio     = (string) ( $slot['ratio'] ?? '16:9' );
		$cutout    = ! empty( $slot['cutout'] );
		$direction = Direction::stored();
		$color     = (string) ( $direction['look']['palette']['accent'] ?? self::stored_brief()['brand'] );
		$prompt    = Prompts::image( $asked, $direction, $ratio, $cutout, $color, (string) ( $slot['rooms'][ (string) $request['layout'] ] ?? '' ) );
		$reference = $cutout ? '' : self::reference( (int) $request['reference'] );
		if ( '' !== $reference ) {
			$prompt .= "\n\nTHE IMAGE GIVEN. It is another photograph of the same shoot. Keep the same place, the same product, the same people and the same light and grading when they appear here, but make a different photograph: another angle, another distance, another moment.";
		}
		try {
			$image = ( new Client() )->image( $choice['vendor'], $choice['model'], $prompt, $ratio, $reference );
		} catch ( AiException $e ) {
			return self::failed( $e );
		}
		$alt = '' !== $asked['alt'] ? $asked['alt'] : $asked['query'];
		$id  = Library::add( $image['bytes'], $alt, ! $cutout );
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		return new \WP_REST_Response(
			array(
				'id'     => $id,
				// The size the image block shows by default, so the editor finds nothing to change on opening.
				'url'    => (string) ( wp_get_attachment_image_url( $id, array() === $slot ? 'large' : 'full' ) ?: wp_get_attachment_url( $id ) ),
				'alt'    => $alt,
				'cutout' => $cutout,
				'usage'  => array(
					'model' => $choice['model'],
					'cost'  => Models::image_cost( $choice['vendor'], $choice['model'] ),
				),
			)
		);
	}

	/**
	 * A small JPEG of an image the agent already made, shown to the image model as an example.
	 *
	 * @param int $id Attachment.
	 */
	private static function reference( int $id ): string {
		$file = $id > 0 && current_user_can( 'edit_post', $id ) ? image_get_intermediate_size( $id, 'large' ) : false;
		$path = is_array( $file ) && ! empty( $file['path'] ) ? path_join( wp_get_upload_dir()['basedir'], $file['path'] ) : '';
		if ( '' === $path || ! is_file( $path ) ) {
			return '';
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		$editor = wp_get_image_editor( $path );
		if ( is_wp_error( $editor ) ) {
			return '';
		}
		$saved = $editor->save( wp_tempnam( 'digiblocks-reference' ) . '.jpg', 'image/jpeg' );
		if ( is_wp_error( $saved ) ) {
			return '';
		}
		$bytes = (string) file_get_contents( $saved['path'] ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
		wp_delete_file( $saved['path'] );
		wp_delete_file( substr( $saved['path'], 0, -4 ) );
		return $bytes;
	}

	/**
	 * Calls the AI and returns its JSON answer with what it cost.
	 *
	 * @param string               $system     Instruction.
	 * @param string               $prompt     Request.
	 * @param array<string, mixed> $schema     Shape of the answer.
	 * @param int                  $max_tokens Output limit, with room for reasoning models.
	 * @param list<string>         $images     JPEG images to look at, as bytes.
	 * @return \WP_REST_Response|\WP_Error
	 */
	private static function ask( string $system, string $prompt, array $schema, int $max_tokens, array $images = array() ) {
		$vendor = Models::vendor();
		$model  = Models::model();
		if ( '' === $vendor || '' === $model ) {
			return new \WP_Error( 'digiblocks_agent_no_ai', __( 'Add the API key of Claude, OpenAI or Gemini in Settings > Connectors first.', 'digiblocks' ), array( 'status' => 400 ) );
		}
		if ( function_exists( 'set_time_limit' ) ) {
			set_time_limit( 300 ); // phpcs:ignore Squiz.PHP.DiscouragedFunctions.Discouraged -- An AI answer can take more than the default 30 seconds.
		}
		try {
			$result = ( new Client() )->text( $vendor, $model, $system, $prompt, $schema, $max_tokens, $images );
		} catch ( AiException $e ) {
			return self::failed( $e );
		}
		if ( $result['truncated'] ) {
			return new \WP_Error( 'digiblocks_agent_cut', __( 'The answer was cut before its end. Try again, or describe a shorter page.', 'digiblocks' ), array( 'status' => 502 ) );
		}
		$json = trim( $result['text'] );
		$json = (string) preg_replace( '/^```(?:json)?\s*|\s*```$/', '', $json );
		$data = json_decode( $json, true );
		if ( ! is_array( $data ) ) {
			return new \WP_Error( 'digiblocks_agent_json', __( 'The AI answered in a form the agent cannot read, so try again.', 'digiblocks' ), array( 'status' => 502 ) );
		}
		return new \WP_REST_Response(
			array(
				'answer' => $data,
				'usage'  => array(
					'model'     => $model,
					'tokensIn'  => $result['tokens_in'],
					'tokensOut' => $result['tokens_out'],
					'cost'      => Models::cost( $vendor, $model, $result['tokens_in'], $result['tokens_out'] ),
				),
			)
		);
	}

	/**
	 * Error of an AI call for the browser. A spending limit is a 429 with its own code, so the agent stops.
	 *
	 * @param AiException $e Error.
	 */
	private static function failed( AiException $e ): \WP_Error {
		// The message was escaped for HTML; the screen shows it as plain text.
		return new \WP_Error( 'digiblocks_agent_' . $e->reason_class(), html_entity_decode( $e->getMessage(), ENT_QUOTES ), array( 'status' => in_array( $e->reason_class(), array( 'budget', 'pace' ), true ) ? 429 : 502 ) );
	}

	/**
	 * Site description sent by the browser.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return array{name:string, about:string, audience:string, style:string}
	 */
	private static function site( \WP_REST_Request $request ): array {
		$site = (array) $request['site'];
		return array(
			'name'     => self::clip( sanitize_text_field( (string) ( $site['name'] ?? get_bloginfo( 'name' ) ) ), 120 ),
			'about'    => self::clip( sanitize_textarea_field( (string) ( $site['about'] ?? '' ) ), self::ABOUT ),
			'audience' => self::clip( sanitize_textarea_field( (string) ( $site['audience'] ?? '' ) ), 400 ),
			'style'    => self::clip( sanitize_text_field( (string) ( $site['style'] ?? '' ) ), 200 ),
		);
	}

	/**
	 * Pages of the site, for the links.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return list<array{title:string, path:string}>
	 */
	private static function pages( \WP_REST_Request $request ): array {
		$pages = array();
		foreach ( array_slice( (array) $request['pages'], 0, 30 ) as $page ) {
			$title = self::clip( sanitize_text_field( (string) ( $page['title'] ?? '' ) ), 120 );
			$path  = self::clip( sanitize_text_field( (string) ( $page['path'] ?? '' ) ), 200 );
			if ( '' !== $title && '' !== $path ) {
				$pages[] = array(
					'title' => $title,
					'path'  => $path,
				);
			}
		}
		return $pages;
	}

	/**
	 * Cuts a text to a length.
	 *
	 * @param string $text   Text.
	 * @param int    $length Characters.
	 */
	private static function clip( string $text, int $length ): string {
		return mb_substr( trim( $text ), 0, $length );
	}
}
