<?php
/**
 * The art direction of the site: what the agent decided from the few words of the owner.
 *
 * It is written once by the AI, cleaned here, kept with the brief, then followed by every page,
 * every photograph and every later change.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * Cleans, stores and describes the direction.
 */
final class Direction {

	private const KEY = 'direction';

	/**
	 * Choices of the look, the first one being the default.
	 */
	public const CHOICES = array(
		'displayCase' => array( 'none', 'uppercase' ),
		'tracking'    => array( 'normal', 'tight', 'wide' ),
		'scale'       => array( 'large', 'monumental', 'quiet' ),
		'corners'     => array( 'sharp', 'soft', 'round' ),
		'buttons'     => array( 'square', 'soft', 'pill' ),
		'density'     => array( 'airy', 'dense' ),
		'motion'      => array( 'calm', 'lively' ),
		'passage'     => array( 'cover', 'recede', 'uncover', 'melt', 'frame', 'lift', 'slide', 'lean', 'focus', 'slats', 'plain' ),
		'reveal'      => array( 'rise', 'side', 'dissolve', 'iris' ),
		'header'      => array( 'bar', 'split', 'panel', 'sign' ),
		'footer'      => array( 'deep', 'paper' ),
	);

	public const COLORS = array( 'ground', 'tint', 'ink', 'accent', 'deep' );

	/**
	 * Contact details the owner may have given.
	 */
	public const CONTACT = array( 'address', 'phone', 'email', 'hours' );

	/**
	 * Words of the contact form, in the language of the site.
	 */
	public const FORM = array( 'name', 'email', 'message', 'send', 'thanks', 'failure', 'subscribed' );

	/**
	 * Fonts the look can use.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	public static function fonts(): array {
		static $fonts = null;
		if ( null === $fonts ) {
			$raw   = file_get_contents( __DIR__ . '/../fonts.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local bundled file.
			$fonts = (array) json_decode( (string) $raw, true );
		}
		return $fonts;
	}

	/**
	 * The saved direction, empty when none was written.
	 *
	 * @return array<string, mixed>
	 */
	public static function stored(): array {
		$brief = (array) get_option( Rest::BRIEF, array() );
		return is_array( $brief[ self::KEY ] ?? null ) ? $brief[ self::KEY ] : array();
	}

	/**
	 * Keeps the direction with the brief.
	 *
	 * @param array<string, mixed> $direction Cleaned direction, empty to forget it.
	 */
	public static function save( array $direction ): void {
		$brief = (array) get_option( Rest::BRIEF, array() );
		$last  = self::stored();
		if ( array() !== $last && $last['concept'] !== ( $direction['concept'] ?? '' ) ) {
			// What was already proposed, so the next one goes elsewhere.
			$brief['made'] = array_slice( array_merge( (array) ( $brief['made'] ?? array() ), array( self::summary( $last ) ) ), -5 );
		}
		$opening = $direction['pages'][0]['scenes'][0] ?? array();
		if ( array() !== $opening ) {
			$brief['openings'] = array_slice( array_values( array_unique( array_merge( (array) ( $brief['openings'] ?? array() ), array( trim( $opening['type'] . ' ' . $opening['layout'] ) ) ) ) ), -8 );
		}
		if ( array() === $direction ) {
			unset( $brief[ self::KEY ] );
		} else {
			$brief[ self::KEY ] = $direction;
		}
		update_option( Rest::BRIEF, $brief, false );
	}

	/**
	 * One line that recalls a direction.
	 *
	 * @param array<string, mixed> $direction Saved direction.
	 */
	private static function summary( array $direction ): string {
		$look = $direction['look'];
		return sprintf(
			'%1$s Headlines in %2$s, ground %3$s, accent %4$s. Home page: %5$s.',
			$direction['concept'],
			$look['display'],
			$look['palette']['ground'] ?? '',
			$look['palette']['accent'] ?? '',
			implode( ', ', array_map( static fn( array $scene ): string => trim( $scene['type'] . ' ' . ( $scene['layout'] ?? '' ) ), $direction['pages'][0]['scenes'] ?? array() ) )
		);
	}

	/**
	 * A few of the names of a list, in a random order.
	 *
	 * @param list<string> $names Names.
	 * @param int          $count How many.
	 * @return list<string>
	 */
	private static function some( array $names, int $count ): array {
		shuffle( $names );
		return array_slice( $names, 0, $count );
	}

	/**
	 * The first screens this site can take: the ones it already had are left out.
	 */
	private static function openings(): string {
		$had   = (array) ( ( (array) get_option( Rest::BRIEF, array() ) )['openings'] ?? array() );
		$left  = static fn( array $names ): array => array_values( array_diff( $names, $had ) ) ?: $names;
		$own   = self::some( $left( array( 'letters', 'triptych', 'wall', 'orbit', 'reel', 'stage', 'collage', 'poster', 'split left', 'split right' ) ), 3 );
		$photo = self::some( $left( array( 'cinema high', 'cinema middle', 'cinema tower', 'cinema apart', 'cinema corner' ) ), 2 );
		return '- Opening of the home page, with its layout: ' . implode( ', or ', $own ) . '. Take cinema only when the owner asks for one full screen photograph, and then ' . implode( ' or ', $photo ) . ', whichever leaves free the place they describe.';
	}

	/**
	 * What lies on the table of the art director for this site. Two sites never start from the same choices,
	 * and a site made again never comes back to what was already proposed.
	 *
	 * @return list<string>
	 */
	public static function table(): array {
		$faces = array();
		foreach ( array( 'serif' => 3, 'sans' => 4, 'condensed' => 2, 'wide' => 1 ) as $kind => $count ) {
			$faces = array_merge( $faces, self::some( array_keys( array_filter( self::fonts(), static fn( array $font ): bool => $kind === $font['kind'] && 'text' !== $font['use'] ) ), $count ) );
		}
		$grounds = array( 'white or a light tinted grey', 'a light color taken from the subject', 'a strong saturated color', 'a deep color', 'nearly black' );
		$moments = self::some( array( 'chapters', 'stack', 'rail', 'bento', 'index' ), 2 );
		$lines   = array(
			'',
			'On the table for this site. Choose from it, so this site does not look like the last one of the same trade. Leave it only for something the owner asked for:',
			'- Where the idea starts: ' . implode( ', or ', self::some( array( 'a material and what it does with time', 'a gesture of the trade, followed from start to end', 'a tool or an object that nobody notices', 'a sound or a silence', 'a color that belongs to this trade and that no competitor uses', 'the first minute of a visitor', 'what happens before the doors open', 'something cut, opened or seen from very close', 'the place around the building', 'a printed object of the trade, such as a ticket, a label or a card' ), 3 ) ) . '. A ray of light, golden hour or the seasons are the ideas everyone has.',
			'- Headline faces: ' . implode( ', ', $faces ) . '.',
			'- Ground: ' . implode( ', or ', self::some( $grounds, 2 ) ) . '.',
			self::openings(),
			'- First great moment of the home page: ' . implode( ' or ', $moments ) . '. Second one: ' . implode( ' or ', self::some( array_values( array_diff( array( 'panorama', 'index', 'rail', 'chapters', 'mosaic' ), $moments ) ), 2 ) ) . '.',
			'- passage: ' . self::some( array_diff( self::CHOICES['passage'], array( 'plain' ) ), 1 )[0] . '. reveal: ' . self::some( self::CHOICES['reveal'], 1 )[0] . '. header: ' . implode( ' or ', self::some( self::CHOICES['header'], 2 ) ) . '. corners: ' . implode( ' or ', self::some( self::CHOICES['corners'], 2 ) ) . '.',
		);
		$brief = (array) get_option( Rest::BRIEF, array() );
		$made  = (array) ( $brief['made'] ?? array() );
		$last  = self::stored();
		if ( array() !== $last ) {
			$made[] = self::summary( $last );
		}
		if ( array() !== $made ) {
			$lines[] = '';
			$lines[] = 'Already proposed for this site. Go somewhere else: another idea, another place or another light, another headline face, another ground, another accent, another order of scenes.';
			foreach ( $made as $one ) {
				$lines[] = '- ' . $one;
			}
		}
		return $lines;
	}

	/**
	 * The look the browser builds the scenes with, or null when there is none.
	 *
	 * @return array<string, mixed>|null
	 */
	public static function look(): ?array {
		$direction = self::stored();
		return is_array( $direction['look'] ?? null ) ? $direction['look'] + array( 'words' => $direction['form'] ?? array() ) : null;
	}

	/**
	 * Keeps only what the agent knows how to follow.
	 *
	 * @param array<string, mixed> $raw   Answer of the AI, or a direction the owner edited.
	 * @param list<string>         $asked Titles of the pages the owner chose, empty when the agent chooses.
	 * @return array<string, mixed> Direction, empty when it cannot be used.
	 */
	public static function clean( array $raw, array $asked = array() ): array {
		$line  = static fn( $value, int $length ): string => mb_substr( trim( sanitize_text_field( is_scalar( $value ) ? (string) $value : '' ) ), 0, $length );
		$text  = static fn( $value, int $length ): string => mb_substr( trim( sanitize_textarea_field( is_scalar( $value ) ? (string) $value : '' ) ), 0, $length );
		$fonts = self::fonts();
		$given = (array) ( $raw['look'] ?? array() );
		$look  = array(
			'palette' => array(),
			'display' => isset( $fonts[ $given['display'] ?? '' ] ) ? $given['display'] : 'Schibsted Grotesk',
			'body'    => isset( $fonts[ $given['body'] ?? '' ] ) && 'display' !== $fonts[ $given['body'] ]['use'] ? $given['body'] : 'Hanken Grotesk',
		);
		foreach ( self::COLORS as $name ) {
			$color = sanitize_hex_color( (string) ( $given['palette'][ $name ] ?? $given[ $name ] ?? '' ) );
			if ( $color ) {
				$look['palette'][ $name ] = $color;
			}
		}
		$look['displayWeight'] = (int) ( $given['displayWeight'] ?? $fonts[ $look['display'] ]['weight'] );
		foreach ( self::CHOICES as $name => $choices ) {
			$look[ $name ] = in_array( $given[ $name ] ?? '', $choices, true ) ? $given[ $name ] : $choices[0];
		}

		$scenes = Prompts::scenes();
		$pages  = array();
		foreach ( array_slice( (array) ( $raw['pages'] ?? array() ), 0, 12 ) as $i => $page ) {
			$title = $line( $page['title'] ?? '', 120 );
			if ( '' === $title ) {
				continue;
			}
			$plan = array();
			foreach ( array_slice( (array) ( $page['scenes'] ?? array() ), 0, 14 ) as $scene ) {
				$type = (string) ( $scene['type'] ?? '' );
				if ( ! isset( $scenes[ $type ] ) ) {
					continue;
				}
				$plan[] = array(
					'type'    => $type,
					'layout'  => in_array( $scene['layout'] ?? '', (array) ( $scenes[ $type ]['layouts'] ?? array() ), true ) ? $scene['layout'] : '',
					'tone'    => isset( Prompts::scene_tones()[ $scene['tone'] ?? '' ] ) ? $scene['tone'] : 'paper',
					'purpose' => $line( $scene['purpose'] ?? '', 900 ),
					'menu'    => $line( $scene['menu'] ?? '', 24 ),
				);
			}
			if ( array() !== $plan ) {
				$pages[] = array(
					'title'  => $title,
					'goal'   => $line( $page['goal'] ?? '', 800 ),
					'home'   => 0 === $i,
					'scenes' => $plan,
				);
			}
		}
		if ( array() === $pages || count( $look['palette'] ) < 3 ) {
			return array();
		}
		// The titles the owner chose stay as they wrote them.
		foreach ( $asked as $i => $title ) {
			if ( isset( $pages[ $i ] ) ) {
				$pages[ $i ]['title'] = $title;
			}
		}

		$pages = array_slice( $pages, 0, array() === $asked ? 8 : count( $asked ) );
		// The menu leads to the pages, or to the scenes of the only page.
		if ( count( $pages ) > 1 ) {
			foreach ( $pages as $i => $page ) {
				$pages[ $i ]['scenes'] = array_map( static fn( array $scene ): array => array( 'menu' => '' ) + $scene, $page['scenes'] );
			}
		}

		$brand   = (array) ( $raw['brand'] ?? array() );
		$contact = array();
		foreach ( self::CONTACT as $name ) {
			$contact[ $name ] = $line( $raw['contact'][ $name ] ?? '', 200 );
		}
		$form = array();
		foreach ( self::FORM as $name ) {
			$form[ $name ] = $line( $raw['form'][ $name ] ?? '', 160 );
		}
		return array(
			'language'    => $line( $raw['language'] ?? '', 40 ),
			'brand'       => array(
				'name'     => $line( $brand['name'] ?? '', 60 ),
				'invented' => ! empty( $brand['invented'] ),
				'tagline'  => $line( $brand['tagline'] ?? '', 140 ),
			),
			'brief'       => $text( $raw['brief'] ?? '', 12000 ),
			'concept'     => $line( $raw['concept'] ?? '', 400 ),
			'signature'   => $line( $raw['signature'] ?? '', 800 ),
			'photography' => $line( $raw['photography'] ?? '', 1600 ),
			'subject'     => $line( $raw['subject'] ?? '', 900 ),
			'closing'     => $line( $raw['closing'] ?? '', 140 ),
			'action'      => $line( $raw['action'] ?? '', 40 ),
			'actionTo'    => $line( $raw['actionTo'] ?? '', 24 ),
			'contact'     => $contact,
			'form'        => $form,
			'look'        => $look,
			'pages'       => $pages,
			'missing'     => array_values( array_filter( array_map( static fn( $item ): string => $line( $item, 160 ), array_slice( (array) ( $raw['missing'] ?? array() ), 0, 12 ) ) ) ),
		);
	}

	/**
	 * Lines that remind the AI of the direction when it writes or changes a page.
	 *
	 * @param string $title Title of the page, to give its plan.
	 * @return list<string>
	 */
	public static function lines( string $title = '' ): array {
		$direction = self::stored();
		if ( array() === $direction ) {
			return array();
		}
		$lines = array(
			'',
			'The art direction, to follow to the letter:',
			'Business: ' . $direction['brand']['name'] . ( '' !== $direction['brand']['tagline'] ? '. ' . $direction['brand']['tagline'] : '' ),
			'Idea of the site: ' . $direction['concept'],
			'Signature: ' . $direction['signature'],
			'Brief: ' . $direction['brief'],
			'Look of every photograph: ' . $direction['photography'],
			'Subject that stays the same in the photographs: ' . $direction['subject'],
			'Main action of the site: ' . $direction['action'],
		);
		$facts = array_filter( $direction['contact'] );
		$lines[] = array() === $facts ? 'Contact details: the owner gave none, so write none.' : 'Contact details the owner gave: ' . (string) wp_json_encode( $facts, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES );
		foreach ( $direction['pages'] as $page ) {
			$lines[] = 'Page ' . $page['title'] . ': ' . implode( ', ', array_column( $page['scenes'], 'type' ) );
		}
		$links = array();
		foreach ( 1 === count( $direction['pages'] ) ? $direction['pages'][0]['scenes'] : array() as $scene ) {
			$word = (string) ( $scene['menu'] ?? '' );
			if ( '' !== $word || in_array( $scene['type'], array( 'signup', 'reach', 'visit' ), true ) ) {
				$links[] = trim( $word . ' ' . $scene['type'] ) . ' (/#' . sanitize_title( '' !== $word ? $word : $scene['type'] ) . ')';
			}
		}
		if ( array() !== $links ) {
			$lines[] = 'The site has one page, so every button and link leads to one of its scenes, the one its words promise: ' . implode( ', ', $links );
		}
		$plan = self::plan( $title );
		if ( null !== $plan ) {
			$lines[] = '';
			$lines[] = 'Scenes of this page, in this order, with these tones. Write each one, once:';
			foreach ( $plan['scenes'] as $i => $scene ) {
				$lines[] = ( $i + 1 ) . '. ' . $scene['type'] . ( empty( $scene['layout'] ) ? '' : ' (layout ' . $scene['layout'] . ')' ) . ' on ' . $scene['tone'] . ': ' . $scene['purpose'];
			}
		}
		return $lines;
	}

	/**
	 * The plan of a page.
	 *
	 * @param string $title Title of the page.
	 * @return array{title:string, goal:string, home:bool, scenes:list<array{type:string, tone:string, purpose:string}>}|null
	 */
	public static function plan( string $title ): ?array {
		foreach ( (array) ( self::stored()['pages'] ?? array() ) as $page ) {
			if ( 0 === strcasecmp( $page['title'], $title ) ) {
				return $page;
			}
		}
		return null;
	}
}
