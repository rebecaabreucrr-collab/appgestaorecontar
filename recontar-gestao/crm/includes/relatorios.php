<?php
/**
 * RECONTAR CRM 2.8.0 — Relatórios comerciais + gestão consolidados por período.
 * Indicadores auditáveis baseados apenas em registros do CRM e WhatsApp oficial vinculado.
 */
if (!defined('ABSPATH')) exit;

function rcrm_reports_error($message,$status=400){
    return new WP_Error('rcrm_reports',$message,['status'=>$status]);
}
function rcrm_reports_parse_date($value){
    $value=trim((string)$value);
    $d=DateTimeImmutable::createFromFormat('!Y-m-d',$value,wp_timezone());
    return ($d && $d->format('Y-m-d')===$value)?$d:null;
}
function rcrm_reports_period(WP_REST_Request $r){
    $mode=sanitize_key((string)$r->get_param('mode'));
    if(!in_array($mode,['month','year','custom'],true))$mode='month';
    $tz=wp_timezone();
    $today=new DateTimeImmutable('now',$tz);
    if($mode==='year'){
        $year=(int)$r->get_param('year');
        if($year<2000||$year>2100)$year=(int)$today->format('Y');
        $from=new DateTimeImmutable(sprintf('%04d-01-01',$year),$tz);
        $to=new DateTimeImmutable(sprintf('%04d-12-31',$year),$tz);
        $key='year:'.$year;
        $label=(string)$year;
    }elseif($mode==='custom'){
        $from=rcrm_reports_parse_date($r->get_param('from'));
        $to=rcrm_reports_parse_date($r->get_param('to'));
        if(!$from||!$to)return rcrm_reports_error('Informe datas inicial e final válidas.');
        if($to<$from)return rcrm_reports_error('A data final não pode ser anterior à data inicial.');
        if($from->diff($to)->days>3660)return rcrm_reports_error('O período máximo permitido é de 10 anos.');
        $key='custom:'.$from->format('Y-m-d').':'.$to->format('Y-m-d');
        $label=$from->format('d/m/Y').' a '.$to->format('d/m/Y');
    }else{
        $month=preg_replace('/[^0-9-]/','',(string)$r->get_param('month'));
        if(!preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/',$month))$month=$today->format('Y-m');
        $from=new DateTimeImmutable($month.'-01',$tz);
        $to=$from->modify('last day of this month');
        $key='month:'.$month;
        $label=wp_date('F/Y',$from->getTimestamp(),$tz);
    }
    $localStart=$from->format('Y-m-d').' 00:00:00';
    $localEnd=$to->modify('+1 day')->format('Y-m-d').' 00:00:00';
    $utc=new DateTimeZone('UTC');
    $utcStart=$from->setTime(0,0)->setTimezone($utc)->format('Y-m-d H:i:s');
    $utcEnd=$to->modify('+1 day')->setTime(0,0)->setTimezone($utc)->format('Y-m-d H:i:s');
    return [
        'mode'=>$mode,'from'=>$from->format('Y-m-d'),'to'=>$to->format('Y-m-d'),'label'=>$label,'key'=>$key,
        'local_start'=>$localStart,'local_end'=>$localEnd,'utc_start'=>$utcStart,'utc_end'=>$utcEnd,
    ];
}
function rcrm_reports_goals_for($period){
    $uid=get_current_user_id();
    $all=get_user_meta($uid,'rcrm_report_goals',true);if(!is_array($all))$all=[];
    if(isset($all[$period['key']])&&is_array($all[$period['key']]))return array_merge(['abordagens'=>0,'reunioes'=>0,'fechados'=>0,'receita'=>0],$all[$period['key']]);
    // Migra metas antigas apenas para o mês atual, sem inventar metas para outros períodos.
    if($period['mode']==='month' && $period['key']==='month:'.current_time('Y-m')){
        $old=get_user_meta($uid,'rcrm_monthly_goals',true);
        if(is_array($old))return ['abordagens'=>(int)($old['abordagens']??0),'reunioes'=>(int)($old['reunioes']??0),'fechados'=>(int)($old['fechados']??0),'receita'=>(float)($old['mrr']??0)];
    }
    return ['abordagens'=>0,'reunioes'=>0,'fechados'=>0,'receita'=>0];
}
function rcrm_reports_goals(WP_REST_Request $r){
    $period=rcrm_reports_period($r);if(is_wp_error($period))return $period;
    if($r->get_method()==='GET')return ['period'=>$period,'goals'=>rcrm_reports_goals_for($period)];
    $b=$r->get_json_params();if(!is_array($b))$b=[];
    $data=[];
    foreach(['abordagens','reunioes','fechados'] as $k){$v=$b[$k]??0;if(!is_numeric($v)||$v<0||$v>100000000)return rcrm_reports_error('Meta inválida: '.$k);$data[$k]=(int)$v;}
    $v=$b['receita']??0;if(!is_numeric($v)||$v<0||$v>1000000000)return rcrm_reports_error('Meta de receita inválida.');$data['receita']=round((float)$v,2);
    $uid=get_current_user_id();$all=get_user_meta($uid,'rcrm_report_goals',true);if(!is_array($all))$all=[];$all[$period['key']]=$data;update_user_meta($uid,'rcrm_report_goals',$all);
    return ['saved'=>true,'period'=>$period,'goals'=>$data];
}
function rcrm_reports_approached_ids($period){
    global $wpdb;$t=rcrm_tables();$ids=[];
    $rows=$wpdb->get_col($wpdb->prepare("SELECT DISTINCT lead_id FROM {$t['outreach']} WHERE created_at>=%s AND created_at<%s AND outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse')",$period['local_start'],$period['local_end']));
    foreach((array)$rows as $id){$id=(int)$id;if($id>0)$ids[$id]=1;}
    if(function_exists('rcrm_wa_tables')){
        $wa=rcrm_wa_tables();
        $exists=$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($wa['messages'])));
        if($exists===$wa['messages']){
            $waRows=$wpdb->get_col($wpdb->prepare("SELECT DISTINCT c.lead_id FROM {$wa['messages']} m INNER JOIN {$wa['chats']} c ON c.id=m.chat_id WHERE c.lead_id>0 AND m.direction='outbound' AND m.created_at>=%s AND m.created_at<%s",$period['utc_start'],$period['utc_end']));
            foreach((array)$waRows as $id){$id=(int)$id;if($id>0)$ids[$id]=1;}
        }
    }
    return array_map('intval',array_keys($ids));
}
function rcrm_reports_closed_rows($period){
    global $wpdb;$t=rcrm_tables();
    return $wpdb->get_results($wpdb->prepare("SELECT l.id,l.company,l.cnpj,l.monthly_value,m.won_at FROM {$t['deal_meta']} m INNER JOIN {$t['leads']} l ON l.id=m.lead_id WHERE m.won_at>=%s AND m.won_at<%s ORDER BY m.won_at DESC,l.company ASC",$period['local_start'],$period['local_end']),ARRAY_A);
}
function rcrm_reports_responded_ids($period){
    global $wpdb;$t=rcrm_tables();$ids=[];
    $rows=$wpdb->get_col($wpdb->prepare("SELECT DISTINCT lead_id FROM {$t['outreach']} WHERE created_at>=%s AND created_at<%s AND outcome IN ('segundo_contato','terceiro_contato','reuniao','proposta','sem_interesse')",$period['local_start'],$period['local_end']));
    foreach((array)$rows as $id){$id=(int)$id;if($id>0)$ids[$id]=1;}
    if(function_exists('rcrm_wa_tables')){
        $wa=rcrm_wa_tables();$exists=$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($wa['messages'])));
        if($exists===$wa['messages']){
            $rows=$wpdb->get_col($wpdb->prepare("SELECT DISTINCT c.lead_id FROM {$wa['messages']} m INNER JOIN {$wa['chats']} c ON c.id=m.chat_id WHERE c.lead_id>0 AND m.direction='inbound' AND m.created_at>=%s AND m.created_at<%s",$period['utc_start'],$period['utc_end']));
            foreach((array)$rows as $id){$id=(int)$id;if($id>0)$ids[$id]=1;}
        }
    }
    return array_map('intval',array_keys($ids));
}
function rcrm_reports_segment_conversion($period,$approached,$closed){
    global $wpdb;$t=rcrm_tables();$responded=rcrm_reports_responded_ids($period);$closedMap=[];$revenue=[];
    foreach((array)$closed as $row){$closedMap[(int)$row['id']]=1;$revenue[(int)$row['id']]=(float)($row['monthly_value']??0);}
    $ids=array_values(array_unique(array_merge($approached,$responded,array_keys($closedMap))));if(!$ids)return [];
    $marks=implode(',',array_fill(0,count($ids),'%d'));
    $rows=$wpdb->get_results($wpdb->prepare("SELECT id,COALESCE(NULLIF(TRIM(segment),''),'Não informado') AS segment FROM {$t['leads']} WHERE id IN ($marks)",$ids),ARRAY_A);
    $a=array_fill_keys(array_map('intval',$approached),1);$r=array_fill_keys(array_map('intval',$responded),1);$out=[];
    foreach($rows as $row){$id=(int)$row['id'];$seg=(string)$row['segment'];if(!isset($out[$seg]))$out[$seg]=['segmento'=>$seg,'abordados'=>0,'responderam'=>0,'fechados'=>0,'receita'=>0.0];if(isset($a[$id]))$out[$seg]['abordados']++;if(isset($r[$id]))$out[$seg]['responderam']++;if(isset($closedMap[$id])&&isset($a[$id])){$out[$seg]['fechados']++;$out[$seg]['receita']+=($revenue[$id]??0);}}
    usort($out,function($x,$y){return ($y['abordados']<=>$x['abordados'])?:strcmp($x['segmento'],$y['segmento']);});return array_values($out);
}
function rcrm_reports_dashboard(WP_REST_Request $r){
    global $wpdb;$t=rcrm_tables();$period=rcrm_reports_period($r);if(is_wp_error($period))return $period;
    $approached=rcrm_reports_approached_ids($period);$closedRaw=rcrm_reports_closed_rows($period);$closedIds=[];$revenue=0.0;
    foreach($closedRaw as $row){$closedIds[(int)$row['id']]=1;$revenue+=(float)$row['monthly_value'];}
    $segments=rcrm_reports_segment_conversion($period,$approached,$closedRaw);
    $closed=[];foreach($closedRaw as $row)$closed[]=['id'=>(int)$row['id'],'company'=>(string)$row['company'],'cnpj'=>(string)$row['cnpj']];
    $converted=0;foreach($approached as $id)if(isset($closedIds[$id]))$converted++;
    $leadsAdded=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['leads']} WHERE created_at>=%s AND created_at<%s",$period['local_start'],$period['local_end']));
    $meetings=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['outreach']} WHERE created_at>=%s AND created_at<%s AND outcome='reuniao'",$period['local_start'],$period['local_end']));
    $sources=$wpdb->get_results($wpdb->prepare("SELECT COALESCE(NULLIF(TRIM(source),''),'Não definida') AS source,COUNT(*) AS total FROM {$t['leads']} WHERE created_at>=%s AND created_at<%s GROUP BY COALESCE(NULLIF(TRIM(source),''),'Não definida') ORDER BY total DESC,source ASC",$period['local_start'],$period['local_end']),ARRAY_A);
    $goals=rcrm_reports_goals_for($period);
    return [
      'period'=>$period,
      'metrics'=>[
        'leads_added'=>$leadsAdded,
        'approached'=>count($approached),
        'meetings'=>$meetings,
        'closed'=>count($closed),
        'revenue'=>round($revenue,2),
        'conversion'=>count($approached)?round($converted/count($approached)*100,1):0,
        'converted_approached'=>$converted,
      ],
      'goals'=>$goals,
      'clients'=>$closed,
      'segments'=>$segments,
      'sources'=>$sources,
      'definitions'=>[
        'approached'=>'Empresa única com contato comercial registrado no período. Conta registro da Central de Abordagens ou mensagem de saída do WhatsApp oficial em conversa vinculada a uma empresa. Abrir o WhatsApp ou copiar uma mensagem, sem envio confirmado/registro, não conta.',
        'conversion'=>'Leads abordados no período que também foram fechados dentro do mesmo período, divididos pelos leads abordados do período.',
        'revenue'=>'Soma dos honorários mensais cadastrados dos clientes fechados no período. É receita contratada mensal, não faturamento realizado nem fluxo de caixa.',
        'meetings'=>'Quantidade de registros com resultado “Reunião” na Central de Abordagens dentro do período.',
      ]
    ];
}
add_action('rest_api_init',function(){
    $p='rcrm_permission';
    register_rest_route('rcrm/v1','/reports/dashboard',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_reports_dashboard']);
    register_rest_route('rcrm/v1','/reports/goals',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_reports_goals']);
});
