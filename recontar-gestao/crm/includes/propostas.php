<?php
/** RECONTAR 2.5 — propostas comerciais imutáveis por versão, geradas a partir de simulações existentes. */
if(!defined('ABSPATH'))exit;
function rcrm_proposal_table(){global $wpdb;return $wpdb->prefix.'rcrm_proposal_versions';}
function rcrm_proposal_install(){
 if(get_option('rcrm_proposal_schema_version','')==='2.5')return;
 global $wpdb;require_once ABSPATH.'wp-admin/includes/upgrade.php';$c=$wpdb->get_charset_collate();$t=rcrm_proposal_table();
 dbDelta("CREATE TABLE $t (
 id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
 quote_id bigint(20) unsigned NOT NULL,
 version int NOT NULL DEFAULT 1,
 lead_id bigint(20) unsigned NOT NULL DEFAULT 0,
 client_name varchar(240) NOT NULL DEFAULT '',
 title varchar(220) NOT NULL DEFAULT '',
 scope longtext NULL,
 terms longtext NULL,
 valid_until date NULL,
 monthly_value decimal(12,2) NOT NULL DEFAULT 0,
 setup_value decimal(12,2) NOT NULL DEFAULT 0,
 created_at datetime NOT NULL,
 created_by bigint(20) unsigned NOT NULL DEFAULT 0,
 PRIMARY KEY  (id),
 UNIQUE KEY quote_version (quote_id,version),
 KEY quote_id (quote_id),
 KEY lead_id (lead_id)
 ) $c;");
 // Confirme que a tabela existe antes de considerar a migração concluída.
 $exists=$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($t)));
 if($exists===$t)update_option('rcrm_proposal_schema_version','2.5',false);
}
add_action('init','rcrm_proposal_install',22);
function rcrm_proposal_get(WP_REST_Request $r){
 global $wpdb;$t=rcrm_proposal_table();$qt=rcrm_tables()['quotes'];$lead=rcrm_tables()['leads'];
 $quote=absint($r->get_param('quote_id'));
 if(!$quote)return new WP_Error('quote','Selecione uma simulação de Honorários.',['status'=>400]);
 $source=$wpdb->get_row($wpdb->prepare("SELECT q.*,l.company,l.trade_name FROM $qt q LEFT JOIN $lead l ON l.id=q.lead_id WHERE q.id=%d",$quote),ARRAY_A);
 if(!$source)return new WP_Error('quote','Simulação não encontrada.',['status'=>404]);
 $versions=$wpdb->get_results($wpdb->prepare("SELECT * FROM $t WHERE quote_id=%d ORDER BY version DESC LIMIT 50",$quote),ARRAY_A);
 return ['quote'=>$source,'versions'=>$versions?:[]];
}
function rcrm_proposal_save(WP_REST_Request $r){
 global $wpdb;$t=rcrm_proposal_table();$ts=rcrm_tables();$b=$r->get_json_params();if(!is_array($b))$b=[];
 $quote=absint($b['quote_id']??0);$q=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$ts['quotes']} WHERE id=%d",$quote),ARRAY_A);
 if(!$q)return new WP_Error('quote','Simulação original não encontrada.',['status'=>404]);
 $title=substr(sanitize_text_field($b['title']??''),0,220);
 $client=substr(sanitize_text_field($b['client_name']??''),0,240);
 $scope=substr(sanitize_textarea_field($b['scope']??''),0,15000);
 $terms=substr(sanitize_textarea_field($b['terms']??''),0,12000);
 $until=(string)($b['valid_until']??'');
 $dt=DateTimeImmutable::createFromFormat('!Y-m-d',$until);
 if(!$dt||$dt->format('Y-m-d')!==$until)return new WP_Error('date','Escolha uma data de validade válida.',['status'=>400]);
 if(!$title||!$client||!$scope)return new WP_Error('fields','Informe título, empresa e escopo da proposta.',['status'=>400]);
 if(!$terms)return new WP_Error('terms','Informe as condições comerciais.',['status'=>400]);
 $lead=absint($q['lead_id']);if($lead){$company=$wpdb->get_var($wpdb->prepare("SELECT company FROM {$ts['leads']} WHERE id=%d",$lead));if(!$company)return new WP_Error('lead','Empresa vinculada não encontrada.',['status'=>404]);}
 // O histórico é somente de inclusão. Não sobrescrevemos versões anteriores.
 $version=1+(int)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(MAX(version),0) FROM $t WHERE quote_id=%d",$quote));
 $row=['quote_id'=>$quote,'version'=>$version,'lead_id'=>$lead,'client_name'=>$client,'title'=>$title,'scope'=>$scope,'terms'=>$terms,'valid_until'=>$until,'monthly_value'=>round((float)$q['monthly_value'],2),'setup_value'=>round((float)$q['setup_value'],2),'created_at'=>current_time('mysql'),'created_by'=>get_current_user_id()];
 $ok=$wpdb->insert($t,$row);
 if(!$ok)return new WP_Error('db','Banco não confirmou a proposta. '.$wpdb->last_error,['status'=>500]);
 $id=(int)$wpdb->insert_id;
 $saved=$wpdb->get_row($wpdb->prepare("SELECT * FROM $t WHERE id=%d",$id),ARRAY_A);
 if(!$saved||(int)$saved['quote_id']!==$quote||(float)$saved['monthly_value']!==(float)$row['monthly_value'])return new WP_Error('verify','A proposta não foi confirmada corretamente no banco.',['status'=>500]);
 if($lead)rcrm_log($lead,'proposta','Proposta comercial #'.$id.' (versão '.$version.') registrada como rascunho para revisão; não enviada.');
 return ['saved'=>true,'proposal'=>$saved,'message'=>'Versão da proposta salva. Nenhum PDF foi enviado.'];
}
add_action('rest_api_init',function(){
 register_rest_route('rcrm/v1','/proposal/versions',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>'rcrm_proposal_get']);
 register_rest_route('rcrm/v1','/proposal/save',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>'rcrm_proposal_save']);
});
