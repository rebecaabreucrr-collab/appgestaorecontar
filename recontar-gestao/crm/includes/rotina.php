<?php
/** RECONTAR CRM 2.3 — rotina de triagem com filtros salvos por usuário. */
if (!defined('ABSPATH')) exit;
function rcrm_routine_saved_filters(){
 $filters=get_user_meta(get_current_user_id(),'rcrm_saved_candidate_filters',true);
 return is_array($filters)?array_values($filters):[];
}
function rcrm_routine_filters(WP_REST_Request $request){
 $method=$request->get_method();
 if($method==='GET')return ['items'=>rcrm_routine_saved_filters()];
 $body=$request->get_json_params();if(!is_array($body))$body=[];
 $items=rcrm_routine_saved_filters();$action=sanitize_key($body['action']??'save');
 if($action==='delete'){
  $id=sanitize_key($body['id']??'');$items=array_values(array_filter($items,function($f)use($id){return $f['id']!==$id;}));
 }elseif($action==='save'){
  if(count($items)>=15)return new WP_Error('limit','Limite de 15 filtros salvos por usuário.',['status'=>400]);
  $name=substr(sanitize_text_field($body['name']??''),0,65);
  if($name==='')return new WP_Error('name','Informe um nome para o filtro.',['status'=>400]);
  $raw=$body['filters']??[];if(!is_array($raw))$raw=[];
  $fields=['q','city','cnae','segment','size','priority','status','sort','opened_from','opened_to'];
  $filters=[];foreach($fields as $f)$filters[$f]=substr(sanitize_text_field($raw[$f]??''),0,120);
  if(!in_array($filters['status'],['novo','cadastrado','descartado'],true))$filters['status']='novo';
  if(!in_array($filters['priority'],['','alta','media','baixa'],true))$filters['priority']='alta';
  $items[]=['id'=>sanitize_key('f'.wp_generate_password(12,false,false)),'name'=>$name,'filters'=>$filters];
 }else return new WP_Error('action','Ação desconhecida.',['status'=>400]);
 update_user_meta(get_current_user_id(),'rcrm_saved_candidate_filters',$items);
 return ['saved'=>true,'items'=>$items];
}
function rcrm_routine_summary(){
 global $wpdb;$t=rcrm_tables();$now=current_time('mysql');$day=current_time('Y-m-d');
 $summary=rcrm_intel_overview();
 $summary['candidates_pending']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['candidates']} WHERE status='novo'");
 $summary['tasks_due']=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['tasks']} WHERE status='pendente' AND due_at<=%s",$day.' 23:59:59'));
 // Duplicidades efetivas por CNPJ na base APROVADA, sem modificar registros.
 $summary['duplicated_cnpj_groups']=(int)$wpdb->get_var("SELECT COUNT(*) FROM (SELECT cnpj FROM {$t['leads']} WHERE cnpj<>'' GROUP BY cnpj HAVING COUNT(*)>1) dup");
 $summary['today']=$day;
 return $summary;
}
add_action('rest_api_init',function(){
 register_rest_route('rcrm/v1','/routine/summary',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>'rcrm_routine_summary']);
 register_rest_route('rcrm/v1','/routine/filters',['methods'=>'GET,POST','permission_callback'=>'rcrm_permission','callback'=>'rcrm_routine_filters']);
});
