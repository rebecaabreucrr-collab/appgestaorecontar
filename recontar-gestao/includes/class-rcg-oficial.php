<?php
/**
 * Avisos dos sites oficiais (Receita Federal, Ministério da Fazenda, Comitê Gestor do IBS e Senado).
 *
 * Duas vezes por dia o site lê as páginas de notícias e de atos, separa o que fala de prazo
 * e mostra junto da data correspondente da Agenda. A data em si só muda quando a gerente edita.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Oficial {

	const OPT  = 'rcg_oficial';
	const CRON = 'rcg_oficial_check';
	const DIAS = 60;

	public static function init() {
		add_action( self::CRON, array( __CLASS__, 'buscar' ) );
		add_action(
			'init',
			function () {
				if ( ! wp_next_scheduled( RCG_Oficial::CRON ) ) {
					wp_schedule_event( time() + 60, 'twicedaily', RCG_Oficial::CRON );
				}
			}
		);
		add_action(
			'rest_api_init',
			function () {
				register_rest_route(
					RCG_REST::NS,
					'/oficial',
					array(
						'methods'             => 'POST',
						'callback'            => function () {
							return rest_ensure_response( RCG_Oficial::buscar() );
						},
						'permission_callback' => function () {
							return RCG_REST::can_manage() && RCG_Equipe::pode( 'agenda' );
						},
					)
				);
			}
		);
	}

	public static function fontes() {
		return array(
			array( 'Receita Federal', 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/todas-as-noticias', 'govbr' ),
			array( 'Ministério da Fazenda', 'https://www.gov.br/fazenda/pt-br/assuntos/noticias', 'govbr' ),
			array( 'Comitê Gestor do IBS', 'https://www.cgibs.gov.br/atos-conjuntos', 'cgibs' ),
			array( 'Senado', 'https://www12.senado.leg.br/noticias/feed/todasnoticias/RSS', 'rss' ),
		);
	}

	/** Lista guardada (sem consultar os sites). */
	public static function lista() {
		$o = get_option( self::OPT );
		return is_array( $o ) && isset( $o['itens'] ) ? $o['itens'] : array();
	}

	/** Consulta os sites. Um site fora do ar não apaga o que já estava guardado dele. */
	public static function buscar() {
		$o = get_option( self::OPT );
		if ( is_array( $o ) && ! empty( $o['em'] ) && time() - (int) $o['em'] < 10 * MINUTE_IN_SECONDS ) {
			return self::lista();
		}
		$itens = array();
		foreach ( self::lista() as $i ) {
			$itens[ $i['url'] ] = $i;
		}
		update_option( self::OPT, array( 'em' => time(), 'itens' => array_values( $itens ) ), false );
		foreach ( self::fontes() as $f ) {
			$res = wp_remote_get( $f[1], array( 'timeout' => 15, 'user-agent' => 'Mozilla/5.0 (compatible; WordPress)' ) );
			if ( is_wp_error( $res ) || 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
				continue;
			}
			foreach ( self::ler( wp_remote_retrieve_body( $res ), $f[2] ) as $n ) {
				if ( self::fala_de_prazo( $n['titulo'] . ' ' . $n['resumo'] ) ) {
					$n['fonte']         = $f[0];
					$itens[ $n['url'] ] = $n;
				}
			}
		}
		$corte = gmdate( 'Y-m-d', time() - self::DIAS * DAY_IN_SECONDS );
		$itens = array_values( array_filter( $itens, function ( $i ) use ( $corte ) {
			return $i['data'] >= $corte;
		} ) );
		usort( $itens, function ( $a, $b ) {
			return strcmp( $b['data'], $a['data'] );
		} );
		$itens = array_slice( $itens, 0, 80 );
		update_option( self::OPT, array( 'em' => time(), 'itens' => $itens ), false );
		return $itens;
	}

	/** Só interessa o que mexe com prazo, e só de imposto ou obrigação. */
	public static function fala_de_prazo( $t ) {
		return preg_match( '/\badia|prorrog|poste?rga|\bprazo|ficam? para|nova data|antecipa|\bdatas?\b|cronograma|calend[áa]rio|obrigatoriedade|dispensa d|efeitos da decis[ãa]o/iu', $t )
			&& preg_match( '/tribut|impost|\bCBS\b|\bIBS\b|CNPJ|Simples|\bMEI\b|FGTS|DEFIS|DASN|IRPF|eSocial|DCTF|Carn[êe]|13º|sal[áa]rio|inconstitucionalidade/iu', $t );
	}

	private static function limpo( $h ) {
		return trim( preg_replace( '/\s+/u', ' ', html_entity_decode( wp_strip_all_tags( $h ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) ) );
	}

	private static function iso( $d ) {
		return preg_match( '#(\d{2})/(\d{2})/(\d{4})#', $d, $m ) ? $m[3] . '-' . $m[2] . '-' . $m[1] : '';
	}

	/** Lê a página e devolve titulo, resumo, url e data. Sem data ou sem endereço oficial, não entra. */
	public static function ler( $html, $tipo ) {
		$out = array();
		if ( 'rss' === $tipo ) {
			preg_match_all( '#<item\b.*?</item>#s', $html, $m );
			foreach ( $m[0] as $i ) {
				$g = function ( $tag ) use ( $i ) {
					return preg_match( '#<' . $tag . '>(.*?)</' . $tag . '>#s', $i, $x ) ? RCG_Oficial::texto_rss( $x[1] ) : '';
				};
				$out[] = array( 'titulo' => $g( 'title' ), 'resumo' => $g( 'description' ), 'url' => $g( 'link' ), 'data' => substr( $g( 'pubDate' ), 0, 10 ) );
			}
		} elseif ( 'cgibs' === $tipo ) {
			$blocos = preg_split( '#<h4[^>]*panel-title[^>]*>#', $html );
			array_shift( $blocos );
			foreach ( $blocos as $b ) {
				$p = explode( '</h4>', $b, 2 );
				if ( 2 !== count( $p ) || ! preg_match( '#href="([^"]+\.pdf)"#i', $p[1], $u ) || ! preg_match( '#Dispõe.*?</p>|(?:Altera|Estabelece|Regulamenta|Fixa|Disciplina|Prorroga).*?</p>#s', $p[1], $r ) ) {
					continue;
				}
				$d     = preg_match( '#Publicado.{0,80}?(\d{2}/\d{2}/\d{4})#s', $p[1], $x ) ? self::iso( $x[1] ) : '';
				$url   = 0 === strpos( $u[1], '/' ) ? 'https://www.cgibs.gov.br' . $u[1] : $u[1];
				$t     = preg_replace( '/^ATO CONJUNTO/u', 'Ato Conjunto', preg_replace( '/,.*$/u', '', self::limpo( $p[0] ) ) );
				$res   = self::limpo( $r[0] );
				$out[] = array( 'titulo' => $t . ': ' . $res, 'resumo' => '', 'url' => $url, 'data' => $d );
			}
		} else {
			// gov.br: cada notícia é um link para /noticias/AAAA/mes/..., com a data logo depois.
			preg_match_all( '#<a[^>]+href="(https://www\.gov\.br/[^"]*/noticias/\d{4}/[^"/?\#]+/[^"?\#/]+)"[^>]*>(.*?)</a>#s', $html, $m, PREG_SET_ORDER | PREG_OFFSET_CAPTURE );
			$n = count( $m );
			for ( $k = 0; $k < $n; $k++ ) {
				$t = self::limpo( $m[ $k ][2][0] );
				if ( '' === $t ) {
					continue;
				}
				$de  = $m[ $k ][0][1];
				$url = $m[ $k ][1][0];
				$ate = strlen( $html );
				for ( $j = $k + 1; $j < $n; $j++ ) {
					if ( $m[ $j ][1][0] !== $url ) {
						$ate = $m[ $j ][0][1];
						break;
					}
				}
				$trecho = substr( $html, $de, min( 4000, $ate - $de ) );
				$resumo = preg_match( '#<(?:p|span|div)[^>]*(?:descri)[^>]*>(.*?)</(?:p|span|div)>#s', $trecho, $x ) ? self::limpo( $x[1] ) : '';
				$out[]  = array( 'titulo' => $t, 'resumo' => $resumo, 'url' => $url, 'data' => self::iso( $trecho ) );
			}
		}
		return array_values( array_filter( $out, function ( $i ) {
			return $i['titulo'] && preg_match( '/^\d{4}-\d{2}-\d{2}$/', $i['data'] ) && preg_match( '#^https://([a-z0-9-]+\.)*(gov\.br|leg\.br)/#', $i['url'] );
		} ) );
	}

	public static function texto_rss( $x ) {
		return self::limpo( html_entity_decode( preg_replace( '#<!\[CDATA\[|\]\]>#', '', $x ), ENT_QUOTES | ENT_XML1, 'UTF-8' ) );
	}
}
