<?php
/**
 * Páginas da área do cliente: login (senha ou Google), convite, termo e o aplicativo (PWA).
 */
defined( 'ABSPATH' ) || exit;

class RCG_Cliente_App {
	const OPT_GOOGLE = 'rcg_cli_google';
	const OPT_SLUG   = 'rcg_cli_slug';
	const COOKIE     = 'rcg_glogin';

	public static function init() {
		add_action( 'init', array( __CLASS__, 'regras' ) );
		add_action( 'admin_init', array( __CLASS__, 'fora_do_admin' ) );
		add_filter( 'show_admin_bar', function ( $v ) { return self::so_cliente() ? false : $v; } );
		add_filter( 'login_redirect', function ( $url, $pedido, $user ) {
			return $user instanceof WP_User && in_array( RCG_Clientes::ROLE, (array) $user->roles, true ) ? self::url() : $url;
		}, 99, 3 );
	}

	private static function so_cliente() {
		return is_user_logged_in() && in_array( RCG_Clientes::ROLE, (array) wp_get_current_user()->roles, true );
	}

	/** Cliente não entra no painel do WordPress. */
	public static function fora_do_admin() {
		if ( self::so_cliente() && ! wp_doing_ajax() ) {
			wp_safe_redirect( self::url() );
			exit;
		}
	}

	/** Endereço /cliente; se o site já tiver uma página com esse nome, usa outro para não escondê-la. */
	public static function slug() {
		$s = get_option( self::OPT_SLUG );
		if ( ! $s ) {
			$s = get_page_by_path( 'cliente' ) ? 'app-cliente' : 'cliente';
			update_option( self::OPT_SLUG, $s );
		}
		return $s;
	}

	public static function regras() {
		$s = preg_quote( self::slug(), '#' );
		add_rewrite_rule( '^' . $s . '/?$', 'index.php?rcg_app=cliente', 'top' );
		add_rewrite_rule( '^' . $s . '/sw\.js$', 'index.php?rcg_app=cliente-sw', 'top' );
		add_rewrite_rule( '^' . $s . '/manifest\.webmanifest$', 'index.php?rcg_app=cliente-manifest', 'top' );
		add_rewrite_rule( '^' . $s . '/google/?$', 'index.php?rcg_app=cliente-google', 'top' );
	}

	public static function url( $o = 'cliente' ) {
		if ( ! get_option( 'permalink_structure' ) ) {
			return add_query_arg( 'rcg_app', $o, home_url( '/' ) );
		}
		$fim = array( 'cliente-sw' => 'sw.js', 'cliente-manifest' => 'manifest.webmanifest', 'cliente-google' => 'google' );
		return home_url( '/' . self::slug() . '/' ) . ( isset( $fim[ $o ] ) ? $fim[ $o ] : '' );
	}

	private static function scope() {
		$p = wp_parse_url( self::url(), PHP_URL_PATH );
		return $p ? $p : '/';
	}

	public static function rota( $o ) {
		switch ( $o ) {
			case 'cliente-sw':
				self::sw();
				break;
			case 'cliente-manifest':
				self::manifest();
				break;
			case 'cliente-google':
				self::google();
				break;
			default:
				self::pagina();
		}
	}

	private static function manifest() {
		$s = RCG_DB::get_settings();
		header( 'Content-Type: application/manifest+json; charset=utf-8' );
		header( 'Cache-Control: no-cache' );
		$ico = function ( $n, $t, $p = 'any' ) { return array( 'src' => RCG_App::icon( $n ), 'sizes' => $t, 'type' => 'image/png', 'purpose' => $p ); };
		echo wp_json_encode( array(
			'id' => self::scope() . '#cliente', 'name' => $s['marca'] . ' Cliente', 'short_name' => $s['marca'], 'description' => 'Financeiro e documentos da sua empresa.', 'lang' => 'pt-BR',
			'start_url' => self::url(), 'scope' => self::scope(), 'display' => 'standalone', 'background_color' => '#FBEFF3', 'theme_color' => $s['cor'],
			'icons' => array( $ico( 'icon-192.png', '192x192' ), $ico( 'icon-512.png', '512x512' ), $ico( 'icon-maskable-512.png', '512x512', 'maskable' ) ),
		), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
	}

	/** Diferente do Gestão: nenhum dado do cliente fica guardado no aparelho, só o desenho do app. */
	private static function sw() {
		header( 'Content-Type: application/javascript; charset=utf-8' );
		header( 'Cache-Control: no-cache' );
		header( 'Service-Worker-Allowed: ' . self::scope() );
		$shell = wp_json_encode( array( RCG_URL . 'assets/app.css?v=' . RCG_VERSION, RCG_URL . 'assets/app.js?v=' . RCG_VERSION ), JSON_UNESCAPED_SLASHES );
		echo "const V='rcgcli-" . RCG_VERSION . "',SHELL=" . $shell . ";\n" . // phpcs:ignore
			"self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).catch(()=>null));self.skipWaiting()});\n" .
			"self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rcgcli-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));\n" .
			"const SEM='<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Sem internet</title><body style=\"font:16px/1.5 sans-serif;display:grid;place-items:center;min-height:90vh;text-align:center\"><p>Você está sem internet.<br>Abra de novo quando a conexão voltar.</p></body></html>';\n" .
			"self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;" .
			"if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>new Response(SEM,{headers:{'Content-Type':'text/html; charset=utf-8'}})));return}" .
			"if(SHELL.includes(r.url))e.respondWith(caches.match(r).then(x=>x||fetch(r)))});\n";
	}

	/* ------------------------------------------------------------------ */
	/* Página                                                               */
	/* ------------------------------------------------------------------ */

	private static function pagina() {
		nocache_headers();
		header( 'Content-Type: text/html; charset=utf-8' );
		header( 'X-Frame-Options: SAMEORIGIN' );
		header( 'Referrer-Policy: same-origin' ); // o link do convite não vaza para outros sites
		if ( isset( $_GET['convite'] ) ) { // phpcs:ignore
			self::convite( sanitize_text_field( wp_unslash( $_GET['convite'] ) ) ); // phpcs:ignore
			return;
		}
		if ( ! is_user_logged_in() ) {
			self::login();
			return;
		}
		if ( self::so_cliente() ) {
			$c = RCG_Clientes::meu();
			if ( ! $c ) {
				self::aviso( 'Acesso bloqueado', 'Fale com a contabilidade para liberar o seu acesso.' );
				return;
			}
			if ( ! RCG_Clientes::termo_ok( $c ) && ! self::termo( $c ) ) {
				return;
			}
			RCG_DB::update( 'clientes', $c['id'], array( 'acesso_em' => current_time( 'Y-m-d H:i' ) ) );
			self::app( $c, false );
			return;
		}
		// Gerente e equipe: visualizar um cliente (/cliente?ver=5).
		$ver = isset( $_GET['ver'] ) ? (int) $_GET['ver'] : 0; // phpcs:ignore
		if ( ! $ver || ! RCG_Clientes::ve( $ver ) ) {
			wp_safe_redirect( RCG_App::url( 'app' ) . '#/clientes' );
			exit;
		}
		self::app( RCG_Clientes::get( $ver ), true );
	}

	private static function app( $c, $leitura ) {
		$user = wp_get_current_user();
		$s    = RCG_DB::get_settings();
		$sair = wp_logout_url( $leitura ? RCG_App::url( 'app' ) : self::url() );
		$cfg  = array(
			'api'       => esc_url_raw( rest_url( RCG_REST::NS . '/c/' . $c['id'] . '/' ) ),
			'nonce'     => wp_create_nonce( 'wp_rest' ),
			'nonceUrl'  => admin_url( 'admin-ajax.php?action=rcg_nonce' ),
			'swUrl'     => $leitura ? '' : self::url( 'cliente-sw' ),
			'scope'     => self::scope(),
			'appUrl'    => self::url(),
			'logoutUrl' => $sair,
			'userName'  => $user->first_name ? $user->first_name : $user->display_name,
			'version'   => RCG_VERSION,
			'marca'     => $s['marca'],
			'fontes'    => array_map( array( 'RCG_REST', 'fonte_publica' ), RCG_REST::fontes() ),
			'gerente'   => false,
			'acesso'    => array(),
			'timezone'  => wp_timezone_string(),
			'cliente'   => array(
				'id'      => $c['id'],
				'nome'    => $c['nome'],
				'leitura' => $leitura,
				'fin'     => RCG_Clientes::ve_fin( $c['id'] ),
				'docs'    => RCG_Clientes::ve_doc( $c['id'] ),
				'lado'    => $leitura ? 'recontar' : 'cliente',
				'voltar'  => $leitura ? RCG_App::url( 'app' ) . '#/clientes' : '',
				'todos'   => $leitura ? array_map( function ( $x ) { return array( (string) $x['id'], $x['nome'], $x['url'] ); }, RCG_Clientes::lista() ) : array(),
			),
		);
		RCG_App::head( $c['nome'] . ' · ' . $s['marca'], self::url( 'cliente-manifest' ) );
		RCG_App::corpo( $cfg );
	}

	/** Moldura das telas simples (login, convite, termo). */
	private static function cartao( $titulo, $html, $classe = '' ) {
		$s = RCG_DB::get_settings();
		RCG_App::head( $titulo . ' · ' . $s['marca'], self::url( 'cliente-manifest' ) );
		echo '<body class="login-page"><main class="login-card ' . esc_attr( $classe ) . '"><div class="login-logo" aria-hidden="true"></div><h1>' . esc_html( $s['marca'] ) . ' <span>Cliente</span></h1>' . $html . '</main></body></html>'; // phpcs:ignore -- $html montado e escapado abaixo.
	}
	private static function msg( $t ) {
		return $t ? '<p class="login-msg" role="alert">' . esc_html( $t ) . '</p>' : '';
	}
	private static function aviso( $titulo, $texto ) {
		self::cartao( $titulo, '<h2>' . esc_html( $titulo ) . '</h2><p>' . esc_html( $texto ) . '</p><p><a class="btn btn-block" href="' . esc_url( is_user_logged_in() ? wp_logout_url( self::url() ) : self::url() ) . '">Voltar</a></p>' );
	}

	public static function botao_google( $para = 'cliente' ) {
		if ( ! self::google_ligado() ) {
			return '';
		}
		return '<a class="btn btn-block btn-google" href="' . esc_url( add_query_arg( array( 'start' => 1, 'para' => $para ), self::url( 'cliente-google' ) ) ) . '">' .
			'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.300-.1-2.600-.4-3.900z"/><path fill="#FF3D00" d="M6.300 14.700l6.600 4.800C14.700 15.100 19 12 24 12c3.100 0 5.800 1.200 8 3l5.700-5.700C34 6.100 29.300 4 24 4 16.300 4 9.700 8.300 6.300 14.700z"/><path fill="#4CAF50" d="M24 44c5.200 0 9.900-2 13.400-5.200l-6.200-5.200C29.200 35.100 26.700 36 24 36c-5.200 0-9.600-3.300-11.300-7.900l-6.500 5C9.500 39.600 16.200 44 24 44z"/><path fill="#1976D2" d="M43.600 20.100H42V20H24v8h11.300c-.8 2.200-2.200 4.200-4.100 5.600l6.200 5.200C37 39.200 44 34 44 24c0-1.300-.1-2.600-.4-3.900z"/></svg>Entrar com o Google</a><div class="login-ou"><span>ou</span></div>';
	}

	/** Muitas senhas erradas seguidas: espera 15 minutos. */
	private static function trava( $login ) {
		return 'rcg_tent_' . md5( strtolower( $login ) . '|' . ( isset( $_SERVER['REMOTE_ADDR'] ) ? $_SERVER['REMOTE_ADDR'] : '' ) ); // phpcs:ignore
	}
	/** Entra com e-mail e senha; devolve WP_User ou texto do erro. Usado também no Gestão. */
	public static function entrar() {
		if ( ! isset( $_POST['rcg_login_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['rcg_login_nonce'] ) ), 'rcg_login' ) ) { // phpcs:ignore
			return 'A página expirou. Tente novamente.';
		}
		$login = isset( $_POST['log'] ) ? sanitize_user( wp_unslash( $_POST['log'] ) ) : ''; // phpcs:ignore
		$k     = self::trava( $login );
		$n     = (int) get_transient( $k );
		if ( $n >= 8 ) {
			return 'Muitas tentativas seguidas. Espere 15 minutos e tente de novo.';
		}
		$user = wp_signon( array( 'user_login' => $login, 'user_password' => isset( $_POST['pwd'] ) ? wp_unslash( $_POST['pwd'] ) : '', 'remember' => true ), is_ssl() ); // phpcs:ignore
		if ( is_wp_error( $user ) ) {
			set_transient( $k, $n + 1, 15 * MINUTE_IN_SECONDS );
			return 'Usuário ou senha incorretos.';
		}
		delete_transient( $k );
		return $user;
	}

	private static function login( $erro = '' ) {
		if ( 'POST' === $_SERVER['REQUEST_METHOD'] && isset( $_POST['pwd'] ) ) { // phpcs:ignore
			$r = self::entrar();
			if ( $r instanceof WP_User ) {
				wp_safe_redirect( in_array( RCG_Clientes::ROLE, (array) $r->roles, true ) ? self::url() : RCG_App::url( 'app' ) );
				exit;
			}
			$erro = $r;
		}
		self::cartao( 'Entrar', self::msg( $erro ) . self::botao_google() .
			'<form method="post" action="' . esc_url( self::url() ) . '"><label>E-mail<input name="log" type="text" inputmode="email" autocomplete="username" autocapitalize="off" required></label>' .
			'<label>Senha<input name="pwd" type="password" autocomplete="current-password" required></label>' . wp_nonce_field( 'rcg_login', 'rcg_login_nonce', true, false ) .
			'<button class="btn btn-primary btn-block" type="submit">Entrar</button></form><p class="login-foot"><a href="' . esc_url( wp_lostpassword_url( self::url() ) ) . '">Esqueci minha senha</a></p>' );
	}

	/** Primeiro acesso: o próprio cliente cria a senha (ou entra com o Google). */
	private static function convite( $txt ) {
		$c = RCG_Clientes::convite_ok( $txt );
		if ( ! $c ) {
			self::aviso( 'Link vencido', 'Este link já foi usado ou passou de 7 dias. Peça um novo para a contabilidade, ou entre com o seu e-mail e senha.' );
			return;
		}
		$erro = '';
		if ( 'POST' === $_SERVER['REQUEST_METHOD'] ) {
			$s1 = isset( $_POST['s1'] ) ? (string) wp_unslash( $_POST['s1'] ) : ''; // phpcs:ignore
			$s2 = isset( $_POST['s2'] ) ? (string) wp_unslash( $_POST['s2'] ) : ''; // phpcs:ignore
			if ( strlen( $s1 ) < 8 ) {
				$erro = 'A senha precisa ter pelo menos 8 caracteres.';
			} elseif ( $s1 !== $s2 ) {
				$erro = 'As duas senhas estão diferentes.';
			} else {
				RCG_DB::update( 'clientes', $c['id'], array( 'convite' => '' ) );
				wp_set_password( $s1, $c['user_id'] );
				self::conectar( $c['user_id'] );
				wp_safe_redirect( self::url() );
				exit;
			}
		}
		self::cartao( 'Primeiro acesso', '<h2>Olá' . ( $c['pessoa'] ? ', ' . esc_html( $c['pessoa'] ) : '' ) . '</h2><p class="small muted">Acesso de <b>' . esc_html( $c['nome'] ) . '</b>. Seu e-mail para entrar é <b>' . esc_html( $c['email'] ) . '</b>.</p>' . self::msg( $erro ) . self::botao_google() .
			'<form method="post"><input type="hidden" name="log" autocomplete="username" value="' . esc_attr( $c['email'] ) . '"><label>Crie uma senha (pelo menos 8 caracteres)<input name="s1" type="password" autocomplete="new-password" minlength="8" required></label>' .
			'<label>Repita a senha<input name="s2" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn btn-primary btn-block" type="submit">Criar senha e entrar</button></form>' );
	}

	private static function conectar( $uid ) {
		wp_clear_auth_cookie();
		wp_set_current_user( $uid );
		wp_set_auth_cookie( $uid, true, is_ssl() );
	}

	/** Termo de uso e privacidade. true = acabou de aceitar. */
	private static function termo( $c ) {
		if ( 'POST' === $_SERVER['REQUEST_METHOD'] && isset( $_POST['aceito'], $_POST['tn'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['tn'] ) ), 'rcg_termo' ) ) { // phpcs:ignore
			RCG_DB::update( 'clientes', $c['id'], array( 'aceite' => md5( RCG_Clientes::termo() ) . '|' . current_time( 'mysql' ) ) );
			wp_safe_redirect( self::url() );
			exit;
		}
		self::cartao( 'Termo de uso', '<h2>Termo de uso e privacidade</h2><div class="login-termo">' . wpautop( esc_html( RCG_Clientes::termo() ) ) . '</div><form method="post" action="' . esc_url( self::url() ) . '"><input type="hidden" name="tn" value="' . esc_attr( wp_create_nonce( 'rcg_termo' ) ) . '">' .
			'<label class="login-aceite"><input type="checkbox" name="aceito" value="1" required> Li e aceito</label><button class="btn btn-primary btn-block" type="submit">Continuar</button></form><p class="login-foot"><a href="' . esc_url( wp_logout_url( self::url() ) ) . '">Sair</a></p>', 'login-largo' );
		return false;
	}

	/* ------------------------------------------------------------------ */
	/* Entrar com o Google                                                  */
	/* ------------------------------------------------------------------ */

	public static function google_ligado() {
		return get_option( self::OPT_GOOGLE ) && RCG_Google_OAuth::has_client();
	}

	/** Só confirma quem é a pessoa (e-mail). Não cria conta nem pede acesso a mensagens, agenda ou arquivos. */
	private static function google() {
		nocache_headers();
		header( 'Content-Type: text/html; charset=utf-8' );
		if ( ! self::google_ligado() ) {
			self::aviso( 'Indisponível', 'O login com o Google não está ligado. Entre com e-mail e senha.' );
			return;
		}
		$caminho = self::scope();
		if ( isset( $_GET['start'] ) ) { // phpcs:ignore
			$st = wp_generate_password( 32, false, false );
			$nc = wp_generate_password( 32, false, false );
			set_transient( 'rcg_glog_' . $st, array( 'n' => $nc, 'para' => isset( $_GET['para'] ) && 'gestao' === $_GET['para'] ? 'gestao' : 'cliente' ), 10 * MINUTE_IN_SECONDS ); // phpcs:ignore
			setcookie( self::COOKIE, $st, array( 'expires' => time() + 600, 'path' => $caminho, 'secure' => is_ssl(), 'httponly' => true, 'samesite' => 'Lax' ) );
			wp_redirect( add_query_arg( array( 'client_id' => rawurlencode( RCG_Google_OAuth::client()['id'] ), 'redirect_uri' => rawurlencode( self::url( 'cliente-google' ) ), 'response_type' => 'code', 'scope' => rawurlencode( 'openid email' ), 'prompt' => 'select_account', 'state' => $st, 'nonce' => $nc ), RCG_Google_OAuth::auth_url() ) ); // phpcs:ignore -- domínio do Google.
			exit;
		}
		$st = isset( $_GET['state'] ) ? sanitize_text_field( wp_unslash( $_GET['state'] ) ) : ''; // phpcs:ignore
		$ck = isset( $_COOKIE[ self::COOKIE ] ) ? sanitize_text_field( wp_unslash( $_COOKIE[ self::COOKIE ] ) ) : '';
		$t  = $st && hash_equals( $st, $ck ) ? get_transient( 'rcg_glog_' . $st ) : false; // precisa ser o mesmo navegador que começou
		delete_transient( 'rcg_glog_' . $st );
		setcookie( self::COOKIE, '', array( 'expires' => 1, 'path' => $caminho ) );
		if ( ! $t || empty( $_GET['code'] ) ) { // phpcs:ignore
			self::aviso( 'Não deu certo', 'O login com o Google foi cancelado ou demorou demais. Tente de novo.' );
			return;
		}
		$r = RCG_Google_OAuth::token_request( array( 'code' => sanitize_text_field( wp_unslash( $_GET['code'] ) ), 'redirect_uri' => self::url( 'cliente-google' ), 'grant_type' => 'authorization_code' ) ); // phpcs:ignore
		if ( is_wp_error( $r ) ) {
			self::aviso( 'Não deu certo', 'O Google não confirmou o login. Tente de novo ou entre com e-mail e senha.' );
			return;
		}
		// O id_token veio direto do Google por HTTPS, então basta conferir para quem ele foi feito.
		$p = explode( '.', isset( $r['id_token'] ) ? (string) $r['id_token'] : '' );
		$d = 3 === count( $p ) ? json_decode( (string) base64_decode( strtr( $p[1], '-_', '+/' ) ), true ) : null; // phpcs:ignore
		if ( ! is_array( $d ) || ! isset( $d['aud'], $d['iss'], $d['exp'], $d['nonce'], $d['sub'], $d['email'] ) || RCG_Google_OAuth::client()['id'] !== $d['aud'] ||
			! in_array( $d['iss'], array( 'https://accounts.google.com', 'accounts.google.com' ), true ) || (int) $d['exp'] < time() || ! hash_equals( $t['n'], (string) $d['nonce'] ) || empty( $d['email_verified'] ) ) {
			self::aviso( 'Não deu certo', 'O Google não confirmou este e-mail. Entre com e-mail e senha.' );
			return;
		}
		$u = get_user_by( 'email', sanitize_email( $d['email'] ) );
		$e = self::pode_google( $u, (string) $d['sub'] );
		if ( $e ) {
			self::aviso( 'Sem acesso', $e );
			return;
		}
		update_user_meta( $u->ID, RCG_Clientes::META_GSUB, (string) $d['sub'] );
		self::conectar( $u->ID );
		wp_safe_redirect( in_array( RCG_Clientes::ROLE, (array) $u->roles, true ) ? self::url() : RCG_App::url( 'app' ) );
		exit;
	}

	/** Texto do motivo de recusa, ou '' se pode entrar. Administradora do site entra só com senha. */
	private static function pode_google( $u, $sub ) {
		$nao = 'Este e-mail do Google não está cadastrado. Use o e-mail que a contabilidade cadastrou ou peça para trocar.';
		if ( ! $u ) {
			return $nao;
		}
		if ( user_can( $u, 'manage_options' ) ) {
			return 'Por segurança, a gerente entra com usuário e senha.';
		}
		$cli = in_array( RCG_Clientes::ROLE, (array) $u->roles, true );
		if ( ! $cli && ! in_array( RCG_Equipe::ROLE, (array) $u->roles, true ) ) {
			return $nao;
		}
		if ( $cli && ! RCG_Clientes::meu( $u->ID ) ) {
			return 'Acesso bloqueado. Fale com a contabilidade.';
		}
		$g = (string) get_user_meta( $u->ID, RCG_Clientes::META_GSUB, true );
		return $g && ! hash_equals( $g, $sub ) ? 'Este e-mail está ligado a outra conta do Google. Fale com a contabilidade.' : '';
	}
}
