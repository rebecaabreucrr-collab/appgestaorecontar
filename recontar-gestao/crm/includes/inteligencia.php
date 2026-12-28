<?php
/**
 * RECONTAR 2.1.0 — Inteligência comercial baseada exclusivamente em dados registrados.
 * Não altera funil, não dispara mensagens, não processa a base nacional de CNPJs.
 */
if (!defined('ABSPATH')) exit;

function rcrm_intel_error($message,$status=400){
    return new WP_Error('rcrm_intelligence', $message, ['status'=>$status]);
}
function rcrm_intel_active_clause(){
    return "l.opt_out=0 AND l.stage NOT IN ('fechado','perdido')";
}
function rcrm_intel_overview(){
    global $wpdb;
    $t=rcrm_tables();
    $today=current_time('Y-m-d');
    $now=current_time('mysql');
    $tomorrow=(new DateTimeImmutable($today.' 00:00:00',wp_timezone()))->modify('+1 day')->format('Y-m-d');
    $cutoff=(new DateTimeImmutable($now,wp_timezone()))->modify('-3 days')->format('Y-m-d H:i:s');
    $active=rcrm_intel_active_clause();
    $metrics=[
        'active'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} l WHERE $active"),
        'high'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} l WHERE $active AND l.score>=70"),
        'overdue'=>(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(DISTINCT l.id) FROM {$t['leads']} l INNER JOIN {$t['tasks']} task ON task.lead_id=l.id WHERE $active AND task.status='pendente' AND task.due_at<%s",$now)),
        'today'=>(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(DISTINCT l.id) FROM {$t['leads']} l INNER JOIN {$t['tasks']} task ON task.lead_id=l.id WHERE $active AND task.status='pendente' AND task.due_at>=%s AND task.due_at<%s",$today.' 00:00:00',$tomorrow.' 00:00:00')),
        'without_next'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} l WHERE $active AND NOT EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente')"),
        'without_contact'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} l WHERE $active AND NOT EXISTS (SELECT 1 FROM {$t['outreach']} o WHERE o.lead_id=l.id AND o.outcome NOT IN ('observacao','nao_contatar')) AND l.last_contact IS NULL"),
        'proposal_stale'=>(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['leads']} l WHERE $active AND l.stage IN ('proposta','negociacao') AND ((l.last_contact IS NOT NULL AND l.last_contact<%s) OR (l.last_contact IS NULL AND l.updated_at<%s)) AND NOT EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente')",$cutoff,$cutoff)),
    ];
    // Conversão por segmento usa empresas realmente abordadas. WhatsApp oficial entra quando a conversa está vinculada ao lead.
    $wa=function_exists('rcrm_wa_tables')?rcrm_wa_tables():['chats'=>'','messages'=>''];
    $waOk=$wa['messages'] && $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($wa['messages'])))===$wa['messages'];
    $waApproach=$waOk?" OR EXISTS (SELECT 1 FROM {$wa['chats']} wc INNER JOIN {$wa['messages']} wm ON wm.chat_id=wc.id WHERE wc.lead_id=l.id AND wm.direction='outbound')":"";
    $waResponse=$waOk?" OR EXISTS (SELECT 1 FROM {$wa['chats']} wc2 INNER JOIN {$wa['messages']} wm2 ON wm2.chat_id=wc2.id WHERE wc2.lead_id=l.id AND wm2.direction='inbound')":"";
    $approachedExpr="(EXISTS (SELECT 1 FROM {$t['outreach']} o WHERE o.lead_id=l.id AND o.outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse')) $waApproach)";
    $respondedExpr="(EXISTS (SELECT 1 FROM {$t['outreach']} o2 WHERE o2.lead_id=l.id AND o2.outcome IN ('segundo_contato','terceiro_contato','reuniao','proposta','sem_interesse')) $waResponse)";
    $segments=$wpdb->get_results("SELECT COALESCE(NULLIF(TRIM(l.segment),''),'Não informado') AS segmento,
        COUNT(*) AS leads,
        SUM(CASE WHEN $approachedExpr THEN 1 ELSE 0 END) AS abordados,
        SUM(CASE WHEN $respondedExpr THEN 1 ELSE 0 END) AS responderam,
        SUM(CASE WHEN l.stage='fechado' AND $approachedExpr THEN 1 ELSE 0 END) AS fechados,
        SUM(CASE WHEN l.stage IN ('proposta','negociacao') AND $approachedExpr THEN 1 ELSE 0 END) AS negociando,
        COALESCE(SUM(CASE WHEN l.stage='fechado' AND $approachedExpr THEN l.monthly_value ELSE 0 END),0) AS receita
        FROM {$t['leads']} l
        GROUP BY COALESCE(NULLIF(TRIM(l.segment),''),'Não informado')
        ORDER BY abordados DESC,leads DESC LIMIT 20",ARRAY_A);
    $models=$wpdb->get_results("SELECT template_kind AS modelo,
       COUNT(*) AS interacoes,
       COUNT(DISTINCT CASE WHEN outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse') THEN lead_id END) AS empresas_abordadas,
       COUNT(DISTINCT CASE WHEN outcome IN ('segundo_contato','terceiro_contato','reuniao','proposta','sem_interesse') THEN lead_id END) AS empresas_responderam
       FROM {$t['outreach']}
       WHERE template_kind<>'' AND outcome NOT IN ('observacao','nao_contatar')
       GROUP BY template_kind ORDER BY empresas_abordadas DESC",ARRAY_A);
    return [
       'metrics'=>$metrics, 'segments'=>$segments, 'models'=>$models,
       'generated_at'=>$now,
       'definitions'=>[
          'escopo'=>'Somente empresas já aprovadas/cadastradas no CRM. Candidatos da fila do DF não entram nestes indicadores.',
          'resposta'=>'Respostas registradas na Central de Abordagens ou recebidas pelo WhatsApp oficial em conversa vinculada.',
          'modelo'=>'O resultado é associado ao modelo registrado naquela interação, não prova causalidade nem mede mensagens realmente enviadas.',
          'conversao'=>'Taxa por segmento: contratos fechados divididos pelas empresas abordadas do segmento. Abordagens incluem Central de Abordagens e WhatsApp oficial vinculado.',
       ]
    ];
}
function rcrm_intel_queue(WP_REST_Request $r){
    global $wpdb;
    $t=rcrm_tables();
    $page=max(1,min(99999,absint($r->get_param('page'))?:1));
    $per=max(10,min(50,absint($r->get_param('per_page'))?:20));
    $filter=sanitize_key((string)$r->get_param('filter'));
    if(!in_array($filter,['todos','atrasados','hoje','sem_contato','propostas','sem_proxima'],true))$filter='todos';
    $term=substr(trim(sanitize_text_field((string)$r->get_param('q'))),0,120);
    $segment=substr(trim(sanitize_text_field((string)$r->get_param('segment'))),0,120);
    $now=current_time('mysql');
    $today=current_time('Y-m-d');
    $tomorrow=(new DateTimeImmutable($today.' 00:00:00',wp_timezone()))->modify('+1 day')->format('Y-m-d');
    $cutoff=(new DateTimeImmutable($now,wp_timezone()))->modify('-3 days')->format('Y-m-d H:i:s');
    $where=rcrm_intel_active_clause();$params=[];
    if($term!==''){$like='%'.$wpdb->esc_like($term).'%';$where.=' AND (l.company LIKE %s OR l.trade_name LIKE %s OR l.cnpj LIKE %s OR l.segment LIKE %s)';array_push($params,$like,$like,$like,$like);}
    if($segment!==''){$where.=' AND l.segment=%s';$params[]=$segment;}
    switch($filter){
      case 'atrasados':$where.=" AND EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente' AND ta.due_at<%s)";$params[]=$now;break;
      case 'hoje':$where.=" AND EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente' AND ta.due_at>=%s AND ta.due_at<%s)";array_push($params,$today.' 00:00:00',$tomorrow.' 00:00:00');break;
      case 'sem_contato':$where.=" AND NOT EXISTS (SELECT 1 FROM {$t['outreach']} o WHERE o.lead_id=l.id AND o.outcome NOT IN ('observacao','nao_contatar')) AND l.last_contact IS NULL";break;
      case 'propostas':$where.=" AND l.stage IN ('proposta','negociacao') AND ((l.last_contact IS NOT NULL AND l.last_contact<%s) OR (l.last_contact IS NULL AND l.updated_at<%s)) AND NOT EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente')";array_push($params,$cutoff,$cutoff);break;
      case 'sem_proxima':$where.=" AND NOT EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente')";break;
    }
    $totalQuery="SELECT COUNT(*) FROM {$t['leads']} l WHERE $where";
    $total=(int)$wpdb->get_var($params?$wpdb->prepare($totalQuery,$params):$totalQuery);
    $offset=($page-1)*$per;
    $sql="SELECT l.id,l.company,l.trade_name,l.cnpj,l.segment,l.score,l.stage,l.last_contact,l.phone,l.opt_out,
      (SELECT MIN(ta.due_at) FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente') AS next_due,
      (SELECT MAX(o.created_at) FROM {$t['outreach']} o WHERE o.lead_id=l.id AND o.outcome NOT IN ('observacao','nao_contatar')) AS last_interaction,
      (SELECT q.status FROM {$t['quotes']} q WHERE q.lead_id=l.id ORDER BY q.id DESC LIMIT 1) AS quote_status
      FROM {$t['leads']} l WHERE $where ORDER BY
      CASE
       WHEN EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente' AND ta.due_at<%s) THEN 0
       WHEN EXISTS (SELECT 1 FROM {$t['tasks']} ta WHERE ta.lead_id=l.id AND ta.status='pendente' AND ta.due_at<%s) THEN 1
       WHEN l.stage IN ('proposta','negociacao') THEN 2
       WHEN l.last_contact IS NULL THEN 3
       ELSE 4 END ASC,
       l.score DESC,l.id DESC LIMIT %d OFFSET %d";
    $items=$wpdb->get_results($wpdb->prepare($sql,array_merge($params,[$now,$tomorrow.' 00:00:00',$per,$offset])),ARRAY_A);
    foreach($items as &$item){
       $due=(string)($item['next_due']??'');
       if($due!=='' && $due<$now){$item['urgency']='atrasado';$item['next_action']='Retomar a tarefa vencida. Confira o histórico antes de fazer contato.';}
       elseif($due!=='' && substr($due,0,10)===$today){$item['urgency']='hoje';$item['next_action']='Cumprir a tarefa agendada para hoje.';}
       elseif($due!==''){$item['urgency']='agendado';$item['next_action']='Próxima tarefa já agendada. Prepare-se para a data prevista.';}
       elseif(in_array($item['stage'],['proposta','negociacao'],true)){$item['urgency']='proposta';$item['next_action']='Conferir a proposta e definir um retorno adequado.';}
       elseif(empty($item['last_contact'])&&empty($item['last_interaction'])){$item['urgency']='sem_contato';$item['next_action']='Qualificar contato e preparar uma primeira abordagem personalizada.';}
       else{$item['urgency']='sem_proxima';$item['next_action']='Registrar próxima ação e agendar follow-up, se apropriado.';}
    }
    unset($item);
    return ['items'=>$items,'total'=>$total,'page'=>$page,'per_page'=>$per,'pages'=>max(1,(int)ceil($total/$per)),'filter'=>$filter,'generated_at'=>$now];
}
function rcrm_intel_schedule(WP_REST_Request $r){
    global $wpdb;
    $t=rcrm_tables();$body=$r->get_json_params();if(!is_array($body))$body=[];
    $id=absint($body['lead_id']??0);
    $lead=$wpdb->get_row($wpdb->prepare("SELECT id,company,trade_name,stage,opt_out FROM {$t['leads']} WHERE id=%d",$id),ARRAY_A);
    if(!$lead)return rcrm_intel_error('Empresa não encontrada na base comercial.',404);
    if((int)$lead['opt_out']||in_array($lead['stage'],['fechado','perdido'],true))return rcrm_intel_error('Não é permitido agendar abordagem para empresa bloqueada ou negociação encerrada.',403);
    $when=trim((string)($body['due_at']??''));
    $when=str_replace('T',' ',$when);
    if(preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/',$when))$when.=':00';
    $date=DateTimeImmutable::createFromFormat('!Y-m-d H:i:s',$when,wp_timezone());
    if(!$date||$date->format('Y-m-d H:i:s')!==$when)return rcrm_intel_error('Escolha uma data e horário válidos.');
    if($when<=current_time('mysql'))return rcrm_intel_error('O horário do follow-up deve estar no futuro.');
    $existing=(int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['tasks']} WHERE lead_id=%d AND status='pendente' AND due_at=%s AND title LIKE %s LIMIT 1",$id,$when,$wpdb->esc_like('Follow-up comercial:').'%'));
    if($existing)return rcrm_intel_error('Já existe um follow-up dessa empresa nesse horário.',409);
    $title='Follow-up comercial: '.substr($lead['trade_name']?:$lead['company'],0,150);
    $ok=$wpdb->insert($t['tasks'],['lead_id'=>$id,'title'=>$title,'due_at'=>$when,'status'=>'pendente','created_at'=>current_time('mysql')]);
    if(!$ok)return rcrm_intel_error('O banco não confirmou o agendamento.',500);
    $taskId=(int)$wpdb->insert_id;
    $verified=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['tasks']} WHERE id=%d AND lead_id=%d AND due_at=%s",$taskId,$id,$when));
    if(!$verified)return rcrm_intel_error('A tarefa não foi confirmada após salvar. Confira a Agenda.',500);
    rcrm_log($id,'tarefa','Follow-up agendado manualmente pela Inteligência Comercial para '.$when);
    return ['saved'=>true,'task_id'=>$taskId,'due_at'=>$when,'message'=>'Follow-up criado na Agenda. Nenhuma mensagem foi enviada.'];
}
add_action('rest_api_init',function(){
    $p='rcrm_permission';
    register_rest_route('rcrm/v1','/intelligence/overview',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_intel_overview']);
    register_rest_route('rcrm/v1','/intelligence/queue',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_intel_queue']);
    register_rest_route('rcrm/v1','/intelligence/followup',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_intel_schedule']);
});
