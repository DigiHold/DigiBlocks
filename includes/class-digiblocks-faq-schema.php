<?php
/**
 * Structured data of the FAQ block
 *
 * @package DigiBlocks
 */

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Declares the questions of the FAQ blocks to search engines and AI assistants.
 *
 * The data is in the HTML of the page, because many crawlers run no JavaScript, and every FAQ block of a page
 * goes in a single FAQPage. A block set to the Q&A schema keeps its own QAPage.
 */
class DigiBlocks_FAQ_Schema {

	/**
	 * Option with the version that last cleaned the generated scripts.
	 */
	const OPTION = 'digiblocks_scripts_version';

	/**
	 * Questions of the page, by lowercase name so each one is declared once.
	 *
	 * @var array
	 */
	private static $questions = array();

	/**
	 * QAPage of each block that uses the Q&A schema, by block ID.
	 *
	 * @var array
	 */
	private static $qa_pages = array();

	/**
	 * Hooks.
	 */
	public static function register() {
		add_filter( 'render_block_digiblocks/faq', array( __CLASS__, 'collect' ), 99, 2 );
		// Last, so a block shown in the footer or in a popup is read too.
		add_action( 'wp_footer', array( __CLASS__, 'print_schema' ), 999 );
		add_action( 'init', array( __CLASS__, 'clean_scripts' ) );
	}

	/**
	 * Reads the questions of a FAQ block shown on the page.
	 *
	 * @param string $content HTML of the block, empty when a display condition hides it.
	 * @param array  $block   Parsed block.
	 * @return string The same HTML.
	 */
	public static function collect( $content, $block ) {
		$attrs = isset( $block['attrs'] ) && is_array( $block['attrs'] ) ? $block['attrs'] : array();
		if ( '' === trim( (string) $content ) || empty( $attrs['items'] ) || ! is_array( $attrs['items'] ) ) {
			return $content;
		}

		$questions = array();
		foreach ( $attrs['items'] as $item ) {
			$name   = self::text( isset( $item['title'] ) ? $item['title'] : '' );
			$answer = self::text( isset( $item['content'] ) ? $item['content'] : '' );
			if ( '' !== $name && '' !== $answer ) {
				$questions[] = array(
					'name'   => $name,
					'answer' => $answer,
				);
			}
		}
		if ( ! $questions ) {
			return $content;
		}

		if ( isset( $attrs['schemaType'] ) && 'QAPage' === $attrs['schemaType'] ) {
			$id                    = isset( $attrs['id'] ) ? (string) $attrs['id'] : md5( $content );
			self::$qa_pages[ $id ] = self::qa_page( $questions, isset( $attrs['schemaName'] ) ? self::text( $attrs['schemaName'] ) : '' );
			return $content;
		}

		foreach ( $questions as $question ) {
			self::$questions += array(
				strtolower( $question['name'] ) => array(
					'@type'          => 'Question',
					'name'           => $question['name'],
					'acceptedAnswer' => array(
						'@type' => 'Answer',
						'text'  => $question['answer'],
					),
				),
			);
		}

		return $content;
	}

	/**
	 * Prints what the blocks of the page declared.
	 */
	public static function print_schema() {
		$nodes = array_values( self::$qa_pages );
		if ( self::$questions && ! self::content_declares_faq() ) {
			$nodes[] = array(
				'@type'      => 'FAQPage',
				'mainEntity' => array_values( self::$questions ),
			);
		}
		self::$questions = array();
		self::$qa_pages  = array();

		/** This filter is documented in includes/class-digiblocks-schema-markup.php */
		if ( ! $nodes || ! digiblocks_is_schema_enabled() || ! apply_filters( 'digiblocks_enable_schema_markup_faq', true, array() ) ) {
			return;
		}

		foreach ( $nodes as $node ) {
			$json = wp_json_encode( array( '@context' => 'https://schema.org' ) + $node, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
			if ( $json ) {
				echo '<script type="application/ld+json" class="digiblocks-faq-schema">' . $json . "</script>\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON whose tags are encoded.
			}
		}
	}

	/**
	 * Removes the structured data that versions before 1.4.1 wrote in the generated scripts.
	 *
	 * A script is otherwise rebuilt only when its page is saved, so the questions would be declared twice until then.
	 */
	public static function clean_scripts() {
		if ( version_compare( (string) get_option( self::OPTION, '0' ), '1.4.1', '>=' ) ) {
			return;
		}

		require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-base.php';
		require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-direct.php';
		$files   = new WP_Filesystem_Direct( null );
		$scripts = glob( DIGIBLOCKS_ASSETS_DIR . '/*.js' );
		foreach ( $scripts ? $scripts : array() as $path ) {
			$script = (string) $files->get_contents( $path );
			if ( false === strpos( $script, 'digiblocks-faq-schema-' ) || ! wp_is_writable( $path ) ) {
				continue;
			}
			$cleaned = preg_replace( "#(?://\s*Add Schema Markup\s*)?document\.addEventListener\(\s*'DOMContentLoaded',\s*function\(\)\s*\{\s*const schemaData = .*?document\.head\.appendChild\(schemaScript\);\s*\}\);#s", '', $script );
			if ( $cleaned && $cleaned !== $script ) {
				$files->put_contents( $path, $cleaned, fileperms( $path ) & 0777 );
			}
		}

		update_option( self::OPTION, DIGIBLOCKS_VERSION );
	}

	/**
	 * Whether the content of the page already declares a FAQPage, in a Custom HTML block for instance. An example shown in a Code block declares nothing.
	 *
	 * @return bool
	 */
	private static function content_declares_faq() {
		$post = is_singular() ? get_queried_object() : null;
		return $post instanceof WP_Post && 1 === preg_match( '#<script[^>]*ld\+json[^>]*>(?:(?!</script>).)*?"@type"\s*:\s*"FAQPage"#s', $post->post_content );
	}

	/**
	 * QAPage of a block: its questions are the answers suggested to one main question.
	 *
	 * @param array  $questions Questions of the block.
	 * @param string $name      Main question, or an empty string to use the first one.
	 * @return array
	 */
	private static function qa_page( $questions, $name ) {
		$answers = array();
		foreach ( $questions as $question ) {
			$answers[] = array(
				'@type' => 'Answer',
				'text'  => $question['answer'],
			);
		}
		return array(
			'@type'      => 'QAPage',
			'mainEntity' => array(
				'@type'           => 'Question',
				'name'            => '' !== $name ? $name : $questions[0]['name'],
				'text'            => $questions[0]['name'],
				'answerCount'     => count( $answers ),
				'suggestedAnswer' => $answers,
			),
		);
	}

	/**
	 * Plain text of a question or an answer, with a space where a line or a paragraph ends.
	 *
	 * @param mixed $html Rich text.
	 * @return string
	 */
	private static function text( $html ) {
		$html = preg_replace( '#<(?:br|/p|/li|/div|/h[1-6])\b[^>]*>#i', '$0 ', is_string( $html ) ? $html : '' );
		$text = html_entity_decode( wp_strip_all_tags( (string) $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		return trim( (string) preg_replace( '/\s+/u', ' ', $text ) );
	}
}
