<?php
/**
 * RECONTAR CRM 1.9.0 — controle manual de propostas e negociação.
 * Nenhum disparo de mensagens, classificação tributária ou alteração da fila de CNPJs.
 */
if (!defined('ABSPATH')) exit;

function rcrm_neg_error($message, $status=400) {
    return new WP_Error('rcrm_negotiation', $message, ['status'=>$status]);
}
function rcrm_neg_lead($id) {
    global $wpdb;
    $t=rcrm_tables();
    return $wpdb->get_row($wpdb->prepare("SELECT id,company,trade_name,cnpj,segment,stage,score,opt_out,monthly_value,last_contact,created_at FROM {$t['leads']} WHERE id=%d", $id), ARRAY_A);
}
function rcrm_neg_reasons() {
    return ['honorarios'=>'Honorários/preço','concorrente'=>'Escolheu outro escritório','sem_interesse'=>'Sem interesse','sem_resposta'=>'Não respondeu','adiou'=>'Adiou a contratação','nao_perfil'=>'Fora do perfil','outro'=>'Outro motivo'];
}
function rcrm_neg_next_step($item, $pending=0, $latest_quote='') {
    $stage=(string)($item['stage']??'');
    if ($stage==='fechado') return 'Cliente conquistado: iniciar onboarding e contrato.';
    if ($stage==='perdido') return 'Negócio perdido: revisar motivo e aprendizado.';
    if ((int)($item['opt_out']??0)) return 'Não contatar — bloqueio de abordagem ativo.';
    if ($pending>0) return 'Verifique a tarefa pendente na Agenda.';
    if (!empty($item['next_step'])) return (string)$item['next_step'];
    if ($latest_quote==='enviada') return 'Confirmar recebimento da proposta sem insistência indevida.';
    if ($stage==='proposta' && $latest_quote==='') return 'Preparar ou registrar proposta de honorários.';
    if ($stage==='negociacao') return 'Registrar objeções e definir próximo contato.';
    return 'Concluir diagnóstico e definir a próxima atividade.';
}
function rcrm_neg_summary() {
    global $wpdb;
    $t=rcrm_tables();
    $stages=$wpdb->get_results("SELECT stage, COUNT(*) AS n, COALESCE(SUM(monthly_value),0) AS mrr FROM {$t['leads']} WHERE stage IN ('proposta','negociacao','fechado','perdido') GROUP BY stage", ARRAY_A);
    $summary=['proposta'=>0,'negociacao'=>0,'fechado'=>0,'perdido'=>0,'mrr_fechado'=>0.0,'pipeline_sem_ponderacao'=>0.0];
    foreach($stages as $s){$summary[$s['stage']]=(int)$s['n'];if($s['stage']==='fechado')$summary['mrr_fechado']=(float)$s['mrr'];}
    $summary['pipeline_sem_ponderacao']=(float)$wpdb->get_var("SELECT COALESCE(SUM(CASE WHEN COALESCE(m.expected_monthly,0)>0 THEN m.expected_monthly ELSE l.monthly_value END),0) FROM {$t['leads']} l LEFT JOIN {$t['deal_meta']} m ON m.lead_id=l.id WHERE l.stage IN ('proposta','negociacao')");
    $summary['propostas_enviadas']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['quotes']} WHERE status='enviada'");
    $summary['total_leads']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']}");
    // Segmentos: somente empresas aprovadas, nunca a fila nacional de candidatos.
    $segments=$wpdb->get_results("SELECT COALESCE(NULLIF(TRIM(segment),''),'Não informado') AS segmento,COUNT(*) AS leads, SUM(CASE WHEN stage='fechado' THEN 1 ELSE 0 END) AS fechados, SUM(CASE WHEN stage='perdido' THEN 1 ELSE 0 END) AS perdidos, SUM(CASE WHEN stage IN ('proposta','negociacao') THEN 1 ELSE 0 END) AS negociando, COALESCE(SUM(CASE WHEN stage='fechado' THEN monthly_value ELSE 0 END),0) AS mrr FROM {$t['leads']} GROUP BY COALESCE(NULLIF(TRIM(segment),''),'Não informado') ORDER BY leads DESC LIMIT 30",ARRAY_A);
    $losses=$wpdb->get_results($wpdb->prepare("SELECT COALESCE(NULLIF(m.loss_reason,''),'sem_registro') AS motivo,COUNT(*) AS total FROM {$t['leads']} l LEFT JOIN {$t['deal_meta']} m ON m.lead_id=l.id WHERE l.stage=%s GROUP BY COALESCE(NULLIF(m.loss_reason,''),'sem_registro') ORDER BY total DESC",'perdido'),ARRAY_A);
    return ['stats'=>$summary,'segments'=>$segments,'losses'=>$losses,'reasons'=>rcrm_neg_reasons(), 'definition'=>'Conversão por segmento = fechados / leads aprovados registrados no CRM (não representa a taxa de resposta nem as 9.442 empresas da fila).'];
}
function rcrm_neg_list(WP_REST_Request $r) {
    global $wpdb;
    $t=rcrm_tables();
    $page=max(1,min(9999,absint($r->get_param('page'))?:1));
    $per=max(10,min(50,absint($r->get_param('per_page'))?:20));
    $stage=sanitize_key((string)$r->get_param('stage'));
    $allowed=['proposta','negociacao','fechado','perdido'];
    $search=substr(trim(sanitize_text_field((string)$r->get_param('q'))),0,120);
    $where="l.stage IN ('proposta','negociacao','fechado','perdido')";
    $p=[];
    if($stage && in_array($stage,$allowed,true)){$where.=' AND l.stage=%s';$p[]=$stage;}
    if($search!==''){$like='%'.$wpdb->esc_like($search).'%';$where.=' AND (l.company LIKE %s OR l.trade_name LIKE %s OR l.cnpj LIKE %s OR l.segment LIKE %s)';array_push($p,$like,$like,$like,$like);}
    $total=(int)$wpdb->get_var($p?$wpdb->prepare("SELECT COUNT(*) FROM {$t['leads']} l WHERE $where",$p):"SELECT COUNT(*) FROM {$t['leads']} l WHERE $where");
    $offset=($page-1)*$per;
    $sql="SELECT l.id,l.company,l.trade_name,l.cnpj,l.segment,l.stage,l.score,l.opt_out,l.monthly_value,l.last_contact,m.expected_monthly,m.expected_close,m.next_step,m.loss_reason,m.loss_detail,m.won_at,m.lost_at,
      (SELECT q.status FROM {$t['quotes']} q WHERE q.lead_id=l.id ORDER BY q.id DESC LIMIT 1) AS quote_status,
      (SELECT q.id FROM {$t['quotes']} q WHERE q.lead_id=l.id ORDER BY q.id DESC LIMIT 1) AS quote_id,
      (SELECT COUNT(*) FROM {$t['tasks']} task WHERE task.lead_id=l.id AND task.status='pendente') AS pending_tasks
      FROM {$t['leads']} l LEFT JOIN {$t['deal_meta']} m ON m.lead_id=l.id
      WHERE $where ORDER BY FIELD(l.stage,'proposta','negociacao','fechado','perdido'),l.score DESC,l.updated_at DESC,l.id DESC LIMIT %d OFFSET %d";
    $rows=$wpdb->get_results($wpdb->prepare($sql,array_merge($p,[$per,$offset])),ARRAY_A);
    foreach($rows as &$row) {$row['suggestion']=rcrm_neg_next_step($row,(int)$row['pending_tasks'],(string)$row['quote_status']);}unset($row);
    return ['items'=>$rows,'total'=>$total,'page'=>$page,'per_page'=>$per,'pages'=>max(1,(int)ceil($total/$per))];
}
function rcrm_neg_find(WP_REST_Request $r) {
    global $wpdb;$t=rcrm_tables();
    $lead_id=absint($r->get_param('lead_id'));
    if($lead_id){$row=$wpdb->get_row($wpdb->prepare("SELECT l.id,l.company,l.trade_name,l.cnpj,l.segment,l.stage,l.opt_out,l.monthly_value,m.expected_monthly,m.expected_close,m.next_step,m.loss_reason,m.loss_detail FROM {$t['leads']} l LEFT JOIN {$t['deal_meta']} m ON m.lead_id=l.id WHERE l.id=%d",$lead_id),ARRAY_A);return ['items'=>$row?[$row]:[]];}
    $q=trim(sanitize_text_field((string)$r->get_param('q')));
    if(strlen($q)<2)return ['items'=>[]];
    $like='%'.$wpdb->esc_like(substr($q,0,120)).'%';
    $rows=$wpdb->get_results($wpdb->prepare("SELECT l.id,l.company,l.trade_name,l.cnpj,l.segment,l.stage,l.opt_out,l.monthly_value,
      m.expected_monthly,m.expected_close,m.next_step,m.loss_reason,m.loss_detail FROM {$t['leads']} l LEFT JOIN {$t['deal_meta']} m ON m.lead_id=l.id
      WHERE (l.company LIKE %s OR l.trade_name LIKE %s OR l.cnpj LIKE %s) ORDER BY l.score DESC,l.id DESC LIMIT 20",$like,$like,$like),ARRAY_A);
    return ['items'=>$rows];
}
function rcrm_neg_date($value) {
    $value=trim((string)$value);
    if($value==='')return null;
    $d=DateTimeImmutable::createFromFormat('!Y-m-d',$value,wp_timezone());
    return ($d && $d->format('Y-m-d')===$value)?$value:false;
}
function rcrm_neg_update(WP_REST_Request $r) {
    global $wpdb;$t=rcrm_tables();
    $b=$r->get_json_params();if(!is_array($b))$b=[];
    $id=absint($b['lead_id']??0);$lead=rcrm_neg_lead($id);
    if(!$lead)return rcrm_neg_error('Empresa não encontrada no cadastro comercial.',404);
    $stage=sanitize_key((string)($b['stage']??''));
    if(!in_array($stage,['proposta','negociacao','fechado','perdido'],true))return rcrm_neg_error('Etapa de negociação inválida.');
    if($stage==='fechado' && empty($b['confirm_close']))return rcrm_neg_error('Para registrar o fechamento, marque a confirmação explícita.');
    $reason=sanitize_key((string)($b['loss_reason']??''));
    if($stage==='perdido'&&!array_key_exists($reason,rcrm_neg_reasons()))return rcrm_neg_error('Selecione o motivo da perda.');
    $date=rcrm_neg_date($b['expected_close']??'');
    if($date===false)return rcrm_neg_error('Data de fechamento prevista inválida.');
    $value=(float)($b['expected_monthly']??0);
    if(!is_finite($value)||$value<0||$value>100000000)return rcrm_neg_error('Informe um valor mensal válido.');
    $next=substr(sanitize_text_field((string)($b['next_step']??'')),0,240);
    $detail=substr(sanitize_textarea_field((string)($b['loss_detail']??'')),0,1500);
    $now=current_time('mysql');
    $oldmeta=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['deal_meta']} WHERE lead_id=%d",$id),ARRAY_A);
    $meta=['expected_monthly'=>round($value,2),'expected_close'=>$date,'next_step'=>$next,
      'loss_reason'=>$stage==='perdido'?$reason:'','loss_detail'=>$stage==='perdido'?$detail:'',
      'won_at'=>$stage==='fechado'?($oldmeta['won_at']??$now):null,
      'lost_at'=>$stage==='perdido'?($oldmeta['lost_at']??$now):null,
      'updated_at'=>$now];
    // Preserve original close/loss timestamps while status remains unchanged; reset when reopened.
    if($stage==='fechado' && (($lead['stage']??'')!=='fechado'))$meta['won_at']=$now;
    if($stage==='perdido' && (($lead['stage']??'')!=='perdido'))$meta['lost_at']=$now;
    if($oldmeta){$ok=$wpdb->update($t['deal_meta'],$meta,['lead_id'=>$id]);}
    else {$ok=$wpdb->insert($t['deal_meta'],array_merge(['lead_id'=>$id],$meta));}
    if($ok===false)return rcrm_neg_error('Falha ao salvar informações da negociação.',500);
    if($stage==='fechado'){
        $saved=$wpdb->update($t['leads'],['monthly_value'=>round($value,2),'updated_at'=>$now],['id'=>$id]);
        if($saved===false)return rcrm_neg_error('Dados adicionais salvos, mas houve falha ao atualizar o valor mensal. Verifique a ficha.',500);
    }
    $stage_saved=rcrm_set_lead_stage($id,$stage,'Negociação: '.$lead['stage'].' → '.$stage.($stage==='perdido'?' | motivo: '.$reason:''));
    if(is_wp_error($stage_saved))return $stage_saved;
    if($stage===(string)$lead['stage'] && ($oldmeta===null || (string)$meta['loss_reason']!==(string)($oldmeta['loss_reason']??''))){
       rcrm_log($id,'negociacao','Negociação atualizada'.($stage==='perdido'?' | motivo: '.$reason:''));
    }
    return ['saved'=>true,'stage'=>$stage,'stage_changed'=>!empty($stage_saved['changed']),'message'=>'Negociação registrada e Pipeline sincronizado. Nenhuma mensagem foi enviada.'];
}
function rcrm_neg_quotes(WP_REST_Request $r) {
    global $wpdb;$t=rcrm_tables();
    $lead=absint($r->get_param('lead_id'));
    $where='q.lead_id>0';$p=[];
    if($lead){$where.=' AND q.lead_id=%d';$p[]=$lead;}
    $sql="SELECT q.id,q.lead_id,q.monthly_value,q.setup_value,q.status,q.created_at,l.company,l.trade_name
      FROM {$t['quotes']} q INNER JOIN {$t['leads']} l ON l.id=q.lead_id WHERE $where ORDER BY q.id DESC LIMIT 100";
    return ['items'=>$wpdb->get_results($p?$wpdb->prepare($sql,$p):$sql,ARRAY_A)];
}
function rcrm_neg_quote_status(WP_REST_Request $r) {
    global $wpdb;$t=rcrm_tables();
    $b=$r->get_json_params();if(!is_array($b))$b=[];
    $id=absint($b['quote_id']??0);
    $status=sanitize_key((string)($b['status']??''));
    if(!in_array($status,['rascunho','enviada','aceita','recusada','expirada'],true))return rcrm_neg_error('Status de proposta inválido.');
    if($status==='enviada' && empty($b['confirm_sent']))return rcrm_neg_error('Confirme que a proposta foi efetivamente enviada fora do CRM.');
    $quote=$wpdb->get_row($wpdb->prepare("SELECT q.id,q.lead_id,q.status,l.stage FROM {$t['quotes']} q INNER JOIN {$t['leads']} l ON l.id=q.lead_id WHERE q.id=%d",$id),ARRAY_A);
    if(!$quote)return rcrm_neg_error('Proposta não encontrada.',404);
    if($quote['status']===$status)return ['saved'=>true,'unchanged'=>true,'message'=>'Proposta já está neste status.'];
    $ok=$wpdb->update($t['quotes'],['status'=>$status],['id'=>$id]);
    if($ok===false)return rcrm_neg_error('Não foi possível atualizar a proposta.',500);
    $stage_changed=false;
    if($status==='enviada' && !in_array((string)$quote['stage'],['proposta','negociacao','fechado','perdido'],true)){
        $sr=rcrm_set_lead_stage((int)$quote['lead_id'],'proposta','Proposta #'.$id.' marcada como enviada; etapa atualizada para Proposta enviada.');
        $stage_changed=is_array($sr)&&!empty($sr['changed']);
    }
    rcrm_log((int)$quote['lead_id'],'proposta','Proposta #'.$id.': '.$quote['status'].' → '.$status);
    return ['saved'=>true,'stage_changed'=>$stage_changed,'message'=>'Status da proposta registrado'.($stage_changed?' e Pipeline sincronizado.':'.').' Nenhuma mensagem foi enviada.'];
}
add_action('rest_api_init',function(){
    $p='rcrm_permission';
    register_rest_route('rcrm/v1','/negotiation/overview',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_neg_summary']);
    register_rest_route('rcrm/v1','/negotiation/leads',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_neg_list']);
    register_rest_route('rcrm/v1','/negotiation/find',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_neg_find']);
    register_rest_route('rcrm/v1','/negotiation/update',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_neg_update']);
    register_rest_route('rcrm/v1','/negotiation/quotes',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_neg_quotes']);
    register_rest_route('rcrm/v1','/negotiation/quote-status',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_neg_quote_status']);
});
