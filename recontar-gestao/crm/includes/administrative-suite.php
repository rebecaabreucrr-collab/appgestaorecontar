<?php
if (!defined('ABSPATH')) exit;

/**
 * RECONTAR Administrative Suite
 * Operações, documentos, financeiro, governança, automações e inteligência gerencial.
 */

function rcrm_suite_tables(){
    global $wpdb;
    return [
        'clients'   => $wpdb->prefix.'rcrm_client_meta',
        'templates' => $wpdb->prefix.'rcrm_process_templates',
        'tpl_steps' => $wpdb->prefix.'rcrm_process_template_steps',
        'processes' => $wpdb->prefix.'rcrm_processes',
        'steps'     => $wpdb->prefix.'rcrm_process_steps',
        'documents' => $wpdb->prefix.'rcrm_documents',
        'finance'   => $wpdb->prefix.'rcrm_finance',
        'audit'     => $wpdb->prefix.'rcrm_audit',
    ];
}

function rcrm_suite_install(){
    global $wpdb;
    require_once ABSPATH.'wp-admin/includes/upgrade.php';
    $c=$wpdb->get_charset_collate();
    $t=rcrm_suite_tables();

    dbDelta("CREATE TABLE {$t['clients']} (
        lead_id bigint(20) unsigned NOT NULL,
        client_status varchar(30) NOT NULL DEFAULT 'ativo',
        client_since date NULL,
        ended_at date NULL,
        service_name varchar(190) NOT NULL DEFAULT '',
        responsible_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
        billing_day tinyint unsigned NOT NULL DEFAULT 0,
        notes text NULL,
        created_at datetime NOT NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY (lead_id),
        KEY client_status (client_status),
        KEY responsible_user_id (responsible_user_id)
    ) $c;");

    dbDelta("CREATE TABLE {$t['templates']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        name varchar(190) NOT NULL,
        category varchar(80) NOT NULL DEFAULT 'Geral',
        description text NULL,
        active tinyint(1) NOT NULL DEFAULT 1,
        created_at datetime NOT NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY active (active),
        KEY category (category)
    ) $c;");

    dbDelta("CREATE TABLE {$t['tpl_steps']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        template_id bigint(20) unsigned NOT NULL,
        step_order int NOT NULL DEFAULT 0,
        title varchar(220) NOT NULL,
        default_owner_role varchar(80) NOT NULL DEFAULT '',
        default_due_days int NOT NULL DEFAULT 0,
        requires_client tinyint(1) NOT NULL DEFAULT 0,
        description text NULL,
        PRIMARY KEY (id),
        KEY template_id (template_id),
        KEY template_order (template_id,step_order)
    ) $c;");

    dbDelta("CREATE TABLE {$t['processes']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        lead_id bigint(20) unsigned NOT NULL,
        template_id bigint(20) unsigned NOT NULL DEFAULT 0,
        name varchar(220) NOT NULL,
        status varchar(30) NOT NULL DEFAULT 'em_andamento',
        responsible_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
        started_at datetime NOT NULL,
        due_at datetime NULL,
        completed_at datetime NULL,
        notes text NULL,
        created_at datetime NOT NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY lead_id (lead_id),
        KEY status (status),
        KEY responsible_user_id (responsible_user_id),
        KEY due_at (due_at)
    ) $c;");

    dbDelta("CREATE TABLE {$t['steps']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        process_id bigint(20) unsigned NOT NULL,
        lead_id bigint(20) unsigned NOT NULL,
        step_order int NOT NULL DEFAULT 0,
        title varchar(220) NOT NULL,
        status varchar(30) NOT NULL DEFAULT 'pendente',
        responsible_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
        due_at datetime NULL,
        requires_client tinyint(1) NOT NULL DEFAULT 0,
        blocked_reason text NULL,
        notes text NULL,
        completed_at datetime NULL,
        created_at datetime NOT NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY process_id (process_id),
        KEY lead_id (lead_id),
        KEY status (status),
        KEY due_at (due_at)
    ) $c;");

    dbDelta("CREATE TABLE {$t['documents']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        lead_id bigint(20) unsigned NOT NULL DEFAULT 0,
        process_id bigint(20) unsigned NOT NULL DEFAULT 0,
        attachment_id bigint(20) unsigned NOT NULL DEFAULT 0,
        title varchar(220) NOT NULL,
        category varchar(100) NOT NULL DEFAULT 'Geral',
        url text NULL,
        source varchar(30) NOT NULL DEFAULT 'upload',
        notes text NULL,
        created_by bigint(20) unsigned NOT NULL DEFAULT 0,
        created_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY lead_id (lead_id),
        KEY process_id (process_id),
        KEY category (category)
    ) $c;");

    dbDelta("CREATE TABLE {$t['finance']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        lead_id bigint(20) unsigned NOT NULL DEFAULT 0,
        type varchar(20) NOT NULL DEFAULT 'receita',
        status varchar(25) NOT NULL DEFAULT 'previsto',
        category varchar(100) NOT NULL DEFAULT '',
        description varchar(240) NOT NULL,
        amount decimal(14,2) NOT NULL DEFAULT 0,
        competence_date date NULL,
        due_date date NULL,
        paid_date date NULL,
        recurring tinyint(1) NOT NULL DEFAULT 0,
        recurrence_key varchar(100) NOT NULL DEFAULT '',
        notes text NULL,
        created_by bigint(20) unsigned NOT NULL DEFAULT 0,
        created_at datetime NOT NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY lead_id (lead_id),
        KEY type_status (type,status),
        KEY competence_date (competence_date),
        KEY due_date (due_date),
        KEY recurring (recurring)
    ) $c;");

    dbDelta("CREATE TABLE {$t['audit']} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        user_id bigint(20) unsigned NOT NULL DEFAULT 0,
        action varchar(120) NOT NULL,
        entity_type varchar(80) NOT NULL DEFAULT '',
        entity_id bigint(20) unsigned NOT NULL DEFAULT 0,
        summary varchar(255) NOT NULL DEFAULT '',
        payload longtext NULL,
        ip_hash varchar(64) NOT NULL DEFAULT '',
        created_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY user_date (user_id,created_at),
        KEY entity (entity_type,entity_id),
        KEY action (action),
        KEY created_at (created_at)
    ) $c;");

    rcrm_suite_seed_templates();
    rcrm_suite_seed_automations();
    rcrm_suite_backfill_clients();
    if (!wp_next_scheduled('rcrm_suite_daily_event')) {
        wp_schedule_event(time()+HOUR_IN_SECONDS, 'daily', 'rcrm_suite_daily_event');
    }
    update_option('rcrm_suite_db_version', RCRM_VERSION, false);
}

add_action('init', function(){
    if (get_option('rcrm_suite_db_version') !== RCRM_VERSION) rcrm_suite_install();
}, 15);

function rcrm_suite_backfill_clients(){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables();
    $rows=$wpdb->get_results("SELECT l.id,l.updated_at,d.won_at FROM {$base['leads']} l LEFT JOIN {$base['deal_meta']} d ON d.lead_id=l.id LEFT JOIN {$t['clients']} c ON c.lead_id=l.id WHERE l.stage='fechado' AND c.lead_id IS NULL LIMIT 5000",ARRAY_A);
    $now=current_time('mysql');
    foreach($rows as $row){
        $since=!empty($row['won_at'])?substr($row['won_at'],0,10):substr($row['updated_at'],0,10);
        $wpdb->insert($t['clients'],['lead_id'=>(int)$row['id'],'client_status'=>'ativo','client_since'=>$since,'ended_at'=>null,'service_name'=>'Assessoria contábil','responsible_user_id'=>0,'billing_day'=>0,'notes'=>'','created_at'=>$now,'updated_at'=>$now]);
    }
}

function rcrm_suite_seed_templates(){
    global $wpdb; $t=rcrm_suite_tables();
    if ((int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['templates']}") > 0) return;
    $defs = [
        ['Onboarding de cliente','Onboarding','Padroniza a entrada de um novo cliente na rotina da RECONTAR.',[
            ['Confirmar serviço contratado',0,0],['Conferir cadastro e contatos',0,0],['Solicitar documentos iniciais',2,1],['Receber e validar documentos',5,1],['Criar organização/pasta do cliente',1,0],['Configurar obrigações e rotina recorrente',2,0],['Realizar reunião/orientação inicial',5,0],['Concluir onboarding e liberar rotina',7,0]
        ]],
        ['Abertura de empresa','Societário','Fluxo padrão para abertura de empresa.',[
            ['Diagnóstico inicial e definição das atividades',0,0],['Solicitar documentos dos sócios',2,1],['Analisar CNAEs e enquadramento',2,0],['Viabilidade e endereço',3,0],['Elaborar/validar ato constitutivo',4,0],['Protocolar registro',5,0],['Acompanhar CNPJ e registros',7,0],['Avaliar opção pelo Simples Nacional',8,0],['Certificado digital e acessos',10,1],['Entrega e orientações finais',12,0]
        ]],
        ['Abertura MEI','MEI','Fluxo enxuto para formalização de MEI.',[
            ['Validar atividade permitida e condições do MEI',0,0],['Confirmar dados pessoais e endereço',1,1],['Formalizar MEI',1,0],['Emitir CCMEI e organizar acessos',1,0],['Orientar DAS, NFS-e e DASN-SIMEI',2,0]
        ]],
        ['DASN-SIMEI','MEI','Declaração anual do MEI.',[
            ['Confirmar faturamento anual',0,1],['Conferir empregados e dados do período',1,1],['Transmitir DASN-SIMEI',2,0],['Salvar recibo e entregar ao cliente',2,0]
        ]],
        ['IRPF','Pessoa Física','Processo anual de declaração de IRPF.',[
            ['Enviar checklist de documentos',0,1],['Receber documentos',7,1],['Conferir rendimentos, bens e deduções',9,0],['Preparar declaração',12,0],['Revisar com cliente',13,1],['Transmitir e salvar recibo',14,0]
        ]],
        ['Regularização fiscal','Fiscal','Tratamento de pendências e regularizações.',[
            ['Diagnosticar pendências',0,0],['Definir plano de regularização',1,0],['Solicitar documentos/autorização',2,1],['Executar regularizações',5,0],['Conferir situação após processamento',7,0],['Entregar relatório final',8,0]
        ]],
        ['Encerramento de empresa','Societário','Fluxo de baixa e encerramento.',[
            ['Diagnóstico de pendências',0,0],['Solicitar documentos e autorizações',2,1],['Preparar ato de encerramento',3,0],['Protocolar baixa',5,0],['Conferir CNPJ e inscrições',7,0],['Conferir obrigações finais',10,0],['Entrega e encerramento documental',12,0]
        ]],
        ['Certificado digital','Certificados','Emissão ou renovação de certificado.',[
            ['Confirmar tipo de certificado',0,0],['Validar dados e documentos',1,1],['Agendar/realizar validação',2,1],['Confirmar emissão',3,0],['Registrar validade e orientar cliente',3,0]
        ]],
        ['Registro de marca','Marcas','Organização interna do processo de marca.',[
            ['Diagnóstico e viabilidade',0,0],['Definir apresentação e classe',2,1],['Conferir titular e documentação',3,1],['Protocolar pedido',4,0],['Salvar protocolo',4,0],['Acompanhar movimentações',30,0]
        ]],
        ['Licença e regularização local','Licenças','Controle de pedidos de licenças e exigências locais.',[
            ['Diagnóstico da atividade e endereço',0,0],['Mapear exigências e órgãos',2,0],['Solicitar documentos do imóvel/empresa',3,1],['Protocolar pedido',5,0],['Responder exigências',10,0],['Conferir licença emitida',15,0],['Entregar orientação de uso e limites',15,0]
        ]],
    ];
    $now=current_time('mysql');
    foreach($defs as $def){
        $wpdb->insert($t['templates'],['name'=>$def[0],'category'=>$def[1],'description'=>$def[2],'active'=>1,'created_at'=>$now,'updated_at'=>$now]);
        $template_id=(int)$wpdb->insert_id;
        foreach($def[3] as $i=>$step){
            $wpdb->insert($t['tpl_steps'],['template_id'=>$template_id,'step_order'=>$i+1,'title'=>$step[0],'default_due_days'=>(int)$step[1],'requires_client'=>(int)$step[2],'description'=>'']);
        }
    }
}

function rcrm_suite_seed_automations(){
    if (get_option('rcrm_suite_automations', false)!==false) return;
    update_option('rcrm_suite_automations',[
        'auto_client_on_won'=>1,
        'auto_onboarding_on_won'=>1,
        'followup_after_3_days'=>1,
        'overdue_process_alerts'=>1,
        'finance_due_alerts'=>1,
    ], false);
}

function rcrm_suite_audit($action,$entity_type='',$entity_id=0,$summary='',$payload=[]){
    global $wpdb; $t=rcrm_suite_tables();
    $ip='';
    if (!empty($_SERVER['REMOTE_ADDR'])) $ip=hash('sha256', wp_unslash($_SERVER['REMOTE_ADDR']).wp_salt('auth'));
    $wpdb->insert($t['audit'],[
        'user_id'=>get_current_user_id(), 'action'=>sanitize_key(str_replace('.','_',(string)$action)),
        'entity_type'=>sanitize_key((string)$entity_type), 'entity_id'=>(int)$entity_id,
        'summary'=>sanitize_text_field($summary), 'payload'=>wp_json_encode($payload),
        'ip_hash'=>$ip, 'created_at'=>current_time('mysql')
    ]);
}

function rcrm_suite_finance_permission(){
    return current_user_can('manage_options') || current_user_can('rcrm_finance_access');
}
function rcrm_suite_system_permission(){ return current_user_can('manage_options'); }

function rcrm_suite_ensure_client($lead_id){
    global $wpdb; $t=rcrm_suite_tables(); $base=rcrm_tables();
    $lead=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$base['leads']} WHERE id=%d",$lead_id),ARRAY_A);
    if(!$lead) return false;
    $exists=$wpdb->get_var($wpdb->prepare("SELECT lead_id FROM {$t['clients']} WHERE lead_id=%d",$lead_id));
    if(!$exists){
        $won=$wpdb->get_var($wpdb->prepare("SELECT won_at FROM {$base['deal_meta']} WHERE lead_id=%d",$lead_id));
        $since=$won?substr($won,0,10):current_time('Y-m-d');
        $wpdb->insert($t['clients'],[
            'lead_id'=>$lead_id,'client_status'=>'ativo','client_since'=>$since,'ended_at'=>null,'service_name'=>'Assessoria contábil',
            'responsible_user_id'=>get_current_user_id(),'billing_day'=>0,'notes'=>'',
            'created_at'=>current_time('mysql'),'updated_at'=>current_time('mysql')
        ]);
    }
    return true;
}

function rcrm_suite_start_process($lead_id,$template_id,$responsible_user_id=0,$name=''){
    global $wpdb; $t=rcrm_suite_tables();
    $tpl=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['templates']} WHERE id=%d AND active=1",$template_id),ARRAY_A);
    if(!$tpl) return new WP_Error('template','Modelo de processo não encontrado.',['status'=>404]);
    $steps=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$t['tpl_steps']} WHERE template_id=%d ORDER BY step_order ASC",$template_id),ARRAY_A);
    if(!$steps) return new WP_Error('steps','O modelo não possui etapas.',['status'=>400]);
    $responsible_user_id=(int)($responsible_user_id?:get_current_user_id());
    $now=current_time('mysql');
    $max_days=0; foreach($steps as $s)$max_days=max($max_days,(int)$s['default_due_days']);
    $due=$max_days?date('Y-m-d H:i:s', current_time('timestamp')+$max_days*DAY_IN_SECONDS):null;
    $wpdb->insert($t['processes'],[
        'lead_id'=>(int)$lead_id,'template_id'=>(int)$template_id,'name'=>sanitize_text_field($name?:$tpl['name']),
        'status'=>'em_andamento','responsible_user_id'=>$responsible_user_id,'started_at'=>$now,'due_at'=>$due,
        'notes'=>'','created_at'=>$now,'updated_at'=>$now
    ]);
    $pid=(int)$wpdb->insert_id;
    foreach($steps as $s){
        $sdue=(int)$s['default_due_days']?date('Y-m-d H:i:s', current_time('timestamp')+(int)$s['default_due_days']*DAY_IN_SECONDS):null;
        $wpdb->insert($t['steps'],[
            'process_id'=>$pid,'lead_id'=>(int)$lead_id,'step_order'=>(int)$s['step_order'],'title'=>$s['title'],
            'status'=>'pendente','responsible_user_id'=>$responsible_user_id,'due_at'=>$sdue,
            'requires_client'=>(int)$s['requires_client'],'blocked_reason'=>'','notes'=>'','completed_at'=>null,
            'created_at'=>$now,'updated_at'=>$now
        ]);
    }
    rcrm_suite_audit('process_started','process',$pid,'Processo iniciado: '.$tpl['name'],['lead_id'=>$lead_id,'template_id'=>$template_id]);
    return $pid;
}

function rcrm_suite_stage_changed($lead_id,$old_stage,$new_stage){
    if($old_stage===$new_stage) return;
    $rules=get_option('rcrm_suite_automations',[]);
    rcrm_suite_audit('stage_changed','lead',$lead_id,'Etapa alterada de '.$old_stage.' para '.$new_stage,['old'=>$old_stage,'new'=>$new_stage]);
    if($new_stage==='fechado'){
        if(!empty($rules['auto_client_on_won'])) rcrm_suite_ensure_client($lead_id);
        if(!empty($rules['auto_onboarding_on_won'])){
            global $wpdb; $t=rcrm_suite_tables();
            $existing=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['processes']} p INNER JOIN {$t['templates']} t ON t.id=p.template_id WHERE p.lead_id=%d AND t.name=%s",$lead_id,'Onboarding de cliente'));
            if(!$existing){
                $tpl=(int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['templates']} WHERE name=%s LIMIT 1",'Onboarding de cliente'));
                if($tpl) rcrm_suite_start_process($lead_id,$tpl,get_current_user_id());
            }
        }
    }
}
add_action('rcrm_lead_stage_changed','rcrm_suite_stage_changed',10,3);

add_action('rcrm_suite_daily_event','rcrm_suite_run_daily_automations');
function rcrm_suite_run_daily_automations(){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); $rules=get_option('rcrm_suite_automations',[]);
    $today=current_time('Y-m-d'); $now=current_time('mysql');
    if(!empty($rules['followup_after_3_days'])){
        $cut=date('Y-m-d H:i:s', current_time('timestamp')-3*DAY_IN_SECONDS);
        $rows=$wpdb->get_results($wpdb->prepare("SELECT id,company FROM {$base['leads']} WHERE stage IN ('primeiro_contato','segundo_contato','terceiro_contato') AND opt_out=0 AND (last_contact IS NULL OR last_contact<=%s) LIMIT 100",$cut),ARRAY_A);
        foreach($rows as $lead){
            $pending=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$base['tasks']} WHERE lead_id=%d AND status='pendente' AND title LIKE %s",$lead['id'],'Follow-up:%'));
            if(!$pending){
                $wpdb->insert($base['tasks'],['lead_id'=>(int)$lead['id'],'title'=>'Follow-up: '.$lead['company'],'due_at'=>$today.' 15:00:00','status'=>'pendente','created_at'=>$now]);
                rcrm_suite_audit('automation_followup','lead',$lead['id'],'Follow-up automático criado');
            }
        }
    }
    if(!empty($rules['overdue_process_alerts'])){
        $steps=$wpdb->get_results($wpdb->prepare("SELECT s.id,s.lead_id,s.title,l.company FROM {$t['steps']} s LEFT JOIN {$base['leads']} l ON l.id=s.lead_id WHERE s.status IN ('pendente','bloqueado','aguardando_cliente') AND s.due_at IS NOT NULL AND s.due_at<%s LIMIT 100",$now),ARRAY_A);
        foreach($steps as $step){
            $title='Pendência operacional: '.$step['title'];
            $pending=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$base['tasks']} WHERE lead_id=%d AND status='pendente' AND title=%s",$step['lead_id'],$title));
            if(!$pending)$wpdb->insert($base['tasks'],['lead_id'=>(int)$step['lead_id'],'title'=>$title,'due_at'=>$today.' 10:00:00','status'=>'pendente','created_at'=>$now]);
        }
    }
    if(!empty($rules['finance_due_alerts'])){
        $fin_table=class_exists('RCRM_Fin_DB')?RCRM_Fin_DB::t('entries'):$t['finance'];
        if(class_exists('RCRM_Fin_DB')){
            $dues=$wpdb->get_results($wpdb->prepare("SELECT id,client_id AS lead_id,description,due_date FROM {$fin_table} WHERE entry_type='revenue' AND status IN ('open','partial') AND due_date IS NOT NULL AND due_date<=%s LIMIT 100",$today),ARRAY_A);
        }else{
            $dues=$wpdb->get_results($wpdb->prepare("SELECT id,lead_id,description,due_date FROM {$fin_table} WHERE status IN ('previsto','pendente') AND due_date IS NOT NULL AND due_date<=%s LIMIT 100",$today),ARRAY_A);
        }
        foreach($dues as $due){
            if(empty($due['lead_id']))continue;
            $title='Financeiro: '.$due['description'];
            $pending=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$base['tasks']} WHERE lead_id=%d AND status='pendente' AND title=%s",$due['lead_id'],$title));
            if(!$pending)$wpdb->insert($base['tasks'],['lead_id'=>(int)$due['lead_id'],'title'=>$title,'due_at'=>$today.' 11:00:00','status'=>'pendente','created_at'=>$now]);
        }
    }
}

function rcrm_suite_period(WP_REST_Request $r){
    $from=sanitize_text_field((string)$r->get_param('from'));
    $to=sanitize_text_field((string)$r->get_param('to'));
    if(!preg_match('/^\d{4}-\d{2}-\d{2}$/',$from)) $from=date('Y-m-01',current_time('timestamp'));
    if(!preg_match('/^\d{4}-\d{2}-\d{2}$/',$to)) $to=current_time('Y-m-d');
    if($from>$to){$x=$from;$from=$to;$to=$x;}
    return [$from,$to];
}

function rcrm_suite_overview(){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); $now=current_time('mysql');
    $active_clients=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['clients']} WHERE client_status='ativo'");
    $active_processes=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['processes']} WHERE status='em_andamento'");
    $blocked=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['steps']} WHERE status IN ('bloqueado','aguardando_cliente')");
    $overdue=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['steps']} WHERE status IN ('pendente','bloqueado','aguardando_cliente') AND due_at IS NOT NULL AND due_at<%s",$now));
    $contracted=(float)$wpdb->get_var("SELECT COALESCE(SUM(l.monthly_value),0) FROM {$base['leads']} l INNER JOIN {$t['clients']} c ON c.lead_id=l.id WHERE c.client_status='ativo'");
    return compact('active_clients','active_processes','blocked','overdue','contracted');
}

function rcrm_suite_clients(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables();
    $rows=$wpdb->get_results("SELECT l.*,c.client_status,c.client_since,c.service_name,c.responsible_user_id,c.billing_day,c.notes AS client_notes,u.display_name AS responsible_name,
        (SELECT COUNT(*) FROM {$t['processes']} p WHERE p.lead_id=l.id AND p.status='em_andamento') active_processes,
        (SELECT COUNT(*) FROM {$t['steps']} s WHERE s.lead_id=l.id AND s.status IN ('pendente','bloqueado','aguardando_cliente')) pending_steps
        FROM {$base['leads']} l LEFT JOIN {$t['clients']} c ON c.lead_id=l.id LEFT JOIN {$wpdb->users} u ON u.ID=c.responsible_user_id
        WHERE l.stage='fechado' OR c.lead_id IS NOT NULL ORDER BY COALESCE(c.client_since,DATE(l.updated_at)) DESC,l.company ASC LIMIT 500",ARRAY_A);
    foreach($rows as &$row){if(empty($row['client_status'])){$row['client_status']='ativo';$row['client_since']=substr($row['updated_at'],0,10);}}
    return $rows;
}

function rcrm_suite_update_client(WP_REST_Request $r){
    global $wpdb; $t=rcrm_suite_tables(); $lead_id=(int)$r['id']; $b=(array)$r->get_json_params();
    rcrm_suite_ensure_client($lead_id);
    $data=[
        'client_status'=>in_array($b['client_status']??'ativo',['ativo','pausado','encerrado'],true)?$b['client_status']:'ativo',
        'service_name'=>sanitize_text_field($b['service_name']??''),
        'responsible_user_id'=>(int)($b['responsible_user_id']??0),
        'billing_day'=>max(0,min(31,(int)($b['billing_day']??0))),
        'notes'=>sanitize_textarea_field($b['notes']??''),'updated_at'=>current_time('mysql')
    ];
    if($data['client_status']==='encerrado')$data['ended_at']=!empty($b['ended_at'])&&preg_match('/^\d{4}-\d{2}-\d{2}$/',$b['ended_at'])?$b['ended_at']:current_time('Y-m-d');else $data['ended_at']=null;
    if(!empty($b['client_since'])&&preg_match('/^\d{4}-\d{2}-\d{2}$/',$b['client_since']))$data['client_since']=$b['client_since'];
    $wpdb->update($t['clients'],$data,['lead_id'=>$lead_id]);
    rcrm_suite_audit('client_updated','lead',$lead_id,'Cadastro de cliente atualizado',$data);
    return ['ok'=>true];
}

function rcrm_suite_templates(){
    global $wpdb; $t=rcrm_suite_tables();
    $rows=$wpdb->get_results("SELECT * FROM {$t['templates']} ORDER BY active DESC,category,name",ARRAY_A);
    foreach($rows as &$row)$row['steps']=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$t['tpl_steps']} WHERE template_id=%d ORDER BY step_order",$row['id']),ARRAY_A);
    return $rows;
}

function rcrm_suite_save_template(WP_REST_Request $r){
    global $wpdb; $t=rcrm_suite_tables(); $b=(array)$r->get_json_params();
    $id=(int)($b['id']??0); $name=sanitize_text_field($b['name']??'');
    if(!$name)return new WP_Error('name','Informe o nome do processo.',['status'=>400]);
    $data=['name'=>$name,'category'=>sanitize_text_field($b['category']??'Geral'),'description'=>sanitize_textarea_field($b['description']??''),'active'=>empty($b['active'])?0:1,'updated_at'=>current_time('mysql')];
    if($id){$wpdb->update($t['templates'],$data,['id'=>$id]);}else{$data['created_at']=current_time('mysql');$wpdb->insert($t['templates'],$data);$id=(int)$wpdb->insert_id;}
    if(isset($b['steps'])&&is_array($b['steps'])){
        $wpdb->delete($t['tpl_steps'],['template_id'=>$id]);
        foreach(array_values($b['steps']) as $i=>$step){
            $title=sanitize_text_field($step['title']??''); if(!$title)continue;
            $wpdb->insert($t['tpl_steps'],['template_id'=>$id,'step_order'=>$i+1,'title'=>$title,'default_due_days'=>max(0,(int)($step['default_due_days']??0)),'requires_client'=>empty($step['requires_client'])?0:1,'description'=>sanitize_textarea_field($step['description']??'')]);
        }
    }
    rcrm_suite_audit('template_saved','process_template',$id,'Modelo de processo salvo: '.$name);
    return ['id'=>$id];
}

function rcrm_suite_processes(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables();
    if($r->get_method()==='POST'){
        $b=(array)$r->get_json_params();
        $lead_id=(int)($b['lead_id']??0);$template_id=(int)($b['template_id']??0);
        if(!$lead_id||!$template_id)return new WP_Error('required','Cliente e modelo são obrigatórios.',['status'=>400]);
        $pid=rcrm_suite_start_process($lead_id,$template_id,(int)($b['responsible_user_id']??0),sanitize_text_field($b['name']??''));
        return is_wp_error($pid)?$pid:['id'=>$pid];
    }
    $status=sanitize_key((string)$r->get_param('status'));
    $where=$status?$wpdb->prepare('WHERE p.status=%s',$status):'';
    return $wpdb->get_results("SELECT p.*,l.company,l.trade_name,l.cnpj,u.display_name responsible_name,
        (SELECT COUNT(*) FROM {$t['steps']} s WHERE s.process_id=p.id) total_steps,
        (SELECT COUNT(*) FROM {$t['steps']} s WHERE s.process_id=p.id AND s.status='concluido') completed_steps,
        (SELECT COUNT(*) FROM {$t['steps']} s WHERE s.process_id=p.id AND s.status IN ('bloqueado','aguardando_cliente')) blocked_steps
        FROM {$t['processes']} p LEFT JOIN {$base['leads']} l ON l.id=p.lead_id LEFT JOIN {$wpdb->users} u ON u.ID=p.responsible_user_id $where ORDER BY FIELD(p.status,'em_andamento','pausado','concluido','cancelado'),p.due_at IS NULL,p.due_at ASC,p.id DESC LIMIT 500",ARRAY_A);
}

function rcrm_suite_process(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); $id=(int)$r['id'];
    if($r->get_method()==='POST'){
        $b=(array)$r->get_json_params();$data=['updated_at'=>current_time('mysql')];
        if(isset($b['status'])&&in_array($b['status'],['em_andamento','pausado','concluido','cancelado'],true)){$data['status']=$b['status'];if($b['status']==='concluido')$data['completed_at']=current_time('mysql');}
        if(isset($b['responsible_user_id']))$data['responsible_user_id']=(int)$b['responsible_user_id'];
        if(isset($b['notes']))$data['notes']=sanitize_textarea_field($b['notes']);
        if(isset($b['due_at']))$data['due_at']=preg_match('/^\d{4}-\d{2}-\d{2}/',(string)$b['due_at'])?sanitize_text_field($b['due_at']):null;
        $wpdb->update($t['processes'],$data,['id'=>$id]);rcrm_suite_audit('process_updated','process',$id,'Processo atualizado',$data);
    }
    $p=$wpdb->get_row($wpdb->prepare("SELECT p.*,l.company,l.trade_name,l.cnpj FROM {$t['processes']} p LEFT JOIN {$base['leads']} l ON l.id=p.lead_id WHERE p.id=%d",$id),ARRAY_A);
    if(!$p)return new WP_Error('missing','Processo não encontrado.',['status'=>404]);
    $p['steps']=$wpdb->get_results($wpdb->prepare("SELECT s.*,u.display_name responsible_name FROM {$t['steps']} s LEFT JOIN {$wpdb->users} u ON u.ID=s.responsible_user_id WHERE s.process_id=%d ORDER BY s.step_order,s.id",$id),ARRAY_A);
    $p['documents']=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$t['documents']} WHERE process_id=%d ORDER BY id DESC",$id),ARRAY_A);
    return $p;
}

function rcrm_suite_process_step(WP_REST_Request $r){
    global $wpdb; $t=rcrm_suite_tables(); $id=(int)$r['id']; $b=(array)$r->get_json_params();
    $data=['updated_at'=>current_time('mysql')];
    if(isset($b['status'])&&in_array($b['status'],['pendente','em_andamento','aguardando_cliente','bloqueado','concluido'],true)){$data['status']=$b['status'];$data['completed_at']=$b['status']==='concluido'?current_time('mysql'):null;}
    if(isset($b['responsible_user_id']))$data['responsible_user_id']=(int)$b['responsible_user_id'];
    if(isset($b['blocked_reason']))$data['blocked_reason']=sanitize_textarea_field($b['blocked_reason']);
    if(isset($b['notes']))$data['notes']=sanitize_textarea_field($b['notes']);
    if(isset($b['due_at']))$data['due_at']=preg_match('/^\d{4}-\d{2}-\d{2}/',(string)$b['due_at'])?sanitize_text_field($b['due_at']):null;
    $wpdb->update($t['steps'],$data,['id'=>$id]);
    $pid=(int)$wpdb->get_var($wpdb->prepare("SELECT process_id FROM {$t['steps']} WHERE id=%d",$id));
    if($pid){
        $pending=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['steps']} WHERE process_id=%d AND status<>'concluido'",$pid));
        if(!$pending)$wpdb->update($t['processes'],['status'=>'concluido','completed_at'=>current_time('mysql'),'updated_at'=>current_time('mysql')],['id'=>$pid]);
    }
    rcrm_suite_audit('process_step_updated','process_step',$id,'Etapa operacional atualizada',$data);
    return ['ok'=>true];
}

function rcrm_suite_pendings(){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); $now=current_time('mysql');
    $steps=$wpdb->get_results($wpdb->prepare("SELECT s.*,p.name process_name,l.company,l.trade_name,DATEDIFF(%s,DATE(s.due_at)) overdue_days FROM {$t['steps']} s LEFT JOIN {$t['processes']} p ON p.id=s.process_id LEFT JOIN {$base['leads']} l ON l.id=s.lead_id WHERE s.status IN ('pendente','em_andamento','aguardando_cliente','bloqueado') ORDER BY (s.status IN ('bloqueado','aguardando_cliente')) DESC,(s.due_at IS NULL),s.due_at ASC LIMIT 500",substr($now,0,10)),ARRAY_A);
    $tasks=$wpdb->get_results("SELECT a.*,b.company FROM {$base['tasks']} a LEFT JOIN {$base['leads']} b ON a.lead_id=b.id WHERE a.status='pendente' ORDER BY a.due_at ASC LIMIT 300",ARRAY_A);
    return ['steps'=>$steps,'tasks'=>$tasks];
}

function rcrm_suite_documents(WP_REST_Request $r){
    global $wpdb; $t=rcrm_suite_tables();
    if($r->get_method()==='POST'){
        $b=(array)$r->get_json_params();$title=sanitize_text_field($b['title']??'');$url=esc_url_raw($b['url']??'');
        if(!$title||!$url)return new WP_Error('required','Título e link são obrigatórios.',['status'=>400]);
        $wpdb->insert($t['documents'],['lead_id'=>(int)($b['lead_id']??0),'process_id'=>(int)($b['process_id']??0),'attachment_id'=>0,'title'=>$title,'category'=>sanitize_text_field($b['category']??'Geral'),'url'=>$url,'source'=>'link','notes'=>sanitize_textarea_field($b['notes']??''),'created_by'=>get_current_user_id(),'created_at'=>current_time('mysql')]);
        $id=(int)$wpdb->insert_id;rcrm_suite_audit('document_added','document',$id,'Documento/link adicionado: '.$title);return ['id'=>$id];
    }
    $lead_id=(int)$r->get_param('lead_id');$process_id=(int)$r->get_param('process_id');$where='1=1';$args=[];
    if($lead_id){$where.=' AND lead_id=%d';$args[]=$lead_id;}if($process_id){$where.=' AND process_id=%d';$args[]=$process_id;}
    $sql="SELECT * FROM {$t['documents']} WHERE $where ORDER BY id DESC LIMIT 500";return $wpdb->get_results($args?$wpdb->prepare($sql,$args):$sql,ARRAY_A);
}

function rcrm_suite_document_upload(WP_REST_Request $r){
    global $wpdb; $t=rcrm_suite_tables();
    if(empty($_FILES['file']))return new WP_Error('file','Selecione um arquivo.',['status'=>400]);
    require_once ABSPATH.'wp-admin/includes/file.php';require_once ABSPATH.'wp-admin/includes/media.php';require_once ABSPATH.'wp-admin/includes/image.php';
    $attachment_id=media_handle_upload('file',0);
    if(is_wp_error($attachment_id))return $attachment_id;
    $title=sanitize_text_field((string)$r->get_param('title'));if(!$title)$title=get_the_title($attachment_id);
    $url=wp_get_attachment_url($attachment_id);
    $wpdb->insert($t['documents'],['lead_id'=>(int)$r->get_param('lead_id'),'process_id'=>(int)$r->get_param('process_id'),'attachment_id'=>(int)$attachment_id,'title'=>$title,'category'=>sanitize_text_field((string)$r->get_param('category'))?:'Geral','url'=>$url,'source'=>'upload','notes'=>sanitize_textarea_field((string)$r->get_param('notes')),'created_by'=>get_current_user_id(),'created_at'=>current_time('mysql')]);
    $id=(int)$wpdb->insert_id;rcrm_suite_audit('document_uploaded','document',$id,'Documento enviado: '.$title,['attachment_id'=>$attachment_id]);
    return ['id'=>$id,'url'=>$url,'attachment_id'=>$attachment_id];
}

function rcrm_suite_delete_document(WP_REST_Request $r){global $wpdb;$t=rcrm_suite_tables();$id=(int)$r['id'];$row=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['documents']} WHERE id=%d",$id),ARRAY_A);if(!$row)return new WP_Error('missing','Documento não encontrado.',['status'=>404]);$wpdb->delete($t['documents'],['id'=>$id]);rcrm_suite_audit('document_unlinked','document',$id,'Documento removido da ficha: '.$row['title']);return ['deleted'=>true];}

function rcrm_suite_finance(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables();
    if($r->get_method()==='POST'){
        $b=(array)$r->get_json_params();$id=(int)($b['id']??0);$description=sanitize_text_field($b['description']??'');
        if(!$description)return new WP_Error('description','Informe a descrição.',['status'=>400]);
        $data=['lead_id'=>(int)($b['lead_id']??0),'type'=>in_array($b['type']??'receita',['receita','despesa'],true)?$b['type']:'receita','status'=>in_array($b['status']??'previsto',['previsto','pendente','pago','cancelado','atrasado'],true)?$b['status']:'previsto','category'=>sanitize_text_field($b['category']??''),'description'=>$description,'amount'=>max(0,(float)($b['amount']??0)),'competence_date'=>preg_match('/^\d{4}-\d{2}-\d{2}$/',(string)($b['competence_date']??''))?$b['competence_date']:null,'due_date'=>preg_match('/^\d{4}-\d{2}-\d{2}$/',(string)($b['due_date']??''))?$b['due_date']:null,'paid_date'=>preg_match('/^\d{4}-\d{2}-\d{2}$/',(string)($b['paid_date']??''))?$b['paid_date']:null,'recurring'=>empty($b['recurring'])?0:1,'recurrence_key'=>sanitize_key($b['recurrence_key']??''),'notes'=>sanitize_textarea_field($b['notes']??''),'updated_at'=>current_time('mysql')];
        if($id){$wpdb->update($t['finance'],$data,['id'=>$id]);}else{$data['created_by']=get_current_user_id();$data['created_at']=current_time('mysql');$wpdb->insert($t['finance'],$data);$id=(int)$wpdb->insert_id;}
        rcrm_suite_audit('finance_saved','finance',$id,'Lançamento financeiro salvo: '.$description,['amount'=>$data['amount'],'type'=>$data['type'],'status'=>$data['status']]);return ['id'=>$id];
    }
    list($from,$to)=rcrm_suite_period($r);$type=sanitize_key((string)$r->get_param('type'));
    $where='(f.competence_date BETWEEN %s AND %s OR (f.competence_date IS NULL AND DATE(f.created_at) BETWEEN %s AND %s))';$args=[$from,$to,$from,$to];if(in_array($type,['receita','despesa'],true)){$where.=' AND f.type=%s';$args[]=$type;}
    return $wpdb->get_results($wpdb->prepare("SELECT f.*,l.company,l.trade_name FROM {$t['finance']} f LEFT JOIN {$base['leads']} l ON l.id=f.lead_id WHERE $where ORDER BY COALESCE(f.competence_date,DATE(f.created_at)) DESC,f.id DESC LIMIT 1000",$args),ARRAY_A);
}

function rcrm_suite_finance_item(WP_REST_Request $r){global $wpdb;$t=rcrm_suite_tables();$id=(int)$r['id'];if($r->get_method()==='DELETE'){$row=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['finance']} WHERE id=%d",$id),ARRAY_A);$wpdb->delete($t['finance'],['id'=>$id]);rcrm_suite_audit('finance_deleted','finance',$id,'Lançamento financeiro removido: '.($row['description']??''));return ['deleted'=>true];}return new WP_Error('method','Método inválido.',['status'=>405]);}

function rcrm_suite_finance_summary(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); list($from,$to)=rcrm_suite_period($r);
    $where=$wpdb->prepare("(competence_date BETWEEN %s AND %s OR (competence_date IS NULL AND DATE(created_at) BETWEEN %s AND %s))",$from,$to,$from,$to);
    $sum=function($type,$statuses)use($wpdb,$t,$where){$in="'".implode("','",array_map('esc_sql',$statuses))."'";return (float)$wpdb->get_var("SELECT COALESCE(SUM(amount),0) FROM {$t['finance']} WHERE $where AND type='".esc_sql($type)."' AND status IN ($in)");};
    $receitas=$sum('receita',['previsto','pendente','pago','atrasado']);$recebidas=$sum('receita',['pago']);$despesas=$sum('despesa',['previsto','pendente','pago','atrasado']);$pagas=$sum('despesa',['pago']);
    $receber=$sum('receita',['previsto','pendente','atrasado']);$pagar=$sum('despesa',['previsto','pendente','atrasado']);
    $contracted=(float)$wpdb->get_var("SELECT COALESCE(SUM(l.monthly_value),0) FROM {$base['leads']} l INNER JOIN {$t['clients']} c ON c.lead_id=l.id WHERE c.client_status='ativo'");
    return ['from'=>$from,'to'=>$to,'receitas'=>$receitas,'recebidas'=>$recebidas,'receber'=>$receber,'despesas'=>$despesas,'pagas'=>$pagas,'pagar'=>$pagar,'resultado_previsto'=>$receitas-$despesas,'resultado_realizado'=>$recebidas-$pagas,'receita_mensal_contratada'=>$contracted];
}

function rcrm_suite_recurring(){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables();
    return $wpdb->get_results("SELECT l.id lead_id,l.company,l.trade_name,l.cnpj,l.monthly_value,c.service_name,c.billing_day,c.client_status FROM {$base['leads']} l INNER JOIN {$t['clients']} c ON c.lead_id=l.id WHERE c.client_status='ativo' ORDER BY l.monthly_value DESC,l.company",ARRAY_A);
}

function rcrm_suite_users(WP_REST_Request $r){
    if($r->get_method()==='POST'){
        if(!current_user_can('manage_options'))return new WP_Error('forbidden','Acesso restrito.',['status'=>403]);
        $b=(array)$r->get_json_params();$user=get_user_by('id',(int)($b['user_id']??0));if(!$user)return new WP_Error('user','Usuário não encontrado.',['status'=>404]);
        if(isset($b['finance'])&&!empty($b['finance'])){$user->add_cap('rcrm_finance_access');$user->add_cap('rcrm_access');}
        elseif(isset($b['finance'])){$user->remove_cap('rcrm_finance_access');}
        if(isset($b['crm'])&&empty($b['crm'])&&empty($b['finance']))$user->remove_cap('rcrm_access');
        elseif(isset($b['crm'])&&!empty($b['crm']))$user->add_cap('rcrm_access');
        rcrm_suite_audit('user_access_changed','user',$user->ID,'Permissões do CRM atualizadas',['crm'=>!empty($b['crm']),'finance'=>!empty($b['finance'])]);
    }
    $rows=[];foreach(get_users(['orderby'=>'display_name']) as $u){$rows[]=['id'=>$u->ID,'name'=>$u->display_name,'email'=>$u->user_email,'roles'=>$u->roles,'is_admin'=>user_can($u,'manage_options'),'crm'=>user_can($u,'manage_options')||user_can($u,'rcrm_access'),'finance'=>user_can($u,'manage_options')||user_can($u,'rcrm_finance_access')];}return $rows;
}

function rcrm_suite_integrations(){
    $wa=function_exists('rcrm_wa_public_status')?rcrm_wa_public_status():[];
    $settings=get_option('rcrm_settings',[]);
    return [
        ['key'=>'whatsapp','name'=>'WhatsApp Business / Meta','status'=>!empty($wa['configured'])?'configurado':'pendente','detail'=>!empty($wa['coexistence_verified'])?'Coexistência confirmada':(!empty($wa['configured'])?'Credenciais configuradas; revisar conexão':'Configuração ainda não concluída')],
        ['key'=>'updater','name'=>'Technical Updater','status'=>class_exists('RECONTAR_Technical_Updater')?'ativo':'inativo','detail'=>class_exists('RECONTAR_Technical_Updater')?'Atualização técnica em lote disponível':'Plugin independente não está ativo'],
        ['key'=>'receita','name'=>'Captação oficial / Receita Federal','status'=>!empty($settings['endpoint'])?'configurado':'pendente','detail'=>!empty($settings['endpoint'])?'Feed autorizado configurado':'Nenhum feed autorizado configurado'],
        ['key'=>'drive','name'=>'Google Drive','status'=>get_option('rcrm_drive_root_url')?'linkado':'preparado','detail'=>get_option('rcrm_drive_root_url')?'Pasta raiz registrada':'Integração automática requer credenciais/conector; documentos já aceitam links externos'],
    ];
}

function rcrm_suite_audit_list(WP_REST_Request $r){
    global $wpdb; $t=rcrm_suite_tables(); $q=sanitize_text_field((string)$r->get_param('q'));$where='1=1';$args=[];if($q){$like='%'.$wpdb->esc_like($q).'%';$where.=' AND (a.action LIKE %s OR a.summary LIKE %s OR u.display_name LIKE %s)';$args=[$like,$like,$like];}
    $sql="SELECT a.*,u.display_name user_name FROM {$t['audit']} a LEFT JOIN {$wpdb->users} u ON u.ID=a.user_id WHERE $where ORDER BY a.id DESC LIMIT 500";return $wpdb->get_results($args?$wpdb->prepare($sql,$args):$sql,ARRAY_A);
}

function rcrm_suite_automations(WP_REST_Request $r){
    $rules=get_option('rcrm_suite_automations',[]);
    if($r->get_method()==='POST'){
        if(!current_user_can('manage_options'))return new WP_Error('forbidden','Acesso restrito.',['status'=>403]);$b=(array)$r->get_json_params();
        foreach(['auto_client_on_won','auto_onboarding_on_won','followup_after_3_days','overdue_process_alerts','finance_due_alerts'] as $key)if(array_key_exists($key,$b))$rules[$key]=empty($b[$key])?0:1;
        update_option('rcrm_suite_automations',$rules,false);rcrm_suite_audit('automations_updated','system',0,'Regras de automação atualizadas',$rules);
    }
    return $rules;
}


function rcrm_suite_settings(WP_REST_Request $r){
    $settings=get_option('rcrm_settings',[]); if(!is_array($settings))$settings=[];
    if($r->get_method()==='POST'){
        if(!current_user_can('manage_options'))return new WP_Error('forbidden','Acesso restrito.',['status'=>403]);
        $b=(array)$r->get_json_params();
        foreach(['company_name','default_message'] as $k)if(array_key_exists($k,$b))$settings[$k]=sanitize_textarea_field($b[$k]);
        foreach(['base_fee','employee_fee','invoice_fee','complexity_fee'] as $k)if(array_key_exists($k,$b))$settings[$k]=max(0,(float)$b[$k]);
        update_option('rcrm_settings',$settings,false);
        if(array_key_exists('drive_root_url',$b))update_option('rcrm_drive_root_url',esc_url_raw($b['drive_root_url']),false);
        rcrm_suite_audit('settings_updated','system',0,'Configurações administrativas atualizadas');
    }
    return ['company_name'=>$settings['company_name']??'RECONTAR CONTABILIDADE','default_message'=>$settings['default_message']??'','base_fee'=>(float)($settings['base_fee']??0),'employee_fee'=>(float)($settings['employee_fee']??0),'invoice_fee'=>(float)($settings['invoice_fee']??0),'complexity_fee'=>(float)($settings['complexity_fee']??0),'drive_root_url'=>(string)get_option('rcrm_drive_root_url','')];
}

function rcrm_suite_security(){
    global $wpdb; $t=rcrm_suite_tables();
    $uploads=wp_upload_dir();
    return [
        'https'=>is_ssl(), 'wp_version'=>get_bloginfo('version'), 'php_version'=>PHP_VERSION,
        'debug'=>(defined('WP_DEBUG')&&WP_DEBUG), 'uploads_writable'=>is_writable($uploads['basedir']),
        'admins'=>(int)count(get_users(['role'=>'administrator','fields'=>'ID'])),
        'audit_events'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['audit']}"),
        'updater_active'=>class_exists('RECONTAR_Technical_Updater'),
        'suite_version'=>RCRM_VERSION,
        'cron_scheduled'=>(bool)wp_next_scheduled('rcrm_suite_daily_event'),
        'test_data'=>rcrm_suite_test_data_counts(),
    ];
}

function rcrm_suite_backup(){
    global $wpdb; $base=rcrm_tables(); $suite=rcrm_suite_tables();
    $data=['generated_at'=>current_time('mysql'),'version'=>RCRM_VERSION,'site'=>home_url('/'),'tables'=>[]];
    foreach(array_merge($base,$suite) as $key=>$table){
        if(in_array($key,['candidates'],true)) continue; // pode ser muito volumosa e reconstruível
        $data['tables'][$key]=$wpdb->get_results("SELECT * FROM $table",ARRAY_A);
    }
    $settings=get_option('rcrm_settings',[]);unset($settings['api_token']);$data['settings']=$settings;
    $data['automations']=get_option('rcrm_suite_automations',[]);
    rcrm_suite_audit('backup_exported','system',0,'Backup lógico do CRM exportado');
    return $data;
}



function rcrm_suite_test_data_counts(){
    global $wpdb;
    $base=rcrm_tables(); $suite=rcrm_suite_tables();
    $proposal_table=function_exists('rcrm_proposal_table')?rcrm_proposal_table():$wpdb->prefix.'rcrm_proposal_versions';
    $counts=[
        'companies'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['leads']}"),
        'outreach'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['outreach']}"),
        'activities'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['activity']}"),
        'tasks'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['tasks']}"),
        'quotes'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['quotes']}"),
        'deals'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['deal_meta']}"),
        'clients'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$suite['clients']}"),
        'processes'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$suite['processes']}"),
        'process_steps'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$suite['steps']}"),
        'documents'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$suite['documents']}"),
    ];
    $exists=$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($proposal_table)));
    $counts['proposals']=$exists===$proposal_table?(int)$wpdb->get_var("SELECT COUNT(*) FROM {$proposal_table}"):0;
    $counts['objections']=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$base['activity']} WHERE kind='objecao'");
    return $counts;
}

function rcrm_suite_reset_test_data(WP_REST_Request $r){
    if(!current_user_can('manage_options')) return new WP_Error('forbidden','Acesso restrito.',['status'=>403]);
    global $wpdb;
    $b=(array)$r->get_json_params();
    $scope=sanitize_key((string)($b['scope']??''));
    $confirmation=trim((string)($b['confirmation']??''));
    if($confirmation!=='LIMPAR TESTES') return new WP_Error('confirmation','Digite exatamente LIMPAR TESTES para confirmar.',['status'=>400]);
    if(!in_array($scope,['outreach','commercial'],true)) return new WP_Error('scope','Escolha um tipo de limpeza válido.',['status'=>400]);

    $before=rcrm_suite_test_data_counts();
    $base=rcrm_tables(); $suite=rcrm_suite_tables();
    $contact_patterns=[
        $wpdb->esc_like('Follow-up comercial:').'%',
        $wpdb->esc_like('Primeiro contato:').'%',
        $wpdb->esc_like('Segundo contato:').'%',
        $wpdb->esc_like('Terceiro contato:').'%',
        $wpdb->esc_like('Reunião de fechamento:').'%',
        $wpdb->esc_like('Acompanhamento da proposta:').'%',
    ];

    if($scope==='outreach'){
        // Remove somente os rastros da Central de Primeiras Abordagens e devolve o funil a um estado limpo.
        $wpdb->query($wpdb->prepare("DELETE FROM {$base['tasks']} WHERE title LIKE %s OR title LIKE %s OR title LIKE %s OR title LIKE %s OR title LIKE %s OR title LIKE %s",...$contact_patterns));
        $wpdb->query("DELETE FROM {$base['outreach']}");
        $wpdb->query("DELETE FROM {$base['activity']} WHERE kind IN ('objecao','abordagem','bloqueio','etapa')");
        $wpdb->query("DELETE FROM {$base['deal_meta']}");
        $wpdb->query("UPDATE {$base['leads']} SET stage='novo',last_contact=NULL,next_contact=NULL,opt_out=0,monthly_value=0,updated_at='".esc_sql(current_time('mysql'))."'");
        delete_option('rcrm_sales_objection_contours_v1');
        rcrm_suite_audit('test_data_reset','system',0,'Dados de teste da Central de Primeiras Abordagens removidos.',['scope'=>$scope,'before'=>$before]);
        return ['reset'=>true,'scope'=>$scope,'before'=>$before,'after'=>rcrm_suite_test_data_counts(),'message'=>'Central de Primeiras Abordagens zerada. Empresas foram mantidas no CRM como Novo lead.'];
    }

    // Limpeza completa da BASE COMERCIAL de testes. Mantém candidatos, usuários, configurações, modelos e financeiro.
    if(function_exists('rcrm_wa_tables')){
        $wa=rcrm_wa_tables();
        $wpdb->query("UPDATE {$wa['chats']} SET lead_id=0 WHERE lead_id>0");
    }
    if(class_exists('RCRM_Fin_DB')){
        $entries=RCRM_Fin_DB::t('entries');
        $rules=RCRM_Fin_DB::t('recurring_rules');
        $wpdb->query("UPDATE {$entries} SET client_id=NULL WHERE client_id IS NOT NULL");
        $wpdb->query("UPDATE {$rules} SET client_id=NULL WHERE client_id IS NOT NULL");
    }
    $wpdb->query("UPDATE {$suite['finance']} SET lead_id=0 WHERE lead_id>0");
    $wpdb->query("UPDATE {$base['candidates']} SET status='novo',lead_id=0,updated_at='".esc_sql(current_time('mysql'))."' WHERE lead_id>0");

    $proposal_table=function_exists('rcrm_proposal_table')?rcrm_proposal_table():$wpdb->prefix.'rcrm_proposal_versions';
    $exists=$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($proposal_table)));
    if($exists===$proposal_table) $wpdb->query("DELETE FROM {$proposal_table}");

    // Dependências operacionais vinculadas às empresas de teste.
    $wpdb->query("DELETE FROM {$suite['documents']}");
    $wpdb->query("DELETE FROM {$suite['steps']}");
    $wpdb->query("DELETE FROM {$suite['processes']}");
    $wpdb->query("DELETE FROM {$suite['clients']}");

    // Base comercial principal.
    $wpdb->query("DELETE FROM {$base['outreach']}");
    $wpdb->query("DELETE FROM {$base['tasks']}");
    $wpdb->query("DELETE FROM {$base['activity']}");
    $wpdb->query("DELETE FROM {$base['quotes']}");
    $wpdb->query("DELETE FROM {$base['deal_meta']}");
    $wpdb->query("DELETE FROM {$base['leads']}");
    delete_option('rcrm_sales_objection_contours_v1');

    rcrm_suite_audit('test_data_reset','system',0,'Base comercial de testes zerada.',['scope'=>$scope,'before'=>$before]);
    return ['reset'=>true,'scope'=>$scope,'before'=>$before,'after'=>rcrm_suite_test_data_counts(),'message'=>'Base comercial de testes zerada. Candidatos, usuários, modelos, configurações e dados financeiros foram preservados.'];
}

function rcrm_suite_intelligence(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); list($from,$to)=rcrm_suite_period($r);$fromDT=$from.' 00:00:00';$toDT=$to.' 23:59:59';
    $approached=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(DISTINCT lead_id) FROM {$base['outreach']} WHERE created_at BETWEEN %s AND %s",$fromDT,$toDT));
    $won=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(DISTINCT lead_id) FROM {$base['deal_meta']} WHERE won_at BETWEEN %s AND %s",$fromDT,$toDT));
    $lost=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(DISTINCT lead_id) FROM {$base['deal_meta']} WHERE lost_at BETWEEN %s AND %s",$fromDT,$toDT));
    $avg_ticket=(float)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(AVG(l.monthly_value),0) FROM {$base['leads']} l INNER JOIN {$base['deal_meta']} d ON d.lead_id=l.id WHERE d.won_at BETWEEN %s AND %s",$fromDT,$toDT));
    $avg_cycle=(float)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(AVG(TIMESTAMPDIFF(DAY,l.created_at,d.won_at)),0) FROM {$base['leads']} l INNER JOIN {$base['deal_meta']} d ON d.lead_id=l.id WHERE d.won_at BETWEEN %s AND %s",$fromDT,$toDT));
    $segments=$wpdb->get_results($wpdb->prepare("SELECT COALESCE(NULLIF(l.segment,''),'Sem segmento') segment,COUNT(DISTINCT o.lead_id) approached,COUNT(DISTINCT CASE WHEN d.won_at BETWEEN %s AND %s THEN d.lead_id END) won FROM {$base['outreach']} o INNER JOIN {$base['leads']} l ON l.id=o.lead_id LEFT JOIN {$base['deal_meta']} d ON d.lead_id=l.id WHERE o.created_at BETWEEN %s AND %s GROUP BY segment ORDER BY won DESC,approached DESC LIMIT 15",$fromDT,$toDT,$fromDT,$toDT),ARRAY_A);
    foreach($segments as &$s)$s['conversion']=(int)$s['approached']>0?round((int)$s['won']*100/(int)$s['approached'],1):0;
    $sources=$wpdb->get_results($wpdb->prepare("SELECT COALESCE(NULLIF(l.source,''),'Sem origem') source,COUNT(*) total,COUNT(CASE WHEN l.stage='fechado' THEN 1 END) won FROM {$base['leads']} l WHERE l.created_at BETWEEN %s AND %s GROUP BY source ORDER BY won DESC,total DESC LIMIT 15",$fromDT,$toDT),ARRAY_A);
    foreach($sources as &$s)$s['conversion']=(int)$s['total']>0?round((int)$s['won']*100/(int)$s['total'],1):0;
    $stages=$wpdb->get_results("SELECT stage,COUNT(*) total FROM {$base['leads']} WHERE stage NOT IN ('fechado','perdido') GROUP BY stage ORDER BY total DESC",ARRAY_A);
    $blocked=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['steps']} WHERE status IN ('bloqueado','aguardando_cliente')");
    $overdue_tasks=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$base['tasks']} WHERE status='pendente' AND due_at<%s",current_time('mysql')));
    $fin_due=class_exists('RCRM_Fin_DB')?(float)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(SUM(amount),0) FROM ".RCRM_Fin_DB::t('entries')." WHERE entry_type='revenue' AND status IN ('open','partial') AND due_date<%s",current_time('Y-m-d'))):(float)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(SUM(amount),0) FROM {$t['finance']} WHERE type='receita' AND status IN ('previsto','pendente','atrasado') AND due_date<%s",current_time('Y-m-d')));
    $recurring=(float)$wpdb->get_var("SELECT COALESCE(SUM(l.monthly_value),0) FROM {$base['leads']} l INNER JOIN {$t['clients']} c ON c.lead_id=l.id WHERE c.client_status='ativo'");
    $active_clients=(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['clients']} WHERE client_status='ativo'");
    $new_clients=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['clients']} WHERE client_since BETWEEN %s AND %s",$from,$to));
    $churned_clients=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['clients']} WHERE ended_at BETWEEN %s AND %s",$from,$to));
    $capacity=$wpdb->get_results("SELECT COALESCE(u.display_name,'Sem responsável') responsible,COUNT(*) active_processes FROM {$t['processes']} p LEFT JOIN {$wpdb->users} u ON u.ID=p.responsible_user_id WHERE p.status='em_andamento' GROUP BY responsible ORDER BY active_processes DESC",ARRAY_A);
    $insights=[];
    if($segments){$best=$segments[0];$insights[]='Segmento com melhor resultado no período: '.$best['segment'].' ('.$best['won'].' fechamentos; '.$best['conversion'].'% de conversão sobre abordados).';}
    if($stages){$bottleneck=$stages[0];$insights[]='Maior concentração atual do pipeline: '.str_replace('_',' ',$bottleneck['stage']).' com '.$bottleneck['total'].' oportunidades.';}
    if($overdue_tasks)$insights[]=$overdue_tasks.' atividade(s) comercial(is) estão atrasadas e exigem priorização.';
    if($blocked)$insights[]=$blocked.' etapa(s) operacional(is) estão bloqueadas ou aguardando cliente.';
    if($fin_due>0)$insights[]='Há '.number_format($fin_due,2,',','.').' em receitas vencidas/pendentes cadastradas no financeiro.';
    return ['from'=>$from,'to'=>$to,'approached'=>$approached,'won'=>$won,'lost'=>$lost,'conversion'=>$approached?round($won*100/$approached,1):0,'avg_ticket'=>$avg_ticket,'avg_sales_cycle_days'=>round($avg_cycle,1),'recurring_revenue'=>$recurring,'active_clients'=>$active_clients,'new_clients'=>$new_clients,'churned_clients'=>$churned_clients,'capacity'=>$capacity,'segments'=>$segments,'sources'=>$sources,'stages'=>$stages,'blocked_steps'=>$blocked,'overdue_tasks'=>$overdue_tasks,'finance_overdue'=>$fin_due,'insights'=>$insights];
}

function rcrm_suite_lead360(WP_REST_Request $r){
    global $wpdb; $base=rcrm_tables(); $t=rcrm_suite_tables(); $id=(int)$r['id'];
    $lead=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$base['leads']} WHERE id=%d",$id),ARRAY_A);if(!$lead)return new WP_Error('missing','Empresa não encontrada.',['status'=>404]);
    $client=$wpdb->get_row($wpdb->prepare("SELECT c.*,u.display_name responsible_name FROM {$t['clients']} c LEFT JOIN {$wpdb->users} u ON u.ID=c.responsible_user_id WHERE c.lead_id=%d",$id),ARRAY_A);
    $deal=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$base['deal_meta']} WHERE lead_id=%d",$id),ARRAY_A);
    $activity=$wpdb->get_results($wpdb->prepare("SELECT a.*,u.display_name user_name FROM {$base['activity']} a LEFT JOIN {$wpdb->users} u ON u.ID=a.user_id WHERE a.lead_id=%d ORDER BY a.id DESC LIMIT 300",$id),ARRAY_A);
    $tasks=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$base['tasks']} WHERE lead_id=%d ORDER BY status,due_at DESC LIMIT 300",$id),ARRAY_A);
    $quotes=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$base['quotes']} WHERE lead_id=%d ORDER BY id DESC LIMIT 100",$id),ARRAY_A);
    $outreach=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$base['outreach']} WHERE lead_id=%d ORDER BY id DESC LIMIT 200",$id),ARRAY_A);
    $processes=$wpdb->get_results($wpdb->prepare("SELECT p.*,(SELECT COUNT(*) FROM {$t['steps']} s WHERE s.process_id=p.id) total_steps,(SELECT COUNT(*) FROM {$t['steps']} s WHERE s.process_id=p.id AND s.status='concluido') completed_steps FROM {$t['processes']} p WHERE p.lead_id=%d ORDER BY p.id DESC",$id),ARRAY_A);
    $documents=$wpdb->get_results($wpdb->prepare("SELECT * FROM {$t['documents']} WHERE lead_id=%d ORDER BY id DESC",$id),ARRAY_A);
    $finance=class_exists('RCRM_Fin_DB')?$wpdb->get_results($wpdb->prepare("SELECT e.*,CASE WHEN e.entry_type='revenue' THEN 'receita' ELSE 'despesa' END AS type,e.client_id AS lead_id FROM ".RCRM_Fin_DB::t('entries')." e WHERE e.client_id=%d ORDER BY e.competence_date DESC,e.id DESC LIMIT 300",$id),ARRAY_A):$wpdb->get_results($wpdb->prepare("SELECT * FROM {$t['finance']} WHERE lead_id=%d ORDER BY COALESCE(competence_date,DATE(created_at)) DESC,id DESC LIMIT 300",$id),ARRAY_A);
    $timeline=[];
    foreach($activity as $a)$timeline[]=['date'=>$a['created_at'],'type'=>'activity','title'=>$a['kind'],'detail'=>$a['note']];
    foreach($outreach as $a)$timeline[]=['date'=>$a['created_at'],'type'=>'outreach','title'=>'Abordagem: '.$a['outcome'],'detail'=>$a['note']];
    foreach($processes as $p)$timeline[]=['date'=>$p['started_at'],'type'=>'process','title'=>'Processo iniciado: '.$p['name'],'detail'=>$p['status']];
    foreach($documents as $d)$timeline[]=['date'=>$d['created_at'],'type'=>'document','title'=>'Documento: '.$d['title'],'detail'=>$d['category']];
    foreach($finance as $f)$timeline[]=['date'=>$f['created_at'],'type'=>'finance','title'=>($f['type']==='receita'?'Receita':'Despesa').': '.$f['description'],'detail'=>'R$ '.number_format((float)$f['amount'],2,',','.')];
    usort($timeline,function($a,$b){return strcmp($b['date'],$a['date']);});$timeline=array_slice($timeline,0,300);
    return compact('lead','client','deal','activity','tasks','quotes','outreach','processes','documents','finance','timeline');
}

add_action('rest_api_init',function(){
    $p='rcrm_permission';$f='rcrm_suite_finance_permission';$s='rcrm_suite_system_permission';
    register_rest_route('rcrm/v1','/suite/overview',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_suite_overview']);
    register_rest_route('rcrm/v1','/suite/clients',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_suite_clients']);
    register_rest_route('rcrm/v1','/suite/client/(?P<id>\d+)',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_suite_update_client']);
    register_rest_route('rcrm/v1','/suite/process-templates',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_suite_templates']);
    register_rest_route('rcrm/v1','/suite/process-template',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_suite_save_template']);
    register_rest_route('rcrm/v1','/suite/processes',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_suite_processes']);
    register_rest_route('rcrm/v1','/suite/process/(?P<id>\d+)',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_suite_process']);
    register_rest_route('rcrm/v1','/suite/process-step/(?P<id>\d+)',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_suite_process_step']);
    register_rest_route('rcrm/v1','/suite/pendings',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_suite_pendings']);
    register_rest_route('rcrm/v1','/suite/documents',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_suite_documents']);
    register_rest_route('rcrm/v1','/suite/document-upload',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_suite_document_upload']);
    register_rest_route('rcrm/v1','/suite/document/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_suite_delete_document']);
    register_rest_route('rcrm/v1','/suite/finance',['methods'=>'GET,POST','permission_callback'=>$f,'callback'=>'rcrm_suite_finance']);
    register_rest_route('rcrm/v1','/suite/finance/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$f,'callback'=>'rcrm_suite_finance_item']);
    register_rest_route('rcrm/v1','/suite/finance-summary',['methods'=>'GET','permission_callback'=>$f,'callback'=>'rcrm_suite_finance_summary']);
    register_rest_route('rcrm/v1','/suite/recurring',['methods'=>'GET','permission_callback'=>$f,'callback'=>'rcrm_suite_recurring']);
    register_rest_route('rcrm/v1','/suite/users',['methods'=>'GET,POST','permission_callback'=>$s,'callback'=>'rcrm_suite_users']);
    register_rest_route('rcrm/v1','/suite/integrations',['methods'=>'GET','permission_callback'=>$s,'callback'=>'rcrm_suite_integrations']);
    register_rest_route('rcrm/v1','/suite/audit',['methods'=>'GET','permission_callback'=>$s,'callback'=>'rcrm_suite_audit_list']);
    register_rest_route('rcrm/v1','/suite/automations',['methods'=>'GET,POST','permission_callback'=>$s,'callback'=>'rcrm_suite_automations']);
    register_rest_route('rcrm/v1','/suite/settings',['methods'=>'GET,POST','permission_callback'=>$s,'callback'=>'rcrm_suite_settings']);
    register_rest_route('rcrm/v1','/suite/security',['methods'=>'GET','permission_callback'=>$s,'callback'=>'rcrm_suite_security']);
    register_rest_route('rcrm/v1','/suite/backup',['methods'=>'GET','permission_callback'=>$s,'callback'=>'rcrm_suite_backup']);
    register_rest_route('rcrm/v1','/suite/test-data-reset',['methods'=>'POST','permission_callback'=>$s,'callback'=>'rcrm_suite_reset_test_data']);
    register_rest_route('rcrm/v1','/suite/intelligence',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_suite_intelligence']);
    register_rest_route('rcrm/v1','/suite/lead360/(?P<id>\d+)',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_suite_lead360']);
});
