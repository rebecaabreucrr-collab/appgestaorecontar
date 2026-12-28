<?php
/** RECONTAR CRM — WhatsApp Cloud API / Inbox comercial (2.7.0). Coexistência, atendimento individual e sem disparos em massa. */
if (!defined('ABSPATH')) exit;

function rcrm_wa_tables() {
    global $wpdb;
    return ['chats' => $wpdb->prefix . 'rcrm_wa_chats', 'messages' => $wpdb->prefix . 'rcrm_wa_messages', 'contacts' => $wpdb->prefix . 'rcrm_wa_contacts', 'queue' => $wpdb->prefix . 'rcrm_wa_queue'];
}
function rcrm_wa_install() {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $t=rcrm_wa_tables(); $c=$wpdb->get_charset_collate();
    dbDelta("CREATE TABLE {$t['chats']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        contact_wa_id varchar(32) NOT NULL,
        contact_name varchar(190) NOT NULL DEFAULT '',
        lead_id bigint(20) unsigned NOT NULL DEFAULT 0,
        last_incoming_at datetime NULL,
        last_message_at datetime NOT NULL,
        last_message_preview varchar(500) NOT NULL DEFAULT '',
        last_message_direction varchar(16) NOT NULL DEFAULT '',
        unread_count int NOT NULL DEFAULT 0,
        last_read_at datetime NULL,
        pinned tinyint(1) NOT NULL DEFAULT 0,
        archived tinyint(1) NOT NULL DEFAULT 0,
        internal_note text NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY contact_wa_id (contact_wa_id),
        KEY lead_id (lead_id),
        KEY last_message_at (last_message_at),
        KEY inbox_order (archived,pinned,last_message_at)
    ) $c;");
    dbDelta("CREATE TABLE {$t['messages']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        chat_id bigint(20) unsigned NOT NULL,
        wa_message_id varchar(190) NOT NULL,
        direction varchar(16) NOT NULL,
        message_type varchar(32) NOT NULL DEFAULT 'text',
        body text NULL,
        delivery_status varchar(32) NOT NULL DEFAULT '',
        status_detail text NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY wa_message_id (wa_message_id),
        KEY chat_id_date (chat_id,created_at)
    ) $c;");
    dbDelta("CREATE TABLE {$t['contacts']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        contact_wa_id varchar(32) NOT NULL,
        full_name varchar(190) NOT NULL DEFAULT '',
        first_name varchar(120) NOT NULL DEFAULT '',
        active tinyint(1) NOT NULL DEFAULT 1,
        updated_at datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY contact_wa_id (contact_wa_id),
        KEY active (active)
    ) $c;");
    dbDelta("CREATE TABLE {$t['queue']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        event_field varchar(40) NOT NULL DEFAULT '',
        payload longtext NOT NULL,
        status varchar(20) NOT NULL DEFAULT 'pending',
        attempts int NOT NULL DEFAULT 0,
        created_at datetime NOT NULL,
        processed_at datetime NULL,
        last_error text NULL,
        PRIMARY KEY  (id),
        KEY status_created (status,created_at)
    ) $c;");
    // Preenche a prévia das conversas antigas sem alterar histórico nem contadores de leitura.
    $existing=$wpdb->get_results("SELECT id FROM {$t['chats']} WHERE last_message_preview='' LIMIT 500",ARRAY_A);
    foreach($existing as $row){$last=$wpdb->get_row($wpdb->prepare("SELECT body,direction FROM {$t['messages']} WHERE chat_id=%d ORDER BY id DESC LIMIT 1",(int)$row['id']),ARRAY_A);if($last)$wpdb->update($t['chats'],['last_message_preview'=>rcrm_wa_preview($last['body']??''),'last_message_direction'=>sanitize_key($last['direction']??'')],['id'=>(int)$row['id']]);}
    update_option('rcrm_wa_db_version', '2.7.0', false);
}
add_action('init',function(){if(get_option('rcrm_wa_db_version')!=='2.7.0')rcrm_wa_install();},35);

/** Encrypt secrets at rest using WordPress salts and OpenSSL AES-GCM; fail closed if unavailable. */
function rcrm_wa_crypt_key(){return hash('sha256',wp_salt('auth').'|'.wp_salt('secure_auth'),true);}
function rcrm_wa_encrypt($value) {
    if(!function_exists('openssl_encrypt'))return new WP_Error('no_crypto','OpenSSL não disponível no servidor. Não foi possível armazenar credenciais com segurança.');
    try {$iv=random_bytes(12);}catch(Throwable $e){return new WP_Error('no_random','Não foi possível gerar nonce criptográfico.');}
    $tag='';$cipher=openssl_encrypt((string)$value,'aes-256-gcm',rcrm_wa_crypt_key(),OPENSSL_RAW_DATA,$iv,$tag,'rcrm-wa-2.2.0');
    return $cipher===false?new WP_Error('crypto','Falha na criptografia.'):base64_encode($iv.$tag.$cipher);
}
function rcrm_wa_decrypt($encoded) {
    if(!$encoded || !function_exists('openssl_decrypt'))return '';
    $raw=base64_decode((string)$encoded,true);if($raw===false||strlen($raw)<28)return '';
    $plaintext=openssl_decrypt(substr($raw,28),'aes-256-gcm',rcrm_wa_crypt_key(),OPENSSL_RAW_DATA,substr($raw,0,12),substr($raw,12,16),'rcrm-wa-2.2.0');
    return is_string($plaintext)?$plaintext:'';
}
function rcrm_wa_config(){
    $c=get_option('rcrm_wa_options',[]);if(!is_array($c))$c=[];
    $c['token']=defined('RCRM_WA_ACCESS_TOKEN')?(string)RCRM_WA_ACCESS_TOKEN:rcrm_wa_decrypt($c['access_enc']??'');
    $c['secret']=defined('RCRM_WA_APP_SECRET')?(string)RCRM_WA_APP_SECRET:rcrm_wa_decrypt($c['secret_enc']??'');
    $c['verify_token']=$c['verify_token']??'';
    $c['mode']=$c['mode']??'disabled';
    $c['app_id']=$c['app_id']??'1293593519566101';
    $c['config_id']=$c['config_id']??'1129515682893569';
    return $c;
}
function rcrm_wa_ready($c){
    return !empty($c['phone_id'])&&!empty($c['token'])&&!empty($c['secret'])&&!empty($c['verify_token'])&&($c['mode']??'disabled')==='active'&&!empty($c['coexistence_verified_at'])&&(time()-(int)$c['coexistence_verified_at']<86400);
}
function rcrm_wa_admin_page(){
    if(!current_user_can('manage_options'))wp_die('Acesso restrito.');
    $notice='';$error='';$c=rcrm_wa_config();
    if(empty($c['verify_token'])){ $settings=get_option('rcrm_wa_options',[]);if(!is_array($settings))$settings=[];$settings['verify_token']=wp_generate_password(38,false,false);update_option('rcrm_wa_options',$settings,false);$c=rcrm_wa_config(); }
    if(isset($_POST['rcrm_wa_regen_verify'])){
        check_admin_referer('rcrm_wa_settings');
        $settings=get_option('rcrm_wa_options',[]);if(!is_array($settings))$settings=[];
        $settings['verify_token']=wp_generate_password(48,false,false);
        update_option('rcrm_wa_options',$settings,false);
        $notice='Novo Webhook Verify Token gerado. Copie o novo valor para a Meta; o anterior deixou de ser válido para a verificação.';
        $c=rcrm_wa_config();
    }
    if(isset($_POST['rcrm_wa_save'])){
        check_admin_referer('rcrm_wa_settings');
        $raw=wp_unslash($_POST);$save=get_option('rcrm_wa_options',[]);if(!is_array($save))$save=[];
        $new_phone=preg_replace('/\D/','',(string)($raw['phone_id']??''));
        $save['phone_id']=$new_phone;
        $save['waba_id']=preg_replace('/\D/','',(string)($raw['waba_id']??''));
        $save['version']=preg_match('/^v\d+\.0$/',(string)($raw['version']??''))?(string)$raw['version']:'v26.0';
        if(empty($save['verify_token']))$save['verify_token']=wp_generate_password(38,false,false);
        $new_mode=sanitize_key($raw['mode']??'disabled');
        $save['mode']=in_array($new_mode,['disabled','active'],true)?$new_mode:'disabled';
        $save['app_id']=preg_replace('/\D/','',(string)($raw['app_id']??($save['app_id']??'')));
        $save['config_id']=preg_replace('/\D/','',(string)($raw['config_id']??($save['config_id']??'')));
        if($new_phone!==($c['phone_id']??''))unset($save['coexistence_verified_at'],$save['coexistence_display']);
        foreach(['access'=>'access_enc','secret'=>'secret_enc'] as $k=>$field){
            if(!empty($raw[$k])){
                $encoded=rcrm_wa_encrypt((string)$raw[$k]);
                if(is_wp_error($encoded))$error=$encoded->get_error_message();else $save[$field]=$encoded;
            }
        }
        if(!$error){update_option('rcrm_wa_options',$save,false);$notice='Configuração salva. Isso NÃO registra nem migra seu número no WhatsApp.';$c=rcrm_wa_config();}
    }
    $url=rest_url('rcrm-wa/v1/webhook');
    echo '<div class="wrap" style="max-width:950px"><h1>RECONTAR — WhatsApp oficial</h1><p><strong>Proteção do número atual:</strong> esta página não migra, registra nem desconecta seu WhatsApp Business. Primeiro conclua a <strong>coexistência</strong> pelo fluxo Meta Embedded Signup oferecido por um Tech Provider/Solution Partner compatível. Nunca escolha a opção de migração dedicada caso queira manter o app funcionando.</p>';
    if($notice)echo '<div class="notice notice-success"><p>'.esc_html($notice).'</p></div>';
    if($error)echo '<div class="notice notice-error"><p>'.esc_html($error).'</p></div>';
    echo '<p><strong>Webhook público HTTPS:</strong> <code>'.esc_html($url).'</code> <button type="button" class="button" onclick="navigator.clipboard.writeText('.esc_attr(wp_json_encode($url)).')">Copiar URL</button></p>';
    echo '<form method="post">';wp_nonce_field('rcrm_wa_settings');
    echo '<table class="form-table"><tr><th>Modo de integração</th><td><select name="mode"><option value="disabled" '.selected($c['mode'],'disabled',false).'>Desativado (recomendado até confirmar coexistência)</option><option value="active" '.selected($c['mode'],'active',false).'>Ativar somente após onboarding e teste do número</option></select></td></tr>';
    echo '<tr><th>Meta App ID</th><td><input type="text" class="regular-text" name="app_id" value="'.esc_attr($c['app_id']??'').'" inputmode="numeric"><p class="description">Identificador público do app Meta. Não é o App Secret.</p></td></tr>';
    echo '<tr><th>Embedded Signup Configuration ID</th><td><input type="text" class="regular-text" name="config_id" value="'.esc_attr($c['config_id']??'').'" inputmode="numeric"></td></tr>';
    foreach(['phone_id'=>'ID do número (Phone Number ID)','waba_id'=>'ID da conta WhatsApp Business (WABA)'] as $key=>$label){echo '<tr><th>'.esc_html($label).'</th><td><input type="text" class="regular-text" name="'.esc_attr($key).'" value="'.esc_attr($c[$key]??'').'" autocomplete="off" inputmode="numeric"></td></tr>';}
    echo '<tr><th>Versão Graph API</th><td><input type="text" name="version" value="'.esc_attr($c['version']??'v26.0').'" class="small-text"><p class="description">Confirme na documentação do aplicativo Meta antes de conectar.</p></td></tr>';
    echo '<tr><th>Token de acesso</th><td><input type="password" name="access" value="" class="regular-text" autocomplete="new-password" placeholder="'.(!empty($c['token'])?'Já configurado; deixe vazio para manter':'Cole somente no WordPress').'"><p class="description">Não compartilhe o token no chat. Armazenado criptografado, salvo se usar constante em wp-config.php.</p></td></tr>';
    echo '<tr><th>App Secret (Meta)</th><td><input type="password" name="secret" value="" class="regular-text" autocomplete="new-password" placeholder="'.(!empty($c['secret'])?'Já configurado; deixe vazio para manter':'App Secret').'"></td></tr>';
    echo '<tr><th>Webhook Verify Token</th><td><input readonly type="text" class="regular-text" value="'.esc_attr($c['verify_token']).'"> <button class="button" name="rcrm_wa_regen_verify" value="1" onclick="return confirm(\'Gerar um novo Verify Token? Se o webhook já estiver configurado na Meta, será necessário atualizar o valor lá também.\');">Gerar novo Verify Token</button><p class="description">Gerado localmente pelo WordPress. Não é editado manualmente. Configure exatamente o mesmo valor na Meta.</p></td></tr>';
    echo '<tr><th>Verificação de coexistência</th><td><strong>'.(!empty($c['coexistence_verified_at'])?'Confirmada pela Meta em '.esc_html(wp_date('d/m/Y H:i',(int)$c['coexistence_verified_at'])):'Ainda não confirmada').'</strong><p class="description">A verificação exige resposta oficial do campo is_on_biz_app=true. Não é feita migração.</p></td></tr></table>';
    echo '<p><button class="button button-primary" name="rcrm_wa_save" value="1">Salvar configuração</button> <a class="button" href="'.esc_url(rcrm_url()).'">Abrir CRM</a></p></form>';
    echo '<hr><h2>Cadastro incorporado — Coexistência</h2><p>Use este botão em vez do fluxo genérico hospedado pela Meta. O CRM abre o Embedded Signup com <code>featureType: whatsapp_business_app_onboarding</code>, preservando o WhatsApp Business App.</p>';
    if(empty($c['token'])||empty($c['secret'])) echo '<div class="notice notice-warning inline"><p>Configure primeiro o Token de acesso e o App Secret.</p></div>';
    else echo '<p><button type="button" class="button button-primary" id="rcrm-wa-start-onboarding">Conectar WhatsApp Business em Coexistência</button></p><div id="rcrm-wa-onboarding-status" style="max-width:760px"></div>';
    if(!empty($c['coexistence_verified_at'])&&!empty($c['phone_id'])){
        $sync_contact=!empty($c['sync_contacts_requested_at']);$sync_history=!empty($c['sync_history_requested_at']);
        echo '<h3>Sincronização inicial</h3><p>Após o onboarding, contatos e histórico podem ser solicitados uma única vez. Faça isso dentro de 24 horas.</p>';
        echo '<p><button type="button" class="button" id="rcrm-wa-start-sync" '.(($sync_contact&&$sync_history)?'disabled':'').'>'.(($sync_contact&&$sync_history)?'Sincronização já solicitada':'Sincronizar contatos e histórico agora').'</button></p><div id="rcrm-wa-sync-status"></div>';
    }
    echo '<hr><h2>Passos de conexão</h2><ol><li>Abra o painel da Meta Business ou do provedor oficial compatível com <strong>Coexistence / WhatsApp Business App onboarding</strong>.</li><li>Conclua a autorização do número existente preservando o aplicativo.</li><li>Configure o produto Webhooks para <code>messages</code>, <code>history</code>, <code>smb_app_state_sync</code>, <code>smb_message_echoes</code> e <code>account_update</code> usando a URL e Verify Token acima.</li><li>Preencha Phone Number ID, WABA, token e App Secret nesta página.</li><li>Na aba <strong>WhatsApp</strong> do CRM, execute <strong>Testar conexão</strong>. O teste é somente de leitura.</li><li>Somente depois de validada a coexistência, habilite o modo de integração.</li></ol><p><strong>Observação:</strong> mensagens livres na API só serão liberadas quando o cliente tiver enviado mensagem nas últimas 24 horas. Não há disparos de prospecção nesta versão.</p></div>';
}
add_action('admin_enqueue_scripts',function(){
    if(($_GET['page']??'')!=='rcrm-whatsapp')return;
    $c=rcrm_wa_config();
    wp_enqueue_script('rcrm-wa-onboarding',RCRM_URL.'assets/whatsapp-onboarding.js',[],RCRM_VERSION,true);
    wp_localize_script('rcrm-wa-onboarding','RCRMWAOnboard',['appId'=>(string)($c['app_id']??''),'configId'=>(string)($c['config_id']??''),'graphVersion'=>(string)($c['version']??'v26.0'),'rest'=>esc_url_raw(rest_url('rcrm-wa/v1/')),'nonce'=>wp_create_nonce('wp_rest')]);
});
add_action('admin_menu',function(){add_submenu_page('recontar-crm','Integração WhatsApp','WhatsApp oficial','manage_options','rcrm-whatsapp','rcrm_wa_admin_page');},30);

function rcrm_wa_public_status(){
    global $wpdb;$c=rcrm_wa_config();$t=rcrm_wa_tables();
    $metrics=['total'=>0,'unread'=>0,'unlinked'=>0,'open_window'=>0,'archived'=>0,'queue_errors'=>0];
    $metrics['total']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['chats']} WHERE archived=0");
    $metrics['unread']=(int)$wpdb->get_var("SELECT COALESCE(SUM(unread_count),0) FROM {$t['chats']} WHERE archived=0");
    $metrics['unlinked']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['chats']} WHERE archived=0 AND lead_id=0");
    $metrics['open_window']=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['chats']} WHERE archived=0 AND last_incoming_at >= %s",gmdate('Y-m-d H:i:s',time()-86400)));
    $metrics['archived']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['chats']} WHERE archived=1");
    $metrics['queue_errors']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['queue']} WHERE status='error'");
    $last=(int)get_option('rcrm_wa_last_webhook_at',0);$opts=get_option('rcrm_wa_options',[]);
    return ['configured'=>!empty($c['token'])&&!empty($c['phone_id'])&&!empty($c['secret']), 'mode'=>$c['mode'], 'can_send'=>rcrm_wa_ready($c), 'coexistence_verified'=>!empty($c['coexistence_verified_at'])&&(time()-(int)$c['coexistence_verified_at']<86400), 'admin_url'=>current_user_can('manage_options')?admin_url('admin.php?page=rcrm-whatsapp'):'', 'webhook_url'=>rest_url('rcrm-wa/v1/webhook'),'display_phone_number'=>(string)($c['coexistence_display']??''),'last_webhook_at'=>$last,'history_progress'=>(int)($opts['history_progress']??0),'metrics'=>$metrics];
}
function rcrm_wa_api_call($url,$token,$method='GET',$body=null){
    $args=['timeout'=>18,'redirection'=>0,'headers'=>['Authorization'=>'Bearer '.$token,'Accept'=>'application/json']];
    if($method==='POST'){$args['method']='POST';$args['headers']['Content-Type']='application/json';$args['body']=wp_json_encode($body);}
    $resp=wp_safe_remote_request($url,$args);
    if(is_wp_error($resp))return new WP_Error('meta_connection','Não foi possível conectar com a Meta.',['status'=>502]);
    $code=wp_remote_retrieve_response_code($resp);$json=json_decode(wp_remote_retrieve_body($resp),true);
    if($code<200||$code>=300){$msg='Erro Meta (HTTP '.(int)$code.').';if(is_array($json)&&!empty($json['error']['message']))$msg.=' '.sanitize_text_field($json['error']['message']);return new WP_Error('meta_api',$msg,['status'=>502]);}
    if(!is_array($json))return new WP_Error('meta_invalid','A Meta respondeu em formato inesperado.',['status'=>502]);
    return $json;
}
function rcrm_wa_validate_phone(){
    if(!current_user_can('manage_options'))return new WP_Error('forbidden','Somente administrador.',['status'=>403]);
    $c=rcrm_wa_config();if(empty($c['token'])||empty($c['phone_id']))return new WP_Error('not_configured','Configure token e Phone Number ID.',['status'=>400]);
    $version=$c['version']??'v26.0';$id=$c['phone_id'];
    $data=rcrm_wa_api_call('https://graph.facebook.com/'.$version.'/'.$id.'?fields=display_phone_number,verified_name,is_on_biz_app,platform_type',$c['token']);
    if(is_wp_error($data))return $data;
    $is_biz_app=isset($data['is_on_biz_app'])&&$data['is_on_biz_app']===true;
    $save=get_option('rcrm_wa_options',[]);
    if($is_biz_app){$save['coexistence_verified_at']=time();$save['coexistence_display']=sanitize_text_field($data['display_phone_number']??'');}
    else{unset($save['coexistence_verified_at'],$save['coexistence_display']);$save['mode']='disabled';}
    update_option('rcrm_wa_options',$save,false);
    return ['coexistence'=>$is_biz_app,'display_phone_number'=>sanitize_text_field($data['display_phone_number']??''),'verified_name'=>sanitize_text_field($data['verified_name']??''),'platform_type'=>sanitize_text_field($data['platform_type']??''),'message'=>$is_biz_app?'Meta confirmou coexistência no mesmo número.':'Coexistência NÃO confirmada. Nenhum número foi migrado; envio permanece bloqueado.'];
}
function rcrm_wa_discover_phone_id($waba_id,$c){
    if(empty($waba_id)||empty($c['token']))return '';
    $url='https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$waba_id.'/phone_numbers?fields=id,display_phone_number,verified_name,platform_type,is_on_biz_app';
    $data=rcrm_wa_api_call($url,$c['token']);if(is_wp_error($data))return '';
    $fallback='';
    foreach((array)($data['data']??[]) as $row){
        $id=preg_replace('/\D/','',(string)($row['id']??''));if(!$id)continue;
        if(!$fallback)$fallback=$id;
        if(!empty($row['is_on_biz_app']))return $id;
    }
    return count((array)($data['data']??[]))===1?$fallback:'';
}
function rcrm_wa_subscribe_waba($waba_id,$c){
    if(empty($waba_id)||empty($c['token']))return new WP_Error('missing_waba','WABA ou token ausente.');
    return rcrm_wa_api_call('https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$waba_id.'/subscribed_apps',$c['token'],'POST',[]);
}
function rcrm_wa_save_onboarding(WP_REST_Request $r){
    if(!current_user_can('manage_options'))return new WP_Error('forbidden','Somente administrador.',['status'=>403]);
    $data=(array)$r->get_json_params();
    $waba=preg_replace('/\D/','',(string)($data['waba_id']??''));
    $phone=preg_replace('/\D/','',(string)($data['phone_number_id']??''));
    if(!$waba)return new WP_Error('missing_waba','A Meta não retornou o WABA ID. Não foi feita nenhuma alteração no número.',['status'=>400]);
    $save=get_option('rcrm_wa_options',[]);if(!is_array($save))$save=[];$save['waba_id']=$waba;$save['mode']='disabled';$save['onboarding_finished_at']=time();
    update_option('rcrm_wa_options',$save,false);$c=rcrm_wa_config();
    if(!$phone)$phone=rcrm_wa_discover_phone_id($waba,$c);
    if($phone){$save=get_option('rcrm_wa_options',[]);$save['phone_id']=$phone;update_option('rcrm_wa_options',$save,false);$c=rcrm_wa_config();}
    $subscription=rcrm_wa_subscribe_waba($waba,$c);$warnings=[];if(is_wp_error($subscription))$warnings[]=$subscription->get_error_message();
    $validation=$phone?rcrm_wa_validate_phone():new WP_Error('phone_missing','Phone Number ID ainda não foi identificado.');
    if(is_wp_error($validation))$warnings[]=$validation->get_error_message();
    return ['ok'=>true,'waba_id'=>$waba,'phone_number_id'=>$phone,'coexistence'=>!is_wp_error($validation)&&!empty($validation['coexistence']),'message'=>!is_wp_error($validation)?$validation['message']:'Onboarding concluído; falta validar o Phone Number ID.','warnings'=>$warnings];
}
function rcrm_wa_request_sync_type($type,$c){
    if(!in_array($type,['smb_app_state_sync','history'],true))return new WP_Error('bad_sync','Tipo de sincronização inválido.');
    if(empty($c['phone_id'])||empty($c['token']))return new WP_Error('not_configured','Phone Number ID ou token ausente.');
    return rcrm_wa_api_call('https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$c['phone_id'].'/smb_app_data',$c['token'],'POST',['messaging_product'=>'whatsapp','sync_type'=>$type]);
}
function rcrm_wa_request_initial_sync(){
    if(!current_user_can('manage_options'))return new WP_Error('forbidden','Somente administrador.',['status'=>403]);
    $c=rcrm_wa_config();if(empty($c['coexistence_verified_at']))return new WP_Error('not_coex','Coexistência ainda não confirmada.',['status'=>409]);
    $save=get_option('rcrm_wa_options',[]);$result=[];
    if(empty($save['sync_contacts_requested_at'])){$a=rcrm_wa_request_sync_type('smb_app_state_sync',$c);if(is_wp_error($a))$result['contacts']='erro: '.$a->get_error_message();else{$save['sync_contacts_requested_at']=time();$save['sync_contacts_request_id']=sanitize_text_field($a['request_id']??'');$result['contacts']='solicitado';}}
    else $result['contacts']='já solicitado';
    if(empty($save['sync_history_requested_at'])){$a=rcrm_wa_request_sync_type('history',$c);if(is_wp_error($a))$result['history']='erro: '.$a->get_error_message();else{$save['sync_history_requested_at']=time();$save['sync_history_request_id']=sanitize_text_field($a['request_id']??'');$result['history']='solicitado';}}
    else $result['history']='já solicitado';
    update_option('rcrm_wa_options',$save,false);return ['ok'=>true,'result'=>$result];
}
function rcrm_wa_normalize_phone($value){
    $digits=preg_replace('/\D/','',(string)$value);if(!$digits)return '';
    if((strlen($digits)===10||strlen($digits)===11)&&substr($digits,0,2)!=='55')$digits='55'.$digits;
    return $digits;
}
function rcrm_wa_lead_phone_map(){
    static $map=null;if($map!==null)return $map;global $wpdb;$lt=rcrm_tables();$map=[];
    $rows=$wpdb->get_results("SELECT id,phone,stage,opt_out FROM {$lt['leads']} WHERE phone<>'' LIMIT 20000",ARRAY_A);
    foreach($rows as $row){$p=rcrm_wa_normalize_phone($row['phone']);if(!$p)continue;if(!isset($map[$p]))$map[$p]=$row;else $map[$p]=false;}
    return $map;
}
function rcrm_wa_auto_link_chat($chat_id,$wa_id){
    global $wpdb;$t=rcrm_wa_tables();$current=(int)$wpdb->get_var($wpdb->prepare("SELECT lead_id FROM {$t['chats']} WHERE id=%d",$chat_id));if($current)return $current;
    $map=rcrm_wa_lead_phone_map();$p=rcrm_wa_normalize_phone($wa_id);$row=$p&&isset($map[$p])?$map[$p]:null;
    if(!is_array($row)||empty($row['id']))return 0;$wpdb->update($t['chats'],['lead_id'=>(int)$row['id']],['id'=>$chat_id]);return (int)$row['id'];
}
function rcrm_wa_update_lead_on_inbound($chat_id){
    global $wpdb;$t=rcrm_wa_tables();$lt=rcrm_tables();$lead_id=(int)$wpdb->get_var($wpdb->prepare("SELECT lead_id FROM {$t['chats']} WHERE id=%d",$chat_id));if(!$lead_id)return;
    $lead=$wpdb->get_row($wpdb->prepare("SELECT id,stage FROM {$lt['leads']} WHERE id=%d",$lead_id),ARRAY_A);if(!$lead)return;
    $wpdb->update($lt['leads'],['last_contact'=>current_time('mysql'),'updated_at'=>current_time('mysql')],['id'=>$lead_id]);
    if(in_array((string)$lead['stage'],['novo','primeiro_contato','segundo_contato','terceiro_contato'],true)){
        if(function_exists('rcrm_log'))rcrm_log($lead_id,'whatsapp','Mensagem recebida pelo WhatsApp. A etapa comercial foi preservada para manter a sequência de contatos definida no Pipeline.');
    }
}
function rcrm_wa_preview($body){$body=trim(preg_replace('/\s+/u',' ',wp_strip_all_tags((string)$body)));return function_exists('mb_substr')?mb_substr($body,0,220):substr($body,0,220);}
function rcrm_wa_record_message($chat_id,$message_id,$direction,$type,$body,$status,$when,$unread=false,$detail=''){
    global $wpdb;$t=rcrm_wa_tables();$message_id=sanitize_text_field($message_id);if(!$chat_id||!$message_id)return false;
    $inserted=$wpdb->query($wpdb->prepare("INSERT IGNORE INTO {$t['messages']} (chat_id,wa_message_id,direction,message_type,body,delivery_status,status_detail,created_at) VALUES (%d,%s,%s,%s,%s,%s,%s,%s)",$chat_id,$message_id,sanitize_key($direction),sanitize_key($type),$body,sanitize_key($status),sanitize_textarea_field($detail),$when));
    if($inserted){$set=['last_message_at'=>$when,'last_message_preview'=>rcrm_wa_preview($body),'last_message_direction'=>sanitize_key($direction),'archived'=>0];$wpdb->update($t['chats'],$set,['id'=>$chat_id]);if($unread)$wpdb->query($wpdb->prepare("UPDATE {$t['chats']} SET unread_count=unread_count+1 WHERE id=%d",$chat_id));}
    return $inserted>0;
}
function rcrm_wa_contact_name($wa_id){global $wpdb;$t=rcrm_wa_tables();return (string)$wpdb->get_var($wpdb->prepare("SELECT full_name FROM {$t['contacts']} WHERE contact_wa_id=%s AND active=1",preg_replace('/\D/','',(string)$wa_id)));}
function rcrm_wa_upsert_synced_contact($item){
    global $wpdb;$t=rcrm_wa_tables();if(($item['type']??'')!=='contact')return;
    $contact=(array)($item['contact']??[]);$wa=preg_replace('/\D/','',(string)($contact['phone_number']??''));if(strlen($wa)<10||strlen($wa)>16)return;
    $action=sanitize_key($item['action']??'add');$existing=(int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['contacts']} WHERE contact_wa_id=%s",$wa));
    $data=['full_name'=>sanitize_text_field($contact['full_name']??''),'first_name'=>sanitize_text_field($contact['first_name']??''),'active'=>$action==='remove'?0:1,'updated_at'=>gmdate('Y-m-d H:i:s')];
    if($existing)$wpdb->update($t['contacts'],$data,['id'=>$existing]);else{$data['contact_wa_id']=$wa;$wpdb->insert($t['contacts'],$data);}
    if($action!=='remove'&&!empty($data['full_name']))$wpdb->update($t['chats'],['contact_name'=>$data['full_name']],['contact_wa_id'=>$wa]);
}
function rcrm_wa_history_chat($wa_id,$name,$when){
    global $wpdb;$t=rcrm_wa_tables();$wa_id=preg_replace('/\D/','',(string)$wa_id);if(strlen($wa_id)<10||strlen($wa_id)>16)return 0;
    $id=(int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['chats']} WHERE contact_wa_id=%s",$wa_id));$name=sanitize_text_field($name?:rcrm_wa_contact_name($wa_id));
    if($id){$set=['last_message_at'=>$when];if($name)$set['contact_name']=$name;$wpdb->update($t['chats'],$set,['id'=>$id]);rcrm_wa_auto_link_chat($id,$wa_id);return $id;}
    $ok=$wpdb->insert($t['chats'],['contact_wa_id'=>$wa_id,'contact_name'=>$name,'lead_id'=>0,'last_incoming_at'=>null,'last_message_at'=>$when,'created_at'=>gmdate('Y-m-d H:i:s')]);$new=$ok?(int)$wpdb->insert_id:0;if($new)rcrm_wa_auto_link_chat($new,$wa_id);return $new;
}
function rcrm_wa_message_body($msg,$fallback){$type=sanitize_key($msg['type']??'unknown');return $type==='text'?sanitize_textarea_field($msg['text']['body']??''):'['.$fallback.' '.sanitize_text_field($type).']';}
function rcrm_wa_process_history_value($value){
    global $wpdb;$t=rcrm_wa_tables();$business=preg_replace('/\D/','',(string)($value['metadata']['display_phone_number']??''));$max_progress=0;
    foreach((array)($value['history']??[]) as $batch){
        if(!empty($batch['errors'])){update_option('rcrm_wa_history_error',wp_json_encode($batch['errors']),false);continue;}
        $max_progress=max($max_progress,(int)($batch['metadata']['progress']??0));
        foreach((array)($batch['threads']??[]) as $thread){
            $thread_id=preg_replace('/\D/','',(string)($thread['id']??''));
            foreach(['messages'=>'history','message_echoes'=>'history_app'] as $key=>$origin){foreach((array)($thread[$key]??[]) as $msg){
                $id=sanitize_text_field($msg['id']??'');if(!$id)continue;$from=preg_replace('/\D/','',(string)($msg['from']??''));$to=preg_replace('/\D/','',(string)($msg['to']??''));
                $direction=$key==='message_echoes'||($business&&$from===$business)?'outbound':'inbound';$contact=$direction==='inbound'?($from?:$thread_id):($to?:$thread_id);if(!$contact)continue;
                $ts=(int)($msg['timestamp']??0);$when=gmdate('Y-m-d H:i:s',$ts>0?min(time(),$ts):time());$chat=rcrm_wa_history_chat($contact,'',$when);if(!$chat)continue;
                $type=sanitize_key($msg['type']??'unknown');$body=rcrm_wa_message_body($msg,'Histórico');$status=strtolower(sanitize_key($msg['history_context']['status']??($direction==='inbound'?'received':'sent')));
                rcrm_wa_record_message($chat,$id,$direction,$type,$body,$status,$when,false);
            }}
        }
    }
    if($max_progress){$save=get_option('rcrm_wa_options',[]);$save['history_progress']=$max_progress;if($max_progress>=100)$save['history_completed_at']=time();update_option('rcrm_wa_options',$save,false);}
}
function rcrm_wa_enqueue_heavy($data,$field){global $wpdb;$t=rcrm_wa_tables();$wpdb->insert($t['queue'],['event_field'=>sanitize_key($field),'payload'=>wp_json_encode($data),'status'=>'pending','attempts'=>0,'created_at'=>gmdate('Y-m-d H:i:s')]);if(!wp_next_scheduled('rcrm_wa_process_queue'))wp_schedule_single_event(time()+1,'rcrm_wa_process_queue');}
function rcrm_wa_process_queue(){global $wpdb;$t=rcrm_wa_tables();$rows=$wpdb->get_results("SELECT * FROM {$t['queue']} WHERE status='pending' ORDER BY id ASC LIMIT 3",ARRAY_A);foreach($rows as $row){$wpdb->update($t['queue'],['status'=>'processing','attempts'=>(int)$row['attempts']+1],['id'=>(int)$row['id']]);try{$data=json_decode($row['payload'],true);if(!is_array($data))throw new Exception('Payload inválido');rcrm_wa_process_event($data);$wpdb->update($t['queue'],['status'=>'done','processed_at'=>gmdate('Y-m-d H:i:s'),'last_error'=>''],['id'=>(int)$row['id']]);}catch(Throwable $e){$wpdb->update($t['queue'],['status'=>'error','last_error'=>sanitize_text_field($e->getMessage())],['id'=>(int)$row['id']]);}}if($wpdb->get_var("SELECT COUNT(*) FROM {$t['queue']} WHERE status='pending'")&&!wp_next_scheduled('rcrm_wa_process_queue'))wp_schedule_single_event(time()+2,'rcrm_wa_process_queue');}
add_action('rcrm_wa_process_queue','rcrm_wa_process_queue');

function rcrm_wa_upsert_chat($from,$name,$incoming_time){
    global $wpdb;$t=rcrm_wa_tables();
    $from=preg_replace('/\D/','',(string)$from);if(strlen($from)<10||strlen($from)>16)return 0;
    $id=$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['chats']} WHERE contact_wa_id=%s",$from));
    $now=gmdate('Y-m-d H:i:s');$name=sanitize_text_field($name?:rcrm_wa_contact_name($from));
    if($id){$set=['last_message_at'=>$incoming_time];if($name)$set['contact_name']=$name;$set['last_incoming_at']=$incoming_time;$wpdb->update($t['chats'],$set,['id'=>(int)$id]);rcrm_wa_auto_link_chat((int)$id,$from);return (int)$id;}
    $ok=$wpdb->insert($t['chats'],['contact_wa_id'=>$from,'contact_name'=>$name,'lead_id'=>0,'last_incoming_at'=>$incoming_time,'last_message_at'=>$incoming_time,'created_at'=>$now]);
    if($ok){$new=(int)$wpdb->insert_id;rcrm_wa_auto_link_chat($new,$from);return $new;}
    return (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['chats']} WHERE contact_wa_id=%s",$from));
}

function rcrm_wa_upsert_echo_chat($to,$when){
    global $wpdb;$t=rcrm_wa_tables();
    $to=preg_replace('/\D/','',(string)$to);if(strlen($to)<10||strlen($to)>16)return 0;
    $id=(int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['chats']} WHERE contact_wa_id=%s",$to));
    if($id){$wpdb->update($t['chats'],['last_message_at'=>$when],['id'=>$id]);rcrm_wa_auto_link_chat($id,$to);return $id;}
    $ok=$wpdb->insert($t['chats'],['contact_wa_id'=>$to,'contact_name'=>'','lead_id'=>0,'last_incoming_at'=>null,'last_message_at'=>$when,'created_at'=>gmdate('Y-m-d H:i:s')]);
    $new=$ok?(int)$wpdb->insert_id:(int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['chats']} WHERE contact_wa_id=%s",$to));if($new)rcrm_wa_auto_link_chat($new,$to);return $new;
}
function rcrm_wa_process_event($data){
    global $wpdb;$t=rcrm_wa_tables();$c=rcrm_wa_config();$expected=(string)($c['phone_id']??'');
    if(($data['object']??'')!=='whatsapp_business_account')return;
    foreach((array)($data['entry']??[]) as $entry){
        foreach((array)($entry['changes']??[]) as $change){
            $value=$change['value']??[];if(!is_array($value))continue;
            $field=(string)($change['field']??'');
            if($expected===''|| (string)($value['metadata']['phone_number_id']??'')!==$expected)continue;
            if($field==='smb_app_state_sync'){foreach((array)($value['state_sync']??[]) as $item)rcrm_wa_upsert_synced_contact((array)$item);continue;}
            if($field==='history'){rcrm_wa_process_history_value($value);continue;}
            if($field==='account_update' && strtoupper((string)($value['event']??''))==='PARTNER_REMOVED'){$save=get_option('rcrm_wa_options',[]);$save['mode']='disabled';unset($save['coexistence_verified_at']);update_option('rcrm_wa_options',$save,false);continue;}
            $names=[];foreach((array)($value['contacts']??[]) as $person){$names[(string)($person['wa_id']??'')]=sanitize_text_field($person['profile']['name']??'');}
            foreach((array)($value['messages']??[]) as $msg){
                $from=(string)($msg['from']??'');$id=sanitize_text_field($msg['id']??'');
                if(!$id||!$from)continue;
                $when=gmdate('Y-m-d H:i:s',min(time(),max(0,(int)($msg['timestamp']??time()))));
                $chat=rcrm_wa_upsert_chat($from,$names[$from]??'',$when);if(!$chat)continue;
                $type=sanitize_key($msg['type']??'unknown');
                $body=$type==='text'?sanitize_textarea_field($msg['text']['body']??''):'[Mensagem '.sanitize_text_field($type).' recebida — abra no WhatsApp Business]';
                if(rcrm_wa_record_message($chat,$id,'inbound',$type,$body,'received',$when,true))rcrm_wa_update_lead_on_inbound($chat);
            }
            // Espelha mensagens que a equipe envia pelo aplicativo WhatsApp Business no modo coexistência.
            // Nunca abre a janela de 24h: somente uma mensagem RECEBIDA do cliente faz isso.
            if(($change['field']??'')==='smb_message_echoes'){
                foreach((array)($value['message_echoes']??[]) as $echo){
                    $to=(string)($echo['to']??'');$id=sanitize_text_field($echo['id']??'');if(!$to||!$id)continue;
                    $when=gmdate('Y-m-d H:i:s',min(time(),max(0,(int)($echo['timestamp']??time()))));
                    $chat=rcrm_wa_upsert_echo_chat($to,$when);if(!$chat)continue;
                    $type=sanitize_key($echo['type']??'unknown');
                    $body=$type==='text'?sanitize_textarea_field($echo['text']['body']??''):'[Mensagem '.sanitize_text_field($type).' enviada pelo aplicativo WhatsApp Business]';
                    rcrm_wa_record_message($chat,$id,'outbound',$type,$body,'app_sent',$when,false);
                }
            }
            foreach((array)($value['statuses']??[]) as $st){
                $id=sanitize_text_field($st['id']??'');$status=sanitize_key($st['status']??'');
                if($id && in_array($status,['sent','delivered','read','failed'],true)){$detail='';if($status==='failed'&&!empty($st['errors']))$detail=wp_json_encode($st['errors']);$wpdb->update($t['messages'],['delivery_status'=>$status,'status_detail'=>$detail],['wa_message_id'=>$id]);}
            }
        }
    }
}
function rcrm_wa_webhook(WP_REST_Request $r){
    $c=rcrm_wa_config();
    if($r->get_method()==='GET'){
        $token=(string)($r->get_param('hub.verify_token')??$r->get_param('hub_verify_token'));$mode=(string)($r->get_param('hub.mode')??$r->get_param('hub_mode'));$challenge=(string)($r->get_param('hub.challenge')??$r->get_param('hub_challenge'));
        if($mode==='subscribe'&&!empty($c['verify_token'])&&hash_equals((string)$c['verify_token'],$token)&&preg_match('/^\d+$/',$challenge)){
            header('Content-Type: text/plain; charset=UTF-8');status_header(200);echo $challenge;exit;
        }
        return new WP_Error('not_verified','Verificação do webhook recusada.',['status'=>403]);
    }
    if(empty($c['secret']))return new WP_Error('not_configured','', ['status'=>403]);
    $header=(string)$r->get_header('x-hub-signature-256');$raw=$r->get_body();
    if(!preg_match('/^sha256=[a-f0-9]{64}$/i',$header))return new WP_Error('bad_signature','',['status'=>403]);
    $correct='sha256='.hash_hmac('sha256',$raw,$c['secret']);
    if(!hash_equals($correct,strtolower($header)))return new WP_Error('bad_signature','',['status'=>403]);
    $data=json_decode($raw,true);if(!is_array($data))return new WP_Error('bad_payload','',['status'=>400]);update_option('rcrm_wa_last_webhook_at',time(),false);
    $heavy='';foreach((array)($data['entry']??[]) as $entry){foreach((array)($entry['changes']??[]) as $change){$f=(string)($change['field']??'');if(in_array($f,['history','smb_app_state_sync'],true)){$heavy=$f;break 2;}}}
    if($heavy)rcrm_wa_enqueue_heavy($data,$heavy);else rcrm_wa_process_event($data);
    return ['received'=>true];
}
function rcrm_wa_list_chats(){
    global $wpdb;$t=rcrm_wa_tables();$leads=rcrm_tables();
    $rows=$wpdb->get_results("SELECT c.id,c.contact_wa_id,c.contact_name,c.lead_id,c.last_incoming_at,c.last_message_at,c.last_message_preview,c.last_message_direction,c.unread_count,c.pinned,c.archived,c.internal_note,l.company,l.trade_name,l.contact_name AS lead_contact_name,l.phone AS lead_phone,l.email AS lead_email,l.segment,l.stage,l.opt_out FROM {$t['chats']} c LEFT JOIN {$leads['leads']} l ON l.id=c.lead_id ORDER BY c.pinned DESC,c.unread_count DESC,c.last_message_at DESC LIMIT 250",ARRAY_A);
    foreach($rows as &$row){$row['within_window']=!empty($row['last_incoming_at'])&&(time()-strtotime($row['last_incoming_at'].' UTC')<86400);$row['window_seconds']=$row['within_window']?max(0,86400-(time()-strtotime($row['last_incoming_at'].' UTC'))):0;$row['blocked']=(bool)($row['opt_out']??false);$row['unread_count']=(int)$row['unread_count'];$row['pinned']=(bool)$row['pinned'];$row['archived']=(bool)$row['archived'];}unset($row);
    return $rows;
}
function rcrm_wa_chat_messages($id){
    global $wpdb;$t=rcrm_wa_tables();$lt=rcrm_tables();
    $chat=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['chats']} WHERE id=%d",$id),ARRAY_A);
    if(!$chat)return new WP_Error('not_found','Conversa não encontrada.',['status'=>404]);
    $items=$wpdb->get_results($wpdb->prepare("SELECT id,wa_message_id,direction,message_type,body,delivery_status,status_detail,created_at FROM {$t['messages']} WHERE chat_id=%d ORDER BY id DESC LIMIT 200",$id),ARRAY_A);
    $lead=!empty($chat['lead_id'])?$wpdb->get_row($wpdb->prepare("SELECT id,company,trade_name,contact_name,phone,email,segment,stage,opt_out,notes,next_contact FROM {$lt['leads']} WHERE id=%d",(int)$chat['lead_id']),ARRAY_A):null;
    return ['chat'=>$chat,'lead'=>$lead,'items'=>array_reverse($items)];
}
function rcrm_wa_mark_read($id){global $wpdb;$t=rcrm_wa_tables();$ok=$wpdb->update($t['chats'],['unread_count'=>0,'last_read_at'=>gmdate('Y-m-d H:i:s')],['id'=>$id]);return $ok===false?new WP_Error('db','Não foi possível marcar a conversa como lida.',['status'=>500]):['ok'=>true];}
function rcrm_wa_update_chat_meta($id,$data){
    global $wpdb;$t=rcrm_wa_tables();$save=[];
    if(array_key_exists('pinned',$data))$save['pinned']=empty($data['pinned'])?0:1;
    if(array_key_exists('archived',$data))$save['archived']=empty($data['archived'])?0:1;
    if(array_key_exists('internal_note',$data))$save['internal_note']=sanitize_textarea_field((string)$data['internal_note']);
    if(!$save)return ['ok'=>true];$ok=$wpdb->update($t['chats'],$save,['id'=>$id]);return $ok===false?new WP_Error('db','Não foi possível atualizar a conversa.',['status'=>500]):['ok'=>true];
}
function rcrm_wa_search_leads($q){
    global $wpdb;$lt=rcrm_tables();$q=trim(sanitize_text_field((string)$q));if(strlen($q)<2)return [];$like='%'.$wpdb->esc_like($q).'%';
    return $wpdb->get_results($wpdb->prepare("SELECT id,company,trade_name,contact_name,phone,segment,stage,opt_out FROM {$lt['leads']} WHERE company LIKE %s OR trade_name LIKE %s OR contact_name LIKE %s OR phone LIKE %s ORDER BY updated_at DESC LIMIT 25",$like,$like,$like,$like),ARRAY_A);
}
function rcrm_wa_create_lead_from_chat($id,$company){
    global $wpdb;$t=rcrm_wa_tables();$chat=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['chats']} WHERE id=%d",$id),ARRAY_A);if(!$chat)return new WP_Error('not_found','Conversa não encontrada.',['status'=>404]);if(!empty($chat['lead_id']))return ['ok'=>true,'lead_id'=>(int)$chat['lead_id']];
    $company=trim(sanitize_text_field((string)$company));if($company==='')$company=trim((string)$chat['contact_name']);if($company==='')return new WP_Error('company','Informe o nome da empresa ou do contato para criar a ficha.',['status'=>400]);
    $lead_id=rcrm_upsert(['company'=>$company,'trade_name'=>$company,'contact_name'=>$chat['contact_name'],'phone'=>$chat['contact_wa_id'],'source'=>'whatsapp','stage'=>'novo']);if(is_wp_error($lead_id))return $lead_id;
    $wpdb->update($t['chats'],['lead_id'=>(int)$lead_id],['id'=>$id]);if(function_exists('rcrm_log'))rcrm_log((int)$lead_id,'whatsapp','Contato criado a partir da Inbox do WhatsApp.');return ['ok'=>true,'lead_id'=>(int)$lead_id];
}
function rcrm_wa_link_lead($id,$lead_id){
    global $wpdb;$t=rcrm_wa_tables();$lt=rcrm_tables();
    if($lead_id>0){$lead=$wpdb->get_row($wpdb->prepare("SELECT id,company,opt_out FROM {$lt['leads']} WHERE id=%d",$lead_id),ARRAY_A);if(!$lead)return new WP_Error('bad_lead','Empresa não encontrada no CRM.',['status'=>404]);}
    $changed=$wpdb->update($t['chats'],['lead_id'=>$lead_id],['id'=>$id]);if($changed===false)return new WP_Error('db','Não foi possível vincular a empresa.',['status'=>500]);return ['ok'=>true];
}
function rcrm_wa_templates($force=false){
    $c=rcrm_wa_config();if(empty($c['waba_id'])||empty($c['token']))return new WP_Error('not_configured','WABA ou token ainda não configurado.',['status'=>409]);$key='rcrm_wa_templates_'.substr(md5((string)$c['waba_id']),0,12);if(!$force){$cached=get_transient($key);if(is_array($cached))return $cached;}
    $url='https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$c['waba_id'].'/message_templates?limit=100&fields=name,status,category,language,components';$data=rcrm_wa_api_call($url,$c['token']);if(is_wp_error($data))return $data;$out=[];
    foreach((array)($data['data']??[]) as $tpl){if(strtoupper((string)($tpl['status']??''))!=='APPROVED')continue;$body='';$param_count=0;$complex=false;foreach((array)($tpl['components']??[]) as $comp){$type=strtoupper((string)($comp['type']??''));if($type==='BODY'){$body=(string)($comp['text']??'');preg_match_all('/\{\{(\d+)\}\}/',$body,$m);$param_count=$m[1]?max(array_map('intval',$m[1])):0;}elseif($type==='HEADER'){$fmt=strtoupper((string)($comp['format']??'TEXT'));if($fmt!=='TEXT'||preg_match('/\{\{\d+\}\}/',(string)($comp['text']??'')))$complex=true;}elseif($type==='BUTTONS'){foreach((array)($comp['buttons']??[]) as $b){if(strpos((string)($b['url']??''),'{{')!==false)$complex=true;}}}
        $out[]=['name'=>sanitize_text_field($tpl['name']??''),'language'=>sanitize_text_field($tpl['language']??''),'category'=>sanitize_text_field($tpl['category']??''),'body'=>$body,'param_count'=>$param_count,'complex'=>$complex];}
    set_transient($key,$out,5*MINUTE_IN_SECONDS);return $out;
}
function rcrm_wa_render_template_body($body,$params){foreach(array_values($params) as $i=>$v)$body=str_replace('{{'.($i+1).'}}',(string)$v,$body);return $body;}
function rcrm_wa_send_template($id,$name,$language,$params=[]){
    global $wpdb;$t=rcrm_wa_tables();$lt=rcrm_tables();$c=rcrm_wa_config();if(($c['mode']??'disabled')==='active'&&!empty($c['coexistence_verified_at'])&&time()-(int)$c['coexistence_verified_at']>=86400&&!empty($c['token'])&&!empty($c['phone_id'])){$check=rcrm_wa_api_call('https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$c['phone_id'].'?fields=is_on_biz_app,platform_type',$c['token']);if(is_wp_error($check)||empty($check['is_on_biz_app']))return new WP_Error('coexistence_recheck','Não foi possível reconfirmar a Coexistência. Envio bloqueado.',['status'=>409]);$save=get_option('rcrm_wa_options',[]);$save['coexistence_verified_at']=time();update_option('rcrm_wa_options',$save,false);$c=rcrm_wa_config();}if(!rcrm_wa_ready($c))return new WP_Error('not_ready','Integração ainda não está ativa e validada.',['status'=>409]);$chat=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['chats']} WHERE id=%d",$id),ARRAY_A);if(!$chat)return new WP_Error('not_found','Conversa não encontrada.',['status'=>404]);if(empty($chat['lead_id']))return new WP_Error('link_required','Vincule uma empresa antes de enviar template.',['status'=>400]);$lead=$wpdb->get_row($wpdb->prepare("SELECT opt_out FROM {$lt['leads']} WHERE id=%d",(int)$chat['lead_id']),ARRAY_A);if(!$lead||!empty($lead['opt_out']))return new WP_Error('blocked','Contato marcado como Não contatar.',['status'=>403]);
    $templates=rcrm_wa_templates();if(is_wp_error($templates))return $templates;$chosen=null;foreach($templates as $tpl)if($tpl['name']===$name&&$tpl['language']===$language){$chosen=$tpl;break;}if(!$chosen)return new WP_Error('template','Template aprovado não encontrado.',['status'=>404]);if(!empty($chosen['complex']))return new WP_Error('template_complex','Este template possui cabeçalho/mídia ou botão dinâmico. Use um template somente de texto nesta versão.',['status'=>409]);$params=array_map('sanitize_text_field',(array)$params);if(count($params)!==(int)$chosen['param_count'])return new WP_Error('template_params','Preencha todas as variáveis do template.',['status'=>400]);
    $template=['name'=>$name,'language'=>['code'=>$language]];if($params)$template['components']=[['type'=>'body','parameters'=>array_map(fn($v)=>['type'=>'text','text'=>$v],$params)]];$response=rcrm_wa_api_call('https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$c['phone_id'].'/messages',$c['token'],'POST',['messaging_product'=>'whatsapp','to'=>$chat['contact_wa_id'],'type'=>'template','template'=>$template]);if(is_wp_error($response))return $response;$mid=sanitize_text_field($response['messages'][0]['id']??'');if(!$mid)return new WP_Error('no_message_id','Meta não confirmou o ID da mensagem.',['status'=>502]);$now=gmdate('Y-m-d H:i:s');$body='[Template '.$name.'] '.rcrm_wa_render_template_body($chosen['body'],$params);rcrm_wa_record_message($id,$mid,'outbound','template',$body,'accepted',$now,false);return ['ok'=>true,'message_id'=>$mid];
}
function rcrm_wa_send_reply($id,$message){
    global $wpdb;$t=rcrm_wa_tables();$lt=rcrm_tables();$c=rcrm_wa_config();
    if(($c['mode']??'disabled')==='active' && !empty($c['coexistence_verified_at']) && time()-(int)$c['coexistence_verified_at']>=86400 && !empty($c['token']) && !empty($c['phone_id'])){$check=rcrm_wa_api_call('https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$c['phone_id'].'?fields=is_on_biz_app,platform_type',$c['token']);if(is_wp_error($check)||empty($check['is_on_biz_app']))return new WP_Error('coexistence_recheck','Não foi possível reconfirmar que o número segue no WhatsApp Business. Envio bloqueado para proteger o aplicativo atual.',['status'=>409]);$save=get_option('rcrm_wa_options',[]);$save['coexistence_verified_at']=time();update_option('rcrm_wa_options',$save,false);$c=rcrm_wa_config();}
    if(!rcrm_wa_ready($c))return new WP_Error('not_ready','Integração desativada ou coexistência não confirmada pela Meta.',['status'=>409]);$chat=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['chats']} WHERE id=%d",$id),ARRAY_A);if(!$chat)return new WP_Error('not_found','Conversa não encontrada.',['status'=>404]);if(empty($chat['lead_id']))return new WP_Error('link_required','Vincule uma empresa antes de responder pelo CRM.',['status'=>400]);$lead=$wpdb->get_row($wpdb->prepare("SELECT id,opt_out FROM {$lt['leads']} WHERE id=%d",(int)$chat['lead_id']),ARRAY_A);if(!$lead||!empty($lead['opt_out']))return new WP_Error('blocked','Contato bloqueado ou empresa removida.',['status'=>403]);if(empty($chat['last_incoming_at'])||time()-strtotime($chat['last_incoming_at'].' UTC')>=86400)return new WP_Error('window_closed','Janela de 24 horas encerrada. Use um template aprovado.',['status'=>409]);$message=trim((string)$message);if($message===''||(function_exists('mb_strlen')?mb_strlen($message):strlen($message))>4096)return new WP_Error('bad_message','Informe uma mensagem de até 4.096 caracteres.',['status'=>400]);$response=rcrm_wa_api_call('https://graph.facebook.com/'.($c['version']??'v26.0').'/'.$c['phone_id'].'/messages',$c['token'],'POST',['messaging_product'=>'whatsapp','recipient_type'=>'individual','to'=>$chat['contact_wa_id'],'type'=>'text','text'=>['preview_url'=>false,'body'=>$message]]);if(is_wp_error($response))return $response;$mid=sanitize_text_field($response['messages'][0]['id']??'');if(!$mid)return new WP_Error('no_message_id','Meta não confirmou um ID de mensagem. Confira a conversa antes de tentar novamente.',['status'=>502]);$now=gmdate('Y-m-d H:i:s');if(!rcrm_wa_record_message($id,$mid,'outbound','text',$message,'accepted',$now,false))return new WP_Error('local_sync','Meta aceitou o envio, mas o registro local falhou. Não reenvie antes de conferir o WhatsApp.',['status'=>500]);return ['ok'=>true,'message_id'=>$mid,'status'=>'accepted'];
}
add_action('rest_api_init',function(){
    register_rest_route('rcrm-wa/v1','/webhook',['methods'=>['GET','POST'],'permission_callback'=>'__return_true','callback'=>'rcrm_wa_webhook']);
    register_rest_route('rcrm-wa/v1','/status',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>function(){return rcrm_wa_public_status();}]);
    register_rest_route('rcrm-wa/v1','/test',['methods'=>'POST','permission_callback'=>function(){return current_user_can('manage_options');},'callback'=>'rcrm_wa_validate_phone']);
    register_rest_route('rcrm-wa/v1','/onboarding',['methods'=>'POST','permission_callback'=>function(){return current_user_can('manage_options');},'callback'=>'rcrm_wa_save_onboarding']);
    register_rest_route('rcrm-wa/v1','/sync',['methods'=>'POST','permission_callback'=>function(){return current_user_can('manage_options');},'callback'=>'rcrm_wa_request_initial_sync']);
    register_rest_route('rcrm-wa/v1','/chats',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>function(){return rcrm_wa_list_chats();}]);
    register_rest_route('rcrm-wa/v1','/lead-search',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_search_leads((string)$r->get_param('q'));}]);
    register_rest_route('rcrm-wa/v1','/templates',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>function(){return rcrm_wa_templates();}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_chat_messages((int)$r['id']);}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)/read',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_mark_read((int)$r['id']);}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)/meta',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_update_chat_meta((int)$r['id'],(array)$r->get_json_params());}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)/create-lead',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_create_lead_from_chat((int)$r['id'],(string)$r->get_param('company'));}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)/link',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_link_lead((int)$r['id'],(int)$r->get_param('lead_id'));}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)/send',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_send_reply((int)$r['id'],(string)$r->get_param('message'));}]);
    register_rest_route('rcrm-wa/v1','/chat/(?P<id>\d+)/send-template',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>function($r){return rcrm_wa_send_template((int)$r['id'],sanitize_text_field((string)$r->get_param('name')),sanitize_text_field((string)$r->get_param('language')),(array)$r->get_param('params'));}]);
});
