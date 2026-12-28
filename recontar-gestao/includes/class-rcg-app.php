<?php
/**
 * Página do aplicativo (PWA), manifest, service worker, login e tela no wp-admin.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_App {

	public static function init() {
		add_action( 'init', array( __CLASS__, 'add_rewrite_rules' ) );
		add_action(
			'init',
			function () {
				if ( get_option( 'rcg_need_flush' ) ) {
					flush_rewrite_rules();
					delete_option( 'rcg_need_flush' );
				}
			},
			99
		);
		add_filter( 'query_vars', array( __CLASS__, 'query_vars' ) );
		add_action( 'template_redirect', array( __CLASS__, 'template_redirect' ), 0 );
		add_filter( 'redirect_canonical', array( __CLASS__, 'no_canonical' ), 10, 2 );
		add_action( 'wp_ajax_rcg_nonce', array( __CLASS__, 'ajax_nonce' ) );
		add_action( 'admin_menu', array( __CLASS__, 'admin_menu' ) );
		add_action( 'admin_post_rcg_save_admin', array( __CLASS__, 'save_admin' ) );
		add_action( 'admin_bar_menu', array( __CLASS__, 'admin_bar' ), 80 );
		add_filter( 'plugin_action_links_' . plugin_basename( RCG_FILE ), array( __CLASS__, 'action_links' ) );
	}

	public static function deactivate() {
		wp_clear_scheduled_hook( 'rcg_update_check' );
		wp_clear_scheduled_hook( 'rcg_auto_postar' );
		flush_rewrite_rules();
	}

	/* ------------------------------------------------------------------ */
	/* URLs                                                                */
	/* ------------------------------------------------------------------ */

	public static function slug() {
		$s = RCG_DB::get_settings();
		$slug = sanitize_title( $s['slug'] );
		return $slug ? $slug : 'gestao';
	}

	private static function pretty() {
		return (bool) get_option( 'permalink_structure' );
	}

	public static function url( $what = 'app' ) {
		if ( ! self::pretty() ) {
			return add_query_arg( 'rcg_app', $what, home_url( '/' ) );
		}
		$base = home_url( '/' . self::slug() . '/' );
		if ( 'sw' === $what ) {
			return $base . 'sw.js';
		}
		if ( 'manifest' === $what ) {
			return $base . 'manifest.webmanifest';
		}
		if ( 'ics' === $what ) {
			return $base . 'agenda.ics';
		}
		if ( 'google' === $what ) {
			return $base . 'google';
		}
		return $base;
	}

	public static function scope() {
		if ( ! self::pretty() ) {
			return wp_parse_url( home_url( '/' ), PHP_URL_PATH ) ? wp_parse_url( home_url( '/' ), PHP_URL_PATH ) : '/';
		}
		return wp_parse_url( self::url( 'app' ), PHP_URL_PATH );
	}

	public static function add_rewrite_rules() {
		$slug = preg_quote( self::slug(), '#' );
		add_rewrite_rule( '^' . $slug . '/?$', 'index.php?rcg_app=app', 'top' );
		add_rewrite_rule( '^' . $slug . '/sw\.js$', 'index.php?rcg_app=sw', 'top' );
		add_rewrite_rule( '^' . $slug . '/manifest\.webmanifest$', 'index.php?rcg_app=manifest', 'top' );
		add_rewrite_rule( '^' . $slug . '/agenda\.ics$', 'index.php?rcg_app=ics', 'top' );
		add_rewrite_rule( '^' . $slug . '/google/?$', 'index.php?rcg_app=google', 'top' );
	}

	public static function query_vars( $vars ) {
		$vars[] = 'rcg_app';
		return $vars;
	}

	public static function no_canonical( $redirect, $requested ) {
		return get_query_var( 'rcg_app' ) ? false : $redirect;
	}

	/* ------------------------------------------------------------------ */
	/* Roteamento                                                          */
	/* ------------------------------------------------------------------ */

	public static function template_redirect() {
		$what = get_query_var( 'rcg_app' );
		if ( ! $what ) {
			return;
		}
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true ); // Evita que plugins de cache guardem o app.
		}

		switch ( $what ) {
			case 'sw':
				self::serve_sw();
				break;
			case 'manifest':
				self::serve_manifest();
				break;
			case 'ics':
				RCG_Calendar::serve_feed();
				break;
			case 'google':
				RCG_Google_OAuth::route();
				break;
			default:
				self::serve_app();
		}
		exit;
	}

	public static function ajax_nonce() {
		nocache_headers();
		wp_send_json_success( array( 'nonce' => wp_create_nonce( 'wp_rest' ) ) );
	}

	private static function icon( $name ) {
		return RCG_URL . 'assets/icons/' . $name . '?v=' . RCG_VERSION;
	}

	private static function serve_manifest() {
		$s = RCG_DB::get_settings();
		header( 'Content-Type: application/manifest+json; charset=utf-8' );
		header( 'Cache-Control: no-cache' );
		echo wp_json_encode(
			array(
				'id'               => self::scope(),
				'name'             => $s['marca'] . ' Gestão',
				'short_name'       => $s['marca'],
				'description'      => 'Gestão de marketing e criação de conteúdo.',
				'lang'             => 'pt-BR',
				'start_url'        => self::url( 'app' ),
				'scope'            => self::scope(),
				'display'          => 'standalone',
				'orientation'      => 'any',
				'background_color' => '#FBEFF3',
				'theme_color'      => $s['cor'],
				'icons'            => array(
					array( 'src' => self::icon( 'icon-192.png' ), 'sizes' => '192x192', 'type' => 'image/png' ),
					array( 'src' => self::icon( 'icon-512.png' ), 'sizes' => '512x512', 'type' => 'image/png' ),
					array( 'src' => self::icon( 'icon-maskable-512.png' ), 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable' ),
				),
			),
			JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
		);
	}

	private static function serve_sw() {
		header( 'Content-Type: application/javascript; charset=utf-8' );
		header( 'Cache-Control: no-cache' );
		header( 'Service-Worker-Allowed: ' . self::scope() );
		$shell = array(
			RCG_URL . 'assets/app.css?v=' . RCG_VERSION,
			RCG_URL . 'assets/app.js?v=' . RCG_VERSION,
			self::icon( 'icon-192.png' ),
			self::icon( 'icon-180.png' ),
		);
		$tpl = file_get_contents( RCG_DIR . 'assets/sw.js' ); // phpcs:ignore
		echo str_replace( // phpcs:ignore
			array( '__VERSION__', '__SHELL__', '__APP_URL__' ),
			array( RCG_VERSION, wp_json_encode( $shell, JSON_UNESCAPED_SLASHES ), wp_json_encode( self::url( 'app' ), JSON_UNESCAPED_SLASHES ) ),
			$tpl
		);
	}

	/* ------------------------------------------------------------------ */
	/* Página do app / login                                               */
	/* ------------------------------------------------------------------ */

	private static function head( $title ) {
		$s   = RCG_DB::get_settings();
		$cor = esc_attr( $s['cor'] );
		?>
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title><?php echo esc_html( $title ); ?></title>
<meta name="theme-color" content="<?php echo $cor; // phpcs:ignore ?>">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="<?php echo esc_attr( $s['marca'] ); ?>">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="<?php echo esc_url( self::url( 'manifest' ) ); ?>">
<link rel="icon" type="image/png" sizes="192x192" href="<?php echo esc_url( self::icon( 'icon-192.png' ) ); ?>">
<link rel="apple-touch-icon" href="<?php echo esc_url( self::icon( 'icon-180.png' ) ); ?>">
<link rel="apple-touch-startup-image" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="<?php echo esc_url( self::icon( 'splash-1290x2796.png' ) ); ?>">
<link rel="apple-touch-startup-image" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="<?php echo esc_url( self::icon( 'splash-1179x2556.png' ) ); ?>">
<link rel="stylesheet" href="<?php echo esc_url( RCG_URL . 'assets/app.css?v=' . RCG_VERSION ); ?>">
<style>:root{--brand:<?php echo $cor; // phpcs:ignore ?>;--accent:<?php echo esc_attr( $s['cor2'] ); ?>;}</style>
</head>
		<?php
	}

	private static function serve_app() {
		nocache_headers();
		header( 'Content-Type: text/html; charset=utf-8' );

		if ( ! is_user_logged_in() ) {
			self::serve_login();
			return;
		}
		if ( ! RCG_REST::can_manage() ) {
			self::serve_login( 'Seu usuário não tem permissão para usar o aplicativo. Peça a um administrador.' );
			return;
		}

		$user = wp_get_current_user();
		$s    = RCG_DB::get_settings();
		$cfg  = array(
			'api'       => esc_url_raw( rest_url( RCG_REST::NS . '/' ) ),
			'nonce'     => wp_create_nonce( 'wp_rest' ),
			'crm'       => function_exists( 'rcrm_app_assets' ) ? rcrm_app_assets() : null, // CRM dentro da página do app
			'nonceUrl'  => admin_url( 'admin-ajax.php?action=rcg_nonce' ),
			'swUrl'     => self::url( 'sw' ),
			'scope'     => self::scope(),
			'appUrl'    => self::url( 'app' ),
			'logoutUrl' => wp_logout_url( self::url( 'app' ) ),
			'adminUrl'  => admin_url(),
			'userName'  => $user->first_name ? $user->first_name : $user->display_name,
			'version'   => RCG_VERSION,
			'marca'     => $s['marca'],
			'fontes'    => array_map( array( 'RCG_REST', 'fonte_publica' ), RCG_REST::fontes() ),
			'gerente'   => RCG_Equipe::gerente(),
			'acesso'    => RCG_Equipe::acesso(),
			'modulosAcesso' => RCG_Equipe::modulos(),
			'equipe'    => RCG_Equipe::nomes(),
			'timezone'  => wp_timezone_string(),
		);

		self::head( $s['marca'] . ' · Gestão' );
		?>
<body>
<div id="app" aria-live="polite"><div class="boot"><div class="boot-logo"></div><p>Carregando…</p></div></div>
<noscript><p style="padding:24px">Ative o JavaScript para usar o aplicativo.</p></noscript>
<script>window.RCG = <?php echo wp_json_encode( $cfg, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG ); ?>;</script>
<script src="<?php echo esc_url( RCG_URL . 'assets/app.js?v=' . RCG_VERSION ); ?>"></script>
</body>
</html>
		<?php
	}

	/**
	 * Login dentro do próprio app: mantém a sessão no app instalado no iPhone
	 * (a tela de início do iOS usa cookies separados do Safari).
	 */
	private static function serve_login( $message = '' ) {
		$error = '';
		if ( ! is_user_logged_in() && 'POST' === $_SERVER['REQUEST_METHOD'] && isset( $_POST['rcg_login_nonce'] ) ) { // phpcs:ignore
			if ( ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['rcg_login_nonce'] ) ), 'rcg_login' ) ) { // phpcs:ignore
				$error = 'A página expirou. Tente novamente.';
			} else {
				$user = wp_signon(
					array(
						'user_login'    => isset( $_POST['log'] ) ? sanitize_user( wp_unslash( $_POST['log'] ) ) : '', // phpcs:ignore
						'user_password' => isset( $_POST['pwd'] ) ? wp_unslash( $_POST['pwd'] ) : '', // phpcs:ignore
						'remember'      => true,
					),
					is_ssl()
				);
				if ( is_wp_error( $user ) ) {
					$error = 'Usuário ou senha incorretos.';
				} else {
					$hash = isset( $_POST['rcg_hash'] ) ? sanitize_text_field( wp_unslash( $_POST['rcg_hash'] ) ) : ''; // phpcs:ignore
					$hash = preg_match( '#^\#/[A-Za-z0-9/_?=&%.,-]{0,200}$#', $hash ) ? $hash : '';
					wp_safe_redirect( self::url( 'app' ) . $hash );
					exit;
				}
			}
		}

		$s = RCG_DB::get_settings();
		self::head( 'Entrar · ' . $s['marca'] );
		?>
<body class="login-page">
<main class="login-card">
	<div class="login-logo" aria-hidden="true"></div>
	<h1><?php echo esc_html( $s['marca'] ); ?> <span>Gestão</span></h1>
	<?php if ( $message ) : ?>
		<p class="login-msg"><?php echo esc_html( $message ); ?></p>
		<p><a class="btn btn-ghost" href="<?php echo esc_url( wp_logout_url( self::url( 'app' ) ) ); ?>">Entrar com outro usuário</a></p>
	<?php else : ?>
		<?php if ( $error ) : ?>
			<p class="login-msg" role="alert"><?php echo esc_html( $error ); ?></p>
		<?php endif; ?>
		<form method="post" action="<?php echo esc_url( self::url( 'app' ) ); ?>">
			<label>Usuário ou e-mail<input name="log" type="text" autocomplete="username" autocapitalize="off" required></label>
			<label>Senha<input name="pwd" type="password" autocomplete="current-password" required></label>
			<?php wp_nonce_field( 'rcg_login', 'rcg_login_nonce' ); ?>
			<input type="hidden" name="rcg_hash" id="rcg-hash" value="">
			<button class="btn btn-primary btn-block" type="submit">Entrar</button>
		</form>
		<script>document.getElementById('rcg-hash').value = location.hash || '';</script>
		<p class="login-foot"><a href="<?php echo esc_url( wp_lostpassword_url( self::url( 'app' ) ) ); ?>">Esqueci minha senha</a></p>
	<?php endif; ?>
</main>
</body>
</html>
		<?php
	}

	/* ------------------------------------------------------------------ */
	/* wp-admin                                                            */
	/* ------------------------------------------------------------------ */

	public static function admin_menu() {
		add_menu_page(
			'Recontar Gestão',
			'Recontar Gestão',
			RCG_CAP,
			'recontar-gestao',
			array( __CLASS__, 'admin_page' ),
			'dashicons-megaphone',
			3
		);
	}

	public static function action_links( $links ) {
		array_unshift( $links, '<a href="' . esc_url( self::url( 'app' ) ) . '" target="_blank">Abrir app</a>' );
		return $links;
	}

	public static function admin_bar( $bar ) {
		if ( ! is_user_logged_in() || ! RCG_REST::can_manage() ) {
			return;
		}
		$bar->add_node(
			array(
				'id'    => 'rcg-app',
				'title' => 'Abrir app de gestão',
				'href'  => self::url( 'app' ),
				'meta'  => array( 'target' => '_blank' ),
			)
		);
	}

	public static function save_admin() {
		if ( ! current_user_can( 'manage_options' ) || ! check_admin_referer( 'rcg_admin' ) ) {
			wp_die( 'Sem permissão.' );
		}
		$s = RCG_DB::get_settings();
		if ( isset( $_POST['slug'] ) ) { // phpcs:ignore
			$slug      = sanitize_title( wp_unslash( $_POST['slug'] ) ); // phpcs:ignore
			$s['slug'] = $slug ? $slug : 'gestao';
		}
		update_option( 'rcg_settings', $s );
		if ( ! empty( $_POST['seed'] ) ) { // phpcs:ignore
			RCG_DB::seed();
		}
		self::add_rewrite_rules();
		flush_rewrite_rules();
		wp_safe_redirect( admin_url( 'admin.php?page=recontar-gestao&saved=1' ) );
		exit;
	}

	public static function admin_page() {
		$url = self::url( 'app' );
		$s   = RCG_DB::get_settings();
		?>
		<div class="wrap">
			<h1>Recontar Gestão – Marketing</h1>
			<?php if ( isset( $_GET['saved'] ) ) : // phpcs:ignore ?>
				<div class="notice notice-success is-dismissible"><p>Configurações salvas.</p></div>
			<?php endif; ?>
			<?php if ( ! is_ssl() && 0 !== strpos( home_url(), 'https://' ) ) : ?>
				<div class="notice notice-warning"><p><strong>Atenção:</strong> para instalar o app no iPhone (e funcionar offline) o site precisa usar <strong>HTTPS</strong>. A maioria das hospedagens oferece certificado SSL grátis (Let's Encrypt).</p></div>
			<?php endif; ?>

			<div style="background:#fff;border:1px solid #dcdcde;border-radius:8px;padding:20px 24px;max-width:760px;margin-top:16px">
				<h2 style="margin-top:0">Endereço do aplicativo</h2>
				<p style="font-size:16px"><code style="font-size:15px;padding:6px 10px"><?php echo esc_html( $url ); ?></code></p>
				<p><a class="button button-primary button-hero" href="<?php echo esc_url( $url ); ?>" target="_blank">Abrir aplicativo</a></p>

				<h2>Instalar no iPhone (grátis)</h2>
				<ol style="font-size:14px;line-height:1.7">
					<li>No iPhone, abra o <strong>Safari</strong> e acesse o endereço acima.</li>
					<li>Entre com seu usuário e senha do WordPress.</li>
					<li>Toque em <strong>Compartilhar</strong> (quadrado com seta para cima) → <strong>Adicionar à Tela de Início</strong>.</li>
					<li>Confirme o nome e toque em <strong>Adicionar</strong>. O ícone aparece na tela como um app.</li>
					<li>Abra pelo ícone e faça login mais uma vez (o app instalado guarda a sessão separada do Safari).</li>
				</ol>
			</div>

			<?php if ( current_user_can( 'manage_options' ) ) : ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="background:#fff;border:1px solid #dcdcde;border-radius:8px;padding:20px 24px;max-width:760px;margin-top:16px">
				<h2 style="margin-top:0">Configurações</h2>
				<input type="hidden" name="action" value="rcg_save_admin">
				<?php wp_nonce_field( 'rcg_admin' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="rcg-slug">Caminho do app</label></th>
						<td>
							<?php if ( get_option( 'permalink_structure' ) ) : ?>
								<code><?php echo esc_html( home_url( '/' ) ); ?></code><input id="rcg-slug" name="slug" type="text" value="<?php echo esc_attr( $s['slug'] ); ?>" class="regular-text" style="width:180px"><code>/</code>
								<p class="description">Se mudar o caminho, instale o app de novo no iPhone.</p>
							<?php else : ?>
								<p>Os links permanentes estão como “Simples”, então o app usa <code>?rcg_app=app</code>. Para um endereço bonito, vá em <a href="<?php echo esc_url( admin_url( 'options-permalink.php' ) ); ?>">Configurações → Links permanentes</a> e escolha “Nome do post”.</p>
							<?php endif; ?>
						</td>
					</tr>
					<tr>
						<th scope="row">Dados iniciais</th>
						<td><label><input type="checkbox" name="seed" value="1"> Preencher tabelas vazias com os dados iniciais (snapshot do Notion, ganchos, referências, datas e DNA de marca)</label></td>
					</tr>
				</table>
				<?php submit_button( 'Salvar' ); ?>
			</form>
			<?php endif; ?>
		</div>
		<?php
	}
}
