<?php
/**
 * Plugin Name:       Recontar Gestão
 * Description:       Aplicativo de gestão da empresa: Financeiro (painel, lançamentos, extratos e comprovantes), Marketing (fluxo de produção, calendário editorial, roteiros, copiar roteiro e legenda com um toque, banco de ganchos, biblioteca de referências, métricas e DNA de marca) e Comercial. Abre como app (PWA) no desktop e no iPhone.
 * Version:           1.39.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Recontar
 * License:           GPL-2.0-or-later
 * Text Domain:       recontar-gestao
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'RCG_VERSION', '1.39.0' );
define( 'RCG_FILE', __FILE__ );
define( 'RCG_DIR', plugin_dir_path( __FILE__ ) );
define( 'RCG_URL', plugin_dir_url( __FILE__ ) );
define( 'RCG_CAP', 'rcg_manage' );

require_once RCG_DIR . 'includes/class-rcg-db.php';
require_once RCG_DIR . 'includes/class-rcg-rest.php';
require_once RCG_DIR . 'includes/class-rcg-app.php';
require_once RCG_DIR . 'includes/class-rcg-calendar.php';
require_once RCG_DIR . 'includes/class-rcg-updater.php';
require_once RCG_DIR . 'includes/class-rcg-google.php';
require_once RCG_DIR . 'includes/class-rcg-google-oauth.php';
require_once RCG_DIR . 'includes/class-rcg-calendly.php';
require_once RCG_DIR . 'includes/class-rcg-oficial.php';
require_once RCG_DIR . 'includes/class-rcg-fin.php';
require_once RCG_DIR . 'includes/class-rcg-equipe.php';
require_once RCG_DIR . 'includes/class-rcg-clientes.php';
require_once RCG_DIR . 'includes/class-rcg-cliente-app.php';
// CRM Comercial (antigo plugin recontar-crm), agora embutido. Se o plugin separado ainda estiver ativo, ele é usado no lugar.
if ( ! defined( 'RCRM_VERSION' ) ) {
	require_once RCG_DIR . 'crm/recontar-crm.php';
}
// Dentro do app (aba Comercial) o CRM abre sem o cabeçalho próprio.
add_action(
	'wp_head',
	function () {
		if ( function_exists( 'rcrm_is_page' ) && rcrm_is_page() && isset( $_GET['embed'] ) ) { // phpcs:ignore
			// Mesma cara do app: fundo transparente, abas claras em vez da barra azul.
			echo '<style>html,body.rcrm-app-page{background:transparent!important}.rcrm-app-page .top .brand,.rcrm-app-page .topuser{display:none}' .
				'.rcrm-app-page .top{min-height:0;padding:0 0 12px;gap:8px;background:transparent;position:static}' .
				'.rcrm-app-page .top nav{gap:6px;flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none}.rcrm-app-page .top nav::-webkit-scrollbar{display:none}' .
				'.rcrm-app-page .top nav button{background:#fff;color:#04316A;border:1px solid #e6dde3;border-radius:999px;padding:8px 16px;white-space:nowrap;font-weight:600}' .
				'.rcrm-app-page .top nav button.active{background:#04316A;color:#fff;border-color:#04316A}' .
				'.rcrm-app-page main{padding:0 0 24px;max-width:none}</style>';
		}
	}
);

register_activation_hook( __FILE__, array( 'RCG_DB', 'activate' ) );
register_deactivation_hook( __FILE__, array( 'RCG_App', 'deactivate' ) );

add_action( 'plugins_loaded', array( 'RCG_DB', 'maybe_upgrade' ) );
add_action( 'rest_api_init', array( 'RCG_REST', 'register_routes' ) );
RCG_App::init();
RCG_Updater::init();
RCG_Google::init();
RCG_Calendly::init();
RCG_Oficial::init();
RCG_Fin::init();
RCG_Equipe::init();
RCG_Clientes::init();
RCG_Cliente_App::init();

// Posts em "Pronto" com data e hora passam sozinhos para "Postado" quando chega a hora.
add_action( 'rcg_auto_postar', array( 'RCG_REST', 'auto_postar' ) );
add_action(
	'init',
	function () {
		if ( ! wp_next_scheduled( 'rcg_auto_postar' ) ) {
			wp_schedule_event( time() + 300, 'hourly', 'rcg_auto_postar' );
		}
	}
);
