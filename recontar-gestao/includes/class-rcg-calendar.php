<?php
/**
 * Integração com Google Agenda (e qualquer agenda compatível com iCal):
 *  - Feed .ics privado com os conteúdos e datas estratégicas (assinar no Google Agenda / iPhone).
 *  - Leitura do "endereço secreto no formato iCal" do Google para mostrar compromissos no app.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Calendar {

	const OPT_TOKEN = 'rcg_ics_token';
	const OPT_URL   = 'rcg_gcal_url';
	const CACHE     = 'rcg_gcal_cache';

	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	/* ------------------------------------------------------------------ */
	/* Token / URLs                                                        */
	/* ------------------------------------------------------------------ */

	public static function token( $regenerate = false ) {
		$t = get_option( self::OPT_TOKEN );
		if ( $regenerate || ! $t ) {
			$t = wp_generate_password( 32, false, false );
			update_option( self::OPT_TOKEN, $t, false );
		}
		return $t;
	}

	public static function feed_url() {
		return add_query_arg( 'token', self::token(), RCG_App::url( 'ics' ) );
	}

	private static function masked( $url ) {
		if ( ! $url ) {
			return '';
		}
		$host = wp_parse_url( $url, PHP_URL_HOST );
		return $host . '/…' . substr( $url, -12 );
	}

	/* ------------------------------------------------------------------ */
	/* REST                                                                */
	/* ------------------------------------------------------------------ */

	public static function routes() {
		$ler     = array( 'RCG_REST', 'perm_agenda' );
		$gerente = array( 'RCG_REST', 'perm_gerente' );
		register_rest_route(
			RCG_REST::NS,
			'/agenda',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'rest_agenda' ),
				'permission_callback' => $ler,
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/gcal',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'rest_status' ),
					'permission_callback' => $gerente,
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'rest_save' ),
					'permission_callback' => $gerente,
				),
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/gcal/token',
			array(
				'methods'             => 'POST',
				'callback'            => function () {
					RCG_Calendar::token( true );
					return rest_ensure_response( RCG_Calendar::status() );
				},
				'permission_callback' => $gerente,
			)
		);
	}

	public static function status() {
		$url = get_option( self::OPT_URL, '' );
		return array(
			'feed_url'   => self::feed_url(),
			'configured' => (bool) $url,
			'masked'     => self::masked( $url ),
		);
	}

	public static function rest_status() {
		return rest_ensure_response( self::status() );
	}

	public static function rest_save( WP_REST_Request $req ) {
		$p   = (array) $req->get_json_params();
		$url = isset( $p['url'] ) ? trim( (string) $p['url'] ) : '';
		delete_transient( self::CACHE );

		if ( '' === $url ) {
			delete_option( self::OPT_URL );
			return rest_ensure_response( self::status() );
		}
		$url        = preg_replace( '#^webcals?://#i', 'https://', $url );
		$allow_http = (bool) apply_filters( 'rcg_allow_http_ics', false ); // só para testes locais
		$ok         = 0 === stripos( $url, 'https://' ) ? (bool) wp_http_validate_url( $url ) : ( $allow_http && 0 === stripos( $url, 'http://' ) );
		if ( ! $ok ) {
			return new WP_Error( 'rcg_url', 'Cole o “Endereço secreto no formato iCal” (começa com https://calendar.google.com/…).', array( 'status' => 400 ) );
		}
		$fetched = self::fetch( $url );
		if ( is_wp_error( $fetched ) ) {
			return $fetched;
		}
		update_option( self::OPT_URL, esc_url_raw( $url, array( 'https', 'http' ) ), false );
		$status          = self::status();
		$status['total'] = count( self::expand( $fetched ) );
		return rest_ensure_response( $status );
	}

	public static function rest_agenda( WP_REST_Request $req ) {
		$url = get_option( self::OPT_URL, '' );
		if ( ! $url ) {
			return rest_ensure_response( array( 'configured' => false, 'events' => array() ) );
		}
		$cache = get_transient( self::CACHE );
		if ( $req->get_param( 'refresh' ) || ! is_array( $cache ) ) {
			$fetched = self::fetch( $url );
			if ( is_wp_error( $fetched ) ) {
				$out = array( 'configured' => true, 'events' => is_array( $cache ) ? $cache['events'] : array(), 'error' => $fetched->get_error_message() );
				return rest_ensure_response( $out );
			}
			$cache = array( 'events' => self::expand( $fetched ), 'fetched_at' => current_time( 'c' ) );
			set_transient( self::CACHE, $cache, 15 * MINUTE_IN_SECONDS );
		}
		$res = rest_ensure_response( array( 'configured' => true, 'events' => $cache['events'], 'fetched_at' => $cache['fetched_at'] ) );
		$res->header( 'Cache-Control', 'no-store' );
		return $res;
	}

	/* ------------------------------------------------------------------ */
	/* Leitura do iCal do Google                                           */
	/* ------------------------------------------------------------------ */

	private static function fetch( $url ) {
		$res = wp_remote_get( $url, array( 'timeout' => 15, 'redirection' => 3 ) );
		if ( is_wp_error( $res ) ) {
			return new WP_Error( 'rcg_fetch', 'Não consegui acessar a agenda: ' . $res->get_error_message(), array( 'status' => 400 ) );
		}
		$body = wp_remote_retrieve_body( $res );
		if ( 200 !== (int) wp_remote_retrieve_response_code( $res ) || false === strpos( $body, 'BEGIN:VCALENDAR' ) ) {
			return new WP_Error( 'rcg_fetch', 'O endereço não devolveu uma agenda válida. Confira se copiou o “Endereço secreto no formato iCal”.', array( 'status' => 400 ) );
		}
		return self::parse( $body );
	}

	/** Lê os eventos (VEVENT) de um texto iCal. */
	public static function parse( $ics ) {
		$ics    = str_replace( array( "\r\n", "\r" ), "\n", $ics );
		$ics    = preg_replace( "/\n[ \t]/", '', $ics ); // desdobra linhas longas
		$events = array();
		$cur    = null;
		foreach ( explode( "\n", $ics ) as $line ) {
			if ( 'BEGIN:VEVENT' === $line ) {
				$cur = array( 'exdate' => array() );
				continue;
			}
			if ( 'END:VEVENT' === $line ) {
				if ( $cur && isset( $cur['dtstart'] ) ) {
					$events[] = $cur;
				}
				$cur = null;
				continue;
			}
			if ( null === $cur || false === strpos( $line, ':' ) ) {
				continue;
			}
			list( $left, $value ) = explode( ':', $line, 2 );
			$parts                = explode( ';', $left );
			$name                 = strtoupper( array_shift( $parts ) );
			$params               = array();
			foreach ( $parts as $pp ) {
				if ( false !== strpos( $pp, '=' ) ) {
					list( $k, $v )               = explode( '=', $pp, 2 );
					$params[ strtoupper( $k ) ] = trim( $v, '"' );
				}
			}
			switch ( $name ) {
				case 'SUMMARY':
				case 'LOCATION':
					$cur[ strtolower( $name ) ] = self::unescape( $value );
					break;
				case 'UID':
				case 'STATUS':
				case 'RRULE':
					$cur[ strtolower( $name ) ] = trim( $value );
					break;
				case 'DTSTART':
				case 'DTEND':
				case 'RECURRENCE-ID':
					$cur[ strtolower( str_replace( '-', '', $name ) ) ] = self::parse_date( $value, $params );
					break;
				case 'EXDATE':
					foreach ( explode( ',', $value ) as $ex ) {
						$d = self::parse_date( $ex, $params );
						if ( $d ) {
							$cur['exdate'][] = $d['dt']->format( 'Ymd' );
						}
					}
					break;
			}
		}
		return $events;
	}

	private static function unescape( $v ) {
		return str_replace( array( '\\n', '\\N', '\\,', '\\;', '\\\\' ), array( "\n", "\n", ',', ';', '\\' ), $v );
	}

	private static function parse_date( $value, $params ) {
		$value  = trim( $value );
		$site   = wp_timezone();
		$allday = ( isset( $params['VALUE'] ) && 'DATE' === strtoupper( $params['VALUE'] ) ) || preg_match( '/^\d{8}$/', $value );
		try {
			if ( $allday ) {
				$dt = new DateTimeImmutable( substr( $value, 0, 8 ), $site );
			} elseif ( 'Z' === substr( $value, -1 ) ) {
				$dt = ( new DateTimeImmutable( substr( $value, 0, 15 ), new DateTimeZone( 'UTC' ) ) )->setTimezone( $site );
			} else {
				$tz = $site;
				if ( ! empty( $params['TZID'] ) ) {
					try {
						$tz = new DateTimeZone( $params['TZID'] );
					} catch ( Exception $e ) {
						$tz = $site;
					}
				}
				$dt = ( new DateTimeImmutable( substr( $value, 0, 15 ), $tz ) )->setTimezone( $site );
			}
		} catch ( Exception $e ) {
			return null;
		}
		return array( 'dt' => $dt, 'allday' => (bool) $allday );
	}

	/** Expande eventos (inclusive recorrentes) para a janela de -60 a +240 dias. */
	public static function expand( $events ) {
		$site  = wp_timezone();
		$from  = new DateTimeImmutable( 'today -60 days', $site );
		$to    = new DateTimeImmutable( 'today +240 days', $site );
		$moved = array(); // instâncias editadas de eventos recorrentes (RECURRENCE-ID)
		foreach ( $events as $e ) {
			if ( ! empty( $e['recurrenceid'] ) && ! empty( $e['uid'] ) ) {
				$moved[ $e['uid'] ][] = $e['recurrenceid']['dt']->format( 'Ymd' );
			}
		}
		$out = array();
		foreach ( $events as $e ) {
			if ( isset( $e['status'] ) && 'CANCELLED' === strtoupper( $e['status'] ) ) {
				continue;
			}
			$start    = $e['dtstart']['dt'];
			$allday   = $e['dtstart']['allday'];
			$duration = isset( $e['dtend'] ) ? $e['dtend']['dt']->getTimestamp() - $start->getTimestamp() : ( $allday ? DAY_IN_SECONDS : HOUR_IN_SECONDS );
			$skip     = array_merge( $e['exdate'], ( empty( $e['recurrenceid'] ) && ! empty( $e['uid'] ) && isset( $moved[ $e['uid'] ] ) ) ? $moved[ $e['uid'] ] : array() );
			$starts   = ( empty( $e['rrule'] ) || ! empty( $e['recurrenceid'] ) ) ? array( $start ) : self::rrule( $start, $e['rrule'], $to );
			foreach ( $starts as $s ) {
				if ( in_array( $s->format( 'Ymd' ), $skip, true ) ) {
					continue;
				}
				$end = $s->modify( '+' . max( 0, (int) $duration ) . ' seconds' );
				if ( $end < $from || $s > $to ) {
					continue;
				}
				$out[] = array(
					'titulo'   => isset( $e['summary'] ) ? $e['summary'] : '(sem título)',
					'local'    => isset( $e['location'] ) ? $e['location'] : '',
					'data'     => $s->format( 'Y-m-d' ),
					'inicio'   => $allday ? '' : $s->format( 'H:i' ),
					'fim'      => $allday ? '' : $end->format( 'H:i' ),
					'dia_todo' => $allday,
				);
			}
		}
		usort(
			$out,
			function ( $a, $b ) {
				return strcmp( $a['data'] . $a['inicio'], $b['data'] . $b['inicio'] );
			}
		);
		return array_slice( $out, 0, 3000 );
	}

	/** Gera as datas de início de uma regra RRULE simples (DAILY/WEEKLY/MONTHLY/YEARLY). */
	private static function rrule( DateTimeImmutable $start, $rule, DateTimeImmutable $limit ) {
		$r = array();
		foreach ( explode( ';', $rule ) as $kv ) {
			if ( false !== strpos( $kv, '=' ) ) {
				list( $k, $v )          = explode( '=', $kv, 2 );
				$r[ strtoupper( $k ) ] = strtoupper( $v );
			}
		}
		$freq     = isset( $r['FREQ'] ) ? $r['FREQ'] : 'DAILY';
		$interval = max( 1, isset( $r['INTERVAL'] ) ? (int) $r['INTERVAL'] : 1 );
		$count    = isset( $r['COUNT'] ) ? (int) $r['COUNT'] : 0;
		$until    = $limit;
		if ( isset( $r['UNTIL'] ) ) {
			$u = self::parse_date( $r['UNTIL'], array() );
			if ( $u && $u['dt'] < $limit ) {
				$until = $u['dt']->setTime( 23, 59, 59 );
			}
		}
		$out   = array();
		$n     = 0;
		$guard = 0;
		$map   = array( 'MO' => 1, 'TU' => 2, 'WE' => 3, 'TH' => 4, 'FR' => 5, 'SA' => 6, 'SU' => 7 );

		if ( 'WEEKLY' === $freq && ! empty( $r['BYDAY'] ) ) {
			$days = array();
			foreach ( explode( ',', $r['BYDAY'] ) as $d ) {
				$d = substr( $d, -2 );
				if ( isset( $map[ $d ] ) ) {
					$days[] = $map[ $d ];
				}
			}
			sort( $days );
			$week = $start->modify( '-' . ( (int) $start->format( 'N' ) - 1 ) . ' days' );
			while ( $guard++ < 600 ) {
				foreach ( $days as $dn ) {
					$cand = $week->modify( '+' . ( $dn - 1 ) . ' days' );
					if ( $cand < $start ) {
						continue;
					}
					if ( $cand > $until || ( $count && $n >= $count ) ) {
						return $out;
					}
					$out[] = $cand;
					$n++;
				}
				$week = $week->modify( '+' . $interval . ' weeks' );
			}
			return $out;
		}

		$unit = array( 'DAILY' => 'days', 'WEEKLY' => 'weeks', 'MONTHLY' => 'months', 'YEARLY' => 'years' );
		$unit = isset( $unit[ $freq ] ) ? $unit[ $freq ] : 'days';
		$cur  = $start;
		while ( $guard++ < 2000 && $cur <= $until && ( ! $count || $n < $count ) ) {
			$out[] = $cur;
			$n++;
			$cur = $start->modify( '+' . ( $n * $interval ) . ' ' . $unit );
		}
		return $out;
	}

	/* ------------------------------------------------------------------ */
	/* Feed .ics do app (para assinar no Google Agenda / iPhone)            */
	/* ------------------------------------------------------------------ */

	private static function esc( $text ) {
		$text = str_replace( array( '\\', ';', ',', "\r\n", "\n" ), array( '\\\\', '\\;', '\\,', '\\n', '\\n' ), (string) $text );
		return $text;
	}

	private static function fold( $line ) {
		$out = '';
		while ( strlen( $line ) > 74 ) {
			$cut = 74;
			while ( $cut > 0 && ( ord( $line[ $cut ] ) & 0xC0 ) === 0x80 ) {
				$cut--; // não corta caracteres acentuados no meio
			}
			$out .= substr( $line, 0, $cut ) . "\r\n ";
			$line = substr( $line, $cut );
		}
		return $out . $line . "\r\n";
	}

	public static function serve_feed() {
		$token = isset( $_GET['token'] ) ? sanitize_text_field( wp_unslash( $_GET['token'] ) ) : ''; // phpcs:ignore
		if ( ! $token || ! hash_equals( self::token(), $token ) ) {
			status_header( 403 );
			echo 'Link de agenda inválido.';
			return;
		}
		$s     = RCG_DB::get_settings();
		$host  = wp_parse_url( home_url(), PHP_URL_HOST );
		$tz    = wp_timezone();
		$now   = gmdate( 'Ymd\THis\Z' );
		$app   = RCG_App::url( 'app' );
		$lines = array( 'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Recontar Gestao//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
			'X-WR-CALNAME:' . self::esc( $s['marca'] . ' · Conteúdos' ), 'X-WR-TIMEZONE:' . $tz->getName(), 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H' );

		foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
			if ( empty( $c['data_planejada'] ) ) {
				continue;
			}
			$nomes = array( 'INSTAGRAM' => 'Instagram', 'TIK TOK' => 'TikTok', 'STORIES' => 'Stories', 'YOUTUBE' => 'YouTube' );
			$plats = implode(
				', ',
				array_map(
					function ( $x ) use ( $nomes ) {
						return isset( $nomes[ $x ] ) ? $nomes[ $x ] : $x;
					},
					(array) $c['plataformas']
				)
			);
			$desc  = 'Etapa: ' . $c['etapa'] . ( $plats ? "\nPlataformas: " . $plats : '' ) . ( $c['formatos'] ? "\nFormato: " . implode( ', ', (array) $c['formatos'] ) : '' ) .
				( $c['gancho'] ? "\n\nGancho: " . $c['gancho'] : '' ) . "\n\nAbrir no app: " . $app . '#/conteudo/' . $c['id'];
			$lines[] = 'BEGIN:VEVENT';
			$lines[] = 'UID:rcg-conteudo-' . $c['id'] . '@' . $host;
			$lines[] = 'DTSTAMP:' . $now;
			if ( preg_match( '/^\d{2}:\d{2}$/', (string) $c['horario'] ) ) {
				$start   = new DateTimeImmutable( $c['data_planejada'] . ' ' . $c['horario'], $tz );
				$lines[] = 'DTSTART:' . $start->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Ymd\THis\Z' );
				$lines[] = 'DTEND:' . $start->modify( '+30 minutes' )->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Ymd\THis\Z' );
			} else {
				$d       = new DateTimeImmutable( $c['data_planejada'], $tz );
				$lines[] = 'DTSTART;VALUE=DATE:' . $d->format( 'Ymd' );
				$lines[] = 'DTEND;VALUE=DATE:' . $d->modify( '+1 day' )->format( 'Ymd' );
			}
			$icon    = '';
			$lines[] = 'SUMMARY:' . self::esc( $icon . $c['titulo'] . ( 'Postado' !== $c['etapa'] ? ' (' . $c['etapa'] . ')' : '' ) );
			$lines[] = 'DESCRIPTION:' . self::esc( $desc );
			$lines[] = 'URL:' . $app . '#/conteudo/' . $c['id'];
			$lines[] = 'TRANSP:TRANSPARENT';
			$lines[] = 'END:VEVENT';
		}

		// Datas estratégicas dos próximos 12 meses.
		$today = new DateTimeImmutable( 'today', $tz );
		foreach ( RCG_DB::all( 'datas' ) as $d ) {
			$dia = max( 1, (int) $d['dia'] );
			$mes = (int) $d['mes'];
			$ano = (int) $d['ano'];
			$occ = array();
			for ( $i = 0; $i < 12; $i++ ) {
				$m = $today->modify( 'first day of +' . $i . ' month' );
				if ( $mes && (int) $m->format( 'n' ) !== $mes ) {
					continue;
				}
				if ( $ano && (int) $m->format( 'Y' ) !== $ano ) {
					continue;
				}
				$occ[] = $m->setDate( (int) $m->format( 'Y' ), (int) $m->format( 'n' ), min( $dia, (int) $m->format( 't' ) ) );
			}
			foreach ( $occ as $o ) {
				$lines[] = 'BEGIN:VEVENT';
				$lines[] = 'UID:rcg-data-' . $d['id'] . '-' . $o->format( 'Ymd' ) . '@' . $host;
				$lines[] = 'DTSTAMP:' . $now;
				$lines[] = 'DTSTART;VALUE=DATE:' . $o->format( 'Ymd' );
				$lines[] = 'DTEND;VALUE=DATE:' . $o->modify( '+1 day' )->format( 'Ymd' );
				$lines[] = 'SUMMARY:' . self::esc( $d['titulo'] );
				$lines[] = 'DESCRIPTION:' . self::esc( $d['descricao'] . ( $d['ideia'] ? "\n\nIdeia de conteúdo: " . $d['ideia'] : '' ) );
				$lines[] = 'TRANSP:TRANSPARENT';
				$lines[] = 'END:VEVENT';
			}
		}
		$lines[] = 'END:VCALENDAR';

		nocache_headers();
		header( 'Content-Type: text/calendar; charset=utf-8' );
		header( 'Content-Disposition: inline; filename="agenda.ics"' );
		foreach ( $lines as $l ) {
			echo self::fold( $l ); // phpcs:ignore
		}
	}
}
