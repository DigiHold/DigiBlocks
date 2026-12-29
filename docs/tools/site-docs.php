<?php
/**
 * Publishes the guides written by site-docs.py under /docs/digiblocks/ and lists them first on that index page.
 * Run again, it updates the same pages and leaves the rest of the index as it is.
 *   wp eval-file site-docs.php <blocks-docs.json>
 *
 * @package DigiBlocks
 */

$data  = json_decode( (string) file_get_contents( $args[0] ), true );
$index = get_page_by_path( 'docs/digiblocks' );
if ( ! $index || empty( $data['pages'] ) ) {
	WP_CLI::error( 'The index page or the guides are missing.' );
}

foreach ( $data['pages'] as $guide ) {
	$found = get_page_by_path( 'docs/digiblocks/' . $guide['slug'] );
	$saved = wp_insert_post(
		wp_slash(
			array(
				'ID'            => $found ? $found->ID : 0,
				'post_type'     => 'page',
				'post_status'   => 'publish',
				'post_title'    => $guide['title'],
				'post_name'     => $guide['slug'],
				'post_parent'   => $index->ID,
				'post_author'   => (int) $index->post_author,
				'post_content'  => $guide['content'],
				'page_template' => 'docs',
			)
		),
		true
	);
	if ( is_wp_error( $saved ) ) {
		WP_CLI::error( $guide['slug'] . ': ' . $saved->get_error_message() );
	}
	WP_CLI::log( $saved . ' ' . get_permalink( $saved ) );
}

// The section of these guides is replaced when it is there, and added above the first section otherwise.
$heading = '<!-- wp:heading -->';
$content = preg_replace( '#<!-- wp:heading -->\s*<h2 class="wp-block-heading">AI Agent</h2>.*?(?=<!-- wp:heading -->)#s', '', $index->post_content );
$at      = strpos( $content, $heading );
if ( false === $at ) {
	WP_CLI::error( 'The index page has no section to put the guides above.' );
}
wp_update_post(
	array(
		'ID'           => $index->ID,
		'post_content' => wp_slash( substr( $content, 0, $at ) . $data['section'] . "\n\n" . substr( $content, $at ) ),
	)
);
WP_CLI::log( 'index ' . get_permalink( $index ) );
