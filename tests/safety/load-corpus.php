<?php
/**
 * Load the corpus into a site, for a fresh database. Pages that already
 * exist are left alone.
 *
 * Run as an administrator so the content is stored unfiltered, the way the
 * editor stored it: wp eval-file wp-content/dbsafety/load-corpus.php --user=admin
 */

$digiblocks_corpus_created = 0;

foreach ( glob( __DIR__ . '/corpus/*.json' ) as $digiblocks_corpus_file ) {
	$digiblocks_corpus_item = json_decode( file_get_contents( $digiblocks_corpus_file ), true );

	if ( get_page_by_path( $digiblocks_corpus_item['slug'], OBJECT, $digiblocks_corpus_item['postType'] ) ) {
		continue;
	}

	wp_insert_post(
		wp_slash(
			array(
				'post_type'    => $digiblocks_corpus_item['postType'],
				'post_name'    => $digiblocks_corpus_item['slug'],
				'post_title'   => $digiblocks_corpus_item['slug'],
				'post_status'  => 'publish',
				'post_content' => $digiblocks_corpus_item['content'],
			)
		),
		true
	);
	++$digiblocks_corpus_created;
}

WP_CLI::success( $digiblocks_corpus_created . ' corpus pages created.' );
