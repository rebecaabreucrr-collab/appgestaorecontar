<?php
/**
 * Login com o Google (OAuth) dentro do app: a usuária toca em "Conectar com Google",
 * escolhe a conta (o e-mail que quiser) e autoriza. Usa a API do Google Agenda.
 * Precisa, uma vez, de um "ID do cliente" e "chave secreta" criados no Google Cloud (grátis).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Google_OAuth {

	const OPT_CLIENT = 'rcg_gclient';
	const OPT_TOKENS = 'rcg_goauth';
	const SCOPE      = 'https://www.googleapis.com/auth/calendar';

	/* ------------------------------------------------------------------ */
	/* Endereços (filtráveis para testes)                                  */
	/* ------------------------------------------------------------------ */

	private static function auth_url() {
		return apply_filters( 'rcg_google_auth_url', 'https://accounts.google.com/o/oauth2/v2/auth' );
	}
	private static function token_url() {
		return apply_filters( 'rcg_google_token_url', 'https://oauth2.googleapis.com/token' );
	}
	private static function api() {
		return apply_filters( 'rcg_google_api', 'https://www.googleapis.com/calendar/v3' );
	}

	public static function redirect_uri() {
		return RCG_App::url( 'google' );
	}

	public static function start_url() {
		return add_query_arg( 'start', '1', self::redirect_uri() );
	}

	public static function client() {
		$c = get_option( self::OPT_CLIENT, array() );
		return wp_parse_args( is_array( $c ) ? $c : array(), array( 'id' => '', 'secret' => '' ) );
	}

	public static function has_client() {
		$c = self::client();
		return $c['id'] && $c['secret'];
	}

	public static function connected() {
		$t = get_option( self::OPT_TOKENS );
		return is_array( $t ) && ! empty( $t['refresh'] );
	}

	public static function save_client( $id, $secret ) {
		$id     = preg_replace( '/[^A-Za-z0-9._\-]/', '', (string) $id );
		$secret = preg_replace( '/[^A-Za-z0-9._\-]/', '', (string) $secret );
		$cur    = self::client();
		update_option(
			self::OPT_CLIENT,
			array(
				'id'     => $id,
				'secret' => $secret ? $secret : $cur['secret'],
			),
			false
		);
	}

	/* ------------------------------------------------------------------ */
	/* Fluxo de login                                                      */
	/* ------------------------------------------------------------------ */

	/** /gestao/google — início (?start=1) e retorno do Google (?code=…&state=…). */
	public static function route() {
		nocache_headers();
		if ( isset( $_GET['start'] ) ) { // phpcs:ignore
			if ( ! RCG_Equipe::gerente() ) {
				wp_safe_redirect( RCG_App::url( 'app' ) );
				exit;
			}
			if ( ! self::has_client() ) {
				self::page( 'Falta configurar', 'Cadastre o ID do cliente e a chave secreta do Google na página Agenda do app.', false );
				return;
			}
			$state = wp_generate_password( 32, false, false );
			set_transient( 'rcg_gstate_' . $state, get_current_user_id(), 15 * MINUTE_IN_SECONDS );
			$url = add_query_arg(
				array(
					'client_id'              => rawurlencode( self::client()['id'] ),
					'redirect_uri'           => rawurlencode( self::redirect_uri() ),
					'response_type'          => 'code',
					'scope'                  => rawurlencode( self::SCOPE ),
					'access_type'            => 'offline',
					'prompt'                 => rawurlencode( 'select_account consent' ),
					'include_granted_scopes' => 'true',
					'state'                  => $state,
				),
				self::auth_url()
			);
			wp_redirect( $url ); // phpcs:ignore -- domínio do Google.
			exit;
		}

		$state = isset( $_GET['state'] ) ? sanitize_text_field( wp_unslash( $_GET['state'] ) ) : ''; // phpcs:ignore
		$user  = $state ? get_transient( 'rcg_gstate_' . $state ) : false;
		if ( isset( $_GET['error'] ) ) { // phpcs:ignore
			self::page( 'Conexão cancelada', 'Você não autorizou o acesso ao Google Agenda. Pode tentar de novo quando quiser.', false );
			return;
		}
		if ( ! $user || empty( $_GET['code'] ) ) { // phpcs:ignore
			self::page( 'Link expirado', 'Volte ao app e toque em “Conectar com Google” de novo.', false );
			return;
		}
		delete_transient( 'rcg_gstate_' . $state );
		$res = self::token_request(
			array(
				'code'         => sanitize_text_field( wp_unslash( $_GET['code'] ) ), // phpcs:ignore
				'redirect_uri' => self::redirect_uri(),
				'grant_type'   => 'authorization_code',
			)
		);
		if ( is_wp_error( $res ) ) {
			self::page( 'Não deu certo', $res->get_error_message(), false );
			return;
		}
		$old = get_option( self::OPT_TOKENS );
		update_option(
			self::OPT_TOKENS,
			array(
				'access'  => $res['access_token'],
				'exp'     => time() + (int) $res['expires_in'] - 60,
				'refresh' => ! empty( $res['refresh_token'] ) ? $res['refresh_token'] : ( is_array( $old ) ? $old['refresh'] : '' ),
			),
			false
		);
		delete_option( RCG_Google::OPT_URL ); // o login do Google substitui a ponte do Apps Script
		$email = self::email();
		$cfg   = RCG_Google::cfg();
		if ( $cfg['email'] && $email && $cfg['email'] !== $email ) {
			$cfg['marketing_id'] = ''; // outra conta: escolher de novo a agenda de marketing
			$cfg['ocultas']      = array();
			foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
				if ( $c['gcal_id'] ) {
					RCG_DB::update( 'conteudos', $c['id'], array( 'gcal_id' => '' ) );
				}
			}
		}
		$cfg['email'] = $email;
		update_option( RCG_Google::OPT_CFG, $cfg, false );
		RCG_Google::refresh_calendars();
		RCG_Google::sync_all();
		self::page( 'Google Agenda conectado!', 'Conta: ' . $email . '. Pode voltar ao app.', true );
	}

	private static function page( $title, $msg, $ok ) {
		$app = RCG_App::url( 'app' ) . '#/agenda';
		header( 'Content-Type: text/html; charset=utf-8' );
		echo '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . esc_html( $title ) . '</title>' .
			( $ok ? '<meta http-equiv="refresh" content="2;url=' . esc_url( $app ) . '">' : '' ) .
			'<style>body{font:16px/1.5 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;background:#FBF6F8;color:#13213D;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}main{background:#fff;border:1px solid #E7DFE4;border-radius:18px;padding:28px;max-width:420px;text-align:center}a{display:inline-block;margin-top:14px;background:#04316A;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:600}</style></head><body><main>' .
			'<h1 style="font-size:20px">' . esc_html( $title ) . '</h1><p>' . esc_html( $msg ) . '</p><a href="' . esc_url( $app ) . '">Voltar ao app</a></main></body></html>';
	}

	/* ------------------------------------------------------------------ */
	/* Tokens                                                              */
	/* ------------------------------------------------------------------ */

	private static function token_request( $params ) {
		$c   = self::client();
		$res = wp_remote_post(
			self::token_url(),
			array(
				'timeout' => 15,
				'body'    => array_merge( $params, array( 'client_id' => $c['id'], 'client_secret' => $c['secret'] ) ),
			)
		);
		if ( is_wp_error( $res ) ) {
			return new WP_Error( 'rcg_google', 'Não consegui falar com o Google: ' . $res->get_error_message() );
		}
		$body = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( ! is_array( $body ) || empty( $body['access_token'] ) ) {
			$err = is_array( $body ) && ! empty( $body['error_description'] ) ? $body['error_description'] : ( is_array( $body ) && ! empty( $body['error'] ) ? $body['error'] : 'resposta inválida' );
			return new WP_Error( 'rcg_google', 'O Google recusou: ' . $err . '. Confira o ID do cliente, a chave secreta e o endereço de redirecionamento.' );
		}
		return $body;
	}

	private static function access_token() {
		$t = get_option( self::OPT_TOKENS );
		if ( ! is_array( $t ) || empty( $t['refresh'] ) ) {
			return new WP_Error( 'rcg_google', 'Google Agenda não conectado.' );
		}
		if ( ! empty( $t['access'] ) && time() < (int) $t['exp'] ) {
			return $t['access'];
		}
		$res = self::token_request( array( 'refresh_token' => $t['refresh'], 'grant_type' => 'refresh_token' ) );
		if ( is_wp_error( $res ) ) {
			return new WP_Error( 'rcg_google', 'A conexão com o Google expirou. Toque em “Conectar com Google” de novo.' );
		}
		$t['access'] = $res['access_token'];
		$t['exp']    = time() + (int) $res['expires_in'] - 60;
		update_option( self::OPT_TOKENS, $t, false );
		return $t['access'];
	}

	public static function disconnect() {
		$t = get_option( self::OPT_TOKENS );
		if ( is_array( $t ) && ! empty( $t['refresh'] ) ) {
			wp_remote_post( apply_filters( 'rcg_google_revoke_url', 'https://oauth2.googleapis.com/revoke' ), array( 'timeout' => 8, 'body' => array( 'token' => $t['refresh'] ) ) );
		}
		delete_option( self::OPT_TOKENS );
	}

	/** Requisição à API do Google Agenda. */
	private static function req( $method, $path, $query = array(), $body = null ) {
		$token = self::access_token();
		if ( is_wp_error( $token ) ) {
			return $token;
		}
		$url  = self::api() . $path . ( $query ? '?' . http_build_query( $query ) : '' );
		$args = array(
			'method'  => $method,
			'timeout' => 20,
			'headers' => array( 'Authorization' => 'Bearer ' . $token, 'Content-Type' => 'application/json' ),
		);
		if ( null !== $body ) {
			$args['body'] = wp_json_encode( $body );
		}
		$res = wp_remote_request( $url, $args );
		if ( is_wp_error( $res ) ) {
			return new WP_Error( 'rcg_google', 'Não consegui falar com o Google: ' . $res->get_error_message() );
		}
		$code = (int) wp_remote_retrieve_response_code( $res );
		$data = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( $code >= 400 ) {
			$msg = is_array( $data ) && ! empty( $data['error']['message'] ) ? $data['error']['message'] : 'erro ' . $code;
			return new WP_Error( 'rcg_google', 'Google: ' . $msg, array( 'code' => $code ) );
		}
		return is_array( $data ) ? $data : array();
	}

	private static function email() {
		$r = self::req( 'GET', '/calendars/primary' );
		return is_wp_error( $r ) ? '' : sanitize_email( $r['id'] );
	}

	/* ------------------------------------------------------------------ */
	/* Mesmas ações da ponte do Apps Script                                */
	/* ------------------------------------------------------------------ */

	/** Paleta atual do Google Agenda (as cores que aparecem na tela). */
	private static $palette = array( '#D50000', '#E67C73', '#F4511E', '#F6BF26', '#33B679', '#0B8043', '#039BE5', '#3F51B5', '#7986CB', '#8E24AA', '#616161', '#D81B60', '#EF6C00', '#C0CA33', '#009688', '#4285F4', '#9E69AF', '#AD1457', '#E4C441', '#F09300', '#7CB342', '#A79B8E', '#795548' );
	private static $event_colors = array( '1' => '#7986CB', '2' => '#33B679', '3' => '#8E24AA', '4' => '#E67C73', '5' => '#F6BF26', '6' => '#F4511E', '7' => '#039BE5', '8' => '#616161', '9' => '#3F51B5', '10' => '#0B8043', '11' => '#D50000' );

	/** A API devolve a paleta antiga (tons pastel); converte para a cor equivalente que o Google mostra hoje. */
	public static function modern_color( $hex ) {
		$hex = sanitize_hex_color( $hex );
		if ( ! $hex ) {
			return '#9E9E9E';
		}
		$hsl  = self::hsl( $hex );
		$best = $hex;
		$min  = 999;
		foreach ( self::$palette as $p ) {
			$q  = self::hsl( $p );
			$dh = min( abs( $hsl[0] - $q[0] ), 360 - abs( $hsl[0] - $q[0] ) ) / 180;
			$d  = $dh * 2.2 + abs( $hsl[1] - $q[1] ) * 0.6 + abs( $hsl[2] - $q[2] ) * 0.3;
			if ( $hsl[1] < 0.12 ) {
				$d = abs( $hsl[1] - $q[1] ) * 2 + abs( $hsl[2] - $q[2] ) * 0.5; // cinzas
			}
			if ( $d < $min ) {
				$min  = $d;
				$best = $p;
			}
		}
		return $best;
	}

	private static function hsl( $hex ) {
		$r   = hexdec( substr( $hex, 1, 2 ) ) / 255;
		$g   = hexdec( substr( $hex, 3, 2 ) ) / 255;
		$b   = hexdec( substr( $hex, 5, 2 ) ) / 255;
		$max = max( $r, $g, $b );
		$min = min( $r, $g, $b );
		$l   = ( $max + $min ) / 2;
		if ( $max === $min ) {
			return array( 0, 0, $l );
		}
		$d = $max - $min;
		$s = $l > 0.5 ? $d / ( 2 - $max - $min ) : $d / ( $max + $min );
		if ( $max === $r ) {
			$h = ( $g - $b ) / $d + ( $g < $b ? 6 : 0 );
		} elseif ( $max === $g ) {
			$h = ( $b - $r ) / $d + 2;
		} else {
			$h = ( $r - $g ) / $d + 4;
		}
		return array( $h * 60, $s, $l );
	}

	private static function end_time( $data, $ini ) {
		if ( ! empty( $data['fim'] ) ) {
			$f = new DateTimeImmutable( $data['data'] . ' ' . $data['fim'], wp_timezone() );
			if ( $f > $ini ) {
				return $f;
			}
		}
		return $ini->modify( '+30 minutes' );
	}

	public static function call( $action, $data ) {
		switch ( $action ) {
			case 'ping':
				$e = self::email();
				return $e ? array( 'ok' => true, 'email' => $e ) : new WP_Error( 'rcg_google', 'Não consegui ler a conta do Google.' );

			case 'calendars':
				$r = self::req( 'GET', '/users/me/calendarList', array( 'maxResults' => 250 ) );
				if ( is_wp_error( $r ) ) {
					return $r;
				}
				$out = array();
				foreach ( (array) $r['items'] as $c ) {
					$out[] = array(
						'id'     => $c['id'],
						'nome'   => ! empty( $c['summaryOverride'] ) ? $c['summaryOverride'] : $c['summary'],
						'cor'    => self::modern_color( isset( $c['backgroundColor'] ) ? $c['backgroundColor'] : '' ),
						'oculta' => ! empty( $c['hidden'] ),
						'minha'  => isset( $c['accessRole'] ) && 'owner' === $c['accessRole'],
					);
				}
				return array( 'calendars' => $out );

			case 'events':
				$out = array();
				$tz  = wp_timezone();
				foreach ( RCG_Google::cfg()['calendars'] as $cal ) {
					if ( ! empty( $cal['oculta'] ) ) {
						continue;
					}
					$r = self::req(
						'GET',
						'/calendars/' . rawurlencode( $cal['id'] ) . '/events',
						array(
							'timeMin'      => $data['de'],
							'timeMax'      => $data['ate'],
							'singleEvents' => 'true',
							'orderBy'      => 'startTime',
							'maxResults'   => 250,
						)
					);
					if ( is_wp_error( $r ) ) {
						continue;
					}
					foreach ( (array) $r['items'] as $e ) {
						if ( isset( $e['status'] ) && 'cancelled' === $e['status'] ) {
							continue;
						}
						$all = isset( $e['start']['date'] );
						try {
							$ini = $all ? new DateTimeImmutable( $e['start']['date'] . ' 00:00:00', $tz ) : new DateTimeImmutable( $e['start']['dateTime'] );
							$fim = $all ? new DateTimeImmutable( $e['end']['date'] . ' 00:00:00', $tz ) : new DateTimeImmutable( $e['end']['dateTime'] );
						} catch ( Exception $ex ) {
							continue;
						}
						$out[] = array(
							'id'       => $e['id'],
							'cal'      => $cal['id'],
							'titulo'   => isset( $e['summary'] ) ? $e['summary'] : '(sem título)',
							'local'    => isset( $e['location'] ) ? $e['location'] : '',
							'inicio'   => $ini->format( 'c' ),
							'fim'      => $fim->format( 'c' ),
							'dia_todo' => $all,
							'recorrente' => ! empty( $e['recurringEventId'] ),
							'cor'      => isset( $e['colorId'], self::$event_colors[ $e['colorId'] ] ) ? self::$event_colors[ $e['colorId'] ] : '',
						);
					}
				}
				return array( 'events' => $out );

			case 'upsert':
				$tz   = wp_timezone_string();
				$body = array( 'summary' => $data['titulo'], 'description' => $data['descricao'] );
				if ( $data['hora'] ) {
					$ini           = new DateTimeImmutable( $data['data'] . ' ' . $data['hora'], wp_timezone() );
					$body['start'] = array( 'dateTime' => $ini->format( 'c' ), 'timeZone' => $tz );
					$body['end']   = array( 'dateTime' => self::end_time( $data, $ini )->format( 'c' ), 'timeZone' => $tz );
				} else {
					$ini           = new DateTimeImmutable( $data['data'], wp_timezone() );
					$body['start'] = array( 'date' => $ini->format( 'Y-m-d' ), 'dateTime' => null );
					$body['end']   = array( 'date' => $ini->modify( '+1 day' )->format( 'Y-m-d' ), 'dateTime' => null );
				}
				$cal = rawurlencode( $data['cal'] );
				if ( ! empty( $data['id'] ) ) {
					$r = self::req( 'PATCH', '/calendars/' . $cal . '/events/' . rawurlencode( $data['id'] ), array(), $body );
					if ( ! is_wp_error( $r ) ) {
						return array( 'id' => $r['id'] );
					}
				}
				unset( $body['start']['dateTime'], $body['end']['dateTime'] );
				if ( $data['hora'] ) {
					$body['start'] = array( 'dateTime' => $ini->format( 'c' ), 'timeZone' => $tz );
					$body['end']   = array( 'dateTime' => self::end_time( $data, $ini )->format( 'c' ), 'timeZone' => $tz );
				}
				$r = self::req( 'POST', '/calendars/' . $cal . '/events', array(), $body );
				return is_wp_error( $r ) ? $r : array( 'id' => $r['id'] );

			case 'remove':
				if ( ! empty( $data['id'] ) ) {
					self::req( 'DELETE', '/calendars/' . rawurlencode( $data['cal'] ) . '/events/' . rawurlencode( $data['id'] ) );
				}
				return array( 'ok' => true );
		}
		return new WP_Error( 'rcg_google', 'Ação desconhecida.' );
	}
}
