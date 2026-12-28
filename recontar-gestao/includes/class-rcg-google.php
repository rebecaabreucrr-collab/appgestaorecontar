<?php
/**
 * Google Agenda via uma "ponte" no Google Apps Script (gratuito, roda na conta Google da usuária).
 *  - Lê TODAS as agendas, com as mesmas cores do Google.
 *  - Grava os conteúdos com data na agenda de marketing escolhida (e atualiza/remove).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Google {

	const OPT_URL   = 'rcg_gas_url';
	const OPT_TOKEN = 'rcg_gas_token';
	const OPT_CFG   = 'rcg_gas_cfg';

	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
		add_action( 'rcg_sync_compromissos', array( __CLASS__, 'sync_compromissos' ) );
	}

	public static function token() {
		$t = get_option( self::OPT_TOKEN );
		if ( ! $t ) {
			$t = wp_generate_password( 40, false, false );
			update_option( self::OPT_TOKEN, $t, false );
		}
		return $t;
	}

	public static function configured() {
		return RCG_Google_OAuth::connected() || (bool) get_option( self::OPT_URL );
	}

	public static function mode() {
		return RCG_Google_OAuth::connected() ? 'google' : ( get_option( self::OPT_URL ) ? 'script' : '' );
	}

	public static function cfg() {
		$c = get_option( self::OPT_CFG, array() );
		return wp_parse_args( is_array( $c ) ? $c : array(), array( 'marketing_id' => '', 'ocultas' => array(), 'calendars' => array(), 'email' => '' ) );
	}

	/** Código que a usuária cola em script.google.com (com o token dela). */
	public static function script() {
		$code = <<<'GAS'
// Recontar Gestão — ponte com o Google Agenda.
// Cole este código em script.google.com (logada na conta da sua agenda) e publique como app da Web.
const TOKEN = '__TOKEN__';
const CORES_EVENTO = { '1': '#7986CB', '2': '#33B679', '3': '#8E24AA', '4': '#E67C73', '5': '#F6BF26', '6': '#F4511E', '7': '#039BE5', '8': '#616161', '9': '#3F51B5', '10': '#0B8043', '11': '#D50000' };

function doGet() {
  return ContentService.createTextOutput('Recontar Gestão: ponte do Google Agenda ativa.');
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    if (req.token !== TOKEN) throw new Error('Token inválido');
    out = ACOES[req.action](req);
  } catch (err) {
    out = { error: String(err && err.message ? err.message : err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function dataLocal(iso, hora) {
  var p = iso.split('-');
  if (hora) { var h = hora.split(':'); return new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]); }
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

var ACOES = {
  ping: function () {
    return { ok: true, versao: 2, email: Session.getEffectiveUser().getEmail() };
  },
  calendars: function () {
    return { calendars: CalendarApp.getAllCalendars().map(function (c) {
      return { id: c.getId(), nome: c.getName(), cor: c.getColor(), oculta: c.isHidden(), minha: c.isOwnedByMe() };
    }) };
  },
  events: function (req) {
    var de = new Date(req.de), ate = new Date(req.ate), out = [];
    CalendarApp.getAllCalendars().forEach(function (c) {
      if (req.ids && req.ids.indexOf(c.getId()) < 0) return;
      c.getEvents(de, ate).forEach(function (ev) {
        var cor = ev.getColor();
        out.push({
          id: ev.getId(), cal: c.getId(), titulo: ev.getTitle(), local: ev.getLocation(),
          inicio: ev.getStartTime().toISOString(), fim: ev.getEndTime().toISOString(),
          dia_todo: ev.isAllDayEvent(), recorrente: ev.isRecurringEvent(), cor: cor ? (CORES_EVENTO[cor] || '') : ''
        });
      });
    });
    return { events: out };
  },
  upsert: function (req) {
    var cal = req.cal === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(req.cal);
    if (!cal) throw new Error('Agenda não encontrada');
    var ev = null;
    if (req.id) { try { ev = cal.getEventById(req.id); } catch (e) { ev = null; } }
    if (ev && ev.isRecurringEvent()) throw new Error('Evento que se repete: altere no Google Agenda');
    var ini = dataLocal(req.data, req.hora);
    var fim = req.hora ? (req.fim ? dataLocal(req.data, req.fim) : new Date(ini.getTime() + 30 * 60000)) : null;
    if (fim && fim <= ini) fim = new Date(ini.getTime() + 30 * 60000);
    if (ev) {
      ev.setTitle(req.titulo);
      ev.setDescription(req.descricao || '');
      if (req.hora) ev.setTime(ini, fim); else ev.setAllDayDate(ini);
    } else {
      ev = req.hora ? cal.createEvent(req.titulo, ini, fim, { description: req.descricao || '' })
                    : cal.createAllDayEvent(req.titulo, ini, { description: req.descricao || '' });
    }
    return { id: ev.getId() };
  },
  remove: function (req) {
    var cal = req.cal === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(req.cal);
    if (cal && req.id) {
      try { var ev = cal.getEventById(req.id); if (ev) ev.deleteEvent(); } catch (e) {}
    }
    return { ok: true };
  }
};
GAS;
		return str_replace( '__TOKEN__', self::token(), $code );
	}

	/** Chama a ponte. */
	public static function call( $action, $data = array(), $url = null ) {
		if ( ! $url && RCG_Google_OAuth::connected() ) {
			return RCG_Google_OAuth::call( $action, $data );
		}
		$url = $url ? $url : get_option( self::OPT_URL );
		if ( ! $url ) {
			return new WP_Error( 'rcg_google', 'Google Agenda não conectado.' );
		}
		// O Google responde ao POST com um redirecionamento (302) para o endereço da resposta,
		// que precisa ser lido com GET. O WordPress repetiria o POST ali, então seguimos manualmente.
		$res = wp_remote_post(
			$url,
			array(
				'timeout'     => 25,
				'redirection' => 0,
				'headers'     => array( 'Content-Type' => 'application/json' ),
				'body'        => wp_json_encode( array_merge( $data, array( 'token' => self::token(), 'action' => $action ) ) ),
			)
		);
		for ( $i = 0; $i < 5 && ! is_wp_error( $res ); $i++ ) {
			$code     = (int) wp_remote_retrieve_response_code( $res );
			$location = wp_remote_retrieve_header( $res, 'location' );
			if ( $code < 300 || $code > 399 || ! $location ) {
				break;
			}
			$res = wp_remote_get( $location, array( 'timeout' => 25, 'redirection' => 0 ) );
		}
		if ( is_wp_error( $res ) ) {
			return new WP_Error( 'rcg_google', 'Não consegui falar com o Google: ' . $res->get_error_message() );
		}
		$body = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( ! is_array( $body ) ) {
			$code = (int) wp_remote_retrieve_response_code( $res );
			$hint = ( 401 === $code || 403 === $code || false !== stripos( wp_remote_retrieve_body( $res ), 'accounts.google.com' ) )
				? 'O Google pediu login: na implantação, “Quem pode acessar” precisa ser “Qualquer pessoa”.'
				: 'Confira se publicou o script como app da Web (Implantar → Nova implantação) e colou o URL que termina em /exec.';
			return new WP_Error( 'rcg_google', 'O Google não respondeu como esperado (código ' . $code . '). ' . $hint );
		}
		if ( ! empty( $body['error'] ) ) {
			return new WP_Error( 'rcg_google', 'Google: ' . $body['error'] );
		}
		return $body;
	}

	/* ------------------------------------------------------------------ */
	/* REST                                                                */
	/* ------------------------------------------------------------------ */

	public static function routes() {
		// Ler a agenda: quem tem a parte Agenda. Conectar, configurar ou mexer em eventos: só a gerente.
		$ler     = array( 'RCG_REST', 'perm_agenda' );
		$gerente = array( 'RCG_REST', 'perm_gerente' );
		register_rest_route(
			RCG_REST::NS,
			'/google',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'rest_status' ),
					'permission_callback' => $ler,
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'rest_connect' ),
					'permission_callback' => $gerente,
				),
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/google/evento',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'rest_evento' ),
				'permission_callback' => $gerente,
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/google/client',
			array(
				'methods'             => 'POST',
				'callback'            => function ( WP_REST_Request $req ) {
					RCG_Google_OAuth::save_client( $req->get_param( 'id' ), $req->get_param( 'secret' ) );
					return rest_ensure_response( RCG_Google::status() );
				},
				'permission_callback' => $gerente,
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/google/config',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'rest_config' ),
				'permission_callback' => $gerente,
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/google/events',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'rest_events' ),
				'permission_callback' => $ler,
			)
		);
	}

	public static function status() {
		$c = self::cfg();
		if ( ! RCG_Equipe::gerente() ) {
			// Equipe: só o necessário para mostrar os eventos (nada da conexão). Sem a parte Agenda, só se está ligado.
			$ve = RCG_Equipe::pode( 'agenda' );
			return array(
				'configured'   => self::configured(),
				'calendars'    => $ve ? $c['calendars'] : array(),
				'marketing_id' => $ve ? $c['marketing_id'] : '',
				'ocultas'      => $ve ? array_values( (array) $c['ocultas'] ) : array(),
			);
		}
		return array(
			'configured'   => self::configured(),
			'modo'         => self::mode(),
			'client'       => RCG_Google_OAuth::has_client(),
			'client_id'    => RCG_Google_OAuth::client()['id'],
			'redirect_uri' => RCG_Google_OAuth::redirect_uri(),
			'start_url'    => RCG_Google_OAuth::start_url(),
			'email'        => $c['email'],
			'calendars'    => $c['calendars'],
			'marketing_id' => $c['marketing_id'],
			'ocultas'      => array_values( (array) $c['ocultas'] ),
		);
	}

	public static function rest_status( WP_REST_Request $req ) {
		$out = self::status();
		if ( $req->get_param( 'script' ) && RCG_Equipe::gerente() ) { // o código traz a chave da ponte
			$out['script'] = self::script();
		}
		return rest_ensure_response( $out );
	}

	/** Salva a URL da ponte, testa e lê a lista de agendas. url vazia = desconectar. */
	public static function rest_connect( WP_REST_Request $req ) {
		$url = trim( (string) $req->get_param( 'url' ) );
		if ( '' === $url ) {
			RCG_Google_OAuth::disconnect();
			delete_option( self::OPT_URL );
			delete_transient( 'rcg_gas_events' );
			return rest_ensure_response( self::status() );
		}
		$ok = 0 === strpos( $url, 'https://script.google.com/' ) || apply_filters( 'rcg_allow_test_gas', false );
		if ( ! $ok ) {
			return new WP_Error( 'rcg_google', 'Cole o endereço do app da Web (começa com https://script.google.com/macros/s/…).', array( 'status' => 400 ) );
		}
		$ping = self::call( 'ping', array(), $url );
		if ( is_wp_error( $ping ) ) {
			return new WP_Error( 'rcg_google', $ping->get_error_message(), array( 'status' => 400 ) );
		}
		update_option( self::OPT_URL, esc_url_raw( $url ), false );
		$cfg          = self::cfg();
		$cfg['email'] = isset( $ping['email'] ) ? sanitize_email( $ping['email'] ) : '';
		update_option( self::OPT_CFG, $cfg, false );
		self::refresh_calendars();
		self::sync_all();
		return rest_ensure_response( self::status() );
	}

	/** Grava na agenda de marketing os conteúdos com data (de 30 dias atrás em diante). */
	public static function sync_all() {
		$limite = wp_date( 'Y-m-d', time() - 30 * DAY_IN_SECONDS );
		foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
			if ( $c['data_planejada'] && $c['data_planejada'] >= $limite && ! $c['gcal_id'] ) {
				self::sync_content( $c );
			}
		}
		self::sync_compromissos();
	}

	public static function refresh_calendars() {
		$r = self::call( 'calendars' );
		if ( is_wp_error( $r ) ) {
			return $r;
		}
		$cfg  = self::cfg();
		$cals = array();
		foreach ( (array) $r['calendars'] as $c ) {
			$cals[] = array(
				'id'     => sanitize_text_field( $c['id'] ),
				'nome'   => sanitize_text_field( $c['nome'] ),
				'cor'    => sanitize_hex_color( $c['cor'] ) ? sanitize_hex_color( $c['cor'] ) : '#9E9E9E',
				'oculta' => ! empty( $c['oculta'] ),
				'minha'  => ! isset( $c['minha'] ) || ! empty( $c['minha'] ),
			);
		}
		$cfg['calendars'] = $cals;
		$ids              = wp_list_pluck( $cals, 'id' );
		$cfg['ocultas']   = array_values( array_intersect( (array) $cfg['ocultas'], $ids ) );
		if ( $cfg['marketing_id'] && ! in_array( $cfg['marketing_id'], $ids, true ) ) {
			// A agenda de marketing não existe nesta conta: limpa os vínculos e escolhe de novo.
			$cfg['marketing_id'] = '';
			foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
				if ( $c['gcal_id'] ) {
					RCG_DB::update( 'conteudos', $c['id'], array( 'gcal_id' => '' ) );
				}
			}
		}
		if ( ! $cfg['marketing_id'] ) {
			// Tenta achar sozinha a agenda de marketing/conteúdo (pelo nome; senão, a amarela).
			foreach ( $cals as $c ) {
				if ( preg_match( '/market|conte[uú]do/i', $c['nome'] ) ) {
					$cfg['marketing_id'] = $c['id'];
					break;
				}
			}
			if ( ! $cfg['marketing_id'] ) {
				foreach ( $cals as $c ) {
					if ( self::is_yellow( $c['cor'] ) ) {
						$cfg['marketing_id'] = $c['id'];
						break;
					}
				}
			}
		}
		update_option( self::OPT_CFG, $cfg, false );
		return $cals;
	}

	private static function is_yellow( $hex ) {
		$hex = ltrim( (string) $hex, '#' );
		if ( 6 !== strlen( $hex ) ) {
			return false;
		}
		$r = hexdec( substr( $hex, 0, 2 ) );
		$g = hexdec( substr( $hex, 2, 2 ) );
		$b = hexdec( substr( $hex, 4, 2 ) );
		return $r > 200 && $g > 160 && $b < 120;
	}

	public static function rest_config( WP_REST_Request $req ) {
		$cfg     = self::cfg();
		$changed = false;
		if ( null !== $req->get_param( 'marketing_id' ) ) {
			$new = sanitize_text_field( $req->get_param( 'marketing_id' ) );
			if ( $new !== $cfg['marketing_id'] ) {
				// Tira os eventos da agenda antiga antes de trocar.
				foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
					if ( $c['gcal_id'] ) {
						if ( $cfg['marketing_id'] ) {
							self::call( 'remove', array( 'cal' => $cfg['marketing_id'], 'id' => $c['gcal_id'] ) );
						}
						RCG_DB::update( 'conteudos', $c['id'], array( 'gcal_id' => '' ) );
					}
				}
				$changed = true;
			}
			$cfg['marketing_id'] = $new;
		}
		if ( is_array( $req->get_param( 'ocultas' ) ) ) {
			$cfg['ocultas'] = array_values( array_map( 'sanitize_text_field', $req->get_param( 'ocultas' ) ) );
		}
		update_option( self::OPT_CFG, $cfg, false );
		if ( $req->get_param( 'refresh' ) ) {
			self::refresh_calendars();
		}
		if ( $changed ) {
			self::sync_all();
		}
		return rest_ensure_response( self::status() );
	}

	/** Eventos de todas as agendas entre "de" e "ate" (YYYY-MM-DD), com cache de 5 minutos. */
	public static function rest_events( WP_REST_Request $req ) {
		if ( ! self::configured() ) {
			return rest_ensure_response( array( 'configured' => false, 'events' => array() ) );
		}
		$tz  = wp_timezone();
		$de  = preg_match( '/^\d{4}-\d{2}-\d{2}$/', (string) $req->get_param( 'de' ) ) ? $req->get_param( 'de' ) : wp_date( 'Y-m-01' );
		$ate = preg_match( '/^\d{4}-\d{2}-\d{2}$/', (string) $req->get_param( 'ate' ) ) ? $req->get_param( 'ate' ) : wp_date( 'Y-m-t' );
		$key = 'rcg_gas_ev_' . md5( $de . $ate );
		$hit = $req->get_param( 'refresh' ) ? false : get_transient( $key );
		if ( is_array( $hit ) ) {
			return rest_ensure_response( $hit );
		}
		$start = new DateTimeImmutable( $de . ' 00:00:00', $tz );
		$end   = new DateTimeImmutable( $ate . ' 23:59:59', $tz );
		$r     = self::call( 'events', array( 'de' => $start->format( 'c' ), 'ate' => $end->format( 'c' ) ) );
		if ( is_wp_error( $r ) ) {
			return rest_ensure_response( array( 'configured' => true, 'events' => array(), 'error' => $r->get_error_message() ) );
		}
		$cals = array();
		foreach ( self::cfg()['calendars'] as $c ) {
			$cals[ $c['id'] ] = $c;
		}
		$out = array();
		foreach ( (array) $r['events'] as $e ) {
			try {
				$s = ( new DateTimeImmutable( $e['inicio'] ) )->setTimezone( $tz );
				$f = ( new DateTimeImmutable( $e['fim'] ) )->setTimezone( $tz );
			} catch ( Exception $ex ) {
				continue;
			}
			$all  = ! empty( $e['dia_todo'] );
			$days = $all ? max( 1, (int) round( ( $f->getTimestamp() - $s->getTimestamp() ) / DAY_IN_SECONDS ) ) : 1;
			for ( $i = 0; $i < min( $days, 31 ); $i++ ) {
				$d     = $s->modify( '+' . $i . ' days' );
				$out[] = array(
					'id'       => (string) $e['id'],
					'cal'      => (string) $e['cal'],
					'titulo'   => (string) $e['titulo'],
					'local'    => (string) $e['local'],
					'data'     => $d->format( 'Y-m-d' ),
					'inicio'   => $all ? '' : $s->format( 'H:i' ),
					'fim'      => $all ? '' : $f->format( 'H:i' ),
					'dia_todo' => $all,
					'rec'      => ! empty( $e['recorrente'] ),
					'cor'      => ! empty( $e['cor'] ) ? $e['cor'] : ( isset( $cals[ $e['cal'] ] ) ? $cals[ $e['cal'] ]['cor'] : '#9E9E9E' ),
				);
			}
		}
		usort(
			$out,
			function ( $a, $b ) {
				return strcmp( $a['data'] . ( $a['inicio'] ? $a['inicio'] : '00:00' ), $b['data'] . ( $b['inicio'] ? $b['inicio'] : '00:00' ) );
			}
		);
		$data = array( 'configured' => true, 'events' => $out );
		set_transient( $key, $data, 2 * MINUTE_IN_SECONDS );
		$mudou               = self::pull_changes( $out );
		$data['atualizados'] = RCG_Equipe::pode( 'marketing' ) ? $mudou : array();
		return rest_ensure_response( $data );
	}

	/** Criar, alterar ou excluir um evento a partir da Agenda do app (vai direto para o Google). */
	public static function rest_evento( WP_REST_Request $req ) {
		$p   = (array) $req->get_json_params();
		$cal = isset( $p['cal'] ) ? sanitize_text_field( $p['cal'] ) : '';
		$id  = isset( $p['id'] ) ? sanitize_text_field( $p['id'] ) : '';
		if ( ! self::configured() || ! $cal ) {
			return new WP_Error( 'rcg_google', 'Conecte o Google Agenda primeiro.', array( 'status' => 400 ) );
		}
		if ( ! empty( $p['excluir'] ) ) {
			$r = self::call( 'remove', array( 'cal' => $cal, 'id' => $id ) );
		} else {
			$data = isset( $p['data'] ) ? substr( (string) $p['data'], 0, 10 ) : '';
			if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $data ) ) {
				return new WP_Error( 'rcg_google', 'Informe a data.', array( 'status' => 400 ) );
			}
			$hora = isset( $p['hora'] ) && preg_match( '/^\d{2}:\d{2}$/', $p['hora'] ) && empty( $p['dia_todo'] ) ? $p['hora'] : '';
			$fim  = isset( $p['fim'] ) && preg_match( '/^\d{2}:\d{2}$/', $p['fim'] ) && $hora ? $p['fim'] : '';
			$r    = self::call(
				'upsert',
				array(
					'cal'       => $cal,
					'id'        => $id,
					'titulo'    => mb_substr( sanitize_text_field( isset( $p['titulo'] ) ? $p['titulo'] : '' ), 0, 200 ),
					'data'      => $data,
					'hora'      => $hora,
					'fim'       => $fim,
					'descricao' => isset( $p['descricao'] ) ? sanitize_textarea_field( $p['descricao'] ) : '',
				)
			);
		}
		self::flush_events_cache();
		if ( is_wp_error( $r ) ) {
			return new WP_Error( 'rcg_google', $r->get_error_message(), array( 'status' => 400 ) );
		}
		return rest_ensure_response( array( 'ok' => true, 'id' => isset( $r['id'] ) ? $r['id'] : $id ) );
	}

	/**
	 * Mudou no Google? O post acompanha: se você arrastar o evento do post para outro dia
	 * ou horário (ou mudar o título) no Google Agenda, o conteúdo no app é atualizado.
	 */
	private static function pull_changes( $events ) {
		$map = array();
		foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
			if ( ! empty( $c['gcal_id'] ) ) {
				$map[ $c['gcal_id'] ] = $c;
			}
		}
		$out = array();
		foreach ( $events as $e ) {
			if ( empty( $map[ $e['id'] ] ) ) {
				continue;
			}
			$c   = $map[ $e['id'] ];
			$chg = array();
			if ( $e['data'] !== $c['data_planejada'] ) {
				$chg['data_planejada'] = $e['data'];
			}
			$hora = $e['dia_todo'] ? '' : $e['inicio'];
			if ( $hora !== (string) $c['horario'] && ( $hora || preg_match( '/^\d{2}:\d{2}$/', (string) $c['horario'] ) ) ) {
				$chg['horario'] = $hora;
			}
			$t = preg_replace( '/^(Postar|Postado):\s*/u', '', (string) $e['titulo'] );
			if ( '' !== trim( $t ) && $t !== $c['titulo'] && $e['titulo'] !== self::content_title( $c ) ) {
				$chg['titulo'] = $t;
			}
			if ( $chg ) {
				$out[] = RCG_DB::update( 'conteudos', $c['id'], $chg );
			}
			unset( $map[ $e['id'] ] ); // um evento por post
		}
		return $out;
	}

	/* ------------------------------------------------------------------ */
	/* Conteúdo com data -> agenda de marketing                             */
	/* ------------------------------------------------------------------ */

	private static function flush_events_cache() {
		global $wpdb;
		$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '\\_transient\\_rcg\\_gas\\_ev\\_%' OR option_name LIKE '\\_transient\\_timeout\\_rcg\\_gas\\_ev\\_%'" ); // phpcs:ignore
	}

	/** Cria, atualiza ou remove o evento do conteúdo. Retorna o conteúdo (com gcal_id atualizado). */
	public static function sync_content( $c ) {
		$cfg = self::cfg();
		if ( ! $c || ! self::configured() || ! $cfg['marketing_id'] ) {
			return $c;
		}
		$app = RCG_App::url( 'app' ) . '#/conteudo/' . $c['id'];
		// Na agenda só entram posts em Pronto (com data programada) e Postado.
		if ( ! empty( $c['data_planejada'] ) && in_array( $c['etapa'], array( 'Pronto', 'Postado' ), true ) ) {
			$plats = implode( ', ', (array) $c['plataformas'] );
			$desc  = 'Etapa: ' . $c['etapa'] . ( $plats ? "\nPlataformas: " . $plats : '' ) . ( $c['formatos'] ? "\nFormato: " . implode( ', ', (array) $c['formatos'] ) : '' ) .
				"\n\nAbrir no app: " . $app;
			$titulo = self::content_title( $c );
			$r      = self::call(
				'upsert',
				array(
					'cal'       => $cfg['marketing_id'],
					'id'        => $c['gcal_id'],
					'titulo'    => $titulo,
					'data'      => $c['data_planejada'],
					'hora'      => preg_match( '/^\d{2}:\d{2}$/', (string) $c['horario'] ) ? $c['horario'] : '',
					'descricao' => $desc,
				)
			);
			if ( ! is_wp_error( $r ) && ! empty( $r['id'] ) && $r['id'] !== $c['gcal_id'] ) {
				$c = RCG_DB::update( 'conteudos', $c['id'], array( 'gcal_id' => $r['id'] ) );
			}
		} elseif ( ! empty( $c['gcal_id'] ) ) {
			self::call( 'remove', array( 'cal' => $cfg['marketing_id'], 'id' => $c['gcal_id'] ) );
			$c = RCG_DB::update( 'conteudos', $c['id'], array( 'gcal_id' => '' ) );
		}
		self::flush_events_cache();
		return $c;
	}

	/** Título do evento do post: "Postar: título" em Pronto, "Postado: título" depois de postado. */
	public static function content_title( $c ) {
		if ( 'Pronto' === $c['etapa'] ) {
			return 'Postar: ' . $c['titulo'];
		}
		if ( 'Postado' === $c['etapa'] ) {
			return 'Postado: ' . $c['titulo'];
		}
		return $c['titulo'];
	}

	public static function remove_content( $c ) {
		$cfg = self::cfg();
		if ( ! $c || ! self::configured() || ! $cfg['marketing_id'] ) {
			return;
		}
		foreach ( array( 'gcal_id', 'lembrete_gcal' ) as $k ) {
			if ( ! empty( $c[ $k ] ) ) {
				self::call( 'remove', array( 'cal' => $cfg['marketing_id'], 'id' => $c[ $k ] ) );
			}
		}
		self::flush_events_cache();
	}

	/**
	 * Lembrete na agenda de marketing: 7 dias depois de postado, "registrar resultados".
	 * Sai da agenda se o conteúdo deixar de estar como Postado.
	 */
	public static function sync_reminder( $c ) {
		$cfg = self::cfg();
		if ( ! $c || ! self::configured() || ! $cfg['marketing_id'] ) {
			return $c;
		}
		if ( 'Postado' === $c['etapa'] && ! empty( $c['postado_em'] ) ) {
			$quando = gmdate( 'Y-m-d', strtotime( $c['postado_em'] . ' +7 days' ) );
			$r      = self::call(
				'upsert',
				array(
					'cal'       => $cfg['marketing_id'],
					'id'        => $c['lembrete_gcal'],
					'titulo'    => 'Registrar resultados: ' . $c['titulo'],
					'data'      => $quando,
					'hora'      => '09:00',
					'descricao' => 'Registrar resultados: ' . RCG_App::url( 'app' ) . '#/conteudo/' . $c['id'] . '?tab=result' . "\n\nPostado em " . gmdate( 'd/m/Y', strtotime( $c['postado_em'] ) ) . '. Anote visualizações, curtidas, comentários, compartilhamentos, salvamentos e seguidores.',
				)
			);
			if ( ! is_wp_error( $r ) && ! empty( $r['id'] ) && $r['id'] !== $c['lembrete_gcal'] ) {
				$c = RCG_DB::update( 'conteudos', $c['id'], array( 'lembrete_gcal' => $r['id'] ) );
			}
		} elseif ( ! empty( $c['lembrete_gcal'] ) ) {
			self::call( 'remove', array( 'cal' => $cfg['marketing_id'], 'id' => $c['lembrete_gcal'] ) );
			$c = RCG_DB::update( 'conteudos', $c['id'], array( 'lembrete_gcal' => '' ) );
		}
		self::flush_events_cache();
		return $c;
	}

	/* ------------------------------------------------------------------ */
	/* Compromissos do mês com prazo -> agenda principal do Google          */
	/* ------------------------------------------------------------------ */

	/** Agenda principal da conta conectada. */
	const CP_CAL = 'primary';

	/** Cria, atualiza ou remove o evento (dia inteiro, no dia do prazo). Retorna o compromisso. */
	public static function sync_compromisso( $c ) {
		if ( ! $c || ! self::configured() ) {
			return $c;
		}
		// Só fica na agenda enquanto tem prazo e não foi concluído.
		if ( ! empty( $c['prazo'] ) && 'Concluído' !== $c['status'] ) {
			$desc = 'Compromisso do mês' .
				( $c['status'] ? "\nStatus: " . $c['status'] : '' ) .
				( $c['setores'] ? "\nSetor: " . implode( ', ', (array) $c['setores'] ) : '' ) .
				( $c['classificacao'] ? "\nClassificação: " . $c['classificacao'] : '' ) .
				( $c['responsavel'] ? "\nResponsável: " . $c['responsavel'] : '' ) .
				"\n\nAbrir no app: " . RCG_App::url( 'app' ) . '#/inicio';
			$r    = self::call(
				'upsert',
				array(
					'cal'       => self::CP_CAL,
					'id'        => $c['gcal_id'],
					'titulo'    => $c['servico'],
					'data'      => $c['prazo'],
					'hora'      => '',
					'descricao' => $desc,
				)
			);
			if ( ! is_wp_error( $r ) && ! empty( $r['id'] ) && $r['id'] !== $c['gcal_id'] ) {
				$c = RCG_DB::update( 'compromissos', $c['id'], array( 'gcal_id' => $r['id'] ) );
			}
		} elseif ( ! empty( $c['gcal_id'] ) ) {
			self::call( 'remove', array( 'cal' => self::CP_CAL, 'id' => $c['gcal_id'] ) );
			$c = RCG_DB::update( 'compromissos', $c['id'], array( 'gcal_id' => '' ) );
		}
		self::flush_events_cache();
		return $c;
	}

	public static function remove_compromisso( $c ) {
		if ( $c && ! empty( $c['gcal_id'] ) && self::configured() ) {
			self::call( 'remove', array( 'cal' => self::CP_CAL, 'id' => $c['gcal_id'] ) );
			self::flush_events_cache();
		}
	}

	/** Leva para a agenda os compromissos em aberto com prazo de hoje em diante que ainda não estão lá. */
	public static function sync_compromissos() {
		if ( ! self::configured() ) {
			return;
		}
		$hoje = wp_date( 'Y-m-d' );
		foreach ( RCG_DB::all( 'compromissos' ) as $c ) {
			if ( $c['prazo'] && $c['prazo'] >= $hoje && 'Concluído' !== $c['status'] && ! $c['gcal_id'] ) {
				self::sync_compromisso( $c );
			}
		}
	}
}
