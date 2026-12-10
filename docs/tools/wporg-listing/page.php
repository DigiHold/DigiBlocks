<?php
// The ODO home page, stored the way an AI app sends it over MCP: one waiting section each. The editor builds the blocks. No AI is called.
if ( 'http://localhost:8890' !== home_url() ) {
	return;
}
use DigiBlocks\Agent\Pending;

$media = static function ( int $id, string $query, string $alt ): array {
	return array( 'image' => array( 'query' => $query, 'alt' => $alt ), 'media' => array( 'id' => $id, 'url' => wp_get_attachment_image_url( $id, 'full' ), 'alt' => $alt, 'query' => $query ) );
};
$same = array( 'Motor: 250 W rear hub, 40 Nm', 'Drive: Carbon belt, single speed' );

$sections = array(
	array_merge( array( 'type' => 'hero', 'tone' => 'light', 'layout' => 'centered', 'eyebrow' => '', 'heading' => 'The city is yours again', 'text' => '', 'buttons' => array() ), $media( 446, 'electric city bike studio', 'ODO One, an electric city bike with an ultramarine blue frame, seen from the side' ) ),
	array(
		'type'    => 'stats',
		'tone'    => 'light',
		'heading' => '',
		'text'    => 'From €2,490, or €69 a month',
		'buttons' => array( array( 'label' => 'Configure yours', 'link' => '#' ) ),
		'items'   => array(
			array( 'value' => '120', 'suffix' => 'km', 'title' => 'Range, up to' ),
			array( 'value' => '17.9', 'suffix' => 'kg', 'title' => 'Weight, from' ),
			array( 'value' => '25', 'suffix' => 'km/h', 'title' => 'Assisted speed' ),
			array( 'value' => '4', 'suffix' => 'h', 'title' => 'Full charge' ),
		),
	),
	array(
		'type'    => 'features',
		'tone'    => 'light',
		'heading' => 'Everything is inside the frame',
		'text'    => 'The battery, the lights, the cables and the tracker all live inside the tubes. What you see from the street is a bicycle, and nothing asks to be stolen.',
		'columns' => 3,
		'items'   => array(
			array_merge( array( 'title' => 'A headlight set into the stem', 'text' => 'It runs on the main battery, so it never needs charging and never stays at home.' ), $media( 447, 'bike headlight detail', 'The headlight of ODO One, set flush into the stem' ) ),
			array( 'title' => 'The battery hides in the down tube', 'text' => 'One turn of the key frees it. It charges at your desk in 4 hours and weighs less than a laptop bag.', 'value' => '120', 'suffix' => 'km' ),
			array_merge( array( 'title' => 'A carbon belt instead of a chain', 'text' => 'No oil on your trousers, no rust and no noise. The belt is rated for 30,000 km.' ), $media( 448, 'bike belt drive detail', 'The carbon belt drive and the rear hub motor of ODO One' ) ),
			array( 'title' => 'Light enough for the stairs', 'text' => 'Carry it up 3 floors with one hand on the rail.', 'value' => '17.9', 'suffix' => 'kg' ),
			array( 'title' => 'It tells you where it is', 'text' => 'A tracker and a motion alarm sit inside the frame. If your ODO moves without you, your phone knows.' ),
		),
	),
	array_merge( array( 'type' => 'photo', 'tone' => 'light', 'heading' => 'Made for the first ride of the day', 'text' => '40 minutes of traffic become 12 minutes of riding. You arrive awake and on time, and you never look for a parking space.', 'buttons' => array( array( 'label' => 'See the whole bike', 'link' => '#' ) ) ), $media( 449, 'bike against concrete wall', 'ODO One leaning against a concrete wall in an empty street early in the morning' ) ),
	array(
		'type'    => 'pricing',
		'tone'    => 'light',
		'heading' => 'Two ranges, one bike',
		'text'    => 'Both share the same frame, the same motor and the same quiet belt. Choose how far you ride between two charges.',
		'items'   => array(
			array( 'title' => 'ODO One', 'price' => '€2,490', 'period' => '', 'text' => 'For rides across town', 'features' => array_merge( array( 'Range: 80 km', 'Battery: 360 Wh, removable', 'Weight: 17.9 kg', 'Full charge: 3 h' ), $same, array( 'Sizes: S, M, L' ) ), 'buttonLabel' => 'Configure', 'link' => '#', 'highlighted' => false ),
			array( 'title' => 'ODO One Long', 'price' => '€2,990', 'period' => '', 'text' => 'For rides out of town', 'features' => array_merge( array( 'Range: 120 km', 'Battery: 540 Wh, removable', 'Weight: 19.1 kg', 'Full charge: 4 h' ), $same, array( 'Sizes: M, L' ) ), 'buttonLabel' => 'Configure', 'link' => '#', 'highlighted' => false ),
		),
	),
	array( 'type' => 'testimonials', 'tone' => 'light', 'heading' => '', 'items' => array( array( 'text' => 'I sold my car in March, and I have not missed it once.', 'title' => 'Ines Laurent', 'role' => 'rides 14 km a day across Lyon' ) ) ),
	array(
		'type'    => 'faq',
		'tone'    => 'light',
		'heading' => 'Questions before a test ride',
		'items'   => array(
			array( 'title' => 'How far does it go on one charge?', 'text' => 'ODO One rides about 80 km and ODO One Long about 120 km, on flat streets with a rider of 75 kg. The battery keeps 80 percent of its capacity after 800 full charges.' ),
			array( 'title' => 'Can I ride it in the rain?', 'text' => 'Yes, the motor, the battery and the lights are sealed against rain and puddles. The belt needs no care after a wet ride.' ),
			array( 'title' => 'What happens if it gets stolen?', 'text' => 'Mark it as missing in the app and its tracker reports where it is. If we can\'t bring it back within 14 days, the theft plan replaces it.' ),
			array( 'title' => 'Where do I get it serviced?', 'text' => 'Every ODO store services your bike, and a mechanic can come to your door in the cities we cover. The first service, after 500 km, is free.' ),
		),
	),
	array( 'type' => 'cta', 'tone' => 'dark', 'heading' => 'Try it on your own streets', 'text' => 'Book a free 30 minute test ride in Paris, Lyon, Berlin or Amsterdam. We bring the bike to your door.', 'buttons' => array( array( 'label' => 'Book a test ride', 'link' => '#' ), array( 'label' => 'Find a store', 'link' => '#' ) ) ),
);
$content = '';
foreach ( $sections as $section ) {
	$content .= Pending::markup( $section ) . "\n\n";
}
$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Home', 'post_content' => wp_slash( $content ), 'meta_input' => array( '_wp_page_template' => 'page-no-title' ) ) );
echo $id;
