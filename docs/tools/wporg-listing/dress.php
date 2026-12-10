<?php
// Dresses the local dev site as the demo brand ODO: theme colors and fonts, header, footer, plugin settings. Local dev site only.
if ( 'http://localhost:8890' !== home_url() ) {
	echo "Wrong site, nothing done.\n";
	return;
}
$fonts = content_url( 'uploads/odo/' );
$styles = array(
	'version'                     => 3,
	'isGlobalStylesUserThemeJSON' => true,
	'settings'                    => array(
		'layout'     => array( 'contentSize' => '720px', 'wideSize' => '1320px' ),
		'color'      => array(
			'palette' => array(
				'theme' => array(
					array( 'color' => '#F1F1EF', 'name' => 'Base', 'slug' => 'base' ),
					array( 'color' => '#0D0D0F', 'name' => 'Contrast', 'slug' => 'contrast' ),
					array( 'color' => '#1F3BE0', 'name' => 'Accent 1', 'slug' => 'accent-1' ),
					array( 'color' => '#E6E6E3', 'name' => 'Accent 2', 'slug' => 'accent-2' ),
					array( 'color' => '#0D0D0F', 'name' => 'Accent 3', 'slug' => 'accent-3' ),
					array( 'color' => '#5D5F64', 'name' => 'Accent 4', 'slug' => 'accent-4' ),
					array( 'color' => '#FFFFFF', 'name' => 'Accent 5', 'slug' => 'accent-5' ),
					array( 'color' => '#0D0D0F24', 'name' => 'Accent 6', 'slug' => 'accent-6' ),
				),
			),
		),
		'typography' => array(
			'fontFamilies' => array(
				'custom' => array(
					array(
						'name'       => 'Schibsted Grotesk',
						'slug'       => 'schibsted-grotesk',
						'fontFamily' => '"Schibsted Grotesk", system-ui, sans-serif',
						'fontFace'   => array( array( 'fontFamily' => 'Schibsted Grotesk', 'fontStyle' => 'normal', 'fontWeight' => '400 900', 'fontDisplay' => 'swap', 'src' => array( $fonts . 'schibsted-grotesk-400-900.woff2' ) ) ),
					),
					array(
						'name'       => 'Geist Mono',
						'slug'       => 'geist-mono',
						'fontFamily' => '"Geist Mono", ui-monospace, monospace',
						'fontFace'   => array(
							array( 'fontFamily' => 'Geist Mono', 'fontStyle' => 'normal', 'fontWeight' => '400', 'fontDisplay' => 'swap', 'src' => array( $fonts . 'geist-mono-400.woff2' ) ),
							array( 'fontFamily' => 'Geist Mono', 'fontStyle' => 'normal', 'fontWeight' => '500', 'fontDisplay' => 'swap', 'src' => array( $fonts . 'geist-mono-500.woff2' ) ),
						),
					),
				),
			),
		),
	),
	'styles'                      => array(
		'css'        => 'body { -webkit-font-smoothing: antialiased; } .wp-site-blocks > footer { margin-block-start: 0; }',
		'color'      => array( 'background' => 'var:preset|color|base', 'text' => 'var:preset|color|contrast' ),
		'typography' => array( 'fontFamily' => 'var:preset|font-family|schibsted-grotesk', 'fontSize' => '18px', 'lineHeight' => '1.5', 'letterSpacing' => '0' ),
		'elements'   => array( 'heading' => array( 'typography' => array( 'fontFamily' => 'var:preset|font-family|schibsted-grotesk', 'fontWeight' => '800' ) ) ),
	),
);
$id = WP_Theme_JSON_Resolver::get_user_global_styles_post_id();
wp_update_post( array( 'ID' => $id, 'post_content' => wp_slash( wp_json_encode( $styles ) ) ) );
wp_clean_theme_json_cache();

$settings                      = (array) get_option( 'digiblocks_settings', array() );
$settings['content_width']     = '1320';
$settings['content_max_width'] = '92';
update_option( 'digiblocks_settings', $settings );

$brief           = (array) get_option( 'digiblocks_agent_brief', array() );
$brief['brand']  = '#1F3BE0';
$brief['preset'] = 'modern';
$brief['about']  = 'ODO makes electric bikes for the city. ODO One weighs 17.9 kg, rides up to 120 km on one charge and hides its battery, its lights and its tracker inside the frame. From €2,490, with test rides in Paris, Lyon, Berlin and Amsterdam.';
update_option( 'digiblocks_agent_brief', $brief );

update_option( 'blogname', 'ODO' );
update_option( 'blogdescription', 'Electric city bikes' );
wp_update_user( array( 'ID' => 1, 'display_name' => 'Hannah Keller' ) );
$links = '';
foreach ( array( 'The bike', 'Technology', 'Stores', 'Journal' ) as $label ) {
	$links .= '<!-- wp:navigation-link {"label":"' . $label . '","url":"#","kind":"custom"} /-->';
}
wp_update_post( array( 'ID' => 4, 'post_content' => $links ) );

$header = <<<'HTML'
<!-- wp:group {"align":"full","style":{"spacing":{"padding":{"top":"20px","bottom":"20px","left":"4vw","right":"4vw"}}},"layout":{"type":"constrained","contentSize":"1320px"}} -->
<div class="wp-block-group alignfull" style="padding-top:20px;padding-right:4vw;padding-bottom:20px;padding-left:4vw"><!-- wp:group {"layout":{"type":"flex","flexWrap":"nowrap","justifyContent":"space-between"}} -->
<div class="wp-block-group"><!-- wp:site-title {"level":0,"style":{"typography":{"fontSize":"30px","fontStyle":"normal","fontWeight":"900","letterSpacing":"-0.06em","lineHeight":"1"}}} /-->

<!-- wp:navigation {"ref":4,"overlayBackgroundColor":"base","overlayTextColor":"contrast","style":{"typography":{"fontSize":"16px","fontStyle":"normal","fontWeight":"500"},"spacing":{"blockGap":"38px"}},"layout":{"type":"flex","justifyContent":"center"}} /-->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button {"backgroundColor":"contrast","textColor":"base","style":{"border":{"radius":"999px"},"spacing":{"padding":{"top":"14px","bottom":"14px","left":"22px","right":"22px"}},"typography":{"fontSize":"15px","fontStyle":"normal","fontWeight":"600","lineHeight":"1"}}} -->
<div class="wp-block-button"><a class="wp-block-button__link has-base-color has-contrast-background-color has-text-color has-background has-custom-font-size wp-element-button" style="border-radius:999px;padding-top:14px;padding-right:22px;padding-bottom:14px;padding-left:22px;font-size:15px;font-style:normal;font-weight:600;line-height:1">Book a test ride</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:group --></div>
<!-- /wp:group -->
HTML;

$list = static function ( string $title, array $items ): string {
	$out = '<!-- wp:column --><div class="wp-block-column"><!-- wp:paragraph {"style":{"typography":{"fontSize":"15px","fontStyle":"normal","fontWeight":"600"}}} --><p style="font-size:15px;font-style:normal;font-weight:600">' . $title . '</p><!-- /wp:paragraph -->';
	$out .= '<!-- wp:paragraph {"textColor":"accent-4","style":{"typography":{"fontSize":"16px","lineHeight":"1.9"},"spacing":{"margin":{"top":"10px"}}}} --><p class="has-accent-4-color has-text-color" style="margin-top:10px;font-size:16px;line-height:1.9">' . implode( '<br>', $items ) . '</p><!-- /wp:paragraph --></div><!-- /wp:column -->';
	return $out;
};
$footer  = '<!-- wp:group {"align":"full","style":{"spacing":{"padding":{"top":"72px","bottom":"40px","left":"4vw","right":"4vw"},"margin":{"top":"0"}}},"layout":{"type":"constrained","contentSize":"1320px"}} --><div class="wp-block-group alignfull" style="margin-top:0;padding-top:72px;padding-right:4vw;padding-bottom:40px;padding-left:4vw">';
$footer .= '<!-- wp:columns {"style":{"spacing":{"blockGap":{"left":"40px","top":"32px"}}}} --><div class="wp-block-columns"><!-- wp:column {"width":"32%"} --><div class="wp-block-column" style="flex-basis:32%"><!-- wp:site-title {"level":0,"style":{"typography":{"fontSize":"30px","fontStyle":"normal","fontWeight":"900","letterSpacing":"-0.06em","lineHeight":"1"}}} /--></div><!-- /wp:column -->';
$footer .= $list( 'The bike', array( 'ODO One', 'ODO One Long', 'Accessories' ) ) . $list( 'Company', array( 'About', 'Journal', 'Careers' ) ) . $list( 'Help', array( 'Test rides', 'Service', 'Warranty' ) );
$footer .= '</div><!-- /wp:columns -->';
$footer .= '<!-- wp:group {"style":{"spacing":{"padding":{"top":"22px"},"margin":{"top":"56px"}},"border":{"top":{"color":"var:preset|color|accent-6","width":"1px"}}},"layout":{"type":"flex","flexWrap":"wrap","justifyContent":"space-between"}} --><div class="wp-block-group" style="border-top-color:var(--wp--preset--color--accent-6);border-top-width:1px;border-top-style:solid;margin-top:56px;padding-top:22px"><!-- wp:paragraph {"textColor":"accent-4","style":{"typography":{"fontSize":"14px"}}} --><p class="has-accent-4-color has-text-color" style="font-size:14px">© 2026 ODO Mobility</p><!-- /wp:paragraph --><!-- wp:paragraph {"textColor":"accent-4","style":{"typography":{"fontSize":"14px"}}} --><p class="has-accent-4-color has-text-color" style="font-size:14px">Designed in Lyon, assembled in Portugal</p><!-- /wp:paragraph --></div><!-- /wp:group -->';
$footer .= '</div><!-- /wp:group -->';

$made = array();
foreach ( array( 'header' => $header, 'footer' => $footer ) as $slug => $content ) {
	$existing = get_block_template( 'twentytwentyfive//' . $slug, 'wp_template_part' );
	if ( $existing && $existing->wp_id ) {
		wp_update_post( array( 'ID' => $existing->wp_id, 'post_content' => wp_slash( $content ) ) );
		$made[] = $existing->wp_id;
		continue;
	}
	$part = wp_insert_post( array( 'post_type' => 'wp_template_part', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => ucfirst( $slug ), 'post_content' => wp_slash( $content ) ) );
	wp_set_object_terms( $part, 'twentytwentyfive', 'wp_theme' );
	wp_set_object_terms( $part, $slug, 'wp_template_part_area' );
	$made[] = $part;
}
update_option( 'digiblocks_wporg_demo_parts', $made, false );
echo 'Dressed as ODO. Template parts: ' . implode( ',', $made ) . "\n";
