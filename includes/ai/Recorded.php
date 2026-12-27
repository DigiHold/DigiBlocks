<?php
/**
 * An official model whose answers are recorded.
 *
 * @package DigiBlocks
 */

declare( strict_types=1 );

namespace DigiBlocks\Ai;

use WordPress\AiClient\Providers\Http\Contracts\HttpTransporterInterface;

defined( 'ABSPATH' ) || exit;

/**
 * WordPress gives a model its HTTP transporter just before the request, so this is where the recorder steps in.
 */
trait Recorded {

	/**
	 * Keeps the answers.
	 *
	 * @var Recorder
	 */
	public Recorder $recorder;

	/**
	 * Receives the transporter of WordPress.
	 *
	 * @param HttpTransporterInterface $transporter Transporter.
	 */
	public function setHttpTransporter( HttpTransporterInterface $transporter ): void { // phpcs:ignore WordPress.NamingConventions.ValidFunctionName.MethodNameInvalid -- Name of the AI Client.
		parent::setHttpTransporter( $this->recorder->over( $transporter ) );
	}
}
