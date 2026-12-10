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
			self::$catalog = $data;
		}
		return self::$catalog;
	}

	/**
	 * Schema of a page answer, or of a single section answer.
	 *
	 * @param string $kind page or section.
	 * @return array<string, mixed>
	 */
	public static function schema( string $kind ): array {
		$catalog = self::catalog();
		$string  = array( 'type' => 'string' );
		$object  = static fn( array $properties ): array => array(
			'type'                 => 'object',
			'properties'           => $properties,
			'required'             => array_keys( $properties ),
			'additionalProperties' => false,
		);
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
					'enum' => array_keys( (array) $catalog['sections'] ),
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
	 * System instruction: the rules and the list of sections.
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
		foreach ( (array) $catalog['sections'] as $type => $section ) {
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
	 * Request for a whole page.
	 *
	 * @param array<string, string>                  $site  name, about, audience, style.
	 * @param array<string, string>                  $page  title, goal.
	 * @param list<array{title:string, path:string}> $pages Pages of the site.
	 * @param string                                 $plan  Design plan of the research, empty when there is none.
	 */
	public static function page( array $site, array $page, array $pages, string $plan = '' ): string {
		return implode(
			"\n",
			array_merge(
				self::site_lines( $site, $pages, $plan ),
				array(
					'',
					'Write this page:',
					'Title: ' . $page['title'],
					'' !== $page['goal'] ? 'What it must do: ' . $page['goal'] : 'What it must do: what a visitor expects from a page with this title on this site.',
				)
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
	 * @param string                                 $plan        Design plan of the research, empty when there is none.
	 */
	public static function section( array $site, string $page_title, array $section, string $instruction, array $pages, string $plan = '' ): string {
		$is_new = count( $section ) <= 1;
		return implode(
			"\n",
			array_merge(
				self::site_lines( $site, $pages, $plan ),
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
	 * Instruction of the research model.
	 */
	public static function research_system(): string {
		$types = array();
		foreach ( self::catalog()['sections'] as $type => $section ) {
			$types[] = '- ' . $type . ' (' . $section['label'] . '): ' . $section['use'];
		}
		return implode(
			"\n",
			array(
				'You are a web designer who prepares the design of a small business site before it is built with blocks.',
				'First search the web for a few well designed sites of the same trade and, when the owner gave one, the same area. Look at how they order their pages, what they show first, how they use photographs and what visitors of this trade want to see.',
				'Then write a design plan for this site only, in plain text under 700 words, in English, with no Markdown table:',
				'1. Visual direction: the mood, how dense or airy, how photographs are used.',
				'2. For each page asked: its sections in order, each with its type from the list below, its layout (hero: centered or split; content: image-left or image-right) and its tone (light, muted, dark or brand), and one line on what it says.',
				'3. Images: what each photograph shows (real scenes of this trade, no text, no logo).',
				'Section types you can use:',
				implode( "\n", $types ),
				'Never copy text, names or claims from other sites. Never state facts about the owner that the owner did not give. Do not name the sites you studied.',
			)
		);
	}

	/**
	 * Request of the research: the site and every page to plan.
	 *
	 * @param array<string, string>                  $site  name, about, audience, style.
	 * @param list<array{title:string, goal:string}> $plan  Pages to plan, with what each must do.
	 * @param list<array{title:string, path:string}> $pages Pages of the site for links.
	 */
	public static function research( array $site, array $plan, array $pages ): string {
		$asked = array_map( static fn( array $p ): string => '- ' . $p['title'] . ( '' !== $p['goal'] ? ': ' . $p['goal'] : '' ), $plan );
		return implode( "\n", array_merge( self::site_lines( $site, $pages ), array( '', 'Pages to plan:' ), $asked ) );
	}

	/**
	 * Description of one photograph for the image model.
	 *
	 * @param string        $query  What the section's photograph shows.
	 * @param string        $alt    Its alternative text.
	 * @param string        $plan   Design plan, empty when there is none.
	 * @param list<string>  $colors Main colors of the site, as hex.
	 */
	public static function image( string $query, string $alt, string $plan, array $colors ): string {
		$direction = '';
		if ( '' !== $plan && preg_match( '/Images?:(.{0,600})/is', $plan, $match ) ) {
			$direction = trim( $match[1] );
		}
		return implode(
			' ',
			array_filter(
				array(
					'A realistic landscape photograph for a website section: ' . $query . '.',
					'' !== $alt && $alt !== $query ? 'It shows: ' . $alt . '.' : '',
					'' !== $direction ? 'Art direction: ' . $direction : '',
					array() !== $colors ? 'Let these colors of the site appear naturally in the scene: ' . implode( ', ', array_slice( $colors, 0, 3 ) ) . '.' : '',
					'Natural light, real materials, no text, no letters, no logo, no watermark, no frame.',
				)
			)
		);
	}

	/**
	 * The lines that describe the site.
	 *
	 * @param array<string, string>                  $site  Site.
	 * @param list<array{title:string, path:string}> $pages Pages.
	 * @param string                                 $plan  Design plan, empty when there is none.
	 * @return list<string>
	 */
	private static function site_lines( array $site, array $pages, string $plan = '' ): array {
		$lines = array(
			'Site name: ' . $site['name'],
			'Language: ' . self::language(),
			'What the owner says about the site: ' . ( '' !== $site['about'] ? $site['about'] : '(nothing, write a neutral page and use placeholders)' ),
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
		if ( '' !== $plan ) {
			$lines[] = '';
			$lines[] = 'Design plan to follow, written after a study of sites of the same trade (follow its order, layouts and tones for this page; it is never page text):';
			$lines[] = $plan;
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
