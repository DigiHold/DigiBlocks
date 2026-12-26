<?php
/**
 * Structured data of the FAQ block, on a site that runs DigiBlocks: wp eval-file tests/faq-schema.php
 *
 * It creates a page for each case, reads what the page declares, then deletes the page.
 *
 * @package DigiBlocks
 */

// phpcs:disable WordPress.Security.EscapeOutput, WordPress.WP.AlternativeFunctions -- A test run from the command line.

$item  = static function ( $title, $content ) {
	return array(
		'title'   => $title,
		'content' => $content,
	);
};
$block = static function ( $id, $items, $more = array() ) {
	$html = '';
	foreach ( $items as $entry ) {
		$html .= '<div class="digiblocks-faq-item">' . $entry['title'] . $entry['content'] . '</div>';
	}
	return serialize_block(
		array(
			'blockName'    => 'digiblocks/faq',
			'attrs'        => array_merge(
				array(
					'id'    => $id,
					'items' => $items,
				),
				$more
			),
			'innerBlocks'  => array(),
			'innerContent' => array( '<div class="' . $id . '">' . $html . '</div>' ),
		)
	);
};
$read  = static function ( $content ) {
	$id = wp_insert_post(
		array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_title'   => 'FAQ data',
			'post_content' => wp_slash( $content ),
		)
	);
	// The page goes through the hooks of a real visit.
	query_posts( array( 'page_id' => $id ) ); // phpcs:ignore WordPress.WP.DiscouragedFunctions.query_posts_query_posts
	do_blocks( get_post( $id )->post_content );
	ob_start();
	DigiBlocks_FAQ_Schema::print_schema();
	$html = ob_get_clean();
	wp_reset_query(); // phpcs:ignore WordPress.WP.DiscouragedFunctions.wp_reset_query_wp_reset_query
	$script = DIGIBLOCKS_ASSETS_DIR . '/digiblocks-' . $id . '.js';
	$js     = file_exists( $script ) ? file_get_contents( $script ) : '';
	wp_delete_post( $id, true );
	preg_match_all( '#<script type="application/ld\+json"[^>]*>(.*?)</script>#s', $html, $found );
	return array( array_map( static fn( $json ) => json_decode( $json, true ), $found[1] ), $js );
};

$failed = 0;
$check  = static function ( $label, $ok ) use ( &$failed ) {
	$failed += $ok ? 0 : 1;
	echo ( $ok ? 'ok      ' : 'FAILED  ' ) . $label . PHP_EOL;
};

$first  = array( $item( 'Is it <em>free</em>?', '<p>Yes &amp; no.</p><p>Read &lt;b&gt; the plans.</p>' ), $item( 'Empty answer', '' ) );
$second = array( $item( 'Is it free?', 'A second answer' ), $item( 'Où ça ? "Ici"', 'Là</script><script>alert(1)</script>' ) );

list( $nodes, $js ) = $read( $block( 'digi-a', $first ) );
$check( 'one block, one FAQPage', 1 === count( $nodes ) && 'FAQPage' === $nodes[0]['@type'] );
$check( 'a question without an answer is left out', 1 === count( $nodes[0]['mainEntity'] ) );
$check( 'plain text, with a space between paragraphs', 'Is it free?' === $nodes[0]['mainEntity'][0]['name'] && 'Yes & no. Read <b> the plans.' === $nodes[0]['mainEntity'][0]['acceptedAnswer']['text'] );
$check( 'the generated script opens the answers', false !== strpos( $js, 'digiblocks-faq-item' ) );
$check( 'the generated script declares nothing', false === strpos( $js, 'schema' ) );

list( $nodes ) = $read( $block( 'digi-a', $first ) . $block( 'digi-b', $second ) );
$check( 'two blocks, one FAQPage with each question once', 1 === count( $nodes ) && array( 'Is it free?', 'Où ça ? "Ici"' ) === array_column( $nodes[0]['mainEntity'], 'name' ) );
$check( 'a script tag in an answer stays out of the page', false === strpos( wp_json_encode( $nodes ), 'alert' ) );

list( $nodes ) = $read( '<!-- wp:html --><script type="application/ld+json">{"@type": "FAQPage"}</script><!-- /wp:html -->' . $block( 'digi-a', $first ) );
$check( 'a page that already holds a FAQPage gets no second one', array() === $nodes );

list( $nodes ) = $read( '<!-- wp:code --><pre class="wp-block-code"><code>&lt;script type="application/ld+json"&gt;{"@type": "FAQPage"}</code></pre><!-- /wp:code -->' . $block( 'digi-a', $first ) );
$check( 'an example of FAQ data in a Code block changes nothing', 1 === count( $nodes ) );

list( $nodes ) = $read( $block( 'digi-a', $first ) . $block( 'digi-c', $second, array( 'schemaType' => 'QAPage', 'schemaName' => 'Main question' ) ) ); // phpcs:ignore WordPress.Arrays.ArrayDeclarationSpacing
$check( 'the Q&A schema keeps its own QAPage', array( 'QAPage', 'FAQPage' ) === array_column( $nodes, '@type' ) && 'Main question' === $nodes[0]['mainEntity']['name'] && 2 === $nodes[0]['mainEntity']['answerCount'] );

list( $nodes ) = $read( '<!-- wp:paragraph --><p>No question here.</p><!-- /wp:paragraph -->' );
$check( 'a page without a FAQ block declares nothing', array() === $nodes );

add_filter( 'digiblocks_enable_schema_markup', '__return_false' );
list( $nodes ) = $read( $block( 'digi-a', $first ) );
$check( 'structured data switched off, nothing is declared', array() === $nodes );
remove_filter( 'digiblocks_enable_schema_markup', '__return_false' );

// A script written by an older version, with and without its comment and line breaks.
$open = "document.addEventListener('DOMContentLoaded', function() { open(); });";
$old  = "document.addEventListener('DOMContentLoaded', function() {\n\tconst schemaData = {\"text\":\"a }); b\"};\n\tconst schemaScript = document.createElement('script');\n\tschemaScript.id = 'digiblocks-faq-schema-digi-a';\n\tdocument.head.appendChild(schemaScript);\n});";
$file = DIGIBLOCKS_ASSETS_DIR . '/digiblocks-faq-test.js';
foreach ( array( $open . "\n// Add Schema Markup\n" . $old . "\n" . $open, $open . ' ' . preg_replace( '/\s+/', ' ', $old ) . ' ' . $open ) as $i => $script ) {
	file_put_contents( $file, $script );
	chmod( $file, 0644 );
	delete_option( DigiBlocks_FAQ_Schema::OPTION );
	DigiBlocks_FAQ_Schema::clean_scripts();
	clearstatcache();
	$check( 'old script ' . ( $i + 1 ) . ' keeps its own code only', preg_replace( '/\s+/', '', $open . $open ) === preg_replace( '/\s+/', '', file_get_contents( $file ) ) );
	$check( 'old script ' . ( $i + 1 ) . ' keeps its permissions', 0644 === ( fileperms( $file ) & 0777 ) );
	unlink( $file );
}
$check( 'the cleaning runs once', DIGIBLOCKS_VERSION === get_option( DigiBlocks_FAQ_Schema::OPTION ) );

echo $failed ? "$failed failed" . PHP_EOL : 'All passed' . PHP_EOL;
exit( $failed ? 1 : 0 );
