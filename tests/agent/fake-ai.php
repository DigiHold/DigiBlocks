<?php
/**
 * Plugin Name: DigiBlocks fake AI (development only)
 * Description: Answers the agent with a fixed site, so the local site runs the whole flow for free. Loaded only by .wp-env.json, and only when DIGIBLOCKS_AGENT_FAKE_AI is true.
 *
 * @package DigiBlocks
 */

if ( ! defined( 'DIGIBLOCKS_AGENT_FAKE_AI' ) || ! DIGIBLOCKS_AGENT_FAKE_AI ) {
	return;
}

// Without any real key, pretend Claude and Gemini are connected so every role can be chosen.
// With real keys in Connectors, the list stays the real one (the fake answers still cost nothing).
add_filter( 'digiblocks_agent_connected_vendors', static fn( $vendors ) => $vendors ? $vendors : array( 'anthropic', 'google' ) );

add_filter(
	'digiblocks_agent_pre_text',
	static function ( $result, array $args ) {
		if ( ! empty( $args['web'] ) ) {
			return array(
				'text'       => "Visual direction: warm and calm, large photographs of the work, generous white space.\n\nHome: hero split with a photograph, features in three cards, text and image, testimonials, call to action.\n\nImages: real people at work in natural light, no text in the image.",
				'tokens_in'  => 18000,
				'tokens_out' => 1400,
				'searches'   => 4,
			);
		}
		$fields = $args['schema']['properties'] ?? array();
		$scenes = isset( $fields['look'], $fields['pages'] ) || isset( $fields['corrections'] ) || isset( $fields['sections']['items']['properties']['note'] ) || isset( $fields['section']['properties']['note'] );
		if ( $scenes ) {
			$site = json_decode( (string) file_get_contents( __DIR__ . '/fake-site.json' ), true );
			if ( isset( $fields['look'] ) ) {
				$answer = $site['direction'];
			} elseif ( isset( $fields['corrections'] ) ) {
				$answer = $site['review'];
				// What the critique was shown, for the test that reads it.
				update_option( 'digiblocks_fake_seen', array_map( 'strlen', $args['images'] ?? array() ), false );
			} elseif ( isset( $fields['sections'] ) ) {
				$titles = array_filter( array_keys( $site['pages'] ), static fn( $title ) => str_contains( $args['prompt'], 'Goal of ' . $title ) );
				$answer = array( 'sections' => $site['pages'][ reset( $titles ) ?: 'Accueil' ] );
			} else {
				$types  = $fields['section']['properties']['type']['enum'];
				$found  = array_filter( array_merge( ...array_values( $site['pages'] ) ), static fn( $section ) => in_array( $section['type'], $types, true ) );
				$answer = array( 'section' => array( 'heading' => 'Changed by the agent' ) + reset( $found ) );
			}
			return array(
				'text'       => wp_json_encode( $answer ),
				'tokens_in'  => 9000,
				'tokens_out' => 5000,
			);
		}
		$page     = json_decode( (string) file_get_contents( __DIR__ . '/fake-page.json' ), true );
		$sections = $page['sections'];
		if ( ! isset( $args['schema']['properties']['section'] ) ) {
			return array(
				'text'       => wp_json_encode( $page ),
				'tokens_in'  => 4800,
				'tokens_out' => 3600,
			);
		}
		// A change: the section in the prompt, made dark with a new heading.
		if ( preg_match( '/^(\{"type".*\})$/m', $args['prompt'], $match ) ) {
			$section            = json_decode( $match[1], true );
			$section['tone']    = 'dark';
			$section['heading'] = 'Changed by the agent: ' . $section['heading'];
		} else {
			preg_match( '/of type ([a-z]+)/', $args['prompt'], $type );
			$found   = array_values( array_filter( $sections, static fn( $s ) => $s['type'] === ( $type[1] ?? '' ) ) );
			$section = $found[0] ?? $sections[1];
		}
		return array(
			'text'       => wp_json_encode( array( 'section' => $section ) ),
			'tokens_in'  => 4300,
			'tokens_out' => 800,
		);
	},
	10,
	2
);

// A flat picture of two colors in the ratio asked for, on the ground of a cutout when there is one, so image steps run without an AI.
add_filter(
	'digiblocks_agent_pre_image',
	static function ( $result, array $args ) {
		list( $across, $down ) = array_map( 'intval', explode( ':', $args['ratio'] ?: '16:9' ) );
		$width  = $across >= $down ? 1600 : (int) round( 1600 * $across / $down );
		$height = $across >= $down ? (int) round( 1600 * $down / $across ) : 1600;
		$cutout = false !== stripos( $args['prompt'], '#00FF00' ) || false !== stripos( $args['prompt'], '#00B140' );
		$image  = imagecreatetruecolor( $width, $height );
		imagefill( $image, 0, 0, $cutout ? imagecolorallocate( $image, 0, 255, 0 ) : imagecolorallocate( $image, 74, 99, 130 ) );
		imagefilledellipse( $image, intdiv( $width, 2 ), intdiv( $height, 2 ), (int) ( $width * 0.6 ), (int) ( $height * 0.6 ), imagecolorallocate( $image, 200, 210, 220 ) );
		ob_start();
		imagepng( $image );
		return array(
			'bytes' => (string) ob_get_clean(),
			'mime'  => 'image/png',
		);
	},
	10,
	2
);
