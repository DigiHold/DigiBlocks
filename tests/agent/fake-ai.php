<?php
/**
 * Plugin Name: DigiBlocks fake AI (development only)
 * Description: Answers the agent with a fixed page, so the local site runs the whole flow for free. Loaded only by .wp-env.json, and only when DIGIBLOCKS_AGENT_FAKE_AI is true.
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

// A flat landscape picture in two colors, so image steps run without an AI.
add_filter(
	'digiblocks_agent_pre_image',
	static function () {
		$image = imagecreatetruecolor( 1536, 864 );
		imagefill( $image, 0, 0, imagecolorallocate( $image, 74, 99, 245 ) );
		imagefilledellipse( $image, 1100, 430, 640, 640, imagecolorallocate( $image, 245, 222, 120 ) );
		ob_start();
		imagepng( $image );
		return array(
			'bytes' => (string) ob_get_clean(),
			'mime'  => 'image/png',
		);
	}
);
