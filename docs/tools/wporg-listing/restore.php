<?php
// Puts the local dev site back as it was before the WordPress.org screenshots: name, menu, theme styles, plugin settings, demo posts and template parts.
if ( 'http://localhost:8890' !== home_url() ) {
	echo "Wrong site, nothing done.\n";
	return;
}
foreach ( array( 'digiblocks_wporg_demo_posts', 'digiblocks_wporg_demo_parts' ) as $option ) {
	foreach ( (array) get_option( $option, array() ) as $id ) {
		wp_delete_post( (int) $id, true );
	}
	delete_option( $option );
}
$term = get_term_by( 'name', 'Journal', 'category' );
if ( $term ) {
	wp_delete_term( $term->term_id, 'category' );
}
update_option( 'blogname', 'DigiBlocks' );
update_option( 'blogdescription', '' );
wp_update_user( array( 'ID' => 1, 'display_name' => 'admin' ) );
wp_update_post( array( 'ID' => 4, 'post_content' => '<!-- wp:page-list /-->' ) );

// The theme goes back to its own colors and fonts.
$styles = WP_Theme_JSON_Resolver::get_user_global_styles_post_id();
wp_update_post( array( 'ID' => $styles, 'post_content' => wp_slash( '{"version": 3, "isGlobalStylesUserThemeJSON": true }' ) ) );
wp_clean_theme_json_cache();

$settings                      = (array) get_option( 'digiblocks_settings', array() );
$settings['content_width']     = '1200';
$settings['content_max_width'] = '90';
update_option( 'digiblocks_settings', $settings );

$brief          = (array) get_option( 'digiblocks_agent_brief', array() );
$brief['brand'] = '#FFEE58';
$brief['about'] = '';
update_option( 'digiblocks_agent_brief', $brief );

activate_plugin( 'digiblocks-pro/digiblocks-pro.php' );
echo "Restored.\n";
