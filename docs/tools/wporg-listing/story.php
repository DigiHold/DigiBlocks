<?php
// The ODO story page for the two DigiBlocks Pro screenshots: a timeline and the latest posts. Waiting sections again, built by the editor. No AI is called.
if ( 'http://localhost:8890' !== home_url() ) {
	return;
}
use DigiBlocks\Agent\Pending;

// Three journal posts, each with one of the ODO photographs.
$posts = array(
	array( 'Why we chose a belt over a chain', 469, 'A carbon belt runs clean for 30,000 km. Here is what it changed in the frame, and what it costs us on each bike.' ),
	array( 'A headlight that never stays at home', 470, 'We set the light into the stem and wired it to the main battery. It took 14 prototypes to keep the beam off the front wheel.' ),
	array( '12 minutes across Lyon at 8 in the morning', 471, 'We rode the same 4 km by car, by tram and on an ODO One for a week. The bike won every single day.' ),
);
// Posts and page of an earlier run go first.
foreach ( (array) get_option( 'digiblocks_wporg_demo_posts', array() ) as $old ) {
	wp_delete_post( (int) $old, true );
}
$made = array();
$term = wp_insert_term( 'Journal', 'category' );
$cat  = is_wp_error( $term ) ? (int) $term->get_error_data() : (int) $term['term_id'];
foreach ( $posts as $i => $post ) {
	$id = wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_title' => $post[0], 'post_excerpt' => $post[2], 'post_content' => '<!-- wp:paragraph --><p>' . $post[2] . '</p><!-- /wp:paragraph -->', 'post_category' => array( $cat ), 'post_author' => 1, 'post_date' => gmdate( 'Y-m-d H:i:s', time() - $i * 86400 - 3600 ) ) );
	set_post_thumbnail( $id, $post[1] );
	$made[] = $id;
}
update_option( 'digiblocks_wporg_demo_posts', $made, false );

$sections = array(
	array( 'type' => 'hero', 'tone' => 'light', 'layout' => 'centered', 'eyebrow' => '', 'heading' => 'Six years on one frame', 'text' => 'ODO started in a small workshop in Lyon in 2020. We wanted a city bike with nothing left to steal and nothing left to oil.', 'buttons' => array() ),
	array(
		'type'    => 'timeline',
		'tone'    => 'light',
		'eyebrow' => '',
		'heading' => 'From a sketch to your street',
		'text'    => 'Every ODO since the first one shares the same idea, and each year took one more thing off the outside of the frame.',
		'items'   => array(
			array( 'role' => '2020', 'title' => 'A sketch on a workshop wall', 'text' => 'Two engineers draw a frame that holds the battery, the lights and the cables inside its tubes.' ),
			array( 'role' => '2022', 'title' => 'The first 50 bikes', 'text' => 'The first series sells out in Lyon in 9 days, and every rider gets a call after a month on the road.' ),
			array( 'role' => '2023', 'title' => 'The belt replaces the chain', 'text' => 'A carbon belt rated for 30,000 km puts an end to oil stains and rust.' ),
			array( 'role' => '2025', 'title' => 'ODO One Long', 'text' => 'A 540 Wh battery takes the range to 120 km for riders who live out of town.' ),
			array( 'role' => '2026', 'title' => 'Stores in 4 cities', 'text' => 'Paris, Lyon, Berlin and Amsterdam open, with test rides brought to your door.' ),
		),
	),
	array( 'type' => 'posts', 'tone' => 'light', 'heading' => 'From the journal', 'text' => 'Notes from the workshop and from the street, written by the people who build the bikes.', 'columns' => 3 ),
);
$content = '';
foreach ( $sections as $section ) {
	$content .= Pending::markup( $section ) . "\n\n";
}
echo wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Our story', 'post_content' => wp_slash( $content ), 'meta_input' => array( '_wp_page_template' => 'page-no-title' ) ) );
