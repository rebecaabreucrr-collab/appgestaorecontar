<?php
/**
 * Atualização automática pelo GitHub.
 *
 * O plugin lê dist/update.json no repositório. Quando há versão nova, o WordPress
 * mostra a atualização e (com a atualização automática ligada) instala sozinho.
 * Além disso, a cada hora o plugin verifica e se atualiza, e o app tem o botão
 * "Buscar atualização agora".
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Updater {

	const REPO      = 'rebecaabreucrr-collab/recontar-gestao';
	const BRANCH    = 'main';
	const CACHE     = 'rcg_update_info';
	const OPT_TOKEN = 'rcg_github_token';
	const CRON      = 'rcg_update_check';

	public static function init() {
		add_filter( 'pre_set_site_transient_update_plugins', array( __CLASS__, 'check' ) );
		add_filter( 'plugins_api', array( __CLASS__, 'info' ), 20, 3 );
		add_filter( 'auto_update_plugin', array( __CLASS__, 'auto' ), 10, 2 );
		add_filter( 'http_request_args', array( __CLASS__, 'auth' ), 10, 2 );
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
		add_action( self::CRON, array( __CLASS__, 'cron' ) );
		add_action(
			'init',
			function () {
				if ( ! wp_next_scheduled( RCG_Updater::CRON ) ) {
					wp_schedule_event( time() + 300, 'hourly', RCG_Updater::CRON );
				}
			}
		);
	}

	public static function basename() {
		return plugin_basename( RCG_FILE );
	}

	private static function raw( $path ) {
		$base = apply_filters( 'rcg_update_base', 'https://raw.githubusercontent.com/' . self::REPO . '/' . self::BRANCH . '/' );
		return trailingslashit( $base ) . ltrim( $path, '/' );
	}

	/** Lê dist/update.json (com cache de 30 min). */
	public static function remote( $force = false ) {
		$info = $force ? false : get_transient( self::CACHE );
		if ( is_array( $info ) ) {
			return $info;
		}
		$res = wp_remote_get( add_query_arg( 't', time(), self::raw( 'dist/update.json' ) ), array( 'timeout' => 10 ) );
		if ( is_wp_error( $res ) || 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
			set_transient( self::CACHE, array( 'error' => true ), 10 * MINUTE_IN_SECONDS );
			return null;
		}
		$data = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( ! is_array( $data ) || empty( $data['version'] ) ) {
			return null;
		}
		$info = array(
			'version'   => sanitize_text_field( $data['version'] ),
			'package'   => self::raw( 'dist/recontar-gestao.zip' ) . '?v=' . rawurlencode( $data['version'] ),
			'changelog' => isset( $data['changelog'] ) ? wp_kses_post( $data['changelog'] ) : '',
			'requires'  => isset( $data['requires'] ) ? sanitize_text_field( $data['requires'] ) : '6.0',
		);
		set_transient( self::CACHE, $info, 30 * MINUTE_IN_SECONDS );
		return $info;
	}

	private static function has_update( $info ) {
		return is_array( $info ) && ! empty( $info['version'] ) && version_compare( $info['version'], RCG_VERSION, '>' );
	}

	public static function check( $transient ) {
		if ( ! is_object( $transient ) ) {
			$transient = new stdClass();
		}
		$info = self::remote();
		$item = (object) array(
			'id'          => 'github.com/' . self::REPO,
			'slug'        => 'recontar-gestao',
			'plugin'      => self::basename(),
			'new_version' => self::has_update( $info ) ? $info['version'] : RCG_VERSION,
			'url'         => 'https://github.com/' . self::REPO,
			'package'     => self::has_update( $info ) ? $info['package'] : '',
			'icons'       => array( '1x' => RCG_URL . 'assets/icons/icon-192.png' ),
		);
		if ( self::has_update( $info ) ) {
			$transient->response[ self::basename() ] = $item;
		} else {
			$transient->no_update[ self::basename() ] = $item;
		}
		return $transient;
	}

	public static function info( $result, $action, $args ) {
		if ( 'plugin_information' !== $action || empty( $args->slug ) || 'recontar-gestao' !== $args->slug ) {
			return $result;
		}
		$info = self::remote();
		return (object) array(
			'name'          => 'Recontar Gestão',
			'slug'          => 'recontar-gestao',
			'version'       => $info ? $info['version'] : RCG_VERSION,
			'requires'      => $info ? $info['requires'] : '6.0',
			'download_link' => $info ? $info['package'] : '',
			'sections'      => array( 'changelog' => $info && $info['changelog'] ? $info['changelog'] : 'Melhorias no aplicativo.' ),
		);
	}

	/** Liga a atualização automática do WordPress só para este plugin. */
	public static function auto( $update, $item ) {
		if ( isset( $item->plugin ) && self::basename() === $item->plugin ) {
			return true;
		}
		return $update;
	}

	/** Repositório privado: envia o token do GitHub (somente leitura) nas requisições ao repositório. */
	public static function auth( $args, $url ) {
		$token = get_option( self::OPT_TOKEN );
		if ( $token && 0 === strpos( $url, self::raw( '' ) ) ) {
			$args['headers']                  = isset( $args['headers'] ) ? (array) $args['headers'] : array();
			$args['headers']['Authorization'] = 'token ' . $token;
		}
		return $args;
	}

	/** Instala a versão nova agora (usado pelo botão do app e pela verificação de hora em hora). */
	public static function install_now() {
		$info = self::remote( true );
		if ( ! self::has_update( $info ) ) {
			return array( 'updated' => false, 'version' => RCG_VERSION, 'latest' => $info ? $info['version'] : null );
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/misc.php';
		require_once ABSPATH . 'wp-admin/includes/plugin.php';
		require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';

		$was_active = is_plugin_active( self::basename() );
		delete_site_transient( 'update_plugins' );
		wp_update_plugins();

		$upgrader = new Plugin_Upgrader( new Automatic_Upgrader_Skin() );
		$result   = $upgrader->upgrade( self::basename() );

		// O upgrade desativa o plugin antes de trocar os arquivos: reativa sem recarregar o código antigo.
		if ( $was_active ) {
			$active = (array) get_option( 'active_plugins', array() );
			if ( ! in_array( self::basename(), $active, true ) ) {
				$active[] = self::basename();
				update_option( 'active_plugins', $active );
			}
		}
		if ( is_wp_error( $result ) || ! $result ) {
			$msg = is_wp_error( $result ) ? $result->get_error_message() : 'O WordPress não conseguiu instalar a atualização (verifique as permissões de arquivos da hospedagem).';
			return array( 'updated' => false, 'version' => RCG_VERSION, 'latest' => $info['version'], 'error' => $msg );
		}
		update_option( 'rcg_need_flush', 1 );
		return array( 'updated' => true, 'version' => $info['version'] );
	}

	public static function cron() {
		$info = self::remote( true );
		if ( self::has_update( $info ) ) {
			self::install_now();
		}
	}

	public static function routes() {
		register_rest_route(
			RCG_REST::NS,
			'/update',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => function () {
						$info = RCG_Updater::remote( true );
						return rest_ensure_response(
							array(
								'version' => RCG_VERSION,
								'latest'  => $info ? $info['version'] : null,
								'token'   => (bool) get_option( RCG_Updater::OPT_TOKEN ),
							)
						);
					},
					'permission_callback' => array( 'RCG_REST', 'can_manage' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => function () {
						return rest_ensure_response( RCG_Updater::install_now() );
					},
					'permission_callback' => function () {
						return current_user_can( 'update_plugins' );
					},
				),
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/update/token',
			array(
				'methods'             => 'POST',
				'callback'            => function ( WP_REST_Request $req ) {
					$t = preg_replace( '/[^A-Za-z0-9_]/', '', (string) $req->get_param( 'token' ) );
					if ( $t ) {
						update_option( RCG_Updater::OPT_TOKEN, $t, false );
					} else {
						delete_option( RCG_Updater::OPT_TOKEN );
					}
					delete_transient( RCG_Updater::CACHE );
					return rest_ensure_response( array( 'token' => (bool) $t ) );
				},
				'permission_callback' => function () {
					return current_user_can( 'manage_options' );
				},
			)
		);
	}
}
