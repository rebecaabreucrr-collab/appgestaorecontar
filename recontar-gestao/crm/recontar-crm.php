<?php
/**
 * Plugin Name: RECONTAR — CRM Comercial
 * Description: Plataforma administrativa da RECONTAR com Dashboard, Comercial, Relacionamento, Operações, Financeiro e Administração, integrando CRM, BPM, documentos, automações, indicadores, auditoria e atualização técnica.
 * Version: 4.10.0
 * Requires PHP: 7.4
 * Author: RECONTAR CONTABILIDADE
 * Text Domain: recontar-crm
 */
if (!defined('ABSPATH')) exit;
define('RCRM_VERSION','4.10.0');
define('RCRM_DIR',plugin_dir_path(__FILE__));
define('RCRM_URL',plugin_dir_url(__FILE__));
require_once RCRM_DIR.'includes/honorarios-v201.php';
require_once RCRM_DIR.'includes/whatsapp.php';
require_once RCRM_DIR.'includes/administrative-suite.php';
require_once RCRM_DIR.'includes/access-management.php';
require_once RCRM_DIR.'includes/finance-corporate/finance-corporate.php';

/**
 * Neutraliza temporariamente extensões que foram incorporadas ao CRM 4.1.0.
 * Elas podem permanecer instaladas durante o primeiro teste sem duplicar a interface.
 */
add_action('plugins_loaded',function(){
    if(class_exists('Recontar_Usuarios_Acessos')){
        $legacy=Recontar_Usuarios_Acessos::instance();
        remove_action('wp_enqueue_scripts',[$legacy,'enqueue_frontend'],99);
        remove_action('wp_footer',[$legacy,'inject_into_existing_page'],99);
        remove_action('admin_footer',[$legacy,'inject_into_existing_page']);
        remove_action('admin_menu',[$legacy,'admin_menu'],99);
    }
},9998);
add_action('admin_menu',function(){
    remove_submenu_page('recontar-crm','rfc-corporativo');
    remove_menu_page('rfc-corporativo');
},10000);

function rcrm_tables(){global $wpdb;return ['leads'=>$wpdb->prefix.'rcrm_leads','tasks'=>$wpdb->prefix.'rcrm_tasks','activity'=>$wpdb->prefix.'rcrm_activity','quotes'=>$wpdb->prefix.'rcrm_quotes','candidates'=>$wpdb->prefix.'rcrm_candidates','outreach'=>$wpdb->prefix.'rcrm_outreach','deal_meta'=>$wpdb->prefix.'rcrm_deal_meta'];}
function rcrm_install(){global $wpdb;require_once ABSPATH.'wp-admin/includes/upgrade.php';$c=$wpdb->get_charset_collate();$t=rcrm_tables();
 dbDelta("CREATE TABLE {$t['leads']} (
 id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
 company varchar(240) NOT NULL DEFAULT '', trade_name varchar(240) NOT NULL DEFAULT '', cnpj varchar(14) NOT NULL DEFAULT '', contact_name varchar(200) NOT NULL DEFAULT '', phone varchar(45) NOT NULL DEFAULT '', email varchar(190) NOT NULL DEFAULT '', city varchar(160) NOT NULL DEFAULT '', state varchar(2) NOT NULL DEFAULT '', cnae varchar(25) NOT NULL DEFAULT '', secondary_cnaes longtext NULL, tax_regime varchar(100) NOT NULL DEFAULT '', mei tinyint(1) NOT NULL DEFAULT 0, company_size varchar(40) NOT NULL DEFAULT '', opened_on date NULL, segment varchar(120) NOT NULL DEFAULT '', stage varchar(45) NOT NULL DEFAULT 'novo', source varchar(100) NOT NULL DEFAULT 'manual', score int NOT NULL DEFAULT 0, monthly_value decimal(12,2) NOT NULL DEFAULT 0, last_contact datetime NULL, next_contact datetime NULL, opt_out tinyint(1) NOT NULL DEFAULT 0, notes longtext NULL, fiscal_findings longtext NULL, extras longtext NULL, created_at datetime NOT NULL, updated_at datetime NOT NULL,
 PRIMARY KEY  (id), KEY cnpj_lookup (cnpj), KEY stage (stage), KEY next_contact (next_contact), KEY segment (segment)
 ) $c;");
 dbDelta("CREATE TABLE {$t['tasks']} (id bigint(20) unsigned NOT NULL AUTO_INCREMENT,lead_id bigint(20) unsigned NOT NULL DEFAULT 0,title varchar(220) NOT NULL, due_at datetime NOT NULL,status varchar(30) NOT NULL DEFAULT 'pendente',created_at datetime NOT NULL,PRIMARY KEY  (id),KEY due_at (due_at),KEY lead_id (lead_id)) $c;");
 dbDelta("CREATE TABLE {$t['activity']} (id bigint(20) unsigned NOT NULL AUTO_INCREMENT,lead_id bigint(20) unsigned NOT NULL DEFAULT 0,user_id bigint(20) unsigned NOT NULL DEFAULT 0,kind varchar(55) NOT NULL,note longtext NULL,created_at datetime NOT NULL,PRIMARY KEY  (id),KEY lead_id (lead_id)) $c;");
 dbDelta("CREATE TABLE {$t['quotes']} (id bigint(20) unsigned NOT NULL AUTO_INCREMENT,lead_id bigint(20) unsigned NOT NULL DEFAULT 0,details longtext NULL,monthly_value decimal(12,2) NOT NULL DEFAULT 0,setup_value decimal(12,2) NOT NULL DEFAULT 0,status varchar(35) NOT NULL DEFAULT 'rascunho',created_at datetime NOT NULL,PRIMARY KEY  (id),KEY lead_id (lead_id)) $c;");
 dbDelta("CREATE TABLE {$t['candidates']} (
 id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
 cnpj varchar(14) NOT NULL,
 company varchar(240) NOT NULL DEFAULT '',
 city varchar(160) NOT NULL DEFAULT '',
 cnae varchar(25) NOT NULL DEFAULT '',
 secondary_cnaes text NULL,
 opened_on date NULL,
 company_size varchar(80) NOT NULL DEFAULT '',
 tax_regime varchar(100) NOT NULL DEFAULT '',
 segment varchar(120) NOT NULL DEFAULT '',
 provider varchar(80) NOT NULL DEFAULT '',
 data_as_of date NULL,
 payload longtext NULL,
 status varchar(25) NOT NULL DEFAULT 'novo',
 lead_id bigint(20) unsigned NOT NULL DEFAULT 0,
 found_at datetime NOT NULL,
 updated_at datetime NOT NULL,
 PRIMARY KEY  (id), UNIQUE KEY cnpj_unique (cnpj), KEY status (status), KEY opened_on (opened_on), KEY status_opened (status,opened_on), KEY status_segment (status,segment), KEY status_porte (status,company_size), KEY status_cnae (status,cnae)
 ) $c;");
 dbDelta("CREATE TABLE {$t['outreach']} (
 id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
 lead_id bigint(20) unsigned NOT NULL,
 user_id bigint(20) unsigned NOT NULL DEFAULT 0,
 channel varchar(30) NOT NULL DEFAULT 'whatsapp',
 outcome varchar(35) NOT NULL DEFAULT 'abordado',
 template_kind varchar(35) NOT NULL DEFAULT '',
 note text NULL,
 diagnosis text NULL,
 followup_task_id bigint(20) unsigned NOT NULL DEFAULT 0,
 created_at datetime NOT NULL,
 PRIMARY KEY  (id),
 KEY lead_date (lead_id,created_at),
 KEY outcome_date (outcome,created_at),
 KEY created_at (created_at)
 ) $c;");
 dbDelta("CREATE TABLE {$t['deal_meta']} (
 lead_id bigint(20) unsigned NOT NULL,
 expected_monthly decimal(12,2) NOT NULL DEFAULT 0,
 expected_close date NULL,
 next_step varchar(240) NOT NULL DEFAULT '',
 loss_reason varchar(40) NOT NULL DEFAULT '',
 loss_detail text NULL,
 won_at datetime NULL,
 lost_at datetime NULL,
 updated_at datetime NOT NULL,
 PRIMARY KEY  (lead_id),
 KEY expected_close (expected_close),
 KEY loss_reason (loss_reason)
 ) $c;");
 add_option('rcrm_settings',['company_name'=>'RECONTAR CONTABILIDADE','default_message'=>'Olá, {responsavel}! Tudo bem? Sou da RECONTAR CONTABILIDADE. Trabalhamos com empresas da área de {segmento} e gostaria de saber se posso compartilhar algumas orientações úteis para a {empresa}.','base_fee'=>400,'employee_fee'=>65,'invoice_fee'=>0,'complexity_fee'=>100,'endpoint'=>'','api_token'=>'','target_cnaes'=>'','target_state'=>'DF']);
 if (false === get_option('rcrm_message_templates', false)) add_option('rcrm_message_templates', rcrm_default_scripts(), '', false);
 rcrm_ensure_page(); rcrm_register_routes(); flush_rewrite_rules(); update_option('rcrm_route_version', RCRM_VERSION);}
/** dbDelta on existing installations when the plugin is updated. */
add_action('init',function(){
 if (get_option('rcrm_db_version') !== RCRM_VERSION) {
  $old_version=(string)get_option('rcrm_db_version','0');
  // 4.4.1: adiciona o campo próprio de Diagnóstico à Central de Primeiras Abordagens.
  if (version_compare($old_version, '2.0.0', '<') || version_compare($old_version, '4.4.1', '<')) rcrm_install();
  // 4.9.0: campo extras dos leads (colunas criadas pela equipe na tabela). O CREATE dos leads está numa linha só, então o dbDelta não acrescenta colunas.
  global $wpdb; $lt=rcrm_tables()['leads'];
  if (!$wpdb->get_var($wpdb->prepare("SHOW COLUMNS FROM {$lt} LIKE %s",'extras'))) $wpdb->query("ALTER TABLE {$lt} ADD extras longtext NULL");
  update_option('rcrm_db_version',RCRM_VERSION,false);
 }
},12);
/** Creates an actual WordPress page, visible in Pages, also after ZIP replacement. */
function rcrm_ensure_page() {
 if (get_option('rcrm_page_checked_version') === RCRM_VERSION) return;
 $id = (int) get_option('rcrm_page_id', 0);
 $page = $id ? get_post($id) : null;
 if (!$page || $page->post_type !== 'page') {
  $page = get_page_by_path('crm', OBJECT, 'page');
  if (!$page) $page = get_page_by_path('CRM', OBJECT, 'page');
 }
 if ($page && $page->post_type === 'page') {
  $id = (int) $page->ID;
  if ($page->post_status !== 'publish') wp_update_post(['ID'=>$id,'post_status'=>'publish']);
  if (strpos((string)$page->post_content, '[recontar_crm]') === false) {
   // Preserve any page the owner has previously created; serve the app by ID.
   update_post_meta($id, '_rcrm_managed_page', '1');
  }
 } else {
  $id = wp_insert_post([
   'post_title'=>'CRM', 'post_name'=>'crm', 'post_status'=>'publish',
   'post_type'=>'page', 'post_content'=>'[recontar_crm]',
   'post_author'=>0, 'comment_status'=>'closed', 'ping_status'=>'closed'
  ], true);
  if (is_wp_error($id) || !$id) return;
  update_post_meta($id, '_rcrm_managed_page', '1');
 }
 update_option('rcrm_page_id', (int)$id);
 update_option('rcrm_page_checked_version', RCRM_VERSION);
}
add_action('init', 'rcrm_ensure_page', 20);
/** CNAEs prioritários informados pela RECONTAR em 15/10/2026.
 * Aplicação única: não interfere em alterações futuras do administrador. */
function rcrm_apply_initial_30_cnaes() {
    if (get_option('rcrm_cnaes_revision') === '20261015_30') return;
    $settings = get_option('rcrm_settings', []);
    if (!is_array($settings)) $settings = [];
    $settings['target_cnaes'] = implode("\n", [
        '8650003','8650002','8650004','6911701','7020400','8599604',
        '8599699','7311400','7319004','7319002','7410299','6201502',
        '8211300','8219999','9602502','8630504','7111100','7112000',
        '7500100','9313100','8591100','9602501','7420001','7420004',
        '6201501','6204000','6209100','8592903','4321500','4322302'
    ]);
    update_option('rcrm_settings', $settings);
    update_option('rcrm_cnaes_revision', '20261015_30', false);
}
add_action('init', 'rcrm_apply_initial_30_cnaes', 25);

/** 4.3.0 — remove a etapa visual legada "Respondeu" sem perder empresas existentes. */
function rcrm_migrate_stage_430() {
    if (get_option('rcrm_stage_revision') === '430') return;
    global $wpdb; $t=rcrm_tables();
    $wpdb->query("UPDATE {$t['leads']} SET stage='aguardando', updated_at='".esc_sql(current_time('mysql'))."' WHERE stage='respondeu'");
    update_option('rcrm_stage_revision','430',false);
}
add_action('init','rcrm_migrate_stage_430',26);


/**
 * 4.3.1 — saneia os Próximos follow-ups da Central de Primeiras Abordagens.
 * Reunião/proposta continuam em Tarefas/Agenda/Pipeline, mas não nesta lista.
 */
function rcrm_cleanup_outreach_followups_431() {
    if (get_option('rcrm_outreach_cleanup_revision') === '431') return;
    global $wpdb;
    $t = rcrm_tables();

    foreach ([$t['leads'], $t['tasks'], $t['outreach']] as $table) {
        if ($wpdb->get_var($wpdb->prepare("SHOW TABLES LIKE %s", $table)) !== $table) return;
    }

    $leads = $wpdb->get_results("SELECT id,company,trade_name,stage FROM {$t['leads']} ORDER BY id ASC", ARRAY_A);
    $contact_like = [
        $wpdb->esc_like('Follow-up comercial:').'%',
        $wpdb->esc_like('Primeiro contato:').'%',
        $wpdb->esc_like('Segundo contato:').'%',
        $wpdb->esc_like('Terceiro contato:').'%',
    ];

    foreach ($leads as $lead) {
        $lead_id = (int)$lead['id'];
        $name = substr((string)($lead['trade_name'] ?: $lead['company']), 0, 120);

        $latest_close = $wpdb->get_row($wpdb->prepare(
            "SELECT id,outcome,created_at FROM {$t['outreach']}
             WHERE lead_id=%d AND outcome IN ('reuniao','proposta','sem_interesse')
             ORDER BY created_at DESC,id DESC LIMIT 1",
            $lead_id
        ), ARRAY_A);

        $pending_contacts = $wpdb->get_results($wpdb->prepare(
            "SELECT id,title,due_at FROM {$t['tasks']}
             WHERE lead_id=%d AND status='pendente'
               AND (title LIKE %s OR title LIKE %s OR title LIKE %s OR title LIKE %s)
             ORDER BY due_at ASC,id ASC",
            $lead_id,$contact_like[0],$contact_like[1],$contact_like[2],$contact_like[3]
        ), ARRAY_A);

        if ($latest_close) {
            if ($pending_contacts) {
                $ids = array_map('intval', wp_list_pluck($pending_contacts,'id'));
                $wpdb->query("UPDATE {$t['tasks']} SET status='concluida' WHERE id IN (".implode(',',$ids).")");
            }

            $target='';
            if ($latest_close['outcome']==='reuniao') $target='negociacao';
            elseif ($latest_close['outcome']==='proposta') $target='proposta';
            elseif ($latest_close['outcome']==='sem_interesse') $target='perdido';

            if ($target && !in_array((string)$lead['stage'],['fechado','perdido'],true)) {
                rcrm_set_lead_stage($lead_id,$target,'Saneamento 4.3.1: Pipeline sincronizado com o encerramento das primeiras abordagens.');
            }
            continue;
        }

        if (!$pending_contacts) continue;

        $attempts=(int)$wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM {$t['outreach']}
             WHERE lead_id=%d AND outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta')",
            $lead_id
        ));

        if ($attempts>=3) {
            $ids=array_map('intval',wp_list_pluck($pending_contacts,'id'));
            $wpdb->query("UPDATE {$t['tasks']} SET status='concluida' WHERE id IN (".implode(',',$ids).")");
            continue;
        }

        $prefix=$attempts<=0?'Primeiro contato: ':($attempts===1?'Segundo contato: ':'Terceiro contato: ');
        $keep=array_shift($pending_contacts);
        $wpdb->update($t['tasks'],['title'=>$prefix.$name],['id'=>(int)$keep['id']]);

        if ($pending_contacts) {
            $ids=array_map('intval',wp_list_pluck($pending_contacts,'id'));
            $wpdb->query("UPDATE {$t['tasks']} SET status='concluida' WHERE id IN (".implode(',',$ids).")");
        }

        if (!empty($keep['due_at'])) {
            $wpdb->update($t['leads'],[
                'next_contact'=>substr((string)$keep['due_at'],0,10),
                'updated_at'=>current_time('mysql')
            ],['id'=>$lead_id]);
        }
    }

    update_option('rcrm_outreach_cleanup_revision','431',false);
}
add_action('init','rcrm_cleanup_outreach_followups_431',27);

/** 4.5.0 — simplifica o Pipeline e elimina etapas visuais redundantes. */
function rcrm_migrate_pipeline_450(){
    if(get_option('rcrm_pipeline_revision')==='450') return;
    global $wpdb; $t=rcrm_tables(); $now=esc_sql(current_time('mysql'));
    // Qualificado volta a Novo lead até existir contato real.
    $wpdb->query("UPDATE {$t['leads']} SET stage='novo', updated_at='{$now}' WHERE stage='qualificado'");
    // Diagnóstico deixa de ser etapa de funil e passa para Negociação.
    $wpdb->query("UPDATE {$t['leads']} SET stage='negociacao', updated_at='{$now}' WHERE stage='diagnostico'");
    // Aguardando resposta é absorvido pela etapa de contato em que a empresa realmente está.
    $rows=$wpdb->get_results("SELECT id FROM {$t['leads']} WHERE stage='aguardando'",ARRAY_A);
    foreach($rows as $row){
        $lead_id=(int)$row['id'];
        $attempts=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['outreach']} WHERE lead_id=%d AND outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta')",$lead_id));
        $target=$attempts>=3?'terceiro_contato':($attempts===2?'segundo_contato':($attempts===1?'primeiro_contato':'novo'));
        $wpdb->update($t['leads'],['stage'=>$target,'updated_at'=>current_time('mysql')],['id'=>$lead_id]);
    }
    update_option('rcrm_pipeline_revision','450',false);
}
add_action('init','rcrm_migrate_pipeline_450',28);


function rcrm_default_scripts(){
    return [
        ['id'=>'primeira_abordagem','title'=>'Primeira abordagem','segment'=>'Geral','vertical'=>'Geral','category'=>'Primeiro contato','channel'=>'WhatsApp','favorite'=>1,'active'=>1,'content'=>'Olá, {responsavel}! Tudo bem? Sou da RECONTAR CONTABILIDADE. Trabalhamos com empresas da área de {segmento} e gostaria de saber se posso compartilhar algumas orientações úteis para a {empresa}.'],
        ['id'=>'followup_gentil','title'=>'Follow-up gentil','segment'=>'Geral','vertical'=>'Geral','category'=>'Follow-up','channel'=>'WhatsApp','favorite'=>0,'active'=>1,'content'=>'Oi, {responsavel}! Passando para saber se você conseguiu ver minha mensagem anterior sobre a {empresa}. Se fizer sentido, posso te mostrar como atendemos negócios de {segmento} em {municipio}.'],
        ['id'=>'diagnostico_consultivo','title'=>'Convite para diagnóstico','segment'=>'Geral','vertical'=>'Geral','category'=>'Diagnóstico','channel'=>'WhatsApp','favorite'=>0,'active'=>1,'content'=>'Olá, {responsavel}! Tudo bem? Gostaria de conhecer melhor a rotina da {empresa} e entender se existe algum ponto contábil, tributário ou financeiro em que possamos ajudar. Posso te fazer algumas perguntas rápidas?']
    ];
}
function rcrm_normalize_script_item($item){
    if(!is_array($item)) return null;
    $id=sanitize_key($item['id'] ?? '');
    if($id==='') $id=sanitize_key('mensagem_'.wp_generate_password(10,false,false));
    $title=sanitize_text_field($item['title'] ?? 'Mensagem sem título');
    $segment=sanitize_text_field($item['segment'] ?? 'Geral');
    $vertical=sanitize_text_field($item['vertical'] ?? ($item['subsegment'] ?? 'Geral'));
    $category=sanitize_text_field($item['category'] ?? 'Primeiro contato');
    $channel=sanitize_text_field($item['channel'] ?? 'WhatsApp');
    $content=mb_substr(wp_check_invalid_utf8(str_replace(chr(0),'',str_replace('&amp;','&',(string)($item['content'] ?? '')))),0,8000); // texto puro: o app sempre mostra escapado
    $favorite=!empty($item['favorite']) ? 1 : 0;
    $extras=[]; // campos que a equipe criou no modelo
    foreach(array_slice((array)($item['extras'] ?? []),0,40,true) as $k=>$v){ $k=sanitize_key((string)$k); if($k!=='' && is_scalar($v) && (string)$v!=='') $extras[$k]=mb_substr(sanitize_text_field((string)$v),0,200); }
    $active=1; // todo modelo da lista pode ser usado
    return ['id'=>$id,'title'=>$title,'segment'=>$segment?:'Geral','vertical'=>$vertical?:'Geral','category'=>$category?:'Primeiro contato','channel'=>$channel?:'WhatsApp','favorite'=>$favorite,'active'=>$active,'content'=>$content,'extras'=>(object)$extras,'updated_at'=>preg_replace('/[^0-9 :-]/','',(string)($item['updated_at'] ?? ''))];
}
function rcrm_get_scripts(){
    $items=get_option('rcrm_message_templates',[]);
    if(!is_array($items) || !$items) $items=rcrm_default_scripts();
    $clean=[];
    foreach($items as $item){
        $normalized=rcrm_normalize_script_item($item);
        if($normalized) $clean[]=$normalized;
    }
    return array_values($clean);
}
function rcrm_save_scripts($items){
    $clean=[];
    foreach((array)$items as $item){
        $normalized=rcrm_normalize_script_item($item);
        if($normalized) $clean[]=$normalized;
    }
    update_option('rcrm_message_templates', array_values($clean), false);
    return array_values($clean);
}
/** 4.6.0 — consolida os modelos por segmento na biblioteca oficial sem apagar modelos existentes. */
function rcrm_migrate_message_library_460(){
    if(get_option('rcrm_message_library_revision')==='460') return;
    $items=rcrm_get_scripts();
    $by_id=[]; foreach($items as $item) $by_id[(string)$item['id']]=true;
    if(function_exists('rcrm_outreach_segment_templates')){
        foreach(rcrm_outreach_segment_templates() as $key=>$template){
            $id=sanitize_key('segmento_'.$key);
            if(isset($by_id[$id])) continue;
            $label=(string)($template['label'] ?? $template['short'] ?? ucfirst($key));
            $items[]=[
                'id'=>$id,
                'title'=>$label.' — abordagem inicial',
                'segment'=>$label,
                'vertical'=>$label,
                'category'=>'Primeiro contato',
                'channel'=>'WhatsApp',
                'favorite'=>0,
                'active'=>1,
                'content'=>str_replace(['{{nome}}','{{negocio}}','{{atividade}}'],['{responsavel}','{empresa}','{segmento}'],(string)($template['message'] ?? ''))
            ];
            $by_id[$id]=true;
        }
    }
    rcrm_save_scripts($items);
    update_option('rcrm_message_library_revision','460',false);
}
add_action('init','rcrm_migrate_message_library_460',35);

function rcrm_prepare_quote_row($row){
    if(!$row || !is_array($row)) return $row;
    $details=[];
    if(!empty($row['details'])){
        $decoded=json_decode((string)$row['details'], true);
        if(is_array($decoded)) $details=$decoded;
    }
    $row['details_data']=$details;
    return $row;
}

add_shortcode('recontar_crm', function() {
 if (!is_user_logged_in()) return '<p>Acesse sua conta para entrar no CRM.</p>';
 if (!rcrm_permission()) return '<p>Acesso restrito ao CRM.</p>';
 return '<div id="rcrm-root"></div>';
});
register_activation_hook(__FILE__,'rcrm_install');register_deactivation_hook(__FILE__,'flush_rewrite_rules');
function rcrm_register_routes(){ add_rewrite_rule('^comercial/?$','index.php?rcrm_page=1','top'); add_rewrite_rule('^CRM/?$','index.php?rcrm_page=1','top'); add_rewrite_rule('^crm/?$','index.php?rcrm_page=1','top'); }
add_action('init','rcrm_register_routes');
add_action('init',function(){ if(get_option('rcrm_route_version')!==RCRM_VERSION){ flush_rewrite_rules(false); update_option('rcrm_route_version',RCRM_VERSION); } },99);
add_filter('query_vars',function($v){$v[]='rcrm_page';return $v;});
/** Route detection without depending on permalink rewrite rules. */
function rcrm_is_page(){
 if (get_query_var('rcrm_page')) return true;
 if (is_page((int)get_option('rcrm_page_id',0)) && (int)get_option('rcrm_page_id',0) > 0) return true;
 $uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '';
 $path = rawurldecode((string) wp_parse_url($uri, PHP_URL_PATH));
 $base = (string) wp_parse_url(home_url('/'), PHP_URL_PATH);
 $relative = '/' . ltrim($path, '/');
 if ($base && $base !== '/') {
  $base = '/' . trim($base, '/');
  if ($relative !== $base && strpos($relative, $base . '/') !== 0) return false;
  $relative = substr($relative, strlen($base));
 }
 return preg_match('~^/(crm|comercial)/?$~i', $relative) === 1;
}
/** 4.7.2: o CRM mora em /comercial; /CRM e /crm (endereço antigo) redirecionam para lá. */
function rcrm_url(){ return home_url('/comercial'); }
add_action('template_redirect',function(){
 $path = rawurldecode((string) wp_parse_url(isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '', PHP_URL_PATH));
 if (!preg_match('~/crm/?$~i', $path) || !rcrm_is_page()) return;
 $q = isset($_SERVER['QUERY_STRING']) ? (string) $_SERVER['QUERY_STRING'] : '';
 wp_safe_redirect(rcrm_url() . ($q !== '' ? '?' . $q : ''), 301);
 exit;
},-1001);
function rcrm_permission(){return current_user_can('manage_options') || current_user_can('rcrm_access');}
add_action('template_redirect',function(){if(!rcrm_is_page())return;if(!is_user_logged_in()){auth_redirect();exit;}if(!rcrm_permission())wp_die('Acesso restrito ao CRM.',403);status_header(200);nocache_headers();echo '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RECONTAR | CRM Comercial</title>';wp_head();echo '</head><body class="rcrm-app-page"><div id="rcrm-root"></div>';wp_footer();echo '</body></html>';exit;},-1000);
add_action('admin_menu',function(){add_menu_page('RECONTAR CRM','RECONTAR CRM','manage_options','recontar-crm','rcrm_admin','dashicons-chart-area',27);});
function rcrm_admin(){if(isset($_POST['rcrm_save'])&&check_admin_referer('rcrm_settings')){$old=get_option('rcrm_settings',[]);foreach(['company_name','default_message','endpoint','api_token','target_cnaes'] as $k)$old[$k]=sanitize_textarea_field(wp_unslash($_POST[$k]??''));foreach(['base_fee','employee_fee','invoice_fee','complexity_fee'] as $k)$old[$k]=max(0,(float)($_POST[$k]??0)); $old['target_state']='DF';update_option('rcrm_settings',$old);echo '<div class="notice notice-success"><p>Configurações salvas.</p></div>';}$s=get_option('rcrm_settings',[]);echo '<div class="wrap"><h1>RECONTAR — CRM Comercial</h1><p><a class="button button-primary" href="'.esc_url(rcrm_url()).'" target="_blank">Abrir CRM</a></p><p>Área acessível somente a administradores ou usuários com a capacidade <code>rcrm_access</code>. A importação nacional de CNPJ e a API oficial do WhatsApp exigem configuração externa.</p><form method="post">';wp_nonce_field('rcrm_settings');foreach(['company_name'=>'Nome do escritório','default_message'=>'Modelo de mensagem (variáveis: {responsavel}, {empresa}, {segmento}, {municipio})','base_fee'=>'Honorário base (R$)','employee_fee'=>'Adicional por empregado (R$)','invoice_fee'=>'Adicional por nota (R$)','complexity_fee'=>'Adicional por nível de complexidade (R$)','endpoint'=>'URL de feed autorizado de CNPJs (JSON)','api_token'=>'Token do feed','target_cnaes'=>'CNAEs prioritários da RECONTAR (um código por linha, principal ou secundário)'] as $key=>$label){$val=$s[$key]??'';echo '<p><label><strong>'.esc_html($label).'</strong><br>';if(in_array($key,['default_message','target_cnaes'],true))echo '<textarea name="'.esc_attr($key).'" rows="'.($key==='target_cnaes'?'14':'4').'" cols="85">'.esc_textarea($val).'</textarea>';else echo '<input style="width:550px;max-width:100%" type="'.(in_array($key,['base_fee','employee_fee','invoice_fee','complexity_fee'],true)?'number':'text').'" step="0.01" name="'.esc_attr($key).'" value="'.esc_attr($val).'">';echo '</label></p>';}echo '<p><strong>Região de prospecção:</strong> Distrito Federal (DF) — fixa nesta versão.</p><button class="button button-primary" name="rcrm_save" value="1">Salvar</button></form><hr><h2>Fonte de dados e segurança</h2><p>O feed, quando configurado, deve ser um endpoint HTTPS controlado pela empresa que retorne uma lista JSON com até 500 empresas por execução. Não insira no WordPress arquivos completos da Receita Federal. A inclusão na base comercial não autoriza envio de mensagens em massa sem avaliação de LGPD e políticas do canal.</p></div>';}
/** Arquivos e configuração do CRM: usados pela página própria e pela página CRM do app (sem iframe). */
/** Versão no endereço dos arquivos: muda a cada versão do app, para o aparelho nunca usar um arquivo antigo guardado. */
function rcrm_asset_ver(){return defined('RCG_VERSION')?RCG_VERSION:RCRM_VERSION;}
function rcrm_front_assets(){
 $v=rcrm_asset_ver();
 $js=[['rcrm-js','crm.js',$v],['rcrm-outreach','abordagem.js',$v],['rcrm-management','gestao.js',$v],['rcrm-reports','relatorios.js',$v],['rcrm-proposals','propostas.js',$v],['rcrm-message-library','mensagens-biblioteca.js',$v],['rcrm-wa-ui','whatsapp.js',$v],['rcrm-admin-suite','administrative-suite.js',$v],['rcrm-finance-corporate','finance-corporate.js',$v]];
 $config=['rest'=>esc_url_raw(rest_url('rcrm/v1/')),'waRest'=>esc_url_raw(rest_url('rcrm-wa/v1/')),'nonce'=>wp_create_nonce('wp_rest'),'settings'=>array_diff_key(get_option('rcrm_settings',[]),['api_token'=>1]),'user'=>wp_get_current_user()->display_name,'site'=>home_url('/'),'adminUrl'=>admin_url('admin.php?page=recontar-crm-captacao'),'canScan'=>current_user_can('manage_options'),'canSystemAdmin'=>(current_user_can('manage_options')||current_user_can('rcrm_manage_access')),'canFinance'=>(current_user_can('manage_options')||current_user_can('rcrm_finance_access')),'access'=>function_exists('rcrm_user_access_map')?rcrm_user_access_map():[],'updaterActive'=>class_exists('RECONTAR_Technical_Updater'),'updaterUrl'=>admin_url('tools.php?page=recontar-technical-updater'),'pluginsUrl'=>admin_url('plugins.php'),'columns'=>get_option('rcrm_columns',['leads'=>[]])];
 return ['js'=>$js,'config'=>$config];
}
add_action('wp_enqueue_scripts',function(){if(!rcrm_is_page())return;wp_enqueue_style('rcrm-style',RCRM_URL.'assets/crm.css',[],rcrm_asset_ver());wp_dequeue_script('rcrm-sales');wp_deregister_script('rcrm-sales');$a=rcrm_front_assets();foreach($a['js'] as $i=>$x){wp_enqueue_script($x[0],RCRM_URL.'assets/'.$x[1],$i?['rcrm-js']:[],$x[2],true);}wp_localize_script('rcrm-js','RCRM',$a['config']);});
/** Para o app: endereços prontos dos scripts (em ordem), do CSS limitado à área do CRM e a configuração. */
function rcrm_app_assets(){
 if(!rcrm_permission())return null;
 $a=rcrm_front_assets();
 $f=RCRM_DIR.'assets/crm-app.css';
 return ['css'=>RCRM_URL.'assets/crm-app.css?ver='.rcrm_asset_ver(),'js'=>array_map(function($x){return RCRM_URL.'assets/'.$x[1].'?ver='.$x[2];},$a['js']),'config'=>$a['config']];
}

// 4.6.1 — força a biblioteca nova a vencer assets legados/caches de versões anteriores.
add_action('wp_enqueue_scripts',function(){
    if(!rcrm_is_page()) return;
    wp_dequeue_script('rcrm-sales');
    wp_deregister_script('rcrm-sales');
    $asset=RCRM_DIR.'assets/mensagens-biblioteca.js';
    $ver=file_exists($asset)?(string)filemtime($asset):RCRM_VERSION;
    if(!wp_script_is('rcrm-message-library','enqueued')){
        wp_enqueue_script('rcrm-message-library',RCRM_URL.'assets/mensagens-biblioteca.js',['rcrm-js'],$ver,true);
    }
},999);
function rcrm_log($lead,$kind,$note=''){global $wpdb;$t=rcrm_tables();$clean=sanitize_textarea_field($note);$wpdb->insert($t['activity'],['lead_id'=>(int)$lead,'user_id'=>get_current_user_id(),'kind'=>$kind,'note'=>$clean,'created_at'=>current_time('mysql')]);if(function_exists('rcrm_suite_audit'))rcrm_suite_audit('activity_'.$kind,'lead',(int)$lead,$clean);}
function rcrm_clean_lead($v,$existing=[]){$keys=['company','trade_name','cnpj','contact_name','phone','email','city','state','cnae','secondary_cnaes','tax_regime','company_size','segment','stage','source','notes','fiscal_findings','opened_on','next_contact'];$out=[];foreach($keys as $k){if(!array_key_exists($k,$v))continue;$s=(string)$v[$k];if($k==='cnpj')$s=preg_replace('/\D/','',$s);elseif($k==='email')$s=sanitize_email($s);elseif(in_array($k,['notes','fiscal_findings','secondary_cnaes'],true))$s=sanitize_textarea_field($s);else $s=sanitize_text_field($s);$out[$k]=$s;}if(isset($out['cnpj'])&&strlen($out['cnpj'])!==14)$out['cnpj']='';if(isset($out['stage'])){$aliases=['qualificado'=>'novo','aguardando'=>'primeiro_contato','diagnostico'=>'negociacao'];if(isset($aliases[$out['stage']]))$out['stage']=$aliases[$out['stage']];if(!in_array($out['stage'],['novo','primeiro_contato','segundo_contato','terceiro_contato','proposta','negociacao','fechado','perdido'],true))$out['stage']='novo';}foreach(['mei','opt_out'] as $k)if(isset($v[$k]))$out[$k]=empty($v[$k])?0:1;foreach(['score'] as $k)if(isset($v[$k]))$out[$k]=max(0,min(100,(int)$v[$k]));if(isset($v['monthly_value']))$out['monthly_value']=max(0,(float)$v['monthly_value']);foreach(['opened_on','next_contact'] as $k)if(array_key_exists($k,$out)&&$out[$k]==='')$out[$k]=null;if(isset($v['extras'])&&is_array($v['extras'])){$ex=[];foreach(array_slice($v['extras'],0,40,true) as $ek=>$ev){$ek=preg_replace('/[^a-z0-9_]/i','',(string)$ek);if($ek!==''&&is_scalar($ev))$ex[$ek]=mb_substr(sanitize_text_field((string)$ev),0,500);}$out['extras']=wp_json_encode($ex);}return $out;}
/** Priority is a transparent commercial heuristic, not a tax eligibility determination. */
/** A pontuação depende de quantos dias a empresa tem de aberta: recalcula uma vez por dia, contando até hoje. */
function rcrm_refresh_scores(){
 $hoje=current_time('Y-m-d');
 if(get_option('rcrm_scores_day')===$hoje)return;
 update_option('rcrm_scores_day',$hoje,false);
 global $wpdb;$t=rcrm_tables();
 foreach((array)$wpdb->get_results("SELECT * FROM {$t['leads']}",ARRAY_A) as $l){
  $s=rcrm_calculate_score($l);
  if($s!==(int)$l['score'])$wpdb->update($t['leads'],['score'=>$s],['id'=>(int)$l['id']]);
 }
}
function rcrm_calculate_score($v){
 if(!empty($v['opt_out']) || in_array($v['stage']??'', ['perdido','fechado'], true))return 0;
 $score=0; $segment=strtolower(remove_accents((string)($v['segment']??'')));
 $primary=['psicolog','odont','dentist','medic','estet','advog','consult','engenhar','tecnologia','software','marketing','infoprodut'];
 foreach($primary as $word)if(strpos($segment,$word)!==false){$score+=25;break;}
 $opened=$v['opened_on']??'';
 if($opened && preg_match('/^\d{4}-\d{2}-\d{2}$/',$opened)){
  $days=(int)floor((current_time('timestamp')-strtotime($opened.' 12:00:00'))/DAY_IN_SECONDS);
  if($days>=0&&$days<=15)$score+=25;elseif($days<=60&&$days>=0)$score+=15;
 }
 if(!empty($v['phone']))$score+=15;
 if(!empty($v['email']))$score+=5;
 if(!empty($v['contact_name']))$score+=10;
 if(!empty($v['city']))$score+=5;
 if(!empty($v['state']))$score+=5;
 if(!empty($v['company_size'])&&in_array(strtoupper((string)$v['company_size']),['ME','EPP','MICROEMPRESA','EMPRESA DE PEQUENO PORTE'],true))$score+=10;
 return min(100,$score);
}
/**
 * Atualiza a etapa comercial em um único ponto, mantendo score, auditoria e automações sincronizados.
 * Evita que módulos como Abordagens, WhatsApp e Negociações alterem o banco sem avisar o Pipeline.
 */
function rcrm_set_lead_stage($lead_id,$new_stage,$note=''){
 global $wpdb;$t=rcrm_tables();$lead_id=absint($lead_id);$new_stage=sanitize_key((string)$new_stage);
 $aliases=['qualificado'=>'novo','aguardando'=>'primeiro_contato','diagnostico'=>'negociacao'];if(isset($aliases[$new_stage]))$new_stage=$aliases[$new_stage];
 $allowed=['novo','primeiro_contato','segundo_contato','terceiro_contato','proposta','negociacao','fechado','perdido'];
 if(!$lead_id||!in_array($new_stage,$allowed,true))return new WP_Error('stage','Etapa comercial inválida.',['status'=>400]);
 $lead=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['leads']} WHERE id=%d",$lead_id),ARRAY_A);
 if(!$lead)return new WP_Error('missing','Empresa não encontrada.',['status'=>404]);
 $old_stage=(string)($lead['stage']??'novo');
 if($old_stage===$new_stage)return ['changed'=>false,'old_stage'=>$old_stage,'stage'=>$new_stage];
 $merged=$lead;$merged['stage']=$new_stage;
 $data=['stage'=>$new_stage,'score'=>rcrm_calculate_score($merged),'updated_at'=>current_time('mysql')];
 $ok=$wpdb->update($t['leads'],$data,['id'=>$lead_id]);
 if($ok===false)return new WP_Error('db','Não foi possível atualizar a etapa comercial.',['status'=>500]);
 if($note!=='')rcrm_log($lead_id,'etapa',sanitize_text_field($note));
 do_action('rcrm_lead_stage_changed',$lead_id,$old_stage,$new_stage);
 return ['changed'=>true,'old_stage'=>$old_stage,'stage'=>$new_stage];
}
function rcrm_upsert($raw,$id=0){
 global $wpdb;$t=rcrm_tables();$data=rcrm_clean_lead($raw);$previous=null;$old_stage='';
 if(!$id&&empty($data['company']))return new WP_Error('company','Informe a razão social.',['status'=>400]);
 if(!$id&&!empty($data['cnpj'])){$exists=$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE cnpj=%s",$data['cnpj']));if($exists)return new WP_Error('duplicate','Este CNPJ já existe no CRM.',['status'=>409]);}
 if($id){$previous=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['leads']} WHERE id=%d",$id),ARRAY_A);if(!$previous)return new WP_Error('missing','Empresa não encontrada.',['status'=>404]);$old_stage=(string)($previous['stage']??'');}
 if(!array_key_exists('score',$raw)){$data['score']=rcrm_calculate_score($id?array_merge($previous?:[],$data):$data);}
 $data['updated_at']=current_time('mysql');
 if($id){$ok=$wpdb->update($t['leads'],$data,['id'=>$id]);if($ok===false)return new WP_Error('db','Erro ao atualizar.',['status'=>500]);rcrm_log($id,'atualizacao','Ficha atualizada');$new_stage=(string)($data['stage']??$old_stage);if($new_stage!==$old_stage)do_action('rcrm_lead_stage_changed',$id,$old_stage,$new_stage);return $id;}
 $data['created_at']=current_time('mysql');$ok=$wpdb->insert($t['leads'],$data);if(!$ok)return new WP_Error('db','Erro ao cadastrar empresa.',['status'=>500]);$id=(int)$wpdb->insert_id;rcrm_log($id,'criacao','Empresa cadastrada');$new_stage=(string)($data['stage']??'novo');if($new_stage==='fechado')do_action('rcrm_lead_stage_changed',$id,'',$new_stage);return $id;
}
add_action('rest_api_init',function(){foreach(['summary','leads','tasks','activity','quotes','import','feed','feed-status','cnpj-lookup','log','scripts','columns'] as $path){$methods=in_array($path,['import','feed','log'],true)?'POST':'GET,POST';register_rest_route('rcrm/v1','/'.$path,['methods'=>$methods,'permission_callback'=>'rcrm_permission','callback'=>'rcrm_endpoint']);}register_rest_route('rcrm/v1','/lead/(?P<id>\d+)',['methods'=>'GET,POST,DELETE','permission_callback'=>'rcrm_permission','callback'=>'rcrm_endpoint']);register_rest_route('rcrm/v1','/quote/(?P<id>\d+)',['methods'=>'GET,POST,DELETE','permission_callback'=>'rcrm_permission','callback'=>'rcrm_endpoint']);register_rest_route('rcrm/v1','/script/(?P<id>[A-Za-z0-9_-]+)',['methods'=>'GET,POST,DELETE','permission_callback'=>'rcrm_permission','callback'=>'rcrm_endpoint']);});
function rcrm_endpoint(WP_REST_Request $r){global $wpdb;$t=rcrm_tables();rcrm_refresh_scores();$path=trim(str_replace('/rcrm/v1/','',$r->get_route()),'/');$method=$r->get_method();$body=$r->get_json_params();if(!is_array($body))$body=[];
 if($path==='summary'){$stages=$wpdb->get_results("SELECT stage,COUNT(*) as total,COALESCE(SUM(monthly_value),0) as value FROM {$t['leads']} GROUP BY stage",ARRAY_A);$today=current_time('Y-m-d H:i:s');$date=current_time('Y-m-d');return ['total'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']}"),'stages'=>$stages,'overdue'=>(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['tasks']} WHERE status='pendente' AND due_at < %s",$date.' 00:00:00')),'today'=>(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['tasks']} WHERE status='pendente' AND DATE(due_at)=%s",$date)),'won'=>(float)$wpdb->get_var("SELECT COALESCE(SUM(monthly_value),0) FROM {$t['leads']} WHERE stage='fechado'"),'negotiation'=>(float)$wpdb->get_var("SELECT COALESCE(SUM(monthly_value),0) FROM {$t['leads']} WHERE stage IN ('proposta','negociacao')"),'optout'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} WHERE opt_out=1"),'priority'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} WHERE score>=70 AND opt_out=0 AND stage NOT IN ('perdido','fechado')"),'recent'=>(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['leads']} WHERE created_at >= %s",date('Y-m-d H:i:s',strtotime('-15 days',current_time('timestamp')))))];}
 if($path==='leads'){if($method==='POST'){return rcrm_upsert($body);}$where='1=1';$params=[];if(!empty($r['stage'])){$where.=' AND stage=%s';$params[]=sanitize_key($r['stage']);}if(!empty($r['q'])){$where.=' AND (company LIKE %s OR trade_name LIKE %s OR cnpj LIKE %s OR segment LIKE %s)';$like='%'.$wpdb->esc_like(sanitize_text_field($r['q'])).'%';array_push($params,$like,$like,$like,$like);} $sql="SELECT * FROM {$t['leads']} WHERE $where ORDER BY score DESC,updated_at DESC LIMIT 300";return $wpdb->get_results($params?$wpdb->prepare($sql,$params):$sql,ARRAY_A);}
 if(strpos($path,'lead/')===0){$id=(int)$r['id'];if($method==='POST')return rcrm_upsert($body,$id);if($method==='DELETE'){$wpdb->delete($t['tasks'],['lead_id'=>$id]);$wpdb->delete($t['activity'],['lead_id'=>$id]);$wpdb->delete($t['quotes'],['lead_id'=>$id]);$wpdb->delete($t['deal_meta'],['lead_id'=>$id]);return ['deleted'=>(bool)$wpdb->delete($t['leads'],['id'=>$id])];}return $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['leads']} WHERE id=%d",$id),ARRAY_A)?:new WP_Error('missing','Não encontrado',['status'=>404]);}
 if($path==='tasks'){if($method==='POST'){if(isset($body['id'])){$wpdb->update($t['tasks'],['status'=>in_array($body['status']??'',['pendente','concluida'],true)?$body['status']:'pendente'],['id'=>(int)$body['id']]);return ['ok'=>true];}if(empty($body['title'])||empty($body['due_at']))return new WP_Error('invalid','Título e data obrigatórios',['status'=>400]);$wpdb->insert($t['tasks'],['lead_id'=>(int)($body['lead_id']??0),'title'=>sanitize_text_field($body['title']),'due_at'=>sanitize_text_field($body['due_at']),'status'=>'pendente','created_at'=>current_time('mysql')]);return ['id'=>$wpdb->insert_id];}return $wpdb->get_results("SELECT a.*,b.company FROM {$t['tasks']} a LEFT JOIN {$t['leads']} b ON a.lead_id=b.id ORDER BY (a.status='pendente') DESC,a.due_at ASC LIMIT 300",ARRAY_A);}
 if($path==='columns'){if($method==='POST'){$out=[];foreach((array)($body['leads']??[]) as $c){if(!is_array($c))continue;$k=preg_replace('/[^a-z0-9_]/i','',(string)($c['k']??''));$t=mb_substr(sanitize_text_field((string)($c['t']??'')),0,60);if($k&&$t)$out[]=['k'=>$k,'t'=>$t,'extra'=>!empty($c['extra'])];}update_option('rcrm_columns',['leads'=>array_slice($out,0,40)],false);}return get_option('rcrm_columns',['leads'=>[]]);}
 if($path==='activity')return $wpdb->get_results($wpdb->prepare("SELECT * FROM {$t['activity']} WHERE lead_id=%d ORDER BY id DESC LIMIT 80",(int)$r['lead_id']),ARRAY_A);
 if($path==='log'){rcrm_log((int)($body['lead_id']??0),sanitize_key($body['kind']??'nota'),$body['note']??'');if(($body['kind']??'')==='contato')$wpdb->update($t['leads'],['last_contact'=>current_time('mysql')],['id'=>(int)$body['lead_id']]);return ['ok'=>true];}
 if($path==='quotes'){if($method==='POST'){$lead=(int)($body['lead_id']??0);$status=sanitize_key($body['status']??'rascunho');if(!in_array($status,['rascunho','enviada','aceita','recusada','expirada'],true))$status='rascunho';$wpdb->insert($t['quotes'],['lead_id'=>$lead,'details'=>wp_json_encode($body),'monthly_value'=>max(0,(float)($body['monthly_value']??0)),'setup_value'=>max(0,(float)($body['setup_value']??0)),'status'=>$status,'created_at'=>current_time('mysql')]);if($lead)$wpdb->update($t['leads'],['monthly_value'=>max(0,(float)($body['monthly_value']??0))],['id'=>$lead]);return ['id'=>$wpdb->insert_id];}$rows=$wpdb->get_results("SELECT q.*,l.company,l.trade_name FROM {$t['quotes']} q LEFT JOIN {$t['leads']} l ON q.lead_id=l.id ORDER BY q.id DESC LIMIT 300",ARRAY_A);return array_map('rcrm_prepare_quote_row',$rows);}if(strpos($path,'quote/')===0){$id=(int)$r['id'];if($method==='DELETE'){return ['deleted'=>(bool)$wpdb->delete($t['quotes'],['id'=>$id])];}$row=$wpdb->get_row($wpdb->prepare("SELECT q.*,l.company,l.trade_name FROM {$t['quotes']} q LEFT JOIN {$t['leads']} l ON q.lead_id=l.id WHERE q.id=%d",$id),ARRAY_A);if(!$row)return new WP_Error('missing','Simulação não encontrada',['status'=>404]);if($method==='POST'){$lead=(int)($body['lead_id']??$row['lead_id']);$status=sanitize_key($body['status']??$row['status']);if(!in_array($status,['rascunho','enviada','aceita','recusada','expirada'],true))$status='rascunho';$wpdb->update($t['quotes'],['lead_id'=>$lead,'details'=>wp_json_encode($body),'monthly_value'=>max(0,(float)($body['monthly_value']??$row['monthly_value'])),'setup_value'=>max(0,(float)($body['setup_value']??$row['setup_value'])),'status'=>$status],['id'=>$id]);if($lead)$wpdb->update($t['leads'],['monthly_value'=>max(0,(float)($body['monthly_value']??$row['monthly_value']))],['id'=>$lead]);$row=$wpdb->get_row($wpdb->prepare("SELECT q.*,l.company,l.trade_name FROM {$t['quotes']} q LEFT JOIN {$t['leads']} l ON q.lead_id=l.id WHERE q.id=%d",$id),ARRAY_A);}return rcrm_prepare_quote_row($row);}if($path==='scripts'){if($method==='POST'){$items=rcrm_get_scripts();$item=rcrm_normalize_script_item(['id'=>sanitize_key('mensagem_'.wp_generate_password(10,false,false)),'title'=>$body['title']??'','segment'=>$body['segment']??'Geral','vertical'=>$body['vertical']??'Geral','category'=>$body['category']??'Primeiro contato','channel'=>$body['channel']??'WhatsApp','favorite'=>$body['favorite']??0,'active'=>$body['active']??1,'content'=>$body['content']??'']);if(!$item)return new WP_Error('invalid','Mensagem inválida.',['status'=>400]);$item['updated_at']=current_time('mysql');$items[]=$item;rcrm_save_scripts($items);return $item;}return rcrm_get_scripts();}if(strpos($path,'script/')===0){$id=sanitize_key($r['id']);$items=rcrm_get_scripts();$found=null;$index=null;foreach($items as $k=>$item){if(($item['id']??'')===$id){$found=$item;$index=$k;break;}}if(!$found)return new WP_Error('missing','Mensagem não encontrada',['status'=>404]);if($method==='DELETE'){array_splice($items,(int)$index,1);rcrm_save_scripts($items);return ['deleted'=>true];}if($method==='POST'){$candidate=array_merge($found,is_array($body)?$body:[],['id'=>$id,'updated_at'=>current_time('mysql')]);$found=rcrm_normalize_script_item($candidate);if(!$found)return new WP_Error('invalid','Mensagem inválida.',['status'=>400]);$items[(int)$index]=$found;rcrm_save_scripts($items);}return $found;}
 if($path==='import'){if(empty($body['rows'])||!is_array($body['rows']))return new WP_Error('invalid','Lista de empresas obrigatória',['status'=>400]);$rows=array_slice($body['rows'],0,500);$ok=0;$skip=0;foreach($rows as $row){if(!is_array($row))continue;$res=rcrm_upsert($row);if(is_wp_error($res))$skip++;else $ok++;}return ['imported'=>$ok,'skipped'=>$skip];}
 if($path==='feed'){return rcrm_fetch_feed();}
 if($path==='cnpj-lookup'){return rcrm_lookup_cnpj((string)($body['cnpj']??''));}
 if($path==='feed-status'){return ['region'=>'DF','configured'=>!empty(get_option('rcrm_settings',[])['endpoint']),'last'=>get_option('rcrm_last_feed',null),'next'=>wp_next_scheduled('rcrm_feed_event')?:null,'cnaes'=>array_values(array_filter(preg_split('/[\s,;]+/',(string)(get_option('rcrm_settings',[])['target_cnaes']??''))))];}
 return new WP_Error('not_found','Rota não encontrada',['status'=>404]);}
/** Normaliza códigos CNAE e aceita somente empresas com estabelecimento no Distrito Federal. */
function rcrm_digits($v){return preg_replace('/\D+/', '', (string)$v);}
function rcrm_prospect_filter($row,$settings){
 if(!is_array($row))return ['accepted'=>false,'reason'=>'invalid'];
 $uf=strtoupper(trim((string)($row['state']??$row['uf']??'')));
 if($uf!=='DF')return ['accepted'=>false,'reason'=>'outside_df'];
 $cnpj=rcrm_digits($row['cnpj']??'');
 if(!rcrm_valid_cnpj($cnpj))return ['accepted'=>false,'reason'=>'invalid_cnpj'];
 $targets=array_filter(array_unique(array_map('rcrm_digits',preg_split('/[\s,;]+/',(string)($settings['target_cnaes']??'')))));
 $primary=rcrm_digits($row['cnae']??$row['cnae_principal']??'');
 $secondary=$row['secondary_cnaes']??$row['cnaes_secundarios']??[];
 if(is_string($secondary))$secondary=preg_split('/[\s,;]+/',$secondary);
 if(!is_array($secondary))$secondary=[];
 $all=array_values(array_filter(array_merge([$primary],array_map('rcrm_digits',$secondary))));
 if($targets){$matched=false;foreach($all as $activity)foreach($targets as $target)if(strlen($target)>=2 && strpos($activity,$target)===0)$matched=true;if(!$matched)return ['accepted'=>false,'reason'=>'cnae_mismatch'];}
 $row['cnpj']=$cnpj;$row['state']='DF';$row['cnae']=$primary;
 $row['secondary_cnaes']=implode(', ',$secondary);
 $row['source']='feed_df';
 $row['tax_regime']=in_array($row['tax_regime']??'', ['Simples Nacional','SIMEI'],true)?$row['tax_regime']:'Não optante pelo Simples — a confirmar';
 return ['accepted'=>true,'row'=>$row];
}
/** Consulta cadastral individual: CNPJ.ws prioritária; BrasilAPI como contingência. */
function rcrm_lookup_cnpj($input){
 $cnpj=rcrm_digits($input);
 if(strlen($cnpj)!==14 || !rcrm_valid_cnpj($cnpj))return new WP_Error('invalid_cnpj','Informe um CNPJ válido.',['status'=>400]);
 $cache=get_transient('rcrm_cnpj_'.$cnpj);
 if(is_array($cache))return $cache;
 $providers=[
  ['name'=>'CNPJ.ws','url'=>'https://publica.cnpj.ws/cnpj/'.$cnpj,'kind'=>'cnpjws'],
  ['name'=>'BrasilAPI','url'=>'https://brasilapi.com.br/api/cnpj/v1/'.$cnpj,'kind'=>'brasilapi']
 ];
 $errors=[];$not_found=0;$limited=0;
 foreach($providers as $provider){
  $key='rcrm_provider_guard_'.($provider['kind']==='cnpjws'?'ws':'br');
  $guard=get_transient($key);
  if($guard){$errors[]=$provider['name'].': aguardando liberação do limite/indisponibilidade';continue;}
  // CNPJ.ws pública: 3 requisições por 60 segundos por IP. Reserva local conservadora.
  if($provider['kind']==='cnpjws'){
   $slot='rcrm_ws_request_window';
   $requests=get_transient($slot);
   if(!is_array($requests))$requests=[];
   $requests=array_values(array_filter($requests,function($t){return $t>time()-60;}));
   if(count($requests)>=2){$errors[]='CNPJ.ws: limite preventivo local (aguarde 60 segundos)';continue;}
   $requests[]=time();set_transient($slot,$requests,65);
  }
  $response=wp_safe_remote_get($provider['url'],['timeout'=>18,'redirection'=>1,'limit_response_size'=>350000,'headers'=>['Accept'=>'application/json','User-Agent'=>'RECONTAR-CRM/1.4.0']]);
  if(is_wp_error($response)){
   $errors[]=$provider['name'].': conexão falhou';set_transient($key,1,90);continue;
  }
  $code=(int)wp_remote_retrieve_response_code($response);
  if($code===404){$not_found++;$errors[]=$provider['name'].': não encontrado';continue;}
  if($code===429){$limited++;$errors[]=$provider['name'].': limite de consultas (429)';set_transient($key,1,65);continue;}
  if($code!==200){$errors[]=$provider['name'].': HTTP '.$code;if($code>=500)set_transient($key,1,90);continue;}
  $json=json_decode(wp_remote_retrieve_body($response),true);
  if(!is_array($json)){$errors[]=$provider['name'].': JSON inválido';continue;}
  $data=$provider['kind']==='cnpjws'?rcrm_map_cnpjws($json,$cnpj):rcrm_map_brasilapi($json,$cnpj);
  if(is_wp_error($data)){
   if($data->get_error_code()==='outside_df')return $data;
   $errors[]=$provider['name'].': '.$data->get_error_message();continue;
  }
  $result=['company'=>$data,'source'=>$provider['name'],'checked_at'=>current_time('mysql'),'note'=>'Cadastro consultado em fonte pública. Confirme situação fiscal e regime nos portais oficiais antes de orientar o cliente.'];
  set_transient('rcrm_cnpj_'.$cnpj,$result,12*HOUR_IN_SECONDS);
  return $result;
 }
 $detail=implode('; ',$errors);
 if($not_found===count($providers))return new WP_Error('not_found','CNPJ não localizado. '.$detail,['status'=>404]);
 return new WP_Error('provider_unavailable','Fontes cadastrais indisponíveis ou limitadas. '.$detail.'. Não houve cadastro automático. Aguarde antes de tentar novamente.',['status'=>503]);
}
function rcrm_cnpj_bool($val){
 if(is_bool($val))return $val;
 return in_array(strtoupper(trim((string)$val)),['S','SIM','TRUE','1','ATIVO'],true);
}
function rcrm_map_cnpjws($x,$cnpj){
 $e=$x['estabelecimento']??[];$sim=$x['simples']??[];
 if(!is_array($e)||rcrm_digits($e['cnpj']??'')!==$cnpj)return new WP_Error('bad_data','CNPJ da resposta não corresponde ao solicitado.');
 if(strtoupper((string)($e['estado']['sigla']??''))!=='DF')return new WP_Error('outside_df','Este estabelecimento não fica no Distrito Federal.',['status'=>422]);
 $secondary=[];foreach(($e['atividades_secundarias']??[]) as $item){$num=rcrm_digits($item['id']??'');if($num)$secondary[]=$num;}
 $main=rcrm_digits($e['atividade_principal']['id']??'');
 $mei=rcrm_cnpj_bool($sim['mei']??false);$simple=rcrm_cnpj_bool($sim['simples']??false);
 $phone=rcrm_digits((string)($e['ddd1']??'').(string)($e['telefone1']??''));
 $porte=$x['porte']['descricao']??'';
 $owner='';foreach(($x['socios']??[]) as $s){if(!empty($s['nome'])){$owner=sanitize_text_field($s['nome']);break;}}
 return ['company'=>(string)($x['razao_social']??''),'trade_name'=>(string)($e['nome_fantasia']??''),'cnpj'=>$cnpj,'contact_name'=>$owner,'phone'=>$phone,'email'=>(string)($e['email']??''),'city'=>(string)($e['cidade']['nome']??'Brasília'),'state'=>'DF','cnae'=>$main,'secondary_cnaes'=>implode(', ',array_unique($secondary)),'tax_regime'=>$mei?'SIMEI':($simple?'Simples Nacional':'Não optante pelo Simples — regime a confirmar'),'mei'=>$mei?1:0,'company_size'=>(string)$porte,'opened_on'=>rcrm_date_iso($e['data_inicio_atividade']??''),'source'=>'consulta_cnpjws'];
}
function rcrm_map_brasilapi($x,$cnpj){
 if(rcrm_digits($x['cnpj']??'')!==$cnpj)return new WP_Error('bad_data','CNPJ da resposta não corresponde ao solicitado.');
 if(strtoupper(trim((string)($x['uf']??'')))!=='DF')return new WP_Error('outside_df','Este estabelecimento não fica no Distrito Federal.',['status'=>422]);
 $sc=[];foreach(($x['cnaes_secundarios']??[]) as $item){$n=rcrm_digits(is_array($item)?($item['codigo']??''):$item);if($n)$sc[]=$n;}
 $mei=rcrm_cnpj_bool($x['opcao_pelo_mei']??false);$simple=rcrm_cnpj_bool($x['opcao_pelo_simples']??false);
 return ['company'=>(string)($x['razao_social']??''),'trade_name'=>(string)($x['nome_fantasia']??''),'cnpj'=>$cnpj,'phone'=>rcrm_digits($x['ddd_telefone_1']??''),'email'=>(string)($x['email']??''),'city'=>(string)($x['municipio']??'Brasília'),'state'=>'DF','cnae'=>rcrm_digits($x['cnae_fiscal']??''),'secondary_cnaes'=>implode(', ',array_unique($sc)),'tax_regime'=>$mei?'SIMEI':($simple?'Simples Nacional':'Não optante pelo Simples — regime a confirmar'),'mei'=>$mei?1:0,'company_size'=>(string)($x['porte']??''),'opened_on'=>rcrm_date_iso($x['data_inicio_atividade']??''),'source'=>'consulta_brasilapi'];
}
function rcrm_date_iso($input){$s=trim((string)$input);if(preg_match('~^(\d{2})/(\d{2})/(\d{4})$~',$s,$m))$s=$m[3].'-'.$m[2].'-'.$m[1];return preg_match('/^\d{4}-\d{2}-\d{2}$/',$s)?$s:'';}
function rcrm_valid_cnpj($cnpj){
 if(!preg_match('/^\d{14}$/',$cnpj)||preg_match('/^(\d)\1{13}$/',$cnpj))return false;
 for($length=12;$length<=13;$length++){
  $weights=$length===12?[5,4,3,2,9,8,7,6,5,4,3,2]:[6,5,4,3,2,9,8,7,6,5,4,3,2];$sum=0;
  for($j=0;$j<$length;$j++)$sum+=(int)$cnpj[$j]*$weights[$j];
  $digit=$sum%11<2?0:11-($sum%11);if($digit!==(int)$cnpj[$length])return false;
 }
 return true;
}
function rcrm_fetch_feed(){
 global $wpdb;
 $s=get_option('rcrm_settings',[]);$url=trim((string)($s['endpoint']??''));
 if(!$url||!wp_http_validate_url($url)||strtolower((string)wp_parse_url($url,PHP_URL_SCHEME))!=='https')return new WP_Error('feed','Configure um endpoint HTTPS válido em RECONTAR CRM > Configurações.',['status'=>400]);
 $headers=[];if(!empty($s['api_token']))$headers['Authorization']='Bearer '.$s['api_token'];
 $response=wp_safe_remote_get($url,['timeout'=>25,'headers'=>$headers,'limit_response_size'=>3000000,'redirection'=>2]);
 if(is_wp_error($response))return $response;
 if(wp_remote_retrieve_response_code($response)!==200)return new WP_Error('feed','Fonte indisponível (HTTP '.wp_remote_retrieve_response_code($response).').',['status'=>502]);
 $rows=json_decode(wp_remote_retrieve_body($response),true);if(isset($rows['companies']))$rows=$rows['companies'];
 if(!is_array($rows)||array_keys($rows)!==range(0,count($rows)-1))return new WP_Error('feed','JSON inválido: envie uma lista de empresas ou {"companies": [...]}.',['status'=>502]);
 $ok=0;$skipped=0;$outside=0;$cnae=0;$invalid=0;$dupe=0;
 foreach(array_slice($rows,0,500) as $row){
  $check=rcrm_prospect_filter($row,$s);
  if(!$check['accepted']){$skipped++;if($check['reason']==='outside_df')$outside++;elseif($check['reason']==='cnae_mismatch')$cnae++;else $invalid++;continue;}
  $row=$check['row'];$t=rcrm_tables();$exists=$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE cnpj=%s",$row['cnpj']));
  if($exists){$skipped++;$dupe++;continue;}
  $x=rcrm_upsert($row);if(is_wp_error($x)){$skipped++;$invalid++;}else $ok++;
 }
 $result=['date'=>current_time('mysql'),'imported'=>$ok,'skipped'=>$skipped,'outside_df'=>$outside,'cnae_mismatch'=>$cnae,'duplicates'=>$dupe,'invalid'=>$invalid,'received'=>min(count($rows),500),'total_in_source'=>count($rows),'state'=>'DF'];
 update_option('rcrm_last_feed',$result,false);return $result;
}
add_action('rcrm_feed_event',function(){ $settings=get_option('rcrm_settings',[]);if(!empty($settings['endpoint']))rcrm_fetch_feed();});
add_action('init',function(){if(!wp_next_scheduled('rcrm_feed_event'))wp_schedule_event(time()+600,'rcrm_fifteen_days','rcrm_feed_event');});
add_filter('cron_schedules',function($s){$s['rcrm_fifteen_days']=['interval'=>15*DAY_IN_SECONDS,'display'=>'A cada 15 dias'];return $s;});

require_once RCRM_DIR . 'includes/prospeccao-df.php';
require_once RCRM_DIR . 'includes/receita-oficial.php';
require_once RCRM_DIR . 'includes/formularios-site.php';
require_once RCRM_DIR . 'includes/fila-avancada.php';

require_once RCRM_DIR . 'includes/qualificacao.php';

// Módulo 1.8: interações comerciais registradas manualmente; nenhum envio automático.
require_once RCRM_DIR . 'includes/abordagens.php';
require_once RCRM_DIR . 'includes/negociacoes.php';
require_once RCRM_DIR . 'includes/inteligencia.php';

/** Responses with CRM data must not be cached by WordPress proxies or the browser. */
add_filter('rest_post_dispatch', function($response, $server, $request) {
    if ((strpos((string)$request->get_route(), '/rcrm/v1/') === 0 || strpos((string)$request->get_route(), '/rcrm-wa/v1/') === 0) && is_object($response) && method_exists($response, 'header')) {
        $response->header('Cache-Control', 'private, no-store, no-cache, max-age=0, must-revalidate');
        $response->header('Pragma', 'no-cache');
        $response->header('Expires', '0');
    }
    return $response;
}, 20, 3);

require_once RCRM_DIR.'includes/rotina.php';

require_once RCRM_DIR.'includes/roteiros-inteligentes.php';

require_once RCRM_DIR.'includes/propostas.php';

require_once RCRM_DIR.'includes/relatorios.php';
