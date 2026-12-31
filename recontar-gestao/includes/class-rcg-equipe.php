<?php
/**
 * Equipe: responsáveis com login e senha próprios. A gerente (administradora do site)
 * escolhe o que cada pessoa pode ver no app. Quem não é gerente só recebe e grava os dados
 * das partes liberadas (o app esconde o resto do menu).
 */
defined( 'ABSPATH' ) || exit;

class RCG_Equipe {
	const ROLE = 'rcg_equipe';
	const META = 'rcg_acesso';
	const META_CLI = 'rcg_clientes'; // 'todos' ou a lista de clientes que a pessoa pode abrir

	/** O que pode ser liberado. Setores um a um. */
	public static function modulos() {
		return array(
			'agenda'          => 'Agenda',
			'marketing'       => 'Marketing (visão geral, conteúdos e biblioteca)',
			'financeiro'      => 'Financeiro (painel e lançamentos)',
			'crm'             => 'CRM',
			'agendamentos'    => 'Reuniões',
			'setor:fiscal'    => 'Setor Fiscal e Tributário',
			'setor:dp'        => 'Setor Departamento Pessoal',
			'setor:contabil'  => 'Setor Contábil',
			'setor:societario' => 'Setor Societário',
			'compromissos'    => 'Setor Escritório (tarefas)',
			'cli:financeiro'  => 'Clientes: ver o financeiro (nunca edita)',
			'cli:documentos'  => 'Clientes: baixar e colocar documentos',
		);
	}

	public static function init() {
		add_action( 'init', array( __CLASS__, 'role' ) );
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	public static function role() {
		if ( ! get_role( self::ROLE ) ) {
			add_role( self::ROLE, 'Equipe Recontar', array( 'read' => true, RCG_CAP => true ) );
		}
	}

	public static function gerente() {
		return current_user_can( 'manage_options' );
	}

	/** Lista do que a pessoa logada pode ver ('tudo' para a gerente). */
	public static function acesso() {
		if ( self::gerente() ) {
			return 'tudo';
		}
		$a = get_user_meta( get_current_user_id(), self::META, true );
		return is_array( $a ) ? array_values( array_intersect( $a, array_keys( self::modulos() ) ) ) : array();
	}

	public static function pode( $mod ) {
		$a = self::acesso();
		if ( 'tudo' === $a ) {
			return true;
		}
		if ( 'setores' === $mod ) {
			return (bool) self::setores();
		}
		return in_array( $mod, $a, true );
	}

	/** Setores liberados (chaves: fiscal, dp...). */
	public static function setores() {
		$a = self::acesso();
		if ( 'tudo' === $a ) {
			return array( 'fiscal', 'dp', 'contabil', 'societario', 'escritorio' );
		}
		$out = array();
		foreach ( $a as $m ) {
			if ( 0 === strpos( $m, 'setor:' ) ) {
				$out[] = substr( $m, 6 );
			} elseif ( 'compromissos' === $m ) {
				$out[] = 'escritorio'; // as tarefas ficam no setor Escritório: uma liberação só
			}
		}
		return $out;
	}

	/** Nomes para o menu suspenso de responsável. */
	public static function nomes() {
		$out = array();
		foreach ( get_users( array( 'role__in' => array( 'administrator', self::ROLE ), 'fields' => array( 'ID', 'display_name' ) ) ) as $u ) {
			$fn    = get_user_meta( $u->ID, 'first_name', true );
			$out[] = $fn ? $fn : $u->display_name;
		}
		return array_values( array_unique( $out ) );
	}

	public static function routes() {
		$g = array( __CLASS__, 'gerente' );
		register_rest_route( RCG_REST::NS, '/equipe', array(
			array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'listar' ), 'permission_callback' => $g ),
			array( 'methods' => 'POST', 'callback' => array( __CLASS__, 'criar' ), 'permission_callback' => $g ),
		) );
		register_rest_route( RCG_REST::NS, '/equipe/(?P<id>\d+)', array(
			array( 'methods' => 'POST, PUT', 'callback' => array( __CLASS__, 'atualizar' ), 'permission_callback' => $g ),
			array( 'methods' => 'DELETE', 'callback' => array( __CLASS__, 'excluir' ), 'permission_callback' => $g ),
		) );
	}

	private static function pessoa( $u ) {
		$a = get_user_meta( $u->ID, self::META, true );
		return array( 'id' => $u->ID, 'nome' => $u->first_name ? $u->first_name : $u->display_name, 'usuario' => $u->user_login, 'email' => $u->user_email, 'acesso' => is_array( $a ) ? $a : array(), 'clientes' => self::clientes( $u->ID ) );
	}

	public static function listar() {
		$eu = array_merge( self::pessoa( wp_get_current_user() ), array( 'gerente' => true ) ); // quem está vendo a lista é sempre a gerente
		return rest_ensure_response( array_merge( array( $eu ), array_map( array( __CLASS__, 'pessoa' ), get_users( array( 'role' => self::ROLE ) ) ) ) );
	}

	/** Clientes que a pessoa pode abrir: 'todos' ou lista de números. */
	public static function clientes( $user_id ) {
		$c = get_user_meta( $user_id, self::META_CLI, true );
		return 'todos' === $c ? 'todos' : array_values( array_map( 'intval', is_array( $c ) ? $c : array() ) );
	}
	private static function gravar_clientes( $id, WP_REST_Request $req ) {
		$c = $req->get_param( 'clientes' );
		if ( null !== $c ) {
			update_user_meta( $id, self::META_CLI, 'todos' === $c ? 'todos' : array_values( array_filter( array_map( 'intval', (array) $c ) ) ) );
		}
	}

	private static function limpar_acesso( $a ) {
		return array_values( array_intersect( array_map( 'sanitize_text_field', (array) $a ), array_keys( self::modulos() ) ) );
	}

	/** CRM é outro módulo com permissão própria: acompanha o que foi liberado aqui. */
	private static function aplicar( $id, $acesso ) {
		update_user_meta( $id, self::META, $acesso );
		$u = new WP_User( $id );
		if ( in_array( 'crm', $acesso, true ) ) {
			$u->add_cap( 'rcrm_access' );
		} else {
			$u->remove_cap( 'rcrm_access' );
		}
	}

	public static function criar( WP_REST_Request $req ) {
		$nome  = sanitize_text_field( (string) $req->get_param( 'nome' ) );
		$login = sanitize_user( (string) $req->get_param( 'usuario' ), true );
		$email = sanitize_email( (string) $req->get_param( 'email' ) );
		$senha = (string) $req->get_param( 'senha' );
		if ( ! $nome || ! $login ) {
			return new WP_Error( 'rcg_equipe', 'Informe o nome e o usuário (login).', array( 'status' => 400 ) );
		}
		if ( strlen( $senha ) < 8 ) {
			return new WP_Error( 'rcg_equipe', 'A senha precisa ter pelo menos 8 caracteres.', array( 'status' => 400 ) );
		}
		if ( username_exists( $login ) ) {
			return new WP_Error( 'rcg_equipe', 'Já existe alguém com esse usuário.', array( 'status' => 400 ) );
		}
		if ( $email && email_exists( $email ) ) {
			return new WP_Error( 'rcg_equipe', 'Esse e-mail já está em uso.', array( 'status' => 400 ) );
		}
		$id = wp_insert_user( array( 'user_login' => $login, 'user_pass' => $senha, 'user_email' => $email, 'display_name' => $nome, 'first_name' => $nome, 'role' => self::ROLE ) );
		if ( is_wp_error( $id ) ) {
			return new WP_Error( 'rcg_equipe', $id->get_error_message(), array( 'status' => 400 ) );
		}
		self::aplicar( $id, self::limpar_acesso( $req->get_param( 'acesso' ) ) );
		self::gravar_clientes( $id, $req );
		return self::listar();
	}

	private static function membro( $id ) {
		$u = get_userdata( (int) $id );
		return ( $u && in_array( self::ROLE, (array) $u->roles, true ) ) ? $u : null;
	}

	public static function atualizar( WP_REST_Request $req ) {
		$u = self::membro( $req['id'] );
		if ( ! $u ) {
			return new WP_Error( 'rcg_equipe', 'Pessoa não encontrada.', array( 'status' => 404 ) );
		}
		$dados = array( 'ID' => $u->ID );
		if ( null !== $req->get_param( 'nome' ) && sanitize_text_field( $req->get_param( 'nome' ) ) ) {
			$dados['display_name'] = $dados['first_name'] = sanitize_text_field( $req->get_param( 'nome' ) );
		}
		if ( null !== $req->get_param( 'email' ) ) {
			$dados['user_email'] = sanitize_email( $req->get_param( 'email' ) );
		}
		$senha = (string) $req->get_param( 'senha' );
		if ( '' !== $senha ) {
			if ( strlen( $senha ) < 8 ) {
				return new WP_Error( 'rcg_equipe', 'A senha precisa ter pelo menos 8 caracteres.', array( 'status' => 400 ) );
			}
			$dados['user_pass'] = $senha;
		}
		$r = wp_update_user( $dados );
		if ( is_wp_error( $r ) ) {
			return new WP_Error( 'rcg_equipe', $r->get_error_message(), array( 'status' => 400 ) );
		}
		if ( null !== $req->get_param( 'acesso' ) ) {
			self::aplicar( $u->ID, self::limpar_acesso( $req->get_param( 'acesso' ) ) );
		}
		self::gravar_clientes( $u->ID, $req );
		return self::listar();
	}

	public static function excluir( WP_REST_Request $req ) {
		$u = self::membro( $req['id'] );
		if ( $u ) {
			require_once ABSPATH . 'wp-admin/includes/user.php';
			wp_delete_user( $u->ID, get_current_user_id() ); // o que a pessoa criou fica com a gerente
		}
		return self::listar();
	}
}
