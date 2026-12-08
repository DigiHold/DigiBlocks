<?php
/**
 * Turning MCP on and the password AI apps sign in with.
 *
 * AI apps sign in as a dedicated Editor named digiblocks-agent, so a leaked
 * password can never change settings, plugins or users. Same approach as
 * DigiAgent.
 *
 * @package DigiBlocks
 */

declare(strict_types=1);

namespace DigiBlocks\Agent\Mcp;

defined( 'ABSPATH' ) || exit;

/**
 * Option digiblocks_agent_mcp, off by default.
 */
final class Access {

	private const OPTION = 'digiblocks_agent_mcp';

	public const USER = 'digiblocks-agent';

	/**
	 * Whether AI apps may connect.
	 */
	public static function enabled(): bool {
		return (bool) get_option( self::OPTION, false );
	}

	/**
	 * Turns MCP on or off. Turning it off also revokes the password.
	 *
	 * @param bool $on On.
	 */
	public static function set( bool $on ): void {
		update_option( self::OPTION, $on, false );
		if ( ! $on ) {
			$user = get_user_by( 'login', self::USER );
			if ( $user instanceof \WP_User ) {
				\WP_Application_Passwords::delete_all_application_passwords( $user->ID );
			}
		}
	}

	/**
	 * State shown on the Agent screen.
	 *
	 * @return array{enabled:bool, endpoint:string}
	 */
	public static function state(): array {
		return array(
			'enabled'  => self::enabled(),
			'endpoint' => rest_url( 'digiblocks/v1' . Server::ROUTE ),
		);
	}

	/**
	 * Creates a new password (the previous one stops working) and the setup for each app.
	 *
	 * @return array<string, mixed>
	 * @throws \RuntimeException When the password cannot be created.
	 */
	public static function new_password(): array {
		$user = self::user();
		if ( ! wp_is_application_passwords_available_for_user( $user ) ) {
			throw new \RuntimeException( esc_html__( 'Application passwords are turned off on this site. They need HTTPS, and a security plugin may block them.', 'digiblocks' ) );
		}
		\WP_Application_Passwords::delete_all_application_passwords( $user->ID );
		$created = \WP_Application_Passwords::create_new_application_password( $user->ID, array( 'name' => 'DigiBlocks MCP' ) );
		if ( is_wp_error( $created ) ) {
			throw new \RuntimeException( esc_html( $created->get_error_message() ) );
		}
		self::set( true );
		// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- HTTP Basic authentication value.
		$basic    = 'Basic ' . base64_encode( $user->user_login . ':' . $created[0] );
		$endpoint = self::state()['endpoint'];
		$json     = static fn( array $value ): string => (string) wp_json_encode( $value, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES );
		$home     = untrailingslashit( home_url() );
		$env      = array(
			'DIGIBLOCKS_URL'  => $home,
			'DIGIBLOCKS_AUTH' => $basic,
		);
		$local    = array(
			'command' => 'npx',
			'args'    => array( '-y', 'digiblocks-mcp' ),
			'env'     => $env,
		);
		return array(
			'endpoint' => $endpoint,
			'header'   => $basic,
			'snippets' => array(
				// Local server first: it builds the blocks with the site's own code, so pages are complete at once.
				'claude_code_local' => 'claude mcp add digiblocks -e DIGIBLOCKS_URL=' . $home . ' -e "DIGIBLOCKS_AUTH=' . $basic . '" -- npx -y digiblocks-mcp',
				'codex_local'       => 'codex mcp add digiblocks --env DIGIBLOCKS_URL=' . $home . ' --env "DIGIBLOCKS_AUTH=' . $basic . '" -- npx -y digiblocks-mcp',
				'desktop_local'     => $json( array( 'mcpServers' => array( 'digiblocks' => $local ) ) ),
				'vscode_local'      => $json( array( 'servers' => array( 'digiblocks' => array( 'type' => 'stdio' ) + $local ) ) ),
				'claude_code'       => 'claude mcp add --transport http digiblocks ' . $endpoint . ' --header "Authorization: ' . $basic . '"',
				'gemini_cli'        => 'gemini mcp add --transport http --header "Authorization: ' . $basic . '" digiblocks ' . $endpoint,
				'cursor'            => $json(
					array(
						'mcpServers' => array(
							'digiblocks' => array(
								'url'     => $endpoint,
								'headers' => array( 'Authorization' => $basic ),
							),
						),
					)
				),
				'vscode'            => $json(
					array(
						'servers' => array(
							'digiblocks' => array(
								'type'    => 'http',
								'url'     => $endpoint,
								'headers' => array( 'Authorization' => $basic ),
							),
						),
					)
				),
			),
		);
	}

	/**
	 * The Editor AI apps sign in as, created the first time.
	 *
	 * @throws \RuntimeException When an administrator already has this name.
	 */
	private static function user(): \WP_User {
		$user = get_user_by( 'login', self::USER );
		if ( $user instanceof \WP_User ) {
			if ( user_can( $user, 'manage_options' ) ) {
				throw new \RuntimeException( esc_html__( 'A user named digiblocks-agent exists with the Administrator role. Change its role to Editor, then try again.', 'digiblocks' ) );
			}
			return $user;
		}
		$id = wp_insert_user(
			array(
				'user_login'   => self::USER,
				'user_pass'    => wp_generate_password( 40, true, true ),
				'user_email'   => self::USER . '@' . preg_replace( '/^www\./', '', (string) wp_parse_url( home_url(), PHP_URL_HOST ) ),
				'display_name' => __( 'DigiBlocks Agent (AI apps)', 'digiblocks' ),
				'role'         => 'editor',
			)
		);
		if ( is_wp_error( $id ) ) {
			throw new \RuntimeException( esc_html( $id->get_error_message() ) );
		}
		return new \WP_User( $id );
	}
}
