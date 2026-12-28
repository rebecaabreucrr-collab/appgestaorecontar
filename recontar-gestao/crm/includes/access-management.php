<?php
if (!defined('ABSPATH')) exit;

function rcrm_access_modules(): array {
    return [
        'crm'=>'CRM',
        'comercial'=>'Comercial',
        'clientes'=>'Clientes e relacionamento',
        'atendimentos'=>'Atendimentos',
        'operacoes'=>'Operações',
        'documentos'=>'Documentos',
        'financeiro'=>'Financeiro',
        'relatorios'=>'Relatórios',
        'configuracoes'=>'Configurações',
        'usuarios'=>'Usuários e acessos',
    ];
}

function rcrm_access_install(): void {
    global $wpdb;
    require_once ABSPATH.'wp-admin/includes/upgrade.php';
    $table=$wpdb->prefix.'rcrm_access_audit';$c=$wpdb->get_charset_collate();
    dbDelta("CREATE TABLE {$table} (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        actor_user_id bigint unsigned NOT NULL DEFAULT 0,
        target_user_id bigint unsigned NOT NULL DEFAULT 0,
        action varchar(80) NOT NULL,
        details longtext NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY(id), KEY actor_user_id(actor_user_id), KEY target_user_id(target_user_id), KEY created_at(created_at)
    ) {$c};");
    $admin=get_role('administrator');
    if($admin){foreach(['rcrm_access','rcrm_finance_access','rcrm_manage_access','rfc_view','rfc_manage','rfc_export','rfc_settings'] as $cap)$admin->add_cap($cap);}
}

add_action('init',function(){if(get_option('rcrm_access_db_version')!==RCRM_VERSION){rcrm_access_install();update_option('rcrm_access_db_version',RCRM_VERSION,false);}},16);
add_action('wp_login',function($login,$user){if($user instanceof WP_User)update_user_meta($user->ID,'rcrm_last_login',current_time('mysql'));},10,2);
add_filter('authenticate',function($user){if($user instanceof WP_User && get_user_meta($user->ID,'rcrm_user_disabled',true))return new WP_Error('rcrm_user_disabled','Seu acesso está temporariamente inativo. Entre em contato com a RECONTAR.');return $user;},50,1);

function rcrm_access_can_manage(): bool {return current_user_can('manage_options')||current_user_can('rcrm_manage_access');}
function rcrm_access_permission(){return rcrm_access_can_manage();}

function rcrm_access_log(int $target,string $action,array $details=[]): void {
    global $wpdb;$wpdb->insert($wpdb->prefix.'rcrm_access_audit',['actor_user_id'=>get_current_user_id(),'target_user_id'=>$target,'action'=>$action,'details'=>wp_json_encode($details),'created_at'=>current_time('mysql')]);
    if(function_exists('rcrm_suite_audit'))rcrm_suite_audit('access_'.$action,'user',$target,'Gestão de acesso: '.$action,$details);
}

function rcrm_user_access_map($user=null): array {
    if(!$user)$user=wp_get_current_user();if(!$user instanceof WP_User)return [];
    $is_admin=user_can($user,'manage_options');$out=[];
    foreach(rcrm_access_modules() as $key=>$label){
        if($is_admin){$out[$key]=true;continue;}
        if($key==='crm')$out[$key]=user_can($user,'rcrm_access')||(bool)get_user_meta($user->ID,'rcrm_access_crm',true);
        elseif($key==='financeiro')$out[$key]=user_can($user,'rcrm_finance_access')||(bool)get_user_meta($user->ID,'rcrm_access_financeiro',true);
        elseif($key==='usuarios')$out[$key]=user_can($user,'rcrm_manage_access')||(bool)get_user_meta($user->ID,'rcrm_access_usuarios',true);
        else $out[$key]=(bool)get_user_meta($user->ID,'rcrm_access_'.$key,true);
    }
    return $out;
}

function rcrm_access_user_payload(WP_User $u): array {
    $roles=(array)$u->roles;$is_admin=user_can($u,'manage_options');
    return [
        'id'=>$u->ID,'name'=>$u->display_name,'email'=>$u->user_email,'login'=>$u->user_login,'roles'=>$roles,
        'role'=>reset($roles)?:'','is_admin'=>$is_admin,'disabled'=>(bool)get_user_meta($u->ID,'rcrm_user_disabled',true),
        'phone'=>(string)get_user_meta($u->ID,'rcrm_phone',true),'cpf_cnpj'=>(string)get_user_meta($u->ID,'rcrm_cpf_cnpj',true),
        'user_type'=>(string)(get_user_meta($u->ID,'rcrm_user_type',true)?:'equipe'),'company'=>(string)get_user_meta($u->ID,'rcrm_company',true),
        'client_id'=>(int)get_user_meta($u->ID,'rcrm_client_id',true),'notes'=>(string)get_user_meta($u->ID,'rcrm_access_notes',true),
        'last_login'=>(string)get_user_meta($u->ID,'rcrm_last_login',true),'access'=>rcrm_user_access_map($u),
    ];
}

function rcrm_access_users(WP_REST_Request $r){
    if($r->get_method()==='GET'){
        global $wp_roles;$roles=[];foreach($wp_roles->roles as $key=>$role)$roles[$key]=translate_user_role($role['name']);
        $users=[];foreach(get_users(['orderby'=>'display_name','order'=>'ASC']) as $u)$users[]=rcrm_access_user_payload($u);
        $clients=[];if(function_exists('rcrm_fin_clients'))$clients=rcrm_fin_clients();else{global $wpdb;$t=rcrm_tables();$clients=$wpdb->get_results("SELECT id,company,trade_name,stage FROM {$t['leads']} ORDER BY COALESCE(NULLIF(trade_name,''),company) ASC LIMIT 5000",ARRAY_A)?:[];}return ['users'=>$users,'roles'=>$roles,'modules'=>rcrm_access_modules(),'current_user'=>get_current_user_id(),'clients'=>$clients];
    }
    $b=(array)$r->get_json_params();$id=absint($b['user_id']??0);$email=sanitize_email($b['user_email']??'');$name=sanitize_text_field($b['display_name']??'');
    if(!$email||!$name)return new WP_Error('required','Nome e e-mail são obrigatórios.',['status'=>400]);
    $role=sanitize_key($b['wp_role']??'subscriber');global $wp_roles;if(!isset($wp_roles->roles[$role]))$role='subscriber';if($id===get_current_user_id()){ $self=get_user_by('id',$id); if($self && user_can($self,'manage_options')){ $self_roles=(array)$self->roles; $role=reset($self_roles)?:'administrator'; } }
    if($id){$u=get_user_by('id',$id);if(!$u)return new WP_Error('not_found','Usuário não encontrado.',['status'=>404]);$result=wp_update_user(['ID'=>$id,'display_name'=>$name,'user_email'=>$email,'role'=>$role]);if(is_wp_error($result))return $result;$action='updated';}
    else{if(email_exists($email))return new WP_Error('email_exists','Já existe um usuário com este e-mail.',['status'=>409]);$base=sanitize_user(strstr($email,'@',true),true)?:'usuario';$login=$base;$n=1;while(username_exists($login)){$n++;$login=$base.$n;}$id=wp_create_user($login,wp_generate_password(24,true,true),$email);if(is_wp_error($id))return $id;wp_update_user(['ID'=>$id,'display_name'=>$name,'role'=>$role]);$action='created';}
    update_user_meta($id,'rcrm_phone',sanitize_text_field($b['phone']??''));update_user_meta($id,'rcrm_cpf_cnpj',sanitize_text_field($b['cpf_cnpj']??''));
    update_user_meta($id,'rcrm_user_type',in_array($b['user_type']??'', ['equipe','cliente'],true)?$b['user_type']:'equipe');update_user_meta($id,'rcrm_company',sanitize_text_field($b['company']??''));
    update_user_meta($id,'rcrm_client_id',absint($b['client_id']??0));update_user_meta($id,'rcrm_access_notes',sanitize_textarea_field($b['notes']??''));update_user_meta($id,'rcrm_user_disabled',!empty($b['disabled'])?1:0);
    $u=get_user_by('id',$id);$is_admin=$u&&user_can($u,'manage_options');$access=is_array($b['access']??null)?$b['access']:[];
    foreach(rcrm_access_modules() as $key=>$label){$value=$is_admin?1:(!empty($access[$key])?1:0);update_user_meta($id,'rcrm_access_'.$key,$value);}
    if($u&&!$is_admin){
        if(!empty($access['crm'])||array_filter($access))$u->add_cap('rcrm_access');else $u->remove_cap('rcrm_access');
        if(!empty($access['financeiro'])){foreach(['rcrm_finance_access','rfc_view','rfc_manage','rfc_export'] as $cap)$u->add_cap($cap);}else{foreach(['rcrm_finance_access','rfc_view','rfc_manage','rfc_export'] as $cap)$u->remove_cap($cap);}
        if(!empty($access['usuarios']))$u->add_cap('rcrm_manage_access');else $u->remove_cap('rcrm_manage_access');
    }
    if(!empty($b['send_invite']))retrieve_password($email);
    rcrm_access_log($id,$action,['email'=>$email,'role'=>$role,'disabled'=>!empty($b['disabled']),'access'=>$access]);
    return ['message'=>$action==='created'?'Usuário criado com sucesso.':'Usuário atualizado com sucesso.','user'=>rcrm_access_user_payload(get_user_by('id',$id))];
}

function rcrm_access_toggle(WP_REST_Request $r){$id=absint($r['id']);if(!$id||$id===get_current_user_id())return new WP_Error('self','Você não pode inativar seu próprio acesso.',['status'=>400]);$u=get_user_by('id',$id);if(!$u)return new WP_Error('not_found','Usuário não encontrado.',['status'=>404]);if(user_can($u,'manage_options'))return new WP_Error('admin','Administradores não podem ser inativados por esta ação rápida.',['status'=>400]);$disabled=(bool)get_user_meta($id,'rcrm_user_disabled',true);update_user_meta($id,'rcrm_user_disabled',$disabled?0:1);rcrm_access_log($id,$disabled?'reactivated':'disabled');return ['disabled'=>!$disabled,'message'=>$disabled?'Acesso reativado.':'Acesso inativado.'];}
function rcrm_access_reset(WP_REST_Request $r){$id=absint($r['id']);$u=get_user_by('id',$id);if(!$u)return new WP_Error('not_found','Usuário não encontrado.',['status'=>404]);$ok=retrieve_password($u->user_email);if(is_wp_error($ok))return $ok;rcrm_access_log($id,'password_reset_sent');return ['message'=>'E-mail de redefinição enviado.'];}
function rcrm_access_revoke(WP_REST_Request $r){$id=absint($r['id']);if($id===get_current_user_id())return new WP_Error('self','Para evitar encerrar sua sessão atual por engano, esta ação não pode ser aplicada ao usuário logado.',['status'=>400]);$u=get_user_by('id',$id);if(!$u)return new WP_Error('not_found','Usuário não encontrado.',['status'=>404]);WP_Session_Tokens::get_instance($id)->destroy_all();rcrm_access_log($id,'sessions_revoked');return ['message'=>'Todas as sessões foram encerradas.'];}
function rcrm_access_delete(WP_REST_Request $r){$id=absint($r['id']);if(!$id||$id===get_current_user_id())return new WP_Error('self','Você não pode excluir seu próprio usuário.',['status'=>400]);$u=get_user_by('id',$id);if(!$u)return new WP_Error('not_found','Usuário não encontrado.',['status'=>404]);if(user_can($u,'manage_options'))return new WP_Error('admin','Administradores não podem ser excluídos por esta tela.',['status'=>400]);rcrm_access_log($id,'deleted',['email'=>$u->user_email,'name'=>$u->display_name]);require_once ABSPATH.'wp-admin/includes/user.php';if(!wp_delete_user($id))return new WP_Error('delete_failed','Não foi possível excluir o usuário.',['status'=>500]);return ['deleted'=>true,'message'=>'Usuário excluído permanentemente.'];}
function rcrm_access_audit(WP_REST_Request $r){global $wpdb;$table=$wpdb->prefix.'rcrm_access_audit';$rows=$wpdb->get_results("SELECT a.*,actor.display_name actor,target.display_name target FROM {$table} a LEFT JOIN {$wpdb->users} actor ON actor.ID=a.actor_user_id LEFT JOIN {$wpdb->users} target ON target.ID=a.target_user_id ORDER BY a.id DESC LIMIT 150",ARRAY_A);return $rows?:[];}

add_action('rest_api_init',function(){
    $p='rcrm_access_permission';
    register_rest_route('rcrm/v1','/access/users',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_access_users']);
    register_rest_route('rcrm/v1','/access/user/(?P<id>\d+)/toggle',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_access_toggle']);
    register_rest_route('rcrm/v1','/access/user/(?P<id>\d+)/reset-password',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_access_reset']);
    register_rest_route('rcrm/v1','/access/user/(?P<id>\d+)/revoke-sessions',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_access_revoke']);
    register_rest_route('rcrm/v1','/access/user/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_access_delete']);
    register_rest_route('rcrm/v1','/access/audit',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_access_audit']);
});
