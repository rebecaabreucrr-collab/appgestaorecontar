<?php
/**
 * Calendly no módulo Comercial.
 * Sem configuração: links de agendamento (copiar, abrir, enviar no WhatsApp).
 * Com token pessoal (opcional): próximas reuniões marcadas e quem marcou.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Calendly {

	const OPT_TOKEN = 'rcg_calendly_token';

	public static function init() {
		add_action( 'rcg_calendly_leads', array( __CLASS__, 'cron' ) );
		add_action(
			'init',
			function () {
				if ( ! wp_next_scheduled( 'rcg_calendly_leads' ) ) {
					wp_schedule_event( time() + 600, 'hourly', 'rcg_calendly_leads' );
				}
			}
		);
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	private static function base() {
		return apply_filters( 'rcg_calendly_base', 'https://api.calendly.com' );
	}

	private static function get( $path_or_url, $args = array() ) {
		$url = 0 === strpos( $path_or_url, 'http' ) ? $path_or_url : self::base() . $path_or_url;
		if ( $args ) {
			$url = add_query_arg( array_map( 'rawurlencode', $args ), $url );
		}
		$res = wp_remote_get(
			$url,
			array(
				'timeout' => 15,
				'headers' => array( 'Authorization' => 'Bearer ' . get_option( self::OPT_TOKEN ) ),
			)
		);
		if ( is_wp_error( $res ) ) {
			return $res;
		}
		$code = (int) wp_remote_retrieve_response_code( $res );
		$body = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( 401 === $code ) {
			return new WP_Error( 'rcg_calendly', 'Token do Calendly inválido ou expirado.' );
		}
		if ( $code >= 400 || ! is_array( $body ) ) {
			return new WP_Error( 'rcg_calendly', 'O Calendly não respondeu agora (erro ' . $code . ').' );
		}
		return $body;
	}

	public static function routes() {
		$perm = function () { return RCG_REST::can_manage() && RCG_Equipe::pode( 'agendamentos' ); }; // só quem tem essa parte liberada
		register_rest_route(
			RCG_REST::NS,
			'/calendly',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'rest_get' ),
				'permission_callback' => $perm,
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/calendly/token',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'rest_token' ),
				'permission_callback' => array( 'RCG_REST', 'perm_gerente' ),
			)
		);
	}

	public static function rest_token( WP_REST_Request $req ) {
		$t = preg_replace( '/[^A-Za-z0-9._\-]/', '', (string) $req->get_param( 'token' ) );
		delete_transient( 'rcg_calendly_events' );
		if ( ! $t ) {
			delete_option( self::OPT_TOKEN );
			return rest_ensure_response( array( 'token' => false ) );
		}
		update_option( self::OPT_TOKEN, $t, false );
		$me = self::get( '/users/me' );
		if ( is_wp_error( $me ) ) {
			delete_option( self::OPT_TOKEN );
			return new WP_Error( 'rcg_calendly', $me->get_error_message(), array( 'status' => 400 ) );
		}
		return rest_ensure_response( array( 'token' => true, 'nome' => $me['resource']['name'] ) );
	}

	public static function rest_get( WP_REST_Request $req ) {
		$out = array( 'token' => (bool) get_option( self::OPT_TOKEN ), 'eventos' => array() );
		if ( ! $out['token'] ) {
			return rest_ensure_response( $out );
		}
		$hit = $req->get_param( 'refresh' ) ? false : get_transient( 'rcg_calendly_events' );
		if ( is_array( $hit ) ) {
			$out['eventos'] = $hit;
			return rest_ensure_response( $out );
		}
		$me = self::get( '/users/me' );
		if ( is_wp_error( $me ) ) {
			$out['error'] = $me->get_error_message();
			return rest_ensure_response( $out );
		}
		$list = self::get(
			'/scheduled_events',
			array(
				'user'           => $me['resource']['uri'],
				'status'         => 'active',
				'min_start_time' => gmdate( 'Y-m-d\TH:i:s\Z' ),
				'sort'           => 'start_time:asc',
				'count'          => '20',
			)
		);
		if ( is_wp_error( $list ) ) {
			$out['error'] = $list->get_error_message();
			return rest_ensure_response( $out );
		}
		$tz = wp_timezone();
		foreach ( array_slice( (array) $list['collection'], 0, 20 ) as $i => $e ) {
			$quem = array();
			if ( $i < 10 ) {
				$inv = self::get( $e['uri'] . '/invitees', array( 'count' => '5' ) );
				if ( ! is_wp_error( $inv ) ) {
					foreach ( (array) $inv['collection'] as $p ) {
						$quem[] = array( 'nome' => (string) $p['name'], 'email' => (string) $p['email'] );
					}
				}
			}
			try {
				$s = ( new DateTimeImmutable( $e['start_time'] ) )->setTimezone( $tz );
				$f = ( new DateTimeImmutable( $e['end_time'] ) )->setTimezone( $tz );
			} catch ( Exception $ex ) {
				continue;
			}
			$out['eventos'][] = array(
				'nome'   => (string) $e['name'],
				'data'   => $s->format( 'Y-m-d' ),
				'inicio' => $s->format( 'H:i' ),
				'fim'    => $f->format( 'H:i' ),
				'link'   => isset( $e['location']['join_url'] ) ? (string) $e['location']['join_url'] : '',
				'quem'   => $quem,
			);
		}
		set_transient( 'rcg_calendly_events', $out['eventos'], 5 * MINUTE_IN_SECONDS );
		self::reunioes_para_leads( $out['eventos'] );
		return rest_ensure_response( $out );
	}

	/**
	 * Reunião marcada pelo Calendly (inclusive pelo chat "Agendar reunião" do site):
	 * o dia, a hora e o link do Meet vão para o lead do CRM com o mesmo e-mail.
	 */
	public static function reunioes_para_leads( $eventos ) {
		global $wpdb;
		if ( ! function_exists( 'rcrm_tables' ) ) {
			return;
		}
		$t = rcrm_tables();
		foreach ( (array) $eventos as $e ) {
			if ( empty( $e['link'] ) ) {
				continue;
			}
			foreach ( (array) $e['quem'] as $p ) {
				$email = sanitize_email( $p['email'] );
				$lead  = $email ? $wpdb->get_row( $wpdb->prepare( "SELECT id, notes FROM {$t['leads']} WHERE email=%s LIMIT 1", $email ), ARRAY_A ) : null;
				if ( ! $lead || false !== strpos( (string) $lead['notes'], $e['link'] ) ) {
					continue;
				}
				$linha = 'Reunião marcada: ' . wp_date( 'd/m/Y', strtotime( $e['data'] ) ) . ' das ' . $e['inicio'] . ' às ' . $e['fim'] . ' (' . $e['nome'] . ")\nLink do Meet: " . $e['link'];
				$wpdb->update( $t['leads'], array( 'notes' => trim( $lead['notes'] . "\n\n" . $linha ), 'next_contact' => $e['data'] . ' ' . $e['inicio'] . ':00', 'updated_at' => current_time( 'mysql' ) ), array( 'id' => (int) $lead['id'] ) );
				if ( function_exists( 'rcrm_log' ) ) {
					rcrm_log( (int) $lead['id'], 'reuniao', $linha );
				}
			}
		}
	}

	/** De hora em hora, mesmo sem abrir a página de Agendamentos. */
	public static function cron() {
		if ( get_option( self::OPT_TOKEN ) ) {
			$r = new WP_REST_Request( 'GET', '/' );
			$r->set_param( 'refresh', 1 );
			self::rest_get( $r );
		}
	}
}
