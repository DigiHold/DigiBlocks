<?php
/**
 * Puts the images of the agent in the media library, light enough for a real site.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent;

defined( 'ABSPATH' ) || exit;

/**
 * The bytes decide the type of a file, never the answer of the service.
 */
final class Library {

	private const QUALITY = 84;

	/**
	 * Saves an image, as WebP when the server can write it.
	 *
	 * @param string $bytes  Image.
	 * @param string $alt    What it shows, for its name and for screen readers.
	 * @param bool   $lighter Whether it can be converted: an image still to be cut out keeps its exact pixels.
	 * @return int|\WP_Error Attachment ID.
	 */
	public static function add( string $bytes, string $alt, bool $lighter = true ) {
		$info = getimagesizefromstring( $bytes );
		$ext  = array(
			'image/png'  => 'png',
			'image/jpeg' => 'jpg',
			'image/webp' => 'webp',
		)[ is_array( $info ) ? (string) $info['mime'] : '' ] ?? '';
		if ( '' === $ext ) {
			return new \WP_Error( 'digiblocks_agent_image', __( 'The AI did not return a usable image, so try again.', 'digiblocks' ), array( 'status' => 502 ) );
		}
		$name   = sanitize_title( mb_substr( $alt, 0, 60 ) );
		$upload = wp_upload_bits( ( '' !== $name ? $name : 'digiblocks-image' ) . '.' . $ext, null, $bytes );
		if ( ! empty( $upload['error'] ) ) {
			return new \WP_Error( 'digiblocks_agent_upload', (string) $upload['error'], array( 'status' => 500 ) );
		}
		$file = (string) $upload['file'];
		$mime = (string) $info['mime'];
		if ( $lighter && 'webp' !== $ext && wp_image_editor_supports( array( 'mime_type' => 'image/webp' ) ) ) {
			$editor = wp_get_image_editor( $file );
			if ( ! is_wp_error( $editor ) ) {
				$editor->set_quality( self::QUALITY );
				$path  = dirname( $file ) . '/' . wp_unique_filename( dirname( $file ), pathinfo( $file, PATHINFO_FILENAME ) . '.webp' );
				$saved = $editor->save( $path, 'image/webp' );
				if ( ! is_wp_error( $saved ) && is_file( $saved['path'] ) ) {
					wp_delete_file( $file );
					$file = $saved['path'];
					$mime = 'image/webp';
				}
			}
		}
		require_once ABSPATH . 'wp-admin/includes/image.php';
		$id = wp_insert_attachment(
			array(
				'post_mime_type' => $mime,
				'post_title'     => $alt,
				'post_status'    => 'inherit',
			),
			$file,
			0,
			true
		);
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $file ) );
		update_post_meta( $id, '_wp_attachment_image_alt', $alt );
		return $id;
	}
}
