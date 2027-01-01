<?php
/**
 * Plugin Name: DigiBlocks: AI Page Builder, MCP and Block Library
 * Plugin URI: https://digihold.me/wordpress-gutenberg-blocks/
 * Description: Describe your site and the DigiBlocks agent builds its pages with your colors, as drafts you approve. Claude, Cursor or Codex can build with the same blocks over MCP.
 * Version: 1.5.2
 * Author: DigiHold
 * Author URI: https://digihold.me?utm_source=wordpress.org&utm_medium=referral&utm_campaign=plugin_directory&utm_content=digiblocks
 * Text Domain: digiblocks
 * Domain Path: /languages
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 *
 * @package DigiBlocks
 */

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Define constants.
if ( ! defined( 'DIGIBLOCKS_VERSION' ) ) {
	define( 'DIGIBLOCKS_VERSION', '1.5.2' );
}
if ( ! defined( 'DIGIBLOCKS_PLUGIN_DIR' ) ) {
	define( 'DIGIBLOCKS_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
}
if ( ! defined( 'DIGIBLOCKS_PLUGIN_URL' ) ) {
	define( 'DIGIBLOCKS_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
}
if ( ! defined( 'DIGIBLOCKS_PLUGIN_FILE' ) ) {
	define( 'DIGIBLOCKS_PLUGIN_FILE', __FILE__ );
}
if ( ! defined( 'DIGIBLOCKS_PLUGIN_BASENAME' ) ) {
	define( 'DIGIBLOCKS_PLUGIN_BASENAME', plugin_basename( __FILE__ ) );
}

// WordPress 6.8 and newer finds the translations of the languages folder by itself, older versions need this call.
add_action(
	'init',
	static function () {
		if ( version_compare( get_bloginfo( 'version' ), '6.8', '<' ) ) {
			load_plugin_textdomain( 'digiblocks', false, dirname( DIGIBLOCKS_PLUGIN_BASENAME ) . '/languages' ); // phpcs:ignore PluginCheck.CodeAnalysis.DiscouragedFunctions.load_plugin_textdomainFound
		}
	},
	0
);

/**
 * Gives the texts that the language pack of WordPress.org doesn't have yet. WordPress loads the pack in place of the
 * file shipped with the plugin, so a text newer than the pack would show in English.
 */
function digiblocks_complete_language_pack() {
	$locale = determine_locale();
	$pack   = WP_LANG_DIR . '/plugins/digiblocks-' . $locale . '.mo';
	if ( is_readable( $pack ) ) {
		load_textdomain( 'digiblocks', $pack );
		load_textdomain( 'digiblocks', DIGIBLOCKS_PLUGIN_DIR . 'languages/digiblocks-' . $locale . '.mo' );
	}
}
add_action( 'init', 'digiblocks_complete_language_pack', 0 );
add_action( 'change_locale', 'digiblocks_complete_language_pack', 0 );

$upload_dir = wp_upload_dir();
if ( ! defined( 'DIGIBLOCKS_ASSETS_DIR' ) ) {
	define( 'DIGIBLOCKS_ASSETS_DIR', $upload_dir['basedir'] . '/digiblocks' );
}
if ( ! defined( 'DIGIBLOCKS_ASSETS_URL' ) ) {
	define( 'DIGIBLOCKS_ASSETS_URL', $upload_dir['baseurl'] . '/digiblocks' );
}

// Include the main DigiBlocks class file.
require_once plugin_dir_path( __FILE__ ) . 'includes/class-digiblocks.php';

// Helpers functions.
require_once plugin_dir_path( __FILE__ ) . 'includes/helpers.php';

// The AI of the site, through the AI Client of WordPress 7.0 and newer.
require_once plugin_dir_path( __FILE__ ) . 'includes/ai/autoload.php';
\DigiBlocks\Ai\Connection::register();

// The agent: loads only where WordPress and PHP can run it.
require_once plugin_dir_path( __FILE__ ) . 'includes/agent/bootstrap.php';

/**
 * DigiBlocks Initialization
 */
function digiblocks_init() {
	return DigiBlocks::get_instance();
}

// Start the plugin.
digiblocks_init();

/**
 * Where Support leads: the WordPress.org forum, or the support space of the digihold.me account while a licence
 * covers DigiBlocks Pro on this site.
 *
 * @return string
 */
function digiblocks_support_url() {
	if ( function_exists( 'digihold_license' ) && did_action( 'plugins_loaded' ) && digihold_license()->can_update( 'digiblocks-pro' ) ) {
		return 'https://digihold.me/my-account/?section=support';
	}
	return 'https://wordpress.org/support/plugin/digiblocks/';
}

/**
 * The Support link under the description of the plugin row.
 *
 * @param array  $links Links of the row.
 * @param string $file  Plugin file of the row.
 * @return array
 */
function digiblocks_row_meta( $links, $file ) {
	if ( DIGIBLOCKS_PLUGIN_BASENAME === $file ) {
		$links[] = '<a href="' . esc_url( digiblocks_support_url() ) . '" target="_blank" rel="noopener noreferrer">' . esc_html__( 'Support', 'digiblocks' ) . '</a>';
	}
	return $links;
}
add_filter( 'plugin_row_meta', 'digiblocks_row_meta', 10, 2 );
