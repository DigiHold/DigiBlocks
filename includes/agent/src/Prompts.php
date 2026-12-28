<?php
/**
 * What the agent tells the AI, and the shape of the answer it expects.
 *
 * Both come from catalog.json, the file the browser also reads to check the
 * answer and turn it into blocks.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * Every field is required and unused ones are empty, the schema shape
 * DigiAgent uses with Claude, OpenAI and Gemini.
 */
final class Prompts {

	/**
	 * Parsed catalog.
	 *
	 * @var array<string, mixed>|null
	 */
	private static ?array $catalog = null;

	/**
	 * The catalog shared with the browser.
	 *
	 * @return array<string, mixed>
	 */
	public static function catalog(): array {
		if ( null === self::$catalog ) {
			$raw  = file_get_contents( __DIR__ . '/../catalog.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local bundled file.
			$data = json_decode( (string) $raw, true );
			$data = is_array( $data ) ? $data : array();
			// Sections built with Pro blocks exist only when DigiBlocks Pro is active.
			if ( ! defined( 'DIGIBLOCKS_PRO_VERSION' ) ) {
				$data['sections'] = array_filter( (array) ( $data['sections'] ?? array() ), static fn( array $section ): bool => empty( $section['pro'] ) );
			}
			$data['sections'] = (array) ( $data['sections'] ?? array() ) + self::scenes();
			self::$catalog    = $data;
		}
		return self::$catalog;
	}

	/**
	 * The file of the scenes, the compositions of the art direction.
	 *
	 * @return array<string, mixed>
	 */
	private static function scene_file(): array {
		static $data = null;
		if ( null === $data ) {
			$raw  = file_get_contents( __DIR__ . '/../scenes.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local bundled file.
			$data = (array) json_decode( (string) $raw, true );
		}
		return $data;
	}

	/**
	 * Scenes, by name.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	public static function scenes(): array {
		$scenes = (array) ( self::scene_file()['sections'] ?? array() );
		return defined( 'DIGIBLOCKS_PRO_VERSION' ) ? $scenes : array_filter( $scenes, static fn( array $scene ): bool => empty( $scene['pro'] ) );
	}

	/**
	 * Grounds a scene can stand on.
	 *
	 * @return array<string, string>
	 */
	public static function scene_tones(): array {
		return (array) ( self::scene_file()['tones'] ?? array() );
	}

	/**
	 * Whether a kind of section is a scene.
	 *
	 * @param string $type Kind of section.
	 */
	public static function is_scene( string $type ): bool {
		return isset( self::scenes()[ $type ] );
	}

	/**
	 * One of the skills the agent works with, by name.
	 *
	 * @param string ...$names Names of the files of the skills folder.
	 */
	private static function skills( string ...$names ): string {
		$texts = array();
		foreach ( $names as $name ) {
			$texts[] = trim( (string) file_get_contents( __DIR__ . '/../skills/' . $name . '.txt' ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local bundled file.
		}
		return implode( "\n\n", $texts );
	}

	/**
	 * An object of a schema with every field required.
	 *
	 * @param array<string, mixed> $properties Fields.
	 * @return array<string, mixed>
	 */
	private static function fields( array $properties ): array {
		return array(
			'type'                 => 'object',
			'properties'           => $properties,
			'required'             => array_keys( $properties ),
			'additionalProperties' => false,
		);
	}

	/**
	 * A list of a schema.
	 *
	 * @param array<string, mixed> $items Shape of one item.
	 * @return array<string, mixed>
	 */
	private static function many( array $items ): array {
		return array(
			'type'  => 'array',
			'items' => $items,
		);
	}

	/**
	 * A text of a schema, one of a list when it is given.
	 *
	 * @param list<string> $choices Allowed texts.
	 * @return array<string, mixed>
	 */
	private static function word( array $choices = array() ): array {
		return array( 'type' => 'string' ) + ( array() === $choices ? array() : array( 'enum' => $choices ) );
	}

	/**
	 * Every layout a scene can take, and none for the scenes that have only one.
	 *
	 * @return list<string>
	 */
	private static function layouts(): array {
		return array_values( array_unique( array_merge( array( 'none' ), ...array_column( self::scenes(), 'layouts' ) ) ) );
	}

	/**
	 * Schema of one scene.
	 *
	 * @param list<string> $types Scenes allowed, all of them when empty.
	 * @return array<string, mixed>
	 */
	private static function scene_schema( array $types = array() ): array {
		$string = self::word();
		$image  = self::fields(
			array(
				'query' => $string,
				'shot'  => $string,
				'alt'   => $string,
			)
		);
		return self::fields(
			array(
				'type'    => self::word( array() === $types ? array_keys( self::scenes() ) : array_values( array_unique( $types ) ) ),
				'tone'    => self::word( array_keys( self::scene_tones() ) ),
				'layout'  => self::word( self::layouts() ),
				'heading' => $string,
				'text'    => $string,
				'note'    => $string,
				'buttons' => self::many(
					self::fields(
						array(
							'label' => $string,
							'link'  => $string,
						)
					)
				),
				'image'   => $image,
				'items'   => self::many(
					self::fields(
						array(
							'title'       => $string,
							'text'        => $string,
							'role'        => $string,
							'value'       => $string,
							'prefix'      => $string,
							'suffix'      => $string,
							'price'       => $string,
							'period'      => $string,
							'features'    => self::many( $string ),
							'buttonLabel' => $string,
							'link'        => $string,
							'highlighted' => array( 'type' => 'boolean' ),
							'image'       => $image,
						)
					)
				),
				'email'   => $string,
				'phone'   => $string,
				'address' => $string,
				'form'    => array( 'type' => 'boolean' ),
			)
		);
	}

	/**
	 * Schema of a page, or of one section, made of scenes.
	 *
	 * @param string       $kind  page or section.
	 * @param list<string> $types Scenes allowed, all of them when empty.
	 * @return array<string, mixed>
	 */
	public static function scenes_schema( string $kind, array $types = array() ): array {
		return self::fields( 'section' === $kind ? array( 'section' => self::scene_schema( $types ) ) : array( 'sections' => self::many( self::scene_schema( $types ) ) ) );
	}

	/**
	 * Schema of the art direction.
	 *
	 * @return array<string, mixed>
	 */
	public static function direction_schema(): array {
		$string  = self::word();
		$display = array_keys( array_filter( Direction::fonts(), static fn( array $font ): bool => 'text' !== $font['use'] ) );
		$body    = array_keys( array_filter( Direction::fonts(), static fn( array $font ): bool => 'display' !== $font['use'] ) );
		return self::fields(
			array(
				'language'    => $string,
				'brand'       => self::fields(
					array(
						'name'     => $string,
						'invented' => array( 'type' => 'boolean' ),
						'tagline'  => $string,
					)
				),
				'concept'     => $string,
				'signature'   => $string,
				'brief'       => $string,
				'photography' => $string,
				'subject'     => $string,
				'look'        => self::fields(
					array_merge(
						array_fill_keys( Direction::COLORS, $string ),
						array(
							'display'       => self::word( $display ),
							'displayWeight' => array( 'type' => 'integer' ),
							'body'          => self::word( $body ),
						),
						array_map( array( self::class, 'word' ), Direction::CHOICES )
					)
				),
				'pages'       => self::many(
					self::fields(
						array(
							'title'  => $string,
							'goal'   => $string,
							'scenes' => self::many(
								self::fields(
									array(
										'type'    => self::word( array_keys( self::scenes() ) ),
										'layout'  => self::word( self::layouts() ),
										'tone'    => self::word( array_keys( self::scene_tones() ) ),
										'purpose' => $string,
										'menu'    => $string,
									)
								)
							),
						)
					)
				),
				'closing'     => $string,
				'action'      => $string,
				'actionTo'    => $string,
				'contact'     => self::fields( array_fill_keys( Direction::CONTACT, $string ) ),
				'form'        => self::fields( array_fill_keys( Direction::FORM, $string ) ),
				'missing'     => self::many( $string ),
			)
		);
	}

	/**
	 * Schema of a critique with its corrections.
	 *
	 * @return array<string, mixed>
	 */
	public static function review_schema(): array {
		return self::fields(
			array(
				'score'       => array( 'type' => 'number' ),
				'verdict'     => self::word(),
				'defects'     => self::many(
					self::fields(
						array(
							'section' => array( 'type' => 'integer' ),
							'defect'  => self::word(),
						)
					)
				),
				'corrections' => self::many(
					self::fields(
						array(
							'section' => array( 'type' => 'integer' ),
							'remove'  => array( 'type' => 'boolean' ),
							'value'   => self::scene_schema(),
						)
					)
				),
			)
		);
	}

	/**
	 * Schema of a page answer, or of a single section answer, for the kinds of section older pages are made of.
	 *
	 * @param string $kind page or section.
	 * @return array<string, mixed>
	 */
	public static function schema( string $kind ): array {
		$catalog = self::catalog();
		$string  = array( 'type' => 'string' );
		$object  = static fn( array $properties ): array => self::fields( $properties );
		$item    = $object(
			array(
				'icon'        => $string,
				'title'       => $string,
				'text'        => $string,
				'role'        => $string,
				'value'       => $string,
				'prefix'      => $string,
				'suffix'      => $string,
				'price'       => $string,
				'period'      => $string,
				'features'    => array(
					'type'  => 'array',
					'items' => $string,
				),
				'buttonLabel' => $string,
				'link'        => $string,
				'highlighted' => array( 'type' => 'boolean' ),
				'image'       => $object(
					array(
						'query' => $string,
						'alt'   => $string,
					)
				),
			)
		);
		$section = $object(
			array(
				'type'    => array(
					'type' => 'string',
					'enum' => array_keys( self::older() ),
				),
				'tone'    => array(
					'type' => 'string',
					'enum' => array_keys( (array) $catalog['tones'] ),
				),
				'layout'  => array(
					'type' => 'string',
					'enum' => (array) $catalog['layouts'],
				),
				'eyebrow' => $string,
				'heading' => $string,
				'text'    => $string,
				'buttons' => array(
					'type'  => 'array',
					'items' => $object(
						array(
							'label' => $string,
							'link'  => $string,
						)
					),
				),
				'image'   => $object(
					array(
						'query' => $string,
						'alt'   => $string,
					)
				),
				'columns' => array( 'type' => 'integer' ),
				'items'   => array(
					'type'  => 'array',
					'items' => $item,
				),
				'email'   => $string,
				'phone'   => $string,
				'address' => $string,
				'form'    => array( 'type' => 'boolean' ),
			)
		);
		return 'section' === $kind
			? $object( array( 'section' => $section ) )
			: $object(
				array(
					'sections' => array(
						'type'  => 'array',
						'items' => $section,
					),
				)
			);
	}

	/**
	 * Kinds of section that are not scenes, which pages built before the scenes still carry.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	private static function older(): array {
		return array_diff_key( (array) self::catalog()['sections'], self::scenes() );
	}

	/**
	 * What a scene is for and what each of its fields holds.
	 *
	 * @param string               $type  Name of the scene.
	 * @param array<string, mixed> $scene Scene.
	 * @return list<string>
	 */
	private static function describe( string $type, array $scene ): array {
		$lines = array( '', $type . ': ' . $scene['use'] );
		foreach ( (array) $scene['fields'] as $field => $use ) {
			$lines[] = '  ' . $field . ': ' . $use . ( 'image' === $field ? ', shape ' . $scene['image']['ratio'] : '' );
		}
		if ( ! empty( $scene['items'] ) ) {
			$lines[] = sprintf( '  items: %d to %d, each with', $scene['items']['min'], $scene['items']['max'] );
			foreach ( (array) $scene['items']['fields'] as $field => $use ) {
				$lines[] = '    ' . $field . ': ' . $use . ( 'image' === $field ? ', shape ' . $scene['itemImage']['ratio'] : '' );
			}
		}
		return $lines;
	}

	/**
	 * System instruction of the art director.
	 */
	public static function direction_system(): string {
		$fonts = array();
		foreach ( Direction::fonts() as $name => $font ) {
			$fonts[] = '- ' . $name . ' (' . $font['kind'] . ', ' . array(
				'display' => 'headlines only',
				'text'    => 'text only',
				'both'    => 'headlines or text',
			)[ $font['use'] ] . ', weights ' . implode( ' ', $font['weights'] ) . '): ' . $font['note'];
		}
		$scenes = array();
		foreach ( self::scenes() as $type => $scene ) {
			$scenes[] = '- ' . $type . ' (' . $scene['role'] . '): ' . $scene['use'] . ( empty( $scene['layouts'] ) ? '' : ' Layout: ' . $scene['fields']['layout'] . '.' );
		}
		$tones = array();
		foreach ( self::scene_tones() as $tone => $use ) {
			$tones[] = $tone . ' is ' . $use;
		}
		return implode(
			"\n\n",
			array(
				self::skills( 'direction', 'trades', 'composition', 'typography', 'colour', 'motion', 'slop' ),
				"THE SCENES YOU CAN USE\n" . implode( "\n", $scenes ) . "\nTones: " . implode( '; ', $tones ) . '.',
				"THE TYPEFACES YOU CAN USE\n" . implode( "\n", $fonts ),
				"YOUR ANSWER\nAnswer only with JSON that follows the schema.\n- language: the language the owner writes in, unless they ask for another one. Every text of the site and the brief are in this language.\n- photography: in English, 100 to 150 words, the look shared by all the photographs: the place, the season, the hour, the light, the lens, the grading, the kind of people, the materials.\n- subject: in English, the exact description of the place, the product or the person that comes back in the photographs, so it stays the same everywhere.\n- purpose of a scene: one sentence in the language of the site, precise enough for the writer to know what it says and what its photographs show.\n- layout of a scene: one of those the scene lists, none otherwise.\n- closing: the sentence of the footer, under 9 words, in the language of the site.\n- action: the main button of the site, 2 to 4 words, in the language of the site.\n- contact: only what the owner gave, otherwise empty.\n- form: the words of the contact form in the language of the site: name, email and message are the labels above the fields, send is the button, thanks and failure are the sentences shown after it, subscribed is the sentence shown to someone who has just joined the newsletter.\n- passage: how the page moves while it scrolls. Five of them act between two scenes: cover slides the next one over the last, recede does the same while the last one moves back like a card, uncover lifts the scene and shows the next one already in place behind it, melt fades the scene out while the next one arrives, frame makes the next one grow from a card to the full screen. Five act inside the scenes, which then follow each other simply: lift raises each block like a page being stood up, slide brings the blocks from the two sides, lean tilts the photographs with the speed of the scroll, focus brings each block from blur to sharp, slats opens the photographs like a blind. plain has no such effect, for an owner who asks for a still site.\n- reveal: how one photograph replaces another. rise comes from below, side from the right, dissolve melts one into the other, iris opens from the center.\n- header: bar has the name on the left, split has it in the center, panel is a floating bar, sign shows only the name, the button and a sign that opens the menu over the whole screen, never when the owner asks to see the links. footer: deep or paper is its ground.\n- The first page is the home page. When the owner lists pages, plan exactly these, in this order, with their titles. When they ask for a site of one page, plan that page alone, and give every thing they asked for its scene on it. Otherwise choose 3 to 5 pages.\n- menu of a scene and actionTo: only for a site of one page, empty in every other case. menu is the word of the header menu that leads to this scene, 1 or 2 words in the language of the site, on 3 to 5 scenes of the page. actionTo is the menu word of the scene the main button leads to.",
			)
		);
	}

	/**
	 * Request of the art direction.
	 *
	 * @param array<string, string>                  $site  name, about, audience, style.
	 * @param list<array{title:string, goal:string}> $pages Pages the owner chose, empty when the agent chooses.
	 * @param string                                 $color Main color the owner chose, empty when the agent chooses.
	 * @param string                                 $study What a study of sites of the same trade found, empty when there is none.
	 */
	public static function direction( array $site, array $pages, string $color, string $study ): string {
		$lines = array(
			'The owner writes:',
			$site['about'],
			'',
			'Name of the WordPress site: ' . $site['name'],
			'Language of WordPress: ' . self::language(),
			'Published blog posts: ' . (int) wp_count_posts()->publish,
		);
		if ( '' !== $site['audience'] ) {
			$lines[] = 'Visitors: ' . $site['audience'];
		}
		if ( '' !== $color ) {
			$lines[] = 'The owner wants this color as accent: ' . $color;
		}
		if ( array() !== $pages ) {
			$lines[] = 'Pages the owner wants, in this order:';
			foreach ( $pages as $page ) {
				$lines[] = '- ' . $page['title'] . ( '' !== $page['goal'] ? ': ' . $page['goal'] : '' );
			}
		}
		if ( '' !== $study ) {
			$lines[] = '';
			$lines[] = 'Notes from a study of sites of this trade, to know what visitors expect and what every competitor already does:';
			$lines[] = $study;
		}
		return implode( "\n", array_merge( $lines, Direction::table() ) );
	}

	/**
	 * System instruction to write a page, or one section, with scenes.
	 *
	 * @param list<string> $types Scenes the page can use, all of them when empty.
	 */
	public static function scenes_system( array $types = array() ): string {
		$scenes = array() === $types ? self::scenes() : array_intersect_key( self::scenes(), array_flip( $types ) );
		$lines  = array(
			array() === $types ? self::skills( 'copywriting', 'photography', 'composition', 'slop' ) : self::skills( 'copywriting', 'photography', 'slop' ),
			'',
			'THE FORMAT',
			'You write the pages of a website as a list of scenes, and you answer only with JSON that follows the schema. Each scene has a fixed composition: you give its words and its photographs.',
			'- Fill only the fields listed for the scene. Every other field is an empty string, an empty list or false.',
			'- Respect the lengths: a headline that is too long breaks its scene.',
			'- Give a photograph (query, shot and alt) everywhere a scene lists one, unless it says optional and the scene is stronger without it.',
			'- Buttons and links point to the paths of the pages given in the request, like /contact/. When the scene follows from the same page, use the path of the contact page.',
			'- layout is the one the art direction planned. Without a plan, it is one of those the scene lists, and none for a scene that lists none.',
			'',
			'THE SCENES',
		);
		foreach ( $scenes as $type => $scene ) {
			$lines = array_merge( $lines, self::describe( (string) $type, $scene ) );
		}
		$tones = array();
		foreach ( self::scene_tones() as $tone => $use ) {
			$tones[] = $tone . ' is ' . $use;
		}
		$lines[] = '';
		$lines[] = 'Tones: ' . implode( '; ', $tones ) . '.';
		return implode( "\n", $lines );
	}

	/**
	 * System instruction of the critique.
	 */
	public static function review_system(): string {
		return self::skills( 'critic' ) . "\n\n" . self::scenes_system();
	}

	/**
	 * Request of the critique, beside the captures.
	 *
	 * @param string               $about    What the owner asked for.
	 * @param string               $title    Title of the page.
	 * @param array<mixed>         $sections Sections of the page as they were written.
	 * @param list<string>         $measured Defects the browser measured.
	 */
	public static function review( string $about, string $title, array $sections, array $measured ): string {
		$lines = array_merge(
			array( 'Language of the site: ' . ( Direction::stored()['language'] ?? self::language() ) ),
			'' !== $about ? array( 'What the owner asked for, in their words. It wins over your taste, and a page that misses something they asked for has a defect:', $about ) : array(),
			Direction::lines(),
			array( '', 'The page is: ' . $title, 'Its sections, numbered from 0, as they were written:' )
		);
		foreach ( $sections as $i => $section ) {
			$lines[] = $i . ': ' . (string) wp_json_encode( $section, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES );
		}
		if ( array() !== $measured ) {
			$lines[] = '';
			$lines[] = 'Defects measured in the browser, which are certain:';
			$lines   = array_merge( $lines, array_map( static fn( string $line ): string => '- ' . $line, $measured ) );
		}
		$lines[] = '';
		$lines[] = 'verdict: two or three sentences in the language of the site, for the owner. defects: in the language of the site.';
		return implode( "\n", $lines );
	}

	/**
	 * System instruction for the kinds of section older pages are made of.
	 */
	public static function system(): string {
		$catalog = self::catalog();
		$lines   = array(
			'You design and write the pages of a WordPress website built with DigiBlocks blocks. You answer only with JSON that follows the given schema: a page is a list of sections, and the site turns each section into blocks with its own design.',
			'',
			'Writing',
			'- Write in the language given in the request, for the visitors of this site, in plain and specific words.',
			'- Short sentences. Say what the business does, for whom, and why it is a good choice. No filler, no hype words such as unlock, elevate, seamless, cutting edge, revolutionize.',
			'- Never invent facts: names, quotes, prices, numbers, years, addresses, phone numbers, email addresses, awards. When the owner did not give one, write a short placeholder in square brackets, like [Client name] or [Price], so the owner sees what to fill in.',
			'',
			'Structure',
			'- A page has 4 to 7 sections. The first one is always a hero: its heading is the only main title of the page.',
			'- Most pages end with a cta section. The contact page ends with a contact section.',
			'- Choose the sections this kind of site needs, not the same list for every trade. A restaurant, a shop or a salon shows its menu or its prices with a menu section, a place or a craft shows a photo section. Use features, stats and pricing only when the owner gave what they need.',
			'- Use the tones light and muted for most sections. Use dark or brand for the cta, and at most once elsewhere.',
			'- Buttons and plan links point to the paths of the site pages given in the request, like /contact/, or # when no page fits.',
			'- image.query is 2 to 5 English words to search a stock photo, image.alt describes the photo in the language of the site. Leave both empty when the section needs no photo.',
			'- Fill only the fields the section uses. Every other field is an empty string, an empty list, 0 or false.',
			'- icon is one of: ' . implode( ', ', (array) $catalog['icons'] ) . '.',
			'',
			'Sections (type: what it is for, then its fields)',
		);
		foreach ( self::older() as $type => $section ) {
			$lines[] = '';
			$lines[] = $type . ': ' . $section['use'];
			foreach ( (array) $section['fields'] as $field => $use ) {
				$lines[] = '  ' . $field . ': ' . $use;
			}
			if ( ! empty( $section['items'] ) ) {
				$lines[] = sprintf( '  items: %d to %d, each with', $section['items']['min'], $section['items']['max'] );
				foreach ( (array) $section['items']['fields'] as $field => $use ) {
					$lines[] = '    ' . $field . ': ' . $use;
				}
			}
		}
		$lines[] = '';
		$lines[] = 'Tones: ' . implode( '; ', array_map( static fn( $tone, $meaning ) => $tone . ' is ' . $meaning, array_keys( (array) $catalog['tones'] ), (array) $catalog['tones'] ) ) . '.';
		return implode( "\n", $lines );
	}

	/**
	 * Request for a whole page, written with scenes.
	 *
	 * @param array<string, string>                  $site  name, about, audience, style.
	 * @param array<string, string>                  $page  title, goal.
	 * @param list<array{title:string, path:string}> $pages Pages of the site.
	 */
	public static function page( array $site, array $page, array $pages ): string {
		$plan = Direction::plan( $page['title'] );
		return implode(
			"\n",
			array_merge(
				self::site_lines( $site, $pages ),
				Direction::lines( $page['title'] ),
				array(
					'',
					'Write this page: ' . $page['title'],
					'' !== $page['goal'] ? 'What it must do: ' . $page['goal'] : 'What it must do: what a visitor expects from a page with this title on this site.',
				),
				null === $plan ? array( 'Choose its scenes yourself: 5 to 8 of them, an opening first and a closing last.' ) : array()
			)
		);
	}

	/**
	 * Request to change one section, or to write a new one.
	 *
	 * @param array<string, string>                  $site        name, about, audience, style.
	 * @param string                                 $page_title  Title of the page.
	 * @param array<string, mixed>                   $section     Current section, or only its type for a new one.
	 * @param string                                 $instruction What the user asked.
	 * @param list<array{title:string, path:string}> $pages       Pages of the site.
	 */
	public static function section( array $site, string $page_title, array $section, string $instruction, array $pages ): string {
		$is_new = count( $section ) <= 1;
		return implode(
			"\n",
			array_merge(
				self::site_lines( $site, $pages ),
				self::is_scene( (string) ( $section['type'] ?? '' ) ) ? Direction::lines() : array(),
				array(
					'',
					'Page: ' . $page_title,
					$is_new ? 'Write one new section of type ' . (string) ( $section['type'] ?? 'content' ) . ' for this page.' : 'Here is one section of this page:',
					$is_new ? '' : (string) wp_json_encode( $section, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ),
					'',
					'What the owner asks: ' . $instruction,
					$is_new ? '' : 'Return the whole section with the change made. Keep everything the owner did not ask to change. Keep the same type unless the owner asks for another kind of section.',
				)
			)
		);
	}

	/**
	 * Instruction of the research model: it studies the trade, the art direction decides afterwards.
	 */
	public static function research_system(): string {
		return implode(
			"\n",
			array(
				'You prepare the work of an art director. Search the web for well designed sites of the same trade and, when the owner gave one, of the same area.',
				'Then write notes for this site only, in plain text under 450 words, in English, with no table:',
				'1. What visitors of this trade want to see first, and the questions they have before they buy or come.',
				'2. What nearly every competitor shows, in words, in photographs and in colors, so this site can stay away from it.',
				'3. Three things the best of these sites do that the others do not.',
				'4. The words people of this trade use, in the language of the site.',
				'Never copy text, names or claims from other sites. Never state facts about the owner that the owner did not give. Do not name the sites you studied.',
			)
		);
	}

	/**
	 * Request of the research: the site and the pages the owner asked for.
	 *
	 * @param array<string, string>                  $site  name, about, audience, style.
	 * @param list<array{title:string, goal:string}> $plan  Pages, with what each must do.
	 * @param list<array{title:string, path:string}> $pages Pages of the site for links.
	 */
	public static function research( array $site, array $plan, array $pages ): string {
		$asked = array_map( static fn( array $p ): string => '- ' . $p['title'] . ( '' !== $p['goal'] ? ': ' . $p['goal'] : '' ), $plan );
		return implode( "\n", array_merge( self::site_lines( $site, $pages ), array() === $asked ? array() : array( '', 'Pages of the site:' ), $asked ) );
	}

	/**
	 * Direction given to the image model for one photograph.
	 *
	 * The shot of the page, the look of the whole site and the shape of the slot are put together with the
	 * rules every photograph follows, so each image is described in full and all of them belong together.
	 *
	 * @param array{query:string, shot:string, alt:string} $image     What the page asks for.
	 * @param array<string, mixed>                         $direction Art direction, empty when there is none.
	 * @param string                                       $ratio     Shape, like 16:9.
	 * @param bool                                         $cutout    Whether the object is cut out from its ground afterwards.
	 * @param string                                       $color     Accent color of the site, as hex.
	 * @param string                                       $room      Where the words stand on the photograph, empty when none do.
	 */
	public static function image( array $image, array $direction, string $ratio, bool $cutout, string $color, string $room = '' ): string {
		$shot    = '' !== $image['shot'] ? $image['shot'] : $image['query'] . '. ' . $image['alt'];
		$look    = (string) ( $direction['photography'] ?? '' );
		$subject = (string) ( $direction['subject'] ?? '' );
		if ( $cutout ) {
			// The browser takes the ground away by its color, so the ground never has the color of the object.
			$ground = preg_match( '/green|vert|verde|grün|plant|leaf|leaves|olive|emerald|herb|salad|cactus|moss|foliage/i', $shot . ' ' . $subject ) ? array( 'magenta', '#FF00FF' ) : array( 'green', '#00FF00' );
			return implode(
				"\n\n",
				array_filter(
					array(
						'Product photograph of one single object, made to be cut out from its background.',
						'THE OBJECT. ' . $shot,
						'' !== $subject ? 'If the object is the subject described here, it has exactly this design, these materials and these colors: ' . $subject : '',
						sprintf( 'THE GROUND. The object floats in front of one perfectly flat, evenly lit, saturated pure %1$s ground, hex %2$s, the same %1$s from corner to corner. There is no floor, no horizon, no cast shadow on the ground, no gradient, no vignette, no reflection of the %1$s on the object, no prop and no second object. This %1$s never appears on the object itself.', ...$ground ),
						'THE FRAMING. The whole object is visible, with nothing cut by the edge of the image. It fills about 88 percent of the width or of the height, whichever comes first, and stands in the center with a thin margin of the ground all around it. The outline is sharp everywhere, even in the thinnest elements, and there is no motion blur and no soft edge. The view is the one that shows the object best, at the height of the object, with the straight lines kept straight.',
						'THE LIGHT. A large soft light from the upper left models the volume, a weaker one from the right opens the shadows, and a narrow strip light draws a clean highlight along the top edges. The exposure keeps detail in the whites and in the blacks. The colors are exact and dense, the materials are easy to recognize: the grain, the weave, the brushed metal, the glaze, the crust, whatever this object is made of.',
						'THE CAMERA. Medium format digital camera, 100 millimeter macro lens, f/11, tripod, focus stacked so the object is sharp from front to back. The result looks like the main photograph of a high end catalogue, retouched by hand: real, precise, with the small irregularities of a real object, and never like a 3D render, an illustration or a plastic model.',
						'NEVER. No text, no letters, no numbers, no logo, no brand, no label, no watermark, no signature, no frame, no border, no hand and no person, unless the description of the object asks for them. The proportions are right, each element is attached where it should be, and nothing is duplicated or missing.',
						'The shape of the image is ' . $ratio . '.',
					)
				)
			);
		}
		$framing = array(
			'16:9' => 'a wide horizontal frame, seen at the full width of a screen. The scene has three planes: something close and out of focus on one side, the subject in the middle distance, and a readable background. The main subject stands off center, on a third of the image, and one calm area with little detail is kept in the lower left third, where a headline will be set',
			'21:9' => 'a very wide panoramic frame, like a still from a film. The subject takes one third of the width and the rest is the place around it. Nothing important touches the top or the bottom edge, since the image can be cropped there',
			'3:2'  => 'a horizontal frame of a reportage camera. The subject is large, slightly off center, and the background tells where we are. There is some air on the side the subject looks at or moves toward',
			'4:3'  => 'a horizontal frame, close to the subject. The lower third of the image stays calm and rather dark, since a few words can be set on it. The subject is in the upper two thirds',
			'4:5'  => 'a vertical frame. The subject takes most of the height, the camera is close, and the lines of the place lead the eye from the bottom to the top. Nothing important stands against the edges, since the image can be cropped a little',
			'3:4'  => 'a tall vertical frame. One subject, whole, in the center, with the place readable behind it. Nothing important stands against the edges',
			'9:16' => 'a very tall and narrow frame. One subject stands from top to bottom in the middle, and the lower third is dark, since a large headline crosses it',
			'1:1'  => 'a square frame, very close to the subject. One material or one gesture fills the image, with a shallow depth of field',
		)[ $ratio ] ?? 'a frame that leaves some air around the subject';
		if ( '' !== $room ) {
			$framing = 'seen at the full width of a screen, with a readable background. ' . $room;
		}
		return implode(
			"\n\n",
			array_filter(
				array(
					'One real photograph for the website of a business, taken on location by an experienced editorial photographer.',
					'THE SHOT. ' . $shot,
					'' !== $look ? 'THE LOOK OF THE WHOLE SHOOT. All the photographs of this site come from the same two days with the same photographer, so this one follows this description: ' . $look : 'THE LOOK. Natural light from one side, soft and directional, with real shadows. A restrained palette taken from the materials of the place, dense but not saturated colors, and a fine film grain.',
					'THE ATTACHED PHOTOGRAPH. If one is attached, it comes from the same shoot. Take its light, its grading and its materials, and never its framing: this is another photograph, taken from somewhere else, and it shows only what the shot describes. A close view stays a close view.',
					'' !== $subject ? 'WHAT STAYS THE SAME. When the place, the product or the person described here appears in the shot, it is exactly this one: ' . $subject : '',
					'THE FRAMING. The shape of the image is ' . $ratio . ', ' . $framing . '. The horizon is level and the vertical lines are vertical. The composition is decided, with one clear subject and no clutter.',
					'THE CAMERA. Full frame digital camera with a fixed lens, handheld, at the distance and the height given in the shot. The focus is exactly on the subject, the blur behind it is the natural blur of a fast lens, and the highlights roll off softly. The exposure keeps detail in the brightest areas and lets the deepest shadows go dark. The grading is that of a printed magazine: neutral whites, dense blacks, true skin tones, no orange and teal effect and no exaggerated contrast.' . ( '' !== $color ? ' The color ' . $color . ' can come back once in the scene, on a small real object, only if it belongs there.' : '' ),
					'THE REALITY. Everything in the frame exists and has been used: surfaces have fingerprints, small scratches, folds, crumbs or drops of water, fabric has weight, wood has grain, and objects are not perfectly aligned. The number and the scale of things are plausible. The light has one coherent source and every shadow agrees with it. Reflections show what they should show.',
					'THE PEOPLE. If someone is in the shot, their age, their body and their clothes are the ones the shot describes. When it says nothing about them, they are an ordinary person of the trade or a visitor. They are adults unless the shot says otherwise, with natural skin, pores, small wrinkles and hair out of place, dressed for what they do. Unless the shot asks for something else, they are busy, seen from the side, from behind or cropped, and they do not pose, smile at the camera or look into the lens. Each hand has five fingers, is attached to an arm, and holds things the way a real hand does. If nobody is mentioned in the shot, nobody appears.',
					'NEVER. No text, no letters, no numbers, no sign, no logo, no brand, no label, no watermark, no signature, no frame, no border, no collage and no split image. No illustration, no 3D render, no plastic skin, no glow, no lens flare, no floating dust, no artificial fog. None of the usual stock images: no stack of stones, no orchid on a towel, no candle on a tray, no handshake, no crossed arms, no person pointing at a screen, no white studio with a plant.',
				)
			)
		);
	}

	/**
	 * The lines that describe the site.
	 *
	 * @param array<string, string>                  $site  Site.
	 * @param list<array{title:string, path:string}> $pages Pages.
	 * @return list<string>
	 */
	private static function site_lines( array $site, array $pages ): array {
		$language = (string) ( Direction::stored()['language'] ?? '' );
		$lines    = array(
			'Site name: ' . $site['name'],
			'Language: ' . ( '' !== $language ? $language : self::language() ),
			'What the owner says about the site: ' . ( '' !== $site['about'] ? $site['about'] : '(nothing, write what is true of any such business and invent no fact)' ),
		);
		if ( '' !== $site['audience'] ) {
			$lines[] = 'Visitors it is for: ' . $site['audience'];
		}
		if ( '' !== $site['style'] ) {
			$lines[] = 'Style the owner chose: ' . $site['style'];
		}
		if ( array() !== $pages ) {
			$lines[] = 'Pages of the site: ' . implode( ', ', array_map( static fn( array $p ): string => $p['title'] . ' (' . $p['path'] . ')', $pages ) );
		}
		return $lines;
	}

	/**
	 * Name of the site language, from the WordPress locale.
	 */
	private static function language(): string {
		// The site language, not the language of the person in the admin.
		$locale = get_locale();
		if ( function_exists( 'locale_get_display_name' ) ) {
			$name = locale_get_display_name( $locale, 'en' );
			if ( is_string( $name ) && '' !== $name ) {
				return $name;
			}
		}
		return $locale;
	}
}
