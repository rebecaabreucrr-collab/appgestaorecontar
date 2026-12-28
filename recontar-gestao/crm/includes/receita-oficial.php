<?php
/**
 * RECONTAR — ponte segura para candidatos extraídos dos DADOS ABERTOS da RFB.
 * A hospedagem WordPress nunca baixa/processa os arquivos nacionais em ZIP.
 */
if (!defined('ABSPATH')) exit;

function rcrm_official_admin() {
    if (!current_user_can('manage_options')) wp_die('Sem permissão.');
    $cfg = rcrm_prospect_settings();
    $token_ready = (bool)get_option('rcrm_official_token_hash', '');
    $once = get_transient('rcrm_official_token_once_' . get_current_user_id());
    if ($once) delete_transient('rcrm_official_token_once_' . get_current_user_id());
    $last = get_option('rcrm_official_last', []);
    $codes = rcrm_discovery_cnaes();
    echo '<div class="wrap"><h1>RECONTAR — Captação oficial de CNPJs do DF</h1>';
    echo '<div class="notice notice-info inline"><p><strong>Sem API paga.</strong> O WordPress recebe apenas empresas do DF previamente filtradas a partir dos arquivos oficiais. O processamento nacional é executado em computador/servidor externo, porque os arquivos da Receita ocupam vários gigabytes. A instalação deste plugin, sozinha, não inicia downloads nem sincronizações.</p></div>';
    echo '<p><a href="' . esc_url(rcrm_url()) . '" class="button button-primary">Abrir CRM</a> <a href="' . esc_url(admin_url('admin.php?page=recontar-crm')) . '" class="button">Configurar CNAEs</a></p>';
    echo '<h2>1. Critérios de seleção</h2><form method="post" action="'.esc_url(admin_url('admin-post.php')).'">';
    echo '<input type="hidden" name="action" value="rcrm_official_save">'; wp_nonce_field('rcrm_official_save');
    echo '<table class="form-table"><tr><th>UF</th><td><strong>DF — fixa</strong></td></tr>';
    echo '<tr><th>CNAEs prioritários</th><td><code>' . esc_html(implode(', ', $codes) ?: 'Ainda não configurados') . '</code><p class="description">Apenas CNAEs configurados são aceitos; atividade principal OU secundária.</p></td></tr>';
    echo '<tr><th>Abertura recente</th><td><input type="number" min="15" max="180" name="recent_days" value="'.esc_attr((int)$cfg['recent_days']).'"> dias</td></tr>';
    echo '<tr><th>Porte</th><td><select name="size_filter">';
    foreach (['ME,EPP'=>'ME + EPP','ME'=>'Somente ME','EPP'=>'Somente EPP'] as $k=>$v) echo '<option value="'.esc_attr($k).'" '.selected($cfg['size_filter'],$k,false).'>'.esc_html($v).'</option>';
    echo '</select><p class="description">MEI com porte ME é identificado separadamente quando a base Simples estiver presente; não presumimos Lucro Presumido/Real.</p></td></tr></table>';
    submit_button('Salvar filtros'); echo '</form>';
    echo '<h2>2. Chave de importação protegida</h2>';
    echo '<p>Status: <strong>'.($token_ready?'chave gerada':'chave não gerada').'</strong>. A chave autentica exclusivamente a importação de candidatos. Não é uma chave de API paga.</p>';
    if ($once) echo '<div class="notice notice-warning inline"><p><strong>Copie agora: esta chave só aparece uma vez.</strong></p><p><input readonly type="text" style="width:620px;max-width:95%" value="'.esc_attr($once).'" onfocus="this.select()"></p><p>Cole no GitHub como segredo <code>RCRM_IMPORT_TOKEN</code> (repositório &gt; Settings &gt; Secrets and variables &gt; Actions &gt; New repository secret). Passo a passo em <code>crm/tools/COMO-USAR.txt</code>. Não envie esta chave por mensagem.</p></div>';
    echo '<form method="post" action="'.esc_url(admin_url('admin-post.php')).'"><input type="hidden" name="action" value="rcrm_official_token">';wp_nonce_field('rcrm_official_token');
    submit_button($token_ready?'Gerar uma nova chave (revoga a anterior)':'Gerar chave de importação','secondary');echo '</form>';
    echo '<h2>3. Atualização da base oficial</h2>';
    echo '<p><strong>Última importação:</strong> '.esc_html($last['date']??'Nenhuma').'. <strong>Competência:</strong> '.esc_html($last['month']??'—').'. <strong>Novos na fila:</strong> '.(int)($last['new']??0).' · Já existentes: '.(int)($last['existing']??0).'.</p>';
    echo '<p><strong>Recebimento seguro:</strong> <code>'.esc_html(rest_url('rcrm/v1/official-ingest')).'</code> (POST autenticado; nunca aberto ao público).</p>';
    echo '<p>Use o processador <code>crm/tools/receita_df_worker.py</code> fornecido junto do plugin (instruções em <code>crm/tools/COMO-USAR.txt</code>; dá para rodar de graça no GitHub Actions), em computador/servidor com Python 3.9+, conexão estável e espaço em disco. Baixe os ZIPs oficiais de <strong>Estabelecimentos0…9, Empresas0…9, Simples e Municipios</strong>. O processador produz apenas candidatos elegíveis e envia lotes de até 100 ao CRM.</p>';
    echo '<p><strong>Automação quinzenal:</strong> o processador deve ser executado pelo Agendador de Tarefas (Windows) ou cron (Linux), por exemplo a cada 15 dias. A publicação da Receita é periódica e a última competência disponível pode ser anterior à execução.</p>';
    echo '<p><a target="_blank" rel="noopener noreferrer" href="https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/dados-abertos/cadastros/cnpj">Origem: portal oficial de dados abertos do CNPJ</a></p>';
    echo '<div class="notice notice-warning inline"><p>Dados públicos não significam autorização irrestrita para marketing. Avalie finalidade, necessidade, transparência e opt-out antes de abordar contatos. Importação não envia WhatsApp.</p></div>';
    echo '</div>';
}
add_action('admin_post_rcrm_official_save', function () {
    if (!current_user_can('manage_options')) wp_die('Sem permissão.');
    check_admin_referer('rcrm_official_save');
    $old=rcrm_prospect_settings();
    $old['enabled']=0; // A execução externa não utiliza o cron/API paga antiga.
    $old['recent_days']=max(15,min(180,(int)($_POST['recent_days']??90)));
    $size=sanitize_text_field(wp_unslash($_POST['size_filter']??'ME,EPP'));
    $old['size_filter']=in_array($size,['ME,EPP','ME','EPP'],true)?$size:'ME,EPP';
    update_option('rcrm_discovery',$old,false);
    wp_safe_redirect(admin_url('admin.php?page=recontar-crm-captacao&saved=1'));exit;
});
add_action('admin_post_rcrm_official_token', function () {
    if (!current_user_can('manage_options')) wp_die('Sem permissão.');
    check_admin_referer('rcrm_official_token');
    $raw=bin2hex(random_bytes(32));
    update_option('rcrm_official_token_hash',hash('sha256',$raw),false);
    set_transient('rcrm_official_token_once_'.get_current_user_id(),$raw,120);
    wp_safe_redirect(admin_url('admin.php?page=recontar-crm-captacao&token=1'));exit;
});
function rcrm_official_stats() {
    $s=get_option('rcrm_official_last',[]);
    return is_array($s)?$s:[];
}
/** Confere a chave do processador (cabeçalho X-Recontar-Token ou Authorization: Bearer). */
function rcrm_official_auth(WP_REST_Request $request) {
    $expected=(string)get_option('rcrm_official_token_hash','');
    $header=(string)$request->get_header('X-Recontar-Token');
    if (!$header && preg_match('/^Bearer\s+(\S+)$/i',(string)$request->get_header('Authorization'),$m)) $header=$m[1];
    if (!$expected || strlen($header)<32 || !hash_equals($expected,hash('sha256',$header))) return new WP_Error('invalid_token','Credencial de importação inválida ou não configurada.',['status'=>401]);
    return true;
}
/** O processador busca aqui os CNAEs do CRM e a janela de abertura, para filtrar igual ao site. */
function rcrm_official_config(WP_REST_Request $request) {
    $ok=rcrm_official_auth($request);
    if (is_wp_error($ok)) return $ok;
    $cfg=rcrm_prospect_settings();
    return ['cnaes'=>rcrm_discovery_cnaes(),'recent_days'=>(int)$cfg['recent_days'],'size_filter'=>$cfg['size_filter'],'state'=>'DF'];
}
function rcrm_official_ingest(WP_REST_Request $request) {
    global $wpdb;
    $ok=rcrm_official_auth($request);
    if (is_wp_error($ok)) return $ok;
    if (strlen($request->get_body())>500000) return new WP_Error('too_large','Envie no máximo 100 empresas por lote (até 500 KB).',['status'=>413]);
    $x=$request->get_json_params();
    if(!is_array($x) || !isset($x['companies']) || !is_array($x['companies']) || count($x['companies'])>100 || count($x['companies'])===0) return new WP_Error('bad_payload','Envie JSON com companies (1 a 100 registros).',['status'=>400]);
    $month=(string)($x['month']??'');
    if(!preg_match('/^20\d{2}-(0[1-9]|1[0-2])$/',$month)) return new WP_Error('bad_month','Informe a competência YYYY-MM dos arquivos oficiais.',['status'=>400]);
    $targets=rcrm_discovery_cnaes();
    if(!$targets)return new WP_Error('no_cnaes','Configure os CNAEs prioritários nas configurações do CRM.',['status'=>422]);
    $cfg=rcrm_prospect_settings();
    $window=date('Y-m-d',strtotime('-'.(int)$cfg['recent_days'].' days',current_time('timestamp')));
    $today=current_time('Y-m-d');$stats=['date'=>current_time('mysql'),'month'=>$month,'received'=>count($x['companies']),'new'=>0,'existing'=>0,'invalid'=>0,'filtered'=>0,'source'=>'Receita Federal — Dados Abertos','data_as_of'=>null];
    $t=rcrm_tables();
    foreach($x['companies'] as $row){
        if(!is_array($row)){$stats['invalid']++;continue;}
        $cnpj=rcrm_digits($row['cnpj']??'');$primary=rcrm_digits($row['cnae']??'');
        if(!rcrm_valid_cnpj($cnpj) || !$primary || empty($row['company'])) {$stats['invalid']++;continue;}
        $second=$row['secondary_cnaes']??'';
        if(is_array($second))$second=implode(',',$second);
        $cnaes=array_merge([$primary],array_filter(array_map('rcrm_digits',preg_split('/[,;\s]+/',(string)$second))));
        $match='';foreach($cnaes as $c){foreach($targets as $target)if(strpos($c,$target)===0){$match=$c;break 2;}}
        $date=rcrm_date_iso($row['opened_on']??'');
        $porte=(string)($row['company_size']??'');
        $allowed=$cfg['size_filter']==='ME,EPP'?['ME','EPP']:[$cfg['size_filter']];
        if(strtoupper((string)($row['state']??''))!=='DF' || $match==='' || !in_array($porte,$allowed,true) || !$date || $date<$window || $date>$today || !in_array((string)($row['registration_status']??''),['02','2','ATIVA'],true)) {$stats['filtered']++;continue;}
        if($wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE cnpj=%s LIMIT 1",$cnpj))){$stats['existing']++;continue;}
        $cand=$wpdb->get_row($wpdb->prepare("SELECT id,status FROM {$t['candidates']} WHERE cnpj=%s LIMIT 1",$cnpj),ARRAY_A);
        $refresh=$cand && $cand['status']==='novo'; // ainda na fila: atualiza com os dados mais novos da Receita
        if($cand && !$refresh){$stats['existing']++;continue;}
        // Campos de regime obtidos exclusivamente de Simples.zip, não inferidos.
        $opt=(string)($row['simples_option']??'');$mei=(string)($row['mei_option']??'');
        $reg=$mei==='S'?'SIMEI':($opt==='S'?'Simples Nacional':($opt==='N'?'Não optante pelo Simples — regime a confirmar':'Simples/SIMEI — a confirmar'));
        $norm=['cnpj'=>$cnpj,'company'=>sanitize_text_field($row['company']),'trade_name'=>sanitize_text_field($row['trade_name']??''),'city'=>sanitize_text_field($row['city']??'Brasília'),'state'=>'DF','cnae'=>$primary,'secondary_cnaes'=>implode(', ',array_unique($cnaes)),'company_size'=>$porte,'opened_on'=>$date,'tax_regime'=>$reg,'mei'=>$mei==='S'?1:0,'segment'=>rcrm_discovery_segment($match),'phone'=>rcrm_digits($row['phone']??''),'email'=>sanitize_email($row['email']??''),'source'=>'rfb_dados_abertos','notes'=>'Dados abertos da RFB, competência '.$month.'. Validar situação e optantes antes de orientar clientes.'];
        if($refresh){
            $wpdb->update($t['candidates'],['company'=>$norm['company'],'city'=>$norm['city'],'cnae'=>$primary,'opened_on'=>$date,'company_size'=>$porte,'tax_regime'=>$reg,'segment'=>$norm['segment'],'payload'=>wp_json_encode($norm),'updated_at'=>current_time('mysql')],['id'=>(int)$cand['id']]);
            $stats['updated']=($stats['updated']??0)+1;continue;
        }
        $ok=$wpdb->insert($t['candidates'],[
            'cnpj'=>$cnpj,'company'=>$norm['company'],'city'=>$norm['city'],'cnae'=>$primary,'secondary_cnaes'=>('|'.implode('|',array_values(array_unique(array_filter(array_map('rcrm_digits',preg_split('/[,;\s]+/',(string)$second)))))).'|'),'opened_on'=>$date,
            'company_size'=>$porte,'tax_regime'=>$reg,'segment'=>$norm['segment'],'provider'=>'Receita Federal',
            'data_as_of'=>null,'payload'=>wp_json_encode($norm),'status'=>'novo','found_at'=>current_time('mysql'),'updated_at'=>current_time('mysql')]);
        if($ok)$stats['new']++;else $stats['invalid']++;
    }
    $prior=rcrm_official_stats();
    if(($prior['month']??'')===$month){
        foreach(['received','new','existing','invalid','filtered','updated'] as $key) $stats[$key]=(int)($stats[$key]??0)+(int)($prior[$key]??0);
    }
    update_option('rcrm_official_last',$stats,false);
    return array_merge(['ok'=>true],$stats);
}
add_action('rest_api_init',function(){
    register_rest_route('rcrm/v1','/official-config',['methods'=>'GET','permission_callback'=>'__return_true','callback'=>'rcrm_official_config']);
    register_rest_route('rcrm/v1','/official-ingest',[
        'methods'=>'POST','permission_callback'=>'__return_true',
        'callback'=>'rcrm_official_ingest'
    ]);
});
