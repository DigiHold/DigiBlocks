<?php
/**
 * Keeps the answers a vendor gives to the WordPress AI Client.
 *
 * @package DigiBlocks
 */

declare( strict_types=1 );

namespace DigiBlocks\Ai;

use WordPress\AiClient\Providers\Http\Contracts\HttpTransporterInterface;
use WordPress\AiClient\Providers\Http\DTO\Request as HttpRequest;
use WordPress\AiClient\Providers\Http\DTO\RequestOptions;
use WordPress\AiClient\Providers\Http\DTO\Response;
use WordPress\AiClient\Providers\Http\Exception\NetworkException;

defined( 'ABSPATH' ) || exit;

/**
 * Sits between an official model and the transporter of WordPress, which still sends every request.
 */
final class Recorder implements HttpTransporterInterface {

	/**
	 * Transporter of WordPress.
	 *
	 * @var HttpTransporterInterface
	 */
	private HttpTransporterInterface $transporter;

	/**
	 * Called before each request leaves.
	 *
	 * @var (callable(int, list<array<mixed>>): mixed)|null
	 */
	private $before;

	/**
	 * What stopped the turn: an exception of before, or an error of the site during a request.
	 *
	 * @var \Throwable|null
	 */
	private ?\Throwable $stopped = null;

	/**
	 * Whether a request left.
	 *
	 * @var bool
	 */
	private bool $sent = false;

	/**
	 * HTTP status of the last answer, or 0 without one.
	 *
	 * @var int
	 */
	private int $status = 0;

	/**
	 * Seconds the vendor asks to wait.
	 *
	 * @var int
	 */
	private int $wait = 0;

	/**
	 * Error of the connection.
	 *
	 * @var string
	 */
	private string $error = '';

	/**
	 * Answers, decoded.
	 *
	 * @var list<array<mixed>>
	 */
	private array $replies = array();

	/**
	 * Constructor.
	 *
	 * @param (callable(int, list<array<mixed>>): mixed)|null $before Called with the number of answers received and the answers, before each request leaves.
	 */
	public function __construct( ?callable $before ) {
		$this->before = $before;
	}

	/**
	 * Takes the transporter of WordPress.
	 *
	 * @param HttpTransporterInterface $transporter Transporter.
	 */
	public function over( HttpTransporterInterface $transporter ): self {
		$this->transporter = $transporter;
		return $this;
	}

	/**
	 * Sends a request through WordPress and keeps the answer.
	 *
	 * @param HttpRequest         $request Request of the official model, already signed.
	 * @param RequestOptions|null $options Transport options.
	 * @throws \RuntimeException When the turn has enough answers.
	 * @throws NetworkException When the vendor is not reached.
	 * @throws \Throwable When the turn is stopped or the site breaks.
	 */
	public function send( HttpRequest $request, ?RequestOptions $options = null ): Response {
		if ( null !== $this->before ) {
			try {
				$goes = ( $this->before )( count( $this->replies ), $this->replies );
			} catch ( \Throwable $e ) {
				$this->stopped = $e;
				throw $e;
			}
			if ( false === $goes ) {
				throw new \RuntimeException( 'Enough answers.' );
			}
		}
		$this->sent   = true;
		$this->status = 0;
		try {
			$response = $this->transporter->send( $request, $options );
		} catch ( NetworkException $e ) {
			// WordPress writes the address before the reason, which is all a person needs.
			$from        = strrpos( $e->getMessage(), $request->getUri() . ': ' );
			$this->error = false === $from ? $e->getMessage() : substr( $e->getMessage(), $from + strlen( $request->getUri() ) + 2 );
			throw $e;
		} catch ( \Throwable $e ) {
			// The site itself broke, maybe after the vendor answered. Nobody may take that for a request that never left and ask again.
			$this->stopped = $e;
			throw $e;
		}
		$data            = json_decode( (string) $response->getBody(), true );
		$this->status    = $response->getStatusCode();
		$this->wait      = (int) $response->getHeaderAsString( 'retry-after' );
		$this->replies[] = is_array( $data ) ? $data : array();
		return $response;
	}

	/**
	 * What came out of the request.
	 *
	 * @param string $error Error of the AI Client, for a request that never left.
	 * @return array{status: int, data: array<mixed>, replies: list<array<mixed>>, error: string, wait: int, sent: bool}
	 * @throws \Throwable What stopped the turn.
	 */
	public function reply( string $error ): array {
		if ( null !== $this->stopped ) {
			throw $this->stopped;
		}
		$last = end( $this->replies );
		return array(
			'status'  => $this->status,
			'data'    => 0 === $this->status || false === $last ? array() : $last,
			'replies' => $this->replies,
			'error'   => $this->sent ? $this->error : $error,
			'wait'    => $this->wait,
			'sent'    => $this->sent,
		);
	}
}
