<?php
/**
 * RECONTAR CRM 1.5 — fila de revisão de candidatos e configuração oficial.
 * A integração de API comercial legada foi desativada nesta versão.
 * A aprovação individual é necessária antes de criar um lead comercial.
 */
if (!defined('ABSPATH')) exit;

function rcrm_prospect_settings() {
    return wp_parse_args(get_option('rcrm_discovery', []), [
        'enabled' => 0,
        'recent_days' => 90,
        'max_pages' => 1,
        'size_filter' => 'ME,EPP',
    ]);
}

add_action('admin_menu', function () {
    add_submenu_page('recontar-crm', 'Captação DF', 'Captação DF', 'manage_options', 'recontar-crm-captacao', 'rcrm_discovery_admin');
}, 20);

function rcrm_discovery_admin() { rcrm_official_admin(); }

// Compatibilidade com antigos formulários: nunca reativar API de busca paga.
add_action('admin_post_rcrm_save_discovery', function () {
    if (!current_user_can('manage_options')) wp_die('Sem permissão.');
    check_admin_referer('rcrm_save_discovery');
    wp_safe_redirect(admin_url('admin.php?page=recontar-crm-captacao')); exit;
});

/** CNAEs prioritários: até 100 códigos, incluindo principal ou secundários. */
function rcrm_discovery_cnaes() {
    $settings = get_option('rcrm_settings', []);
    $raw = preg_split('/[\s,;]+/', (string)($settings['target_cnaes'] ?? ''));
    $codes = [];
    foreach ($raw as $value) {
        $value = rcrm_digits($value);
        if (preg_match('/^\d{2,7}$/', $value)) $codes[$value] = $value;
    }
    return array_slice(array_values($codes), 0, 100);
}

function rcrm_discovery_segment($cnae) {
    $c = rcrm_digits($cnae);
    $map = ['86'=>'Saúde', '87'=>'Saúde e assistência', '88'=>'Assistência social', '69'=>'Advocacia e serviços profissionais', '62'=>'Tecnologia', '63'=>'Tecnologia e informação', '70'=>'Consultoria', '71'=>'Engenharia e arquitetura', '73'=>'Marketing e publicidade', '74'=>'Serviços especializados', '85'=>'Educação', '96'=>'Estética e cuidados pessoais'];
    foreach ($map as $prefix => $label) if (strpos($c, $prefix) === 0) return $label;
    return 'Prestação de serviços';
}

/** Mapeia perfil BASIC conforme campos documentados. Sem inventar contatos ou regime do lucro. */
function rcrm_cnpjia_to_lead($row) {
    if (!is_array($row)) return new WP_Error('bad_row', 'Dados de empresa inválidos.');
    $cnpj = rcrm_digits($row['cnpj'] ?? '');
    if (!rcrm_valid_cnpj($cnpj)) return new WP_Error('bad_cnpj', 'CNPJ inválido na fonte.');
    $addr = $row['endereco'] ?? [];
    if (!is_array($addr) || strtoupper((string)($addr['uf'] ?? '')) !== 'DF') return new WP_Error('outside_df', 'Estabelecimento fora do DF.');
    $status = $row['situacao_cadastral'] ?? [];
    if (is_array($status) && isset($status['codigo']) && str_pad((string)$status['codigo'],2,'0',STR_PAD_LEFT) !== '02') return new WP_Error('inactive', 'Empresa não está ativa.');
    $cnae = rcrm_digits($row['cnae_fiscal']['codigo'] ?? '');
    $secondaries = [];
    foreach ((array)($row['cnaes_secundarios'] ?? []) as $sc) {
        $code = rcrm_digits(is_array($sc) ? ($sc['codigo'] ?? '') : $sc);
        if ($code) $secondaries[] = $code;
    }
    $targets = rcrm_discovery_cnaes();
    if (!$targets) return new WP_Error('no_cnae', 'Configure os CNAEs-alvo antes de consultar.');
    $matches = false; $matched_activity = $cnae;
    foreach (array_merge([$cnae], $secondaries) as $activity) foreach ($targets as $prefix) {
        if (strpos($activity, $prefix) === 0) { $matches = true; $matched_activity = $activity; break 2; }
    }
    if (!$matches) return new WP_Error('cnae', 'CNAE fora dos segmentos selecionados.');
    $opened = rcrm_date_iso($row['data_inicio_atividade'] ?? '');
    $port = $row['porte']['descricao'] ?? '';
    $mei = !empty($row['mei']['optante']);
    $simples_status = $row['simples']['optante'] ?? null;
    $simples = $simples_status === true;
    return [
        'company' => (string)($row['razao_social'] ?? ''),
        'trade_name' => (string)($row['nome_fantasia'] ?? ''),
        'cnpj' => $cnpj,
        'state' => 'DF',
        'city' => (string)($addr['municipio'] ?? 'Brasília'),
        'cnae' => $cnae,
        'secondary_cnaes' => implode(', ', array_unique($secondaries)),
        'tax_regime' => $mei ? 'SIMEI' : ($simples ? 'Simples Nacional' : ($simples_status === false ? 'Não optante pelo Simples — regime a confirmar' : 'Opção pelo Simples — não informada')),
        'mei' => $mei ? 1 : 0,
        'company_size' => (string)$port,
        'opened_on' => $opened,
        'segment' => rcrm_discovery_segment($matched_activity),
        'source' => 'cnpjia_df',
        'notes' => 'Origem: busca cadastral pública via provedor cnpj.ia.br. Dados sujeitos à data da base; validar antes de abordar.',
    ];
}

function rcrm_discovery_status() {
    global $wpdb; $t=rcrm_tables(); $s=rcrm_prospect_settings();
    return [
        'source'=>'Receita Federal — Dados Abertos',
        'configured'=>(bool)get_option('rcrm_official_token_hash',''),
        'enabled'=>false,
        'cnaes'=>rcrm_discovery_cnaes(),
        'recent_days'=>(int)$s['recent_days'],
        'max_per_run'=>0,
        'pending'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['candidates']} WHERE status='novo'"),
        'last'=>rcrm_official_stats(),
        'next'=>null,
        'can_scan'=>false,
        'setup_url'=>admin_url('admin.php?page=recontar-crm-captacao'),
    ];
}

/** Consulta controlada: 1-5 páginas (até 20 registros cada) por execução.
 * Não executa sem opção habilitada no cron ou sem chave + CNAE.
 */
function rcrm_discovery_scan($manual = false) {
    return new WP_Error('external_worker','A busca oficial utiliza processador externo. Configure-o em WordPress → RECONTAR CRM → Captação DF. Não há serviço de busca pago ativo.',['status'=>409]);
}

/** Fila: leitura, aprovação e descarte individual (sem disparos externos). */
add_action('rest_api_init', function () {
    register_rest_route('rcrm/v1','/candidates', ['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>'rcrm_candidates_advanced']);;
    register_rest_route('rcrm/v1','/discovery-status', ['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>'rcrm_discovery_status']);
    register_rest_route('rcrm/v1','/discovery-scan', ['methods'=>'POST','permission_callback'=>function(){return current_user_can('manage_options');},'callback'=>function(){return rcrm_discovery_scan(true);}]);
    register_rest_route('rcrm/v1','/candidate/(?P<id>\d+)/(?P<action>approve|discard)', ['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($request){
        global $wpdb;$t=rcrm_tables();$id=(int)$request['id'];$action=(string)$request['action'];
        $candidate=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['candidates']} WHERE id=%d",$id),ARRAY_A);
        if(!$candidate)return new WP_Error('missing','Candidato não encontrado.',['status'=>404]);
        if($candidate['status']!=='novo')return new WP_Error('processed','Esse candidato já foi processado.',['status'=>409]);
        if($action==='discard'){$wpdb->update($t['candidates'],['status'=>'descartado','updated_at'=>current_time('mysql')],['id'=>$id]);return ['ok'=>true,'status'=>'descartado'];}
        $data=json_decode((string)$candidate['payload'],true);
        if(!is_array($data))return new WP_Error('invalid','Dados do candidato indisponíveis.',['status'=>500]);
        // Preserva no histórico do lead a revisão manual, sem alterar a ficha original da RFB.
        if(!empty($data['review_note'])) {
            $prior_note = trim((string)($data['notes']??''));
            $data['notes'] = trim($prior_note . "\nRevisão comercial: " . (string)$data['review_note']);
        }
        $exists=$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE cnpj=%s LIMIT 1",$candidate['cnpj']));
        $lead=$exists?(int)$exists:rcrm_upsert($data);
        if(is_wp_error($lead))return $lead;
        $wpdb->update($t['candidates'],['status'=>'cadastrado','lead_id'=>(int)$lead,'updated_at'=>current_time('mysql')],['id'=>$id]);
        return ['ok'=>true,'status'=>'cadastrado','lead_id'=>(int)$lead,'already_existed'=>(bool)$exists];
    }]);
});
// A integração paga anterior foi desativada; processamento oficial ocorre fora do WordPress.
