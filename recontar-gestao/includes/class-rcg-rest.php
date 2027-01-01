<?php
/**
 * API REST do aplicativo (namespace rcg/v1).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_REST {

	const NS = 'rcg/v1';

	public static function can_manage() {
		return current_user_can( RCG_CAP ) || current_user_can( 'manage_options' );
	}

	/** Cada dado do app pertence a uma parte que a gerente libera para a equipe. */
	const ENT_MOD = array( 'conteudos' => 'marketing', 'referencias' => 'marketing', 'ganchos' => 'marketing', 'pautas' => 'marketing', 'fontes' => 'marketing', 'arquivos' => 'marketing',
		'lancamentos' => 'financeiro', 'precos' => 'financeiro', 'compromissos' => 'compromissos', 'controles' => 'setores', 'paginas' => 'setores', 'datas' => 'agenda', 'crm' => 'crm' ); // datas fiscais aparecem na Agenda
	public static function pode_ent( $entity ) {
		$m = isset( self::ENT_MOD[ $entity ] ) ? self::ENT_MOD[ $entity ] : 'tudo';
		if ( 'arquivos' === $entity && RCG_Equipe::pode( 'financeiro' ) ) {
			return true; // comprovantes dos lançamentos
		}
		if ( 'paginas' === $entity && RCG_Equipe::pode( 'marketing' ) ) {
			return true; // blocos de notas criados na Biblioteca (setor "marketing")
		}
		if ( 'paginas' === $entity && RCG_Equipe::pode( 'crm' ) ) {
			return true; // CRM > Script (setor "crm")
		}
		return 'tudo' === $m ? RCG_Equipe::gerente() : RCG_Equipe::pode( $m );
	}
	/** Controle de atividades e páginas: só os setores liberados. */
	private static function setor_ok( $entity, $item ) {
		if ( ! in_array( $entity, array( 'controles', 'paginas' ), true ) || ! is_array( $item ) ) {
			return true;
		}
		$setor = (string) ( isset( $item['setor'] ) ? $item['setor'] : '' );
		if ( 'marketing' === $setor ) {
			return 'paginas' === $entity && RCG_Equipe::pode( 'marketing' );
		}
		if ( 'crm' === $setor ) {
			return 'paginas' === $entity && RCG_Equipe::pode( 'crm' );
		}
		return in_array( $setor, RCG_Equipe::setores(), true );
	}
	public static function perm_ent( WP_REST_Request $req ) {
		if ( ! self::can_manage() || ! self::pode_ent( $req['entity'] ) ) {
			return false;
		}
		if ( $req['id'] && ! self::setor_ok( $req['entity'], RCG_DB::get( $req['entity'], (int) $req['id'] ) ) ) {
			return false;
		}
		if ( 'GET' === $req->get_method() || 'DELETE' === $req->get_method() ) {
			return true;
		}
		// Gravando: o setor novo também precisa estar liberado (não dá para mandar uma linha para outro setor).
		$p = (array) $req->get_json_params();
		if ( false !== strpos( $req->get_route(), '/bulk' ) ) {
			foreach ( isset( $p['items'] ) && is_array( $p['items'] ) ? $p['items'] : array() as $item ) {
				if ( ! self::setor_ok( $req['entity'], $item ) ) {
					return false;
				}
			}
			return true;
		}
		$criando = ! preg_match( '#/\d+$#', $req->get_route() );
		return ( ! $criando && ! array_key_exists( 'setor', $p ) ) || self::setor_ok( $req['entity'], $p );
	}
	private static function so_liberados( $entity, $list ) {
		if ( ! self::pode_ent( $entity ) ) {
			return array();
		}
		return array_values( array_filter( (array) $list, function ( $x ) use ( $entity ) { return self::setor_ok( $entity, $x ); } ) );
	}
	public static function perm_agenda() {
		return self::can_manage() && RCG_Equipe::pode( 'agenda' );
	}
	public static function perm_gerente() {
		return RCG_Equipe::gerente();
	}

	public static function register_routes() {
		$entities = implode( '|', array_keys( RCG_DB::entities() ) );
		$perm     = array( __CLASS__, 'can_manage' );
		$perm_ent = array( __CLASS__, 'perm_ent' );
		$gerente  = array( __CLASS__, 'perm_gerente' );

		// Fontes importadas para o app (Configurações > Aparência > Tipo de letra).
		register_rest_route( self::NS, '/fontes', array( 'methods' => 'POST', 'callback' => array( __CLASS__, 'fonte_upload' ), 'permission_callback' => $gerente ) );
		register_rest_route( self::NS, '/fontes/(?P<id>[a-z0-9-]+)', array( 'methods' => 'DELETE', 'callback' => array( __CLASS__, 'fonte_delete' ), 'permission_callback' => $gerente ) );

		register_rest_route(
			self::NS,
			'/bootstrap',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'bootstrap' ),
				'permission_callback' => $perm,
			)
		);

		register_rest_route(
			self::NS,
			'/(?P<entity>' . $entities . ')',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_items' ),
					'permission_callback' => $perm_ent,
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'create_item' ),
					'permission_callback' => $perm_ent,
				),
			)
		);

		register_rest_route(
			self::NS,
			'/lancamentos/nome',
			array(
				'methods'             => 'POST',
				'callback'            => function ( WP_REST_Request $req ) {
					return RCG_Fin::renomear( 'lancamentos', (array) $req->get_json_params() );
				},
				'permission_callback' => function () {
					return self::pode_ent( 'lancamentos' );
				},
			)
		);

		register_rest_route(
			self::NS,
			'/(?P<entity>' . $entities . ')/bulk',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'bulk_create' ),
				'permission_callback' => $perm_ent,
			)
		);

		register_rest_route(
			self::NS,
			'/(?P<entity>' . $entities . ')/(?P<id>\d+)',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'get_item' ),
					'permission_callback' => $perm_ent,
				),
				array(
					'methods'             => 'POST, PUT, PATCH',
					'callback'            => array( __CLASS__, 'update_item' ),
					'permission_callback' => $perm_ent,
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'delete_item' ),
					'permission_callback' => $perm_ent,
				),
			)
		);

		register_rest_route(
			self::NS,
			'/dna',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => function () {
						return rest_ensure_response( self::get_dna() );
					},
					'permission_callback' => $perm,
				),
				array(
					'methods'             => 'POST, PUT',
					'callback'            => array( __CLASS__, 'save_dna' ),
					'permission_callback' => $gerente,
				),
			)
		);

		register_rest_route(
			self::NS,
			'/settings',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => function () {
						return rest_ensure_response( self::settings_visiveis( RCG_DB::get_settings() ) );
					},
					'permission_callback' => $perm,
				),
				array(
					'methods'             => 'POST, PUT',
					'callback'            => array( __CLASS__, 'save_settings' ),
					'permission_callback' => $perm,
				),
			)
		);

		register_rest_route(
			self::NS,
			'/backup',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'backup' ),
				'permission_callback' => $gerente,
			)
		);

		register_rest_route(
			self::NS,
			'/restore',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'restore' ),
				'permission_callback' => $gerente,
			)
		);
	}

	private static function get_dna() {
		$dna = get_option( 'rcg_dna', array() );
		return is_array( $dna ) ? $dna : array();
	}

	private static function sanitize_dna( $sections ) {
		$out = array();
		if ( ! is_array( $sections ) ) {
			return $out;
		}
		foreach ( $sections as $s ) {
			if ( ! is_array( $s ) ) {
				continue;
			}
			$out[] = array(
				'id'     => sanitize_key( isset( $s['id'] ) ? $s['id'] : wp_generate_password( 6, false ) ),
				'titulo' => sanitize_text_field( isset( $s['titulo'] ) ? $s['titulo'] : '' ),
				'texto'  => sanitize_textarea_field( isset( $s['texto'] ) ? $s['texto'] : '' ),
			);
		}
		return $out;
	}

	/**
	 * Agendado: post em "Pronto" com data e hora que já passaram vira "Postado"
	 * (com a data da postagem) e ganha o lembrete de resultados em 7 dias.
	 */
	public static function auto_postar() {
		$now = current_time( 'Y-m-d H:i' );
		$n   = 0;
		foreach ( RCG_DB::all( 'conteudos' ) as $c ) {
			if ( 'Pronto' !== $c['etapa'] || empty( $c['data_planejada'] ) || ! preg_match( '/^\d{2}:\d{2}$/', (string) $c['horario'] ) ) {
				continue;
			}
			if ( $c['data_planejada'] . ' ' . $c['horario'] > $now ) {
				continue;
			}
			$item = RCG_DB::update( 'conteudos', $c['id'], array( 'etapa' => 'Postado', 'postado_em' => $c['data_planejada'] ) );
			$item = RCG_Google::sync_content( $item );
			RCG_Google::sync_reminder( $item );
			$n++;
		}
		return $n;
	}

	public static function bootstrap() {
		self::auto_postar();
		$data = array();
		foreach ( array_keys( RCG_DB::entities() ) as $entity ) {
			$data[ $entity ] = self::so_liberados( $entity, RCG_DB::all( $entity ) );
		}
		$data['dna']      = self::get_dna();
		$data['settings'] = self::settings_visiveis( RCG_DB::get_settings() );
		$data['version']  = RCG_VERSION;
		$data['agora']    = current_time( 'Y-m-d H:i' ); // para conferir o fuso horário do WordPress
		$data['google']   = RCG_Google::status();
		$data['oficial']  = RCG_Equipe::pode( 'agenda' ) ? RCG_Oficial::lista() : array();
		$data['clientes'] = RCG_Clientes::lista();
		$response         = rest_ensure_response( $data );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	public static function list_items( WP_REST_Request $req ) {
		return rest_ensure_response( self::so_liberados( $req['entity'], RCG_DB::all( $req['entity'] ) ) );
	}

	public static function get_item( WP_REST_Request $req ) {
		$item = RCG_DB::get( $req['entity'], (int) $req['id'] );
		if ( ! $item ) {
			return new WP_Error( 'rcg_not_found', 'Item não encontrado.', array( 'status' => 404 ) );
		}
		return rest_ensure_response( $item );
	}

	public static function create_item( WP_REST_Request $req ) {
		$params = (array) $req->get_json_params();
		unset( $params['gcal_id'], $params['lembrete_gcal'] ); // controlados pelo servidor
		if ( 'conteudos' === $req['entity'] && isset( $params['etapa'] ) && 'Postado' === $params['etapa'] && empty( $params['postado_em'] ) ) {
			$agora                    = self::agora( $params );
			$params['postado_em']     = $agora[0];
			$params['data_planejada'] = $agora[0];
			$params['horario']        = $agora[1];
		}
		if ( 'conteudos' === $req['entity'] ) {
			$params = self::sem_data_antes_do_pronto( $params, isset( $params['etapa'] ) ? $params['etapa'] : 'Ideia' );
		}
		$item = RCG_DB::insert( $req['entity'], $params );
		if ( ! $item ) {
			return new WP_Error( 'rcg_db', 'Não foi possível salvar.', array( 'status' => 500 ) );
		}
		if ( 'conteudos' === $req['entity'] && $item['data_planejada'] ) {
			$item = RCG_Google::sync_content( $item );
		}
		if ( 'conteudos' === $req['entity'] && 'Postado' === $item['etapa'] ) {
			$item = RCG_Google::sync_reminder( $item );
		}
		if ( 'compromissos' === $req['entity'] && $item['prazo'] && 'Concluído' !== $item['status'] ) {
			$item = RCG_Google::sync_compromisso( $item );
		}
		return rest_ensure_response( $item );
	}

	/** Dia e hora do clique, como estão no aparelho (se vier), senão o relógio do WordPress. */
	private static function agora( $params ) {
		$a = isset( $params['agora_local'] ) ? (string) $params['agora_local'] : '';
		if ( preg_match( '/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/', $a, $m ) && abs( strtotime( $m[1] . ' ' . $m[2] ) - strtotime( current_time( 'Y-m-d H:i' ) ) ) < 2 * DAY_IN_SECONDS ) {
			return array( $m[1], $m[2] );
		}
		return array( current_time( 'Y-m-d' ), current_time( 'H:i' ) );
	}

	/** Etapas de Pronto em diante, na ordem escolhida nas Configurações (etapas novas depois de Pronto também têm data). */
	public static function etapas_com_data() {
		$s     = RCG_DB::get_settings();
		$ordem = isset( $s['custom']['etapa_ordem'] ) && is_array( $s['custom']['etapa_ordem'] ) ? $s['custom']['etapa_ordem'] : array();
		$i     = array_search( 'Pronto', $ordem, true );
		return false === $i ? array( 'Pronto', 'Postado' ) : array_values( array_unique( array_merge( array_slice( $ordem, $i ), array( 'Pronto', 'Postado' ) ) ) );
	}

	/** A data só existe de Pronto em diante. Antes disso (Ideia, Roteiro, Gravação, Edição) o post fica sem data. */
	public static function sem_data_antes_do_pronto( $params, $etapa ) {
		if ( ! in_array( $etapa, self::etapas_com_data(), true ) ) {
			$params['data_planejada'] = null;
			$params['horario']        = '';
			$params['postado_em']     = null;
		}
		return $params;
	}

	/** Só fala com o Google quando muda algo que aparece no evento. */
	private static function calendar_changed( $old, $new ) {
		foreach ( array( 'titulo', 'etapa', 'data_planejada', 'horario', 'plataformas', 'formatos' ) as $k ) {
			if ( wp_json_encode( $old[ $k ] ) !== wp_json_encode( $new[ $k ] ) ) {
				return true;
			}
		}
		return $new['data_planejada'] && ! $new['gcal_id'];
	}

	public static function bulk_create( WP_REST_Request $req ) {
		$params = (array) $req->get_json_params();
		$items  = isset( $params['items'] ) && is_array( $params['items'] ) ? array_slice( $params['items'], 0, 2000 ) : array();
		$out    = array();
		foreach ( $items as $data ) {
			if ( is_array( $data ) ) {
				if ( 'conteudos' === $req['entity'] ) {
					$data = self::sem_data_antes_do_pronto( $data, isset( $data['etapa'] ) ? $data['etapa'] : 'Ideia' );
				}
				$row = RCG_DB::insert( $req['entity'], $data );
				if ( $row ) {
					$out[] = $row;
				}
			}
		}
		return rest_ensure_response( $out );
	}

	public static function update_item( WP_REST_Request $req ) {
		$old = RCG_DB::get( $req['entity'], (int) $req['id'] );
		if ( ! $old ) {
			return new WP_Error( 'rcg_not_found', 'Item não encontrado.', array( 'status' => 404 ) );
		}
		$params = (array) $req->get_json_params();
		unset( $params['gcal_id'], $params['lembrete_gcal'] ); // controlados pelo servidor
		if ( 'conteudos' === $req['entity'] && isset( $params['etapa'] ) ) {
			if ( 'Postado' === $params['etapa'] && 'Postado' !== $old['etapa'] && empty( $params['postado_em'] ) && empty( $old['postado_em'] ) ) {
				// Clicou em Postado: vale o dia e a hora do clique (o evento sai do dia programado).
				$agora                    = self::agora( $params );
				$params['postado_em']     = $agora[0];
				$params['data_planejada'] = $agora[0];
				$params['horario']        = $agora[1];
			} elseif ( 'Postado' !== $params['etapa'] ) {
				$params['postado_em'] = null;
				if ( 'Postado' === $old['etapa'] ) {
					// Saiu de Postado: o evento da postagem e o lembrete saem da agenda.
					$params['data_planejada'] = null;
					$params['horario']        = '';
				}
			}
		}
		if ( 'conteudos' === $req['entity'] ) {
			$params = self::sem_data_antes_do_pronto( $params, isset( $params['etapa'] ) ? $params['etapa'] : $old['etapa'] );
		}
		$item = RCG_DB::update( $req['entity'], (int) $req['id'], $params );
		if ( 'conteudos' === $req['entity'] && self::calendar_changed( $old, $item ) ) {
			$item = RCG_Google::sync_content( $item );
		}
		if ( 'conteudos' === $req['entity'] && ( $old['etapa'] !== $item['etapa'] || $old['postado_em'] !== $item['postado_em'] || $old['titulo'] !== $item['titulo'] ) ) {
			$item = RCG_Google::sync_reminder( $item );
		}
		if ( 'compromissos' === $req['entity'] && self::compromisso_mudou( $old, $item ) ) {
			$item = RCG_Google::sync_compromisso( $item );
		}
		return rest_ensure_response( $item );
	}

	/** O evento do compromisso na agenda precisa mudar? */
	private static function compromisso_mudou( $old, $new ) {
		foreach ( array( 'prazo', 'servico', 'status', 'setores', 'classificacao', 'responsavel' ) as $k ) {
			if ( $old[ $k ] !== $new[ $k ] ) {
				return true;
			}
		}
		return $new['prazo'] && 'Concluído' !== $new['status'] && ! $new['gcal_id'];
	}

	public static function delete_item( WP_REST_Request $req ) {
		if ( 'compromissos' === $req['entity'] ) {
			RCG_Google::remove_compromisso( RCG_DB::get( 'compromissos', (int) $req['id'] ) );
		}
		if ( 'conteudos' === $req['entity'] ) {
			RCG_Google::remove_content( RCG_DB::get( 'conteudos', (int) $req['id'] ) );
		}
		if ( 'lancamentos' === $req['entity'] || 'arquivos' === $req['entity'] ) {
			RCG_Fin::delete_files( RCG_DB::get( $req['entity'], (int) $req['id'] ) );
		}
		return rest_ensure_response( array( 'deleted' => RCG_DB::delete( $req['entity'], (int) $req['id'] ) ) );
	}

	public static function save_dna( WP_REST_Request $req ) {
		$params = (array) $req->get_json_params();
		$dna    = self::sanitize_dna( isset( $params['sections'] ) ? $params['sections'] : array() );
		update_option( 'rcg_dna', $dna, false );
		return rest_ensure_response( $dna );
	}

	/** As configurações do financeiro (saldo, capital, meta) só vão para quem tem o Financeiro. */
	private static function settings_visiveis( $s ) {
		if ( ! RCG_Equipe::pode( 'financeiro' ) ) {
			unset( $s['fin'] );
			if ( isset( $s['custom']['opcoes'] ) && is_array( $s['custom']['opcoes'] ) ) {
				foreach ( array_keys( $s['custom']['opcoes'] ) as $k ) {
					if ( 0 === strpos( (string) $k, 'fi.' ) ) {
						unset( $s['custom']['opcoes'][ $k ] ); // nomes de clientes, fornecedores e sócios
					}
				}
			}
		}
		return $s;
	}

	/** Grupos do "custom" criados no uso do dia a dia (menus suspensos, colunas, ordem): só mudam pelo custom_patch. */
	const CUSTOM_USO = array( 'opcoes', 'tabelas', 'ctl_cols', 'ordem_conteudos' );

	/** A parte do app dona de uma lista ("cp.status", "x.conteudos.abc", "compromissos"). */
	private static function lista_ok( $id ) {
		$k = preg_replace( '/^x\./', '', (string) $id );
		$k = explode( '.', $k )[0];
		if ( RCG_Fin::$cliente ) {
			return in_array( $k, array( 'fi', 'lancamentos', 'aportes', 'investimentos', 'pc', 'precos', 'doc', 'documentos' ), true );
		}
		$m = array( 'cp' => 'compromissos', 'ct' => 'conteudos', 'ref' => 'referencias', 'fi' => 'lancamentos', 'aportes' => 'lancamentos', 'investimentos' => 'lancamentos', 'pc' => 'precos', 'modelos' => 'crm' );
		$k = isset( $m[ $k ] ) ? $m[ $k ] : $k; // troca o nome inteiro, nunca um pedaço
		return self::pode_ent( $k );
	}

	/** O que a pessoa logada pode mudar em custom_patch: só as listas e colunas das partes liberadas para ela. */
	private static function patch_permitido( $grupo, $chave ) {
		if ( RCG_Fin::$cliente ) {
			return in_array( $grupo, array( 'opcoes', 'tabelas' ), true ) && self::lista_ok( $chave );
		}
		if ( RCG_Equipe::gerente() ) {
			return true;
		}
		switch ( $grupo ) {
			case 'opcoes':
			case 'tabelas':
				return self::lista_ok( $chave );
			case 'ctl_cols':
				return in_array( (string) $chave, RCG_Equipe::setores(), true );
			case 'cores':
			case 'listas':
			case 'ordem_conteudos':
				return RCG_Equipe::pode( 'marketing' );
		}
		return false;
	}

	/** O que identifica um item de lista: a chave da coluna, o texto da opção ou o próprio valor. */
	private static function item_id( $x ) {
		if ( ! is_array( $x ) ) {
			return 'v:' . $x;
		}
		return isset( $x['k'] ) ? 'k:' . $x['k'] : ( isset( $x['t'] ) ? 't:' . $x['t'] : 'j:' . wp_json_encode( $x ) );
	}

	/**
	 * Junta a mudança de uma pessoa com o que está gravado.
	 * $novo: como ficou na tela dela; $base: como estava antes de ela mexer; $atual: o que está no banco agora.
	 * O que outra pessoa criou, tirou ou mudou nesse meio tempo é mantido.
	 */
	private static function mesclar( $atual, $novo, $base ) {
		if ( ! is_array( $atual ) || ! is_array( $novo ) || ! is_array( $base ) ) {
			return $novo;
		}
		$lista = function ( $a ) {
			return array_values( $a ) === $a;
		};
		$ordenada = $lista( $atual ) && $lista( $novo ) && $lista( $base );
		$indice   = function ( $a ) use ( $ordenada ) {
			$out = array();
			foreach ( $a as $k => $x ) {
				$out[ $ordenada ? self::item_id( $x ) : $k ] = $x;
			}
			return $out;
		};
		$a   = $indice( $atual );
		$n   = $indice( $novo );
		$b   = $indice( $base );
		$out = array();
		foreach ( $n as $id => $x ) {
			if ( array_key_exists( $id, $b ) && $b[ $id ] == $x ) { // phpcs:ignore -- a ordem das chaves não importa
				if ( array_key_exists( $id, $a ) ) {
					$out[ $id ] = $a[ $id ]; // não mexi: vale o que está gravado
				}
				continue; // não mexi e outra pessoa tirou: continua fora
			}
			$out[ $id ] = $x;
		}
		foreach ( $a as $id => $x ) {
			if ( ! array_key_exists( $id, $n ) && ! array_key_exists( $id, $b ) ) {
				$out[ $id ] = $x; // outra pessoa criou
			}
		}
		return $ordenada ? array_values( $out ) : $out;
	}

	/** Uma gravação de configurações por vez, sempre em cima do que está no banco (duas pessoas salvando juntas). */
	public static function save_settings( WP_REST_Request $req ) {
		global $wpdb;
		$trava = $wpdb->prefix . 'rcg_settings';
		if ( '0' === $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 10)', $trava ) ) ) { // phpcs:ignore
			return new WP_Error( 'rcg_ocupado', 'Outra pessoa está salvando agora. Tente de novo.', array( 'status' => 503 ) );
		}
		wp_cache_delete( 'alloptions', 'options' );
		wp_cache_delete( 'rcg_settings', 'options' );
		$res = self::gravar_settings( (array) $req->get_json_params() );
		$wpdb->query( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $trava ) ); // phpcs:ignore
		return rest_ensure_response( self::settings_visiveis( $res ) );
	}

	private static function gravar_settings( $p ) {
		$cur = RCG_DB::get_settings();
		if ( ! RCG_Equipe::gerente() ) {
			// A equipe só cria opções e colunas das partes dela; o resto é da gerente.
			$precif = isset( $p['fin']['precif'] ) && RCG_Equipe::pode( 'financeiro' ) ? $p['fin']['precif'] : null; // e os percentuais da Precificação
			$p      = array_intersect_key( $p, array_flip( array_merge( array( 'custom_patch', 'custom_base', 'listas_patch', 'listas_base' ), RCG_Equipe::pode( 'marketing' ) ? array( 'hashtags' ) : array() ) ) );
			if ( $precif ) {
				$p['fin'] = array( 'precif' => $precif );
			}
		}
		$cur = self::aplicar_settings( $p, $cur );
		update_option( 'rcg_settings', $cur );
		return $cur;
	}

	/** Mesma gravação, nas configurações da área de um cliente (saldo, categorias, nomes, colunas). */
	public static function settings_cliente( $p, $cur ) {
		RCG_Fin::$cliente = true;
		$cur = self::aplicar_settings( array_intersect_key( $p, array_flip( array( 'custom_patch', 'custom_base', 'fin' ) ) ), $cur );
		RCG_Fin::$cliente = false;
		return $cur;
	}

	private static function aplicar_settings( $p, $cur ) {

		if ( isset( $p['marca'] ) ) {
			$cur['marca'] = sanitize_text_field( $p['marca'] );
		}
		if ( isset( $p['cor'] ) && sanitize_hex_color( $p['cor'] ) ) {
			$cur['cor'] = sanitize_hex_color( $p['cor'] );
		}
		$clean = function ( $x, $max ) {
			return mb_substr( sanitize_text_field( (string) $x ), 0, $max );
		};
		$limpa_listas = function ( $l ) use ( $clean ) {
			$out = array();
			foreach ( array( 'plataformas', 'formatos', 'linhas', 'objetivos', 'perfis', 'tipos_gancho', 'gostei', 'formas' ) as $k ) {
				if ( isset( $l[ $k ] ) && is_array( $l[ $k ] ) ) {
					$vals = array();
					foreach ( array_slice( $l[ $k ], 0, 40 ) as $x ) {
						$x = $clean( $x, 60 );
						if ( '' !== $x && ! in_array( $x, $vals, true ) ) {
							$vals[] = $x;
						}
					}
					$out[ $k ] = $vals;
				}
			}
			return $out;
		};
		if ( isset( $p['claude_url'] ) ) {
			$u                 = esc_url_raw( trim( (string) $p['claude_url'] ), array( 'https' ) );
			$cur['claude_url'] = ( 0 === strpos( $u, 'https://claude.ai/' ) ) ? $u : '';
		}
		if ( isset( $p['calendly'] ) && is_array( $p['calendly'] ) ) {
			$cal   = $p['calendly'];
			$tipos = array();
			foreach ( array_slice( isset( $cal['tipos'] ) && is_array( $cal['tipos'] ) ? $cal['tipos'] : array(), 0, 20 ) as $t ) {
				if ( ! is_array( $t ) || empty( $t['url'] ) ) {
					continue;
				}
				$tipos[] = array(
					'nome'    => $clean( isset( $t['nome'] ) ? $t['nome'] : 'Reunião', 120 ),
					'duracao' => isset( $t['duracao'] ) ? max( 0, min( 600, (int) $t['duracao'] ) ) : 0,
					'url'     => esc_url_raw( $t['url'], array( 'https' ) ),
					'desc'    => $clean( isset( $t['desc'] ) ? $t['desc'] : '', 300 ),
				);
			}
			$cur['calendly'] = array(
				'url'   => isset( $cal['url'] ) ? esc_url_raw( $cal['url'], array( 'https' ) ) : '',
				'tipos' => $tipos,
			);
		}
		if ( isset( $p['cor2'] ) && sanitize_hex_color( $p['cor2'] ) ) {
			$cur['cor2'] = sanitize_hex_color( $p['cor2'] );
		}
		if ( isset( $p['listas'] ) && is_array( $p['listas'] ) ) {
			$cur['listas'] = $limpa_listas( $p['listas'] );
		}
		if ( isset( $p['listas_patch'] ) && is_array( $p['listas_patch'] ) && self::patch_permitido( 'listas', '' ) ) {
			$atual = isset( $cur['listas'] ) && is_array( $cur['listas'] ) ? $cur['listas'] : array();
			$base  = $limpa_listas( isset( $p['listas_base'] ) ? $p['listas_base'] : array() );
			foreach ( $limpa_listas( $p['listas_patch'] ) as $k => $v ) {
				$atual[ $k ] = self::mesclar( isset( $atual[ $k ] ) ? $atual[ $k ] : null, $v, isset( $base[ $k ] ) ? $base[ $k ] : null );
			}
			$cur['listas'] = $atual;
		}
		if ( isset( $p['hashtags'] ) && is_array( $p['hashtags'] ) ) {
			$tags = array();
			foreach ( array_slice( $p['hashtags'], 0, 60 ) as $h ) {
				$h = preg_replace( '/[^\p{L}\p{N}_#]/u', '', $clean( $h, 60 ) );
				if ( strlen( $h ) > 1 ) {
					$tags[] = $h;
				}
			}
			$cur['hashtags'] = array_values( array_unique( $tags ) );
		}
		if ( isset( $p['checklist'] ) && is_array( $p['checklist'] ) ) {
			$items = array();
			foreach ( array_slice( $p['checklist'], 0, 40 ) as $c ) {
				if ( ! is_array( $c ) || empty( $c['t'] ) ) {
					continue;
				}
				$id      = sanitize_key( isset( $c['id'] ) ? $c['id'] : '' );
				$items[] = array(
					'id'   => $id ? $id : 'c' . substr( md5( $c['t'] ), 0, 8 ),
					't'    => $clean( $c['t'], 200 ),
					'fase' => ( isset( $c['fase'] ) && 'Depois de postar' === $c['fase'] ) ? 'Depois de postar' : 'Antes de postar',
				);
			}
			$cur['checklist'] = $items;
		}
		if ( isset( $p['custom'] ) && is_array( $p['custom'] ) ) {
			// Página de Configurações: troca o bloco, menos o que a equipe cria no dia a dia (vale o que está gravado).
			$uso           = array_intersect_key( isset( $cur['custom'] ) && is_array( $cur['custom'] ) ? $cur['custom'] : array(), array_flip( self::CUSTOM_USO ) );
			$cur['custom'] = array_merge( array_diff_key( self::sanitize_tree( $p['custom'], 0 ), array_flip( self::CUSTOM_USO ) ), $uso );
		}
		if ( isset( $p['custom_patch'] ) && is_array( $p['custom_patch'] ) ) {
			// Só a lista, coluna ou cor alterada: { grupo: { chave: valor } } ou { ordem_conteudos: [...] }.
			$c    = isset( $cur['custom'] ) && is_array( $cur['custom'] ) ? $cur['custom'] : array();
			$base = self::sanitize_tree( isset( $p['custom_base'] ) && is_array( $p['custom_base'] ) ? $p['custom_base'] : array(), 0 );
			foreach ( self::sanitize_tree( $p['custom_patch'], 0 ) as $g => $v ) {
				if ( ! is_array( $v ) || ! in_array( $g, array_merge( self::CUSTOM_USO, array( 'cores' ) ), true ) ) {
					continue;
				}
				if ( 'ordem_conteudos' === $g ) {
					if ( self::patch_permitido( $g, '' ) ) {
						$c[ $g ] = $v;
					}
					continue;
				}
				$c[ $g ] = isset( $c[ $g ] ) && is_array( $c[ $g ] ) ? $c[ $g ] : array();
				foreach ( $v as $k => $x ) {
					if ( is_array( $x ) && self::patch_permitido( $g, $k ) ) {
						$c[ $g ][ $k ] = self::mesclar( isset( $c[ $g ][ $k ] ) ? $c[ $g ][ $k ] : null, $x, isset( $base[ $g ][ $k ] ) ? $base[ $g ][ $k ] : null );
					}
				}
			}
			$cur['custom'] = $c;
		}
		if ( isset( $p['ui'] ) && is_array( $p['ui'] ) ) {
			$cur['ui'] = self::sanitize_ui( $p['ui'] );
		}
		if ( isset( $p['fin'] ) && is_array( $p['fin'] ) ) {
			$cur['fin'] = RCG_Fin::sanitize_settings( $p['fin'], isset( $cur['fin'] ) ? $cur['fin'] : array() );
		}
		if ( isset( $p['meta_semanal'] ) ) {
			$cur['meta_semanal'] = max( 0, min( 50, (int) $p['meta_semanal'] ) );
		}
		if ( isset( $p['mix'] ) && is_array( $p['mix'] ) ) {
			$mix = array();
			foreach ( $p['mix'] as $k => $v ) {
				$mix[ sanitize_text_field( $k ) ] = max( 0, min( 100, (int) $v ) );
			}
			$cur['mix'] = $mix;
		}
		return self::espelhar_fin( $cur, $p );
	}

	/**
	 * Categorias, clientes, fornecedores e formas de pagamento existem no menu suspenso (com cor e ordem)
	 * e nas Configurações (só os nomes). Mudou em um lugar, o outro acompanha.
	 */
	private static function espelhar_fin( $cur, $p ) {
		$cores = array( 'receita' => 'green', 'fixa' => 'orange', 'variavel' => 'yellow', 'investimento' => 'blue', 'socio' => 'purple' );
		$mapa  = array( 'fi.cliente' => 'clientes', 'fi.fornecedor' => 'fornecedores', 'fi.forma' => 'formas' );
		foreach ( array_keys( $cores ) as $g ) {
			$mapa[ 'fi.cat.' . $g ] = $g;
		}
		$fin = isset( $cur['fin'] ) && is_array( $cur['fin'] ) ? $cur['fin'] : array();
		foreach ( $mapa as $lista => $k ) {
			if ( empty( $cur['custom']['opcoes'][ $lista ] ) || ! is_array( $cur['custom']['opcoes'][ $lista ] ) ) {
				continue;
			}
			$ops = $cur['custom']['opcoes'][ $lista ];
			$cat = isset( $cores[ $k ] );
			if ( isset( $p['custom_patch']['opcoes'][ $lista ] ) ) {
				if ( ! self::lista_ok( $lista ) ) {
					continue;
				}
				$nomes = array_values( array_filter( wp_list_pluck( $ops, 't' ) ) );
				if ( $cat ) {
					$fin['categorias']       = isset( $fin['categorias'] ) && is_array( $fin['categorias'] ) ? $fin['categorias'] : RCG_Fin::default_categorias();
					$fin['categorias'][ $k ] = $nomes;
				} elseif ( 'formas' === $k ) {
					$cur['listas']           = isset( $cur['listas'] ) && is_array( $cur['listas'] ) ? $cur['listas'] : array();
					$cur['listas']['formas'] = $nomes;
				} else {
					$fin[ $k ] = $nomes;
				}
				continue;
			}
			if ( $cat ) {
				$nomes = isset( $p['fin']['categorias'], $fin['categorias'][ $k ] ) ? $fin['categorias'][ $k ] : null;
			} elseif ( 'formas' === $k ) {
				$nomes = isset( $p['listas']['formas'], $cur['listas']['formas'] ) ? $cur['listas']['formas'] : null;
			} else {
				$nomes = isset( $p['fin'][ $k ], $fin[ $k ] ) ? $fin[ $k ] : null;
			}
			if ( ! is_array( $nomes ) ) {
				continue;
			}
			$tem = wp_list_pluck( $ops, 'c', 't' );
			$cur['custom']['opcoes'][ $lista ] = array_map( function ( $t ) use ( $tem, $cores, $k, $cat ) {
				return array( 't' => $t, 'c' => isset( $tem[ $t ] ) ? $tem[ $t ] : ( $cat ? $cores[ $k ] : 'gray' ) );
			}, $nomes );
		}
		$cur['fin'] = $fin;
		return $cur;
	}

	/** Personalização livre (nomes, cores, listas): só texto curto, com limites. */
	private static function sanitize_tree( $v, $depth ) {
		if ( is_array( $v ) ) {
			if ( $depth > 4 ) {
				return array();
			}
			$out = array();
			foreach ( array_slice( $v, 0, 600, true ) as $k => $x ) {
				$key         = is_int( $k ) ? $k : mb_substr( sanitize_text_field( (string) $k ), 0, 80 );
				$out[ $key ] = self::sanitize_tree( $x, $depth + 1 );
			}
			return $out;
		}
		if ( is_bool( $v ) || is_int( $v ) || is_float( $v ) ) {
			return $v;
		}
		return mb_substr( sanitize_text_field( (string) $v ), 0, 300 );
	}

	/** Personalização: aparência, abas, menu e blocos da tela inicial. */
	public static function fontes() {
		$f = get_option( 'rcg_fontes', array() );
		return is_array( $f ) ? array_values( $f ) : array();
	}
	public static function fonte_upload( WP_REST_Request $req ) {
		$files = $req->get_file_params();
		if ( empty( $files['file'] ) ) {
			return new WP_Error( 'rcg_fonte', 'Escolha um arquivo de fonte.', array( 'status' => 400 ) );
		}
		$ext   = strtolower( pathinfo( (string) $files['file']['name'], PATHINFO_EXTENSION ) );
		$mimes = array( 'ttf' => 'font/ttf', 'otf' => 'font/otf', 'woff' => 'font/woff', 'woff2' => 'font/woff2' );
		if ( ! isset( $mimes[ $ext ] ) ) {
			return new WP_Error( 'rcg_fonte', 'Use um arquivo .ttf, .otf, .woff ou .woff2.', array( 'status' => 400 ) );
		}
		if ( (int) $files['file']['size'] > 5 * MB_IN_BYTES ) {
			return new WP_Error( 'rcg_fonte', 'A fonte pode ter no máximo 5 MB.', array( 'status' => 400 ) );
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		$up = wp_handle_upload( $files['file'], array( 'test_form' => false, 'test_type' => false, 'mimes' => array( $ext => $mimes[ $ext ] ) ) );
		if ( ! empty( $up['error'] ) ) {
			return new WP_Error( 'rcg_fonte', $up['error'], array( 'status' => 400 ) );
		}
		$nome  = trim( preg_replace( '/[-_]+/', ' ', sanitize_text_field( (string) ( $req->get_param( 'nome' ) ? $req->get_param( 'nome' ) : pathinfo( $files['file']['name'], PATHINFO_FILENAME ) ) ) ) );
		$list  = self::fontes();
		$list[] = array( 'id' => strtolower( wp_generate_password( 8, false, false ) ), 'nome' => mb_substr( $nome ? $nome : 'Fonte', 0, 60 ), 'url' => esc_url_raw( $up['url'] ), 'arquivo' => $up['file'] );
		update_option( 'rcg_fontes', $list, false );
		return rest_ensure_response( array_map( array( __CLASS__, 'fonte_publica' ), $list ) );
	}
	public static function fonte_publica( $f ) {
		return array( 'id' => $f['id'], 'nome' => $f['nome'], 'url' => $f['url'] );
	}
	public static function fonte_delete( WP_REST_Request $req ) {
		$out = array();
		foreach ( self::fontes() as $f ) {
			if ( $f['id'] === $req['id'] ) {
				if ( ! empty( $f['arquivo'] ) && 0 === strpos( realpath( $f['arquivo'] ), realpath( wp_upload_dir()['basedir'] ) ) ) {
					wp_delete_file( $f['arquivo'] );
				}
				continue;
			}
			$out[] = $f;
		}
		update_option( 'rcg_fontes', $out, false );
		return rest_ensure_response( array_map( array( __CLASS__, 'fonte_publica' ), $out ) );
	}

	private static function sanitize_ui( $u ) {
		$pick  = function ( $v, $ok, $def ) {
			return in_array( $v, $ok, true ) ? $v : $def;
		};
		$pages = array( 'inicio', 'agenda', 'marketing', 'conteudos', 'biblioteca', 'financeiro', 'lancamentos', 'aportes', 'investimentos', 'comercial', 'crm', 'agendamentos', 'script', 'tarefas', 'processos', 'config' );
		$keys  = function ( $list, $ok, $max ) {
			$out = array();
			foreach ( is_array( $list ) ? array_slice( $list, 0, $max ) : array() as $x ) {
				$x = sanitize_key( (string) $x );
				if ( in_array( $x, $ok, true ) && ! in_array( $x, $out, true ) ) {
					$out[] = $x;
				}
			}
			return $out;
		};
		$blocos = array( 'atalhos', 'financeiro', 'hoje', 'tarefas', 'contas', 'prazos', 'marketing', 'posts', 'grafico', 'reunioes', 'leads' );
		$mods   = array( 'marketing', 'financeiro', 'comercial', 'escritorio' );
		$tabs   = array();
		foreach ( isset( $u['tabs'] ) && is_array( $u['tabs'] ) ? array_slice( $u['tabs'], 0, 4 ) : array() as $t ) {
			$t      = sanitize_key( (string) $t );
			$tabs[] = in_array( $t, $pages, true ) ? $t : 'inicio';
		}
		return array(
			'fonte'      => (string) max( 8, min( 20, (int) strtr( isset( $u['fonte'] ) ? (string) $u['fonte'] : '14', array( 'gg' => '16', 'p' => '13', 'm' => '14', 'g' => '15' ) ) ) ),
			'letra'      => ( isset( $u['letra'] ) && preg_match( '/^(f:[a-z0-9]{1,20}|sistema|poppins|playfair|literata|cormorant|montserrat|bebas)$/', (string) $u['letra'] ) ) ? (string) $u['letra'] : 'sistema',
			'densidade'  => $pick( isset( $u['densidade'] ) ? $u['densidade'] : '', array( 'normal', 'compacto', 'amplo' ), 'normal' ),
			'cantos'     => $pick( isset( $u['cantos'] ) ? $u['cantos'] : '', array( 'redondo', 'medio', 'reto' ), 'redondo' ),
			'fundo'      => ( isset( $u['fundo'] ) && preg_match( '/^#[0-9a-fA-F]{6}$/', (string) $u['fundo'] ) ) ? strtoupper( $u['fundo'] ) : '#FBF6F8',
			'menu'       => $pick( isset( $u['menu'] ) ? $u['menu'] : '', array( 'claro', 'marca' ), 'claro' ),
			'home'       => $pick( isset( $u['home'] ) ? $u['home'] : '', $pages, 'inicio' ),
			'plus'       => $pick( isset( $u['plus'] ) ? $u['plus'] : '', array( 'conteudo', 'lancamento', 'escolher', 'nenhum' ), 'escolher' ),
			'tabs'       => $tabs,
			'modulos'    => $keys( isset( $u['modulos'] ) ? $u['modulos'] : array(), $mods, 10 ),
			'ocultos'    => $keys( isset( $u['ocultos'] ) ? $u['ocultos'] : array(), $mods, 10 ),
			'blocos'     => $keys( isset( $u['blocos'] ) ? $u['blocos'] : array(), $blocos, 20 ),
			'blocos_off' => $keys( isset( $u['blocos_off'] ) ? $u['blocos_off'] : array(), $blocos, 20 ),
		);
	}

	public static function backup() {
		$data = array(
			'app'      => 'recontar-gestao',
			'version'  => RCG_VERSION,
			'exported' => current_time( 'c' ),
		);
		foreach ( array_keys( RCG_DB::entities() ) as $entity ) {
			$data[ $entity ] = RCG_DB::all( $entity );
		}
		$data['dna']      = self::get_dna();
		$data['settings'] = RCG_DB::get_settings();
		return rest_ensure_response( $data );
	}

	/**
	 * Restaura um backup: substitui todo o conteúdo das tabelas presentes no arquivo.
	 */
	public static function restore( WP_REST_Request $req ) {
		$p = (array) $req->get_json_params();
		if ( empty( $p['app'] ) || 'recontar-gestao' !== $p['app'] ) {
			return new WP_Error( 'rcg_backup', 'Arquivo de backup inválido.', array( 'status' => 400 ) );
		}
		$counts = array();
		foreach ( array_keys( RCG_DB::entities() ) as $entity ) {
			if ( ! isset( $p[ $entity ] ) || ! is_array( $p[ $entity ] ) ) {
				continue;
			}
			RCG_DB::truncate( $entity );
			foreach ( $p[ $entity ] as $row ) {
				if ( is_array( $row ) ) {
					RCG_DB::insert( $entity, $row, true );
				}
			}
			$counts[ $entity ] = count( $p[ $entity ] );
		}
		if ( isset( $p['dna'] ) ) {
			update_option( 'rcg_dna', self::sanitize_dna( $p['dna'] ), false );
		}
		return rest_ensure_response( array( 'restored' => $counts ) );
	}
}
