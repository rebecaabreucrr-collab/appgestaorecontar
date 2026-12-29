<?php
/**
 * Área dos clientes: cada cliente tem o próprio acesso e os próprios dados.
 *
 * Regra principal: o Financeiro de um cliente só é gravado pelo próprio cliente. A gerente e a
 * equipe só leem, e não existe exceção para administradora em mexe_fin(). Nos documentos os dois
 * lados colocam e baixam, e cada lado só altera ou apaga o que ele mesmo colocou.
 */
defined( 'ABSPATH' ) || exit;

class RCG_Clientes {
	const ROLE      = 'rcg_cliente';
	const META      = 'rcg_cliente_id';
	const META_GSUB = 'rcg_gsub';
	const OPT_TERMO = 'rcg_cli_termo';

	public static function init() {
		add_action( 'init', array( __CLASS__, 'role' ) );
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	public static function role() {
		if ( ! get_role( self::ROLE ) ) {
			add_role( self::ROLE, 'Cliente Recontar', array( 'read' => true ) ); // sem RCG_CAP: nunca entra no Gestão
		}
	}

	/* ------------------------------------------------------------------ */
	/* Quem é quem                                                          */
	/* ------------------------------------------------------------------ */

	public static function get( $id ) {
		return RCG_DB::get( 'clientes', (int) $id );
	}

	/** O cliente da pessoa logada (ou de $user_id); null se não for cliente ou se o acesso estiver bloqueado. */
	public static function meu( $user_id = 0 ) {
		$u = $user_id ? get_userdata( $user_id ) : wp_get_current_user();
		if ( ! $u || ! $u->ID || ! in_array( self::ROLE, (array) $u->roles, true ) ) {
			return null;
		}
		$c = self::get( (int) get_user_meta( $u->ID, self::META, true ) );
		return $c && $c['ativo'] && $c['user_id'] === $u->ID ? $c : null;
	}

	public static function termo_ok( $c ) {
		return 0 === strpos( (string) $c['aceite'], md5( self::termo() ) );
	}

	/** O próprio cliente, com o termo aceito. */
	private static function sou( $cid ) {
		$c = self::meu();
		return $c && $c['id'] === (int) $cid && self::termo_ok( $c );
	}

	/** Gerente, ou pessoa da equipe com essa parte e esse cliente liberados. */
	private static function escritorio( $cid, $parte ) {
		if ( ! self::get( $cid ) ) {
			return false;
		}
		if ( RCG_Equipe::gerente() ) {
			return true;
		}
		if ( ! RCG_REST::can_manage() || ! RCG_Equipe::pode( 'cli:' . $parte ) ) {
			return false;
		}
		$l = RCG_Equipe::clientes( get_current_user_id() );
		return 'todos' === $l || in_array( (int) $cid, $l, true );
	}

	public static function ve_fin( $cid ) {
		return self::sou( $cid ) || self::escritorio( $cid, 'financeiro' );
	}
	/** Só o cliente. Nem a gerente. */
	public static function mexe_fin( $cid ) {
		return self::sou( $cid );
	}
	public static function ve_doc( $cid ) {
		return self::sou( $cid ) || self::escritorio( $cid, 'documentos' );
	}
	public static function ve( $cid ) {
		return self::ve_fin( $cid ) || self::ve_doc( $cid );
	}

	/* ------------------------------------------------------------------ */
	/* Rotas                                                                */
	/* ------------------------------------------------------------------ */

	public static function routes() {
		$ns      = RCG_REST::NS;
		$gerente = array( 'RCG_Equipe', 'gerente' );
		$rota    = function ( $path, $metodo, $fn, $perm ) use ( $ns ) {
			register_rest_route( $ns, $path, array( 'methods' => $metodo, 'callback' => array( __CLASS__, $fn ), 'permission_callback' => $perm ) );
		};
		$por = function ( $regra ) {
			return function ( WP_REST_Request $req ) use ( $regra ) {
				return call_user_func( array( __CLASS__, $regra ), (int) $req['cid'] );
			};
		};
		$rota( '/clientes', 'POST', 'criar', $gerente );
		$rota( '/clientes/(?P<id>\d+)', 'POST, PUT', 'atualizar', $gerente );
		$rota( '/clientes/(?P<id>\d+)', 'DELETE', 'excluir', $gerente );
		$rota( '/clientes/(?P<id>\d+)/convite', 'POST', 'novo_convite', $gerente );
		$rota( '/clientes-config', 'GET', 'config_ver', $gerente );
		$rota( '/clientes-config', 'POST', 'config_salvar', $gerente );

		$c = '/c/(?P<cid>\d+)';
		$rota( $c . '/bootstrap', 'GET', 'bootstrap', $por( 've' ) );
		$rota( $c . '/settings', 'POST, PUT', 'salvar_settings', $por( 'mexe_fin' ) );
		$rota( $c . '/lancamentos', 'POST', 'lanc_criar', $por( 'mexe_fin' ) );
		$rota( $c . '/lancamentos/bulk', 'POST', 'lanc_varios', $por( 'mexe_fin' ) );
		$rota( $c . '/lancamentos/nome', 'POST', 'lanc_nome', $por( 'mexe_fin' ) );
		$rota( $c . '/lancamentos/(?P<id>\d+)', 'POST, PUT, PATCH', 'lanc_mudar', $por( 'mexe_fin' ) );
		$rota( $c . '/lancamentos/(?P<id>\d+)', 'DELETE', 'lanc_apagar', $por( 'mexe_fin' ) );
		$rota( $c . '/precos', 'POST', 'preco_criar', $por( 'mexe_fin' ) );
		$rota( $c . '/precos/(?P<id>\d+)', 'POST, PUT, PATCH', 'preco_mudar', $por( 'mexe_fin' ) );
		$rota( $c . '/precos/(?P<id>\d+)', 'DELETE', 'preco_apagar', $por( 'mexe_fin' ) );
		$rota( $c . '/anexo', 'POST', 'anexo_enviar', $por( 'mexe_fin' ) );
		$rota( $c . '/anexo/(?P<file>[a-zA-Z0-9._-]+)', 'GET', 'anexo_ver', $por( 've_fin' ) );
		$rota( $c . '/anexo/(?P<file>[a-zA-Z0-9._-]+)', 'DELETE', 'anexo_apagar', $por( 'mexe_fin' ) );
		$rota( $c . '/documentos', 'POST', 'doc_enviar', $por( 've_doc' ) );
		$rota( $c . '/documentos/(?P<id>\d+)', 'POST, PUT, PATCH', 'doc_mudar', $por( 've_doc' ) );
		$rota( $c . '/documentos/(?P<id>\d+)', 'DELETE', 'doc_apagar', $por( 've_doc' ) );
		$rota( $c . '/documentos/(?P<id>\d+)/arquivo', 'GET', 'doc_baixar', $por( 've_doc' ) );
	}

	private static function erro( $msg, $status = 400 ) {
		return new WP_Error( 'rcg_cliente', $msg, array( 'status' => $status ) );
	}

	/* ------------------------------------------------------------------ */
	/* Cadastro (gerente)                                                   */
	/* ------------------------------------------------------------------ */

	/** Lista para o Gestão: só os clientes que a pessoa logada pode abrir. */
	public static function lista() {
		$out = array();
		if ( ! RCG_Equipe::gerente() && ! RCG_Equipe::pode( 'cli:financeiro' ) && ! RCG_Equipe::pode( 'cli:documentos' ) ) {
			return $out;
		}
		global $wpdb;
		$d     = RCG_DB::table( 'cli_documentos' );
		$novos = $wpdb->get_results( "SELECT cliente_id, COUNT(*) n FROM {$d} WHERE origem = 'cliente' AND visto = 0 GROUP BY cliente_id", OBJECT_K ); // phpcs:ignore
		foreach ( RCG_DB::all( 'clientes' ) as $c ) {
			$doc = self::escritorio( $c['id'], 'documentos' );
			if ( ! $doc && ! self::escritorio( $c['id'], 'financeiro' ) ) {
				continue;
			}
			$x = array(
				'id'     => $c['id'],
				'nome'   => $c['nome'],
				'pessoa' => $c['pessoa'],
				'status' => ! $c['ativo'] ? 'Bloqueado' : ( $c['acesso_em'] ? 'Ativo' : 'Convidado' ),
				'acesso' => $c['acesso_em'],
				'novos'  => $doc && isset( $novos[ $c['id'] ] ) ? (int) $novos[ $c['id'] ]->n : 0,
				'extras' => $c['extras'],
				'url'    => add_query_arg( 'ver', $c['id'], RCG_Cliente_App::url() ),
			);
			if ( RCG_Equipe::gerente() ) {
				$x['email'] = $c['email'];
			}
			$out[] = $x;
		}
		usort( $out, function ( $a, $b ) { return strcasecmp( remove_accents( $a['nome'] ), remove_accents( $b['nome'] ) ); } );
		return $out;
	}

	private static function um( $id ) {
		foreach ( self::lista() as $c ) {
			if ( $c['id'] === (int) $id ) {
				return $c;
			}
		}
		return null;
	}

	/** Link para o cliente criar a própria senha: vale 7 dias, serve uma vez. A gerente nunca sabe a senha. */
	private static function convite( $id ) {
		$chave = wp_generate_password( 40, false, false );
		RCG_DB::update( 'clientes', $id, array( 'convite' => hash( 'sha256', $chave ) . '|' . ( time() + 7 * DAY_IN_SECONDS ) ) );
		return add_query_arg( 'convite', $id . '.' . $chave, RCG_Cliente_App::url() );
	}

	/** Confere o link do convite; devolve o cliente ou null. */
	public static function convite_ok( $txt ) {
		if ( ! preg_match( '/^(\d+)\.([A-Za-z0-9]{40})$/', (string) $txt, $m ) ) {
			return null;
		}
		$c = self::get( (int) $m[1] );
		$p = $c ? explode( '|', $c['convite'] ) : array();
		return $c && $c['ativo'] && 2 === count( $p ) && time() < (int) $p[1] && hash_equals( $p[0], hash( 'sha256', $m[2] ) ) ? $c : null;
	}

	public static function criar( WP_REST_Request $req ) {
		$nome   = sanitize_text_field( (string) $req->get_param( 'nome' ) );
		$pessoa = sanitize_text_field( (string) $req->get_param( 'pessoa' ) );
		$email  = strtolower( sanitize_email( (string) $req->get_param( 'email' ) ) );
		if ( ! $nome ) {
			return self::erro( 'Informe o nome da empresa.' );
		}
		if ( ! is_email( $email ) ) {
			return self::erro( 'Informe o e-mail do cliente (o Gmail, se ele for entrar com o Google).' );
		}
		if ( email_exists( $email ) || username_exists( $email ) ) {
			return self::erro( 'Esse e-mail já é usado por outra pessoa no app.' );
		}
		$uid = wp_insert_user( array( 'user_login' => $email, 'user_pass' => wp_generate_password( 40 ), 'user_email' => $email, 'display_name' => $pessoa ? $pessoa : $nome, 'first_name' => $pessoa, 'nickname' => $pessoa ? $pessoa : $nome, 'user_nicename' => 'cliente-' . strtolower( wp_generate_password( 10, false ) ), 'role' => self::ROLE, 'show_admin_bar_front' => 'false' ) );
		if ( is_wp_error( $uid ) ) {
			return self::erro( $uid->get_error_message() );
		}
		$c = RCG_DB::insert( 'clientes', array( 'nome' => $nome, 'pessoa' => $pessoa, 'email' => $email, 'user_id' => $uid, 'ativo' => 1 ) );
		if ( ! $c ) {
			require_once ABSPATH . 'wp-admin/includes/user.php';
			wp_delete_user( $uid );
			return self::erro( 'Não foi possível salvar.', 500 );
		}
		update_user_meta( $uid, self::META, $c['id'] );
		return rest_ensure_response( array( 'cliente' => self::um( $c['id'] ), 'convite' => self::convite( $c['id'] ) ) );
	}

	public static function atualizar( WP_REST_Request $req ) {
		$c = self::get( $req['id'] );
		if ( ! $c ) {
			return self::erro( 'Cliente não encontrado.', 404 );
		}
		$p    = (array) $req->get_json_params();
		$novo = array();
		foreach ( array( 'nome', 'pessoa' ) as $k ) {
			if ( isset( $p[ $k ] ) ) {
				$novo[ $k ] = sanitize_text_field( (string) $p[ $k ] );
			}
		}
		if ( isset( $novo['nome'] ) && '' === $novo['nome'] ) {
			return self::erro( 'Informe o nome da empresa.' );
		}
		if ( isset( $p['extras'] ) ) {
			$novo['extras'] = $p['extras'];
		}
		if ( isset( $p['email'] ) && strtolower( trim( $p['email'] ) ) !== $c['email'] ) {
			$email = strtolower( sanitize_email( (string) $p['email'] ) );
			if ( ! is_email( $email ) ) {
				return self::erro( 'E-mail inválido.' );
			}
			if ( email_exists( $email ) || username_exists( $email ) ) {
				return self::erro( 'Esse e-mail já é usado por outra pessoa no app.' );
			}
			add_filter( 'send_email_change_email', '__return_false' );
			$r = wp_update_user( array( 'ID' => $c['user_id'], 'user_email' => $email ) );
			if ( is_wp_error( $r ) ) {
				return self::erro( $r->get_error_message() );
			}
			// Trocou o e-mail: a conta Google antiga e quem estava conectado deixam de valer.
			delete_user_meta( $c['user_id'], self::META_GSUB );
			WP_Session_Tokens::get_instance( $c['user_id'] )->destroy_all();
			$novo['email'] = $email;
		}
		if ( isset( $p['ativo'] ) ) {
			$novo['ativo'] = $p['ativo'] ? 1 : 0;
			if ( ! $p['ativo'] ) {
				$novo['convite'] = '';
				WP_Session_Tokens::get_instance( $c['user_id'] )->destroy_all();
			}
		}
		RCG_DB::update( 'clientes', $c['id'], $novo );
		return rest_ensure_response( self::um( $c['id'] ) );
	}

	/** Só apaga cadastro vazio (feito por engano). Com dados dentro, a saída é bloquear. */
	public static function excluir( WP_REST_Request $req ) {
		$c = self::get( $req['id'] );
		if ( ! $c ) {
			return self::erro( 'Cliente não encontrado.', 404 );
		}
		if ( RCG_DB::do_cliente( 'cli_lancamentos', $c['id'] ) || RCG_DB::do_cliente( 'cli_precos', $c['id'] ) || RCG_DB::do_cliente( 'cli_documentos', $c['id'] ) ) {
			return self::erro( 'Este cliente já tem lançamentos, preços ou documentos, então não dá para excluir. Use Bloquear acesso.' );
		}
		require_once ABSPATH . 'wp-admin/includes/user.php';
		$u = get_userdata( $c['user_id'] );
		if ( $u && in_array( self::ROLE, (array) $u->roles, true ) ) {
			wp_delete_user( $u->ID );
		}
		return rest_ensure_response( array( 'deleted' => RCG_DB::delete( 'clientes', $c['id'] ) ) );
	}

	public static function novo_convite( WP_REST_Request $req ) {
		$c = self::get( $req['id'] );
		if ( ! $c || ! $c['ativo'] ) {
			return self::erro( 'Desbloqueie o acesso antes de gerar o link.' );
		}
		return rest_ensure_response( array( 'convite' => self::convite( $c['id'] ) ) );
	}

	/* ------------------------------------------------------------------ */
	/* Termo de uso e login com o Google (gerente)                          */
	/* ------------------------------------------------------------------ */

	public static function termo() {
		$t = get_option( self::OPT_TERMO );
		return is_string( $t ) && trim( $t ) ? $t : "Esta é a área do cliente da RECONTAR. Aqui você registra as receitas e despesas da sua empresa e troca documentos com a contabilidade.\n\n" .
			"O que guardamos: seu nome, e-mail, os lançamentos, os comprovantes e os documentos que você colocar aqui.\n\n" .
			"Para que usamos: para prestar o serviço de contabilidade contratado e para você acompanhar as finanças da sua empresa. Os dados não são vendidos nem usados para propaganda.\n\n" .
			"Quem vê: você, a contadora responsável e as pessoas da equipe que ela autorizar. A contabilidade só visualiza e exporta o seu financeiro; quem lança e altera é você. Nos documentos, os dois lados podem colocar e baixar arquivos.\n\n" .
			"Seus direitos: você pode pedir uma cópia, a correção ou a exclusão dos seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018). Alguns documentos precisam ser guardados pelo prazo que a lei exige.\n\n" .
			'Seu acesso é pessoal: não passe sua senha para outras pessoas e avise a contabilidade se achar que alguém entrou no seu lugar.';
	}

	public static function config_ver() {
		return rest_ensure_response( array(
			'termo'      => self::termo(),
			'endereco'   => RCG_Cliente_App::url(),
			'google'     => RCG_Cliente_App::google_ligado(),
			'google_id'  => RCG_Google_OAuth::client()['id'],
			'tem_chave'  => (bool) RCG_Google_OAuth::has_client(),
			'google_uri' => RCG_Cliente_App::url( 'cliente-google' ),
		) );
	}

	public static function config_salvar( WP_REST_Request $req ) {
		$p = (array) $req->get_json_params();
		if ( isset( $p['termo'] ) ) {
			$t = trim( sanitize_textarea_field( (string) $p['termo'] ) );
			if ( $t !== trim( self::termo() ) ) {
				update_option( self::OPT_TERMO, $t, false );
			}
		}
		if ( ! empty( $p['google_id'] ) ) {
			RCG_Google_OAuth::save_client( $p['google_id'], isset( $p['google_chave'] ) ? $p['google_chave'] : '' );
		}
		if ( isset( $p['google'] ) ) {
			if ( $p['google'] && ! RCG_Google_OAuth::has_client() ) {
				return self::erro( 'Preencha o ID do cliente e a chave secreta do Google antes de ligar.' );
			}
			update_option( RCG_Cliente_App::OPT_GOOGLE, $p['google'] ? 1 : 0, false );
		}
		return self::config_ver();
	}

	/* ------------------------------------------------------------------ */
	/* Dados de um cliente                                                  */
	/* ------------------------------------------------------------------ */

	private static function config( $c ) {
		$cfg = json_decode( (string) $c['config'], true );
		$cfg = is_array( $cfg ) ? $cfg : array();
		RCG_Fin::$cliente = true;
		$cfg['fin'] = wp_parse_args( isset( $cfg['fin'] ) && is_array( $cfg['fin'] ) ? $cfg['fin'] : array(), RCG_Fin::default_settings() );
		RCG_Fin::$cliente = false;
		return $cfg;
	}

	/** Aparência vem do Gestão; o resto é do cliente. $fin: se quem pede pode ver o Financeiro. */
	private static function settings( $c, $fin ) {
		$s   = RCG_DB::get_settings();
		$cfg = self::config( $c );
		$out = array( 'marca' => $s['marca'], 'cor' => $s['cor'], 'cor2' => $s['cor2'], 'ui' => array_intersect_key( isset( $s['ui'] ) && is_array( $s['ui'] ) ? $s['ui'] : array(), array_flip( array( 'letra', 'fonte', 'fundo' ) ) ), 'custom' => isset( $cfg['custom'] ) ? $cfg['custom'] : array() );
		if ( isset( $cfg['listas'] ) ) {
			$out['listas'] = $cfg['listas'];
		}
		if ( $fin ) {
			$out['fin'] = $cfg['fin'];
		} elseif ( isset( $out['custom']['opcoes'] ) ) {
			foreach ( array_keys( $out['custom']['opcoes'] ) as $k ) {
				if ( ! preg_match( '/^(doc\.|x\.documentos\.)/', (string) $k ) ) {
					unset( $out['custom']['opcoes'][ $k ] );
				}
			}
		}
		return $out;
	}

	public static function bootstrap( WP_REST_Request $req ) {
		$cid = (int) $req['cid'];
		$c   = self::get( $cid );
		$fin = self::ve_fin( $cid );
		$res = rest_ensure_response( array(
			'lancamentos' => $fin ? RCG_DB::do_cliente( 'cli_lancamentos', $cid ) : array(),
			'precos'      => $fin ? RCG_DB::do_cliente( 'cli_precos', $cid ) : array(),
			'documentos'  => self::ve_doc( $cid ) ? RCG_DB::do_cliente( 'cli_documentos', $cid ) : array(),
			'settings'    => self::settings( $c, $fin ),
			'version'     => RCG_VERSION,
		) );
		$res->header( 'Cache-Control', 'no-store' );
		return $res;
	}

	public static function salvar_settings( WP_REST_Request $req ) {
		global $wpdb;
		$cid   = (int) $req['cid'];
		$trava = $wpdb->prefix . 'rcg_cli_' . $cid;
		if ( '0' === $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 10)', $trava ) ) ) { // phpcs:ignore
			return self::erro( 'Outro aparelho está salvando agora. Tente de novo.', 503 );
		}
		$cfg  = RCG_REST::settings_cliente( (array) $req->get_json_params(), self::config( self::get( $cid ) ) );
		$json = wp_json_encode( $cfg, JSON_UNESCAPED_UNICODE );
		$cabe = mb_strlen( $json ) < 190000;
		if ( $cabe ) {
			RCG_DB::update( 'clientes', $cid, array( 'config' => $json ) );
		}
		$wpdb->query( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $trava ) ); // phpcs:ignore
		return $cabe ? rest_ensure_response( self::settings( self::get( $cid ), true ) ) : self::erro( 'As listas ficaram grandes demais.' );
	}

	/** Item da tabela, só se for desse cliente. */
	private static function item( $entity, WP_REST_Request $req ) {
		$x = RCG_DB::get( $entity, (int) $req['id'] );
		return $x && $x['cliente_id'] === (int) $req['cid'] ? $x : null;
	}

	private static function pasta( $cid, $parte ) {
		return 'cli-' . (int) $cid . '/' . $parte;
	}

	public static function lanc_criar( WP_REST_Request $req ) {
		$p = (array) $req->get_json_params();
		$p['cliente_id'] = (int) $req['cid'];
		$x = RCG_DB::insert( 'cli_lancamentos', $p );
		return $x ? rest_ensure_response( $x ) : self::erro( 'Não foi possível salvar.', 500 );
	}

	public static function lanc_varios( WP_REST_Request $req ) {
		$p   = (array) $req->get_json_params();
		$out = array();
		foreach ( array_slice( isset( $p['items'] ) && is_array( $p['items'] ) ? $p['items'] : array(), 0, 2000 ) as $x ) {
			if ( is_array( $x ) ) {
				$x['cliente_id'] = (int) $req['cid'];
				$out[] = RCG_DB::insert( 'cli_lancamentos', $x );
			}
		}
		return rest_ensure_response( array_values( array_filter( $out ) ) );
	}

	public static function lanc_nome( WP_REST_Request $req ) {
		return RCG_Fin::renomear( 'cli_lancamentos', (array) $req->get_json_params(), (int) $req['cid'] );
	}

	public static function lanc_mudar( WP_REST_Request $req ) {
		if ( ! self::item( 'cli_lancamentos', $req ) ) {
			return self::erro( 'Lançamento não encontrado.', 404 );
		}
		$p = (array) $req->get_json_params();
		unset( $p['cliente_id'] );
		return rest_ensure_response( RCG_DB::update( 'cli_lancamentos', (int) $req['id'], $p ) );
	}

	public static function lanc_apagar( WP_REST_Request $req ) {
		$x = self::item( 'cli_lancamentos', $req );
		if ( ! $x ) {
			return self::erro( 'Lançamento não encontrado.', 404 );
		}
		RCG_Fin::delete_files( $x, self::pasta( $req['cid'], 'fin' ) );
		return rest_ensure_response( array( 'deleted' => RCG_DB::delete( 'cli_lancamentos', $x['id'] ) ) );
	}

	public static function preco_criar( WP_REST_Request $req ) {
		$p               = (array) $req->get_json_params();
		$p['cliente_id'] = (int) $req['cid'];
		$x               = RCG_DB::insert( 'cli_precos', $p );
		return $x ? rest_ensure_response( $x ) : self::erro( 'Não foi possível salvar.', 500 );
	}

	public static function preco_mudar( WP_REST_Request $req ) {
		if ( ! self::item( 'cli_precos', $req ) ) {
			return self::erro( 'Item não encontrado.', 404 );
		}
		$p = (array) $req->get_json_params();
		unset( $p['cliente_id'] );
		return rest_ensure_response( RCG_DB::update( 'cli_precos', (int) $req['id'], $p ) );
	}

	public static function preco_apagar( WP_REST_Request $req ) {
		$x = self::item( 'cli_precos', $req );
		return $x ? rest_ensure_response( array( 'deleted' => RCG_DB::delete( 'cli_precos', $x['id'] ) ) ) : self::erro( 'Item não encontrado.', 404 );
	}

	public static function anexo_enviar( WP_REST_Request $req ) {
		$r = RCG_Fin::guardar( $req, self::pasta( $req['cid'], 'fin' ) );
		return is_wp_error( $r ) ? $r : rest_ensure_response( $r );
	}
	public static function anexo_ver( WP_REST_Request $req ) {
		return RCG_Fin::serve( $req, self::pasta( $req['cid'], 'fin' ) );
	}
	public static function anexo_apagar( WP_REST_Request $req ) {
		$p = RCG_Fin::path( $req['file'], self::pasta( $req['cid'], 'fin' ) );
		if ( $p ) {
			wp_delete_file( $p );
		}
		return rest_ensure_response( array( 'deleted' => (bool) $p ) );
	}

	/* ------------------------------------------------------------------ */
	/* Documentos                                                           */
	/* ------------------------------------------------------------------ */

	/** De que lado está quem está logado: 'cliente' ou 'recontar'. */
	private static function lado( $cid ) {
		return self::sou( $cid ) ? 'cliente' : 'recontar';
	}

	private static function doc_campos( $p, $quais ) {
		$out = array_intersect_key( (array) $p, array_flip( $quais ) );
		if ( isset( $out['competencia'] ) && ! preg_match( '/^\d{4}-(0[1-9]|1[0-2])$/', (string) $out['competencia'] ) ) {
			$out['competencia'] = '';
		}
		return $out;
	}

	/** Arquivo e dados chegam juntos: o servidor é quem liga um ao outro. */
	public static function doc_enviar( WP_REST_Request $req ) {
		$cid = (int) $req['cid'];
		$arq = RCG_Fin::guardar( $req, self::pasta( $cid, 'doc' ) );
		if ( is_wp_error( $arq ) ) {
			return $arq;
		}
		$u = wp_get_current_user();
		$d = self::doc_campos( $req->get_body_params(), array( 'nome', 'categoria', 'competencia', 'observacoes' ) );
		if ( empty( $d['nome'] ) ) {
			$d['nome'] = pathinfo( $arq['nome'], PATHINFO_FILENAME );
		}
		$x = RCG_DB::insert( 'cli_documentos', array_merge( $d, array( 'cliente_id' => $cid, 'origem' => self::lado( $cid ), 'autor' => $u->first_name ? $u->first_name : $u->display_name, 'arquivo' => $arq, 'visto' => 0 ) ) );
		return $x ? rest_ensure_response( $x ) : self::erro( 'Não foi possível salvar.', 500 );
	}

	public static function doc_mudar( WP_REST_Request $req ) {
		$x = self::item( 'cli_documentos', $req );
		if ( ! $x ) {
			return self::erro( 'Documento não encontrado.', 404 );
		}
		$lado = self::lado( $req['cid'] );
		$pode = $lado === $x['origem'] ? array( 'nome', 'categoria', 'competencia', 'observacoes' ) : array();
		if ( 'cliente' === $lado ) {
			$pode[] = 'extras'; // colunas que o próprio cliente criou
		}
		$d = self::doc_campos( $req->get_json_params(), $pode );
		if ( ! $d ) {
			return self::erro( 'Só quem colocou o documento pode mudar.', 403 );
		}
		if ( isset( $d['nome'] ) && '' === trim( (string) $d['nome'] ) ) {
			unset( $d['nome'] );
		}
		return rest_ensure_response( RCG_DB::update( 'cli_documentos', $x['id'], $d ) );
	}

	public static function doc_apagar( WP_REST_Request $req ) {
		$x = self::item( 'cli_documentos', $req );
		if ( ! $x ) {
			return self::erro( 'Documento não encontrado.', 404 );
		}
		if ( self::lado( $req['cid'] ) !== $x['origem'] ) {
			return self::erro( 'Só quem colocou o documento pode apagar.', 403 );
		}
		RCG_Fin::delete_files( array( 'anexos' => array( $x['arquivo'] ) ), self::pasta( $req['cid'], 'doc' ) );
		return rest_ensure_response( array( 'deleted' => RCG_DB::delete( 'cli_documentos', $x['id'] ) ) );
	}

	public static function doc_baixar( WP_REST_Request $req ) {
		$x = self::item( 'cli_documentos', $req );
		if ( ! $x || empty( $x['arquivo']['id'] ) ) {
			return self::erro( 'Documento não encontrado.', 404 );
		}
		if ( ! $x['visto'] && self::lado( $req['cid'] ) !== $x['origem'] ) {
			RCG_DB::update( 'cli_documentos', $x['id'], array( 'visto' => 1 ) );
		}
		$req['file'] = $x['arquivo']['id'];
		return RCG_Fin::serve( $req, self::pasta( $req['cid'], 'doc' ) );
	}
}
