<?php
/**
 * RECONTAR 1.8.0 — registro manual de abordagens e follow-ups.
 * Nenhum envio automático de WhatsApp, e-mail ou publicidade.
 */
if (!defined('ABSPATH')) exit;

function rcrm_outreach_lead($id) {
    global $wpdb;
    $t = rcrm_tables();
    $contact_outcomes = "'abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse'";
    return $wpdb->get_row($wpdb->prepare("SELECT l.id, l.company, l.trade_name, l.cnpj, l.contact_name, l.phone, l.email, l.city, l.segment, l.score, l.opt_out, l.stage,
        EXISTS(SELECT 1 FROM {$t['outreach']} o WHERE o.lead_id=l.id AND o.outcome IN ($contact_outcomes) LIMIT 1) AS has_first_contact,
        (SELECT COUNT(*) FROM {$t['outreach']} a WHERE a.lead_id=l.id AND a.outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta')) AS approach_attempts,
        EXISTS(SELECT 1 FROM {$t['outreach']} c WHERE c.lead_id=l.id AND c.outcome IN ('reuniao','proposta','sem_interesse') LIMIT 1) AS approach_closed
        FROM {$t['leads']} l WHERE l.id=%d", (int)$id), ARRAY_A);
}

function rcrm_outreach_error($message, $status=400) {
    return new WP_Error('rcrm_outreach_error', $message, ['status'=>$status]);
}

function rcrm_outreach_leads(WP_REST_Request $r) {
    global $wpdb;
    $t=rcrm_tables();
    $id=absint($r->get_param('lead_id'));
    if ($id) {
        $lead=rcrm_outreach_lead($id);
        return $lead ? ['items'=>[$lead]] : rcrm_outreach_error('Empresa não encontrada no CRM.',404);
    }
    $search=trim(sanitize_text_field((string)$r->get_param('q')));
    if (strlen($search)>300) $search=substr($search,0,300);
    // A pesquisa só considera leads aprovados/cadastrados, nunca a fila de 9.442 candidatos.
    $like='%'.$wpdb->esc_like($search).'%';
    $contact_outcomes = "'abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse'";
    $rows=$wpdb->get_results($wpdb->prepare("SELECT l.id,l.company,l.trade_name,l.cnpj,l.contact_name,l.phone,l.email,l.city,l.segment,l.score,l.opt_out,l.stage,
         EXISTS(SELECT 1 FROM {$t['outreach']} o WHERE o.lead_id=l.id AND o.outcome IN ($contact_outcomes) LIMIT 1) AS has_first_contact,
         (SELECT COUNT(*) FROM {$t['outreach']} a WHERE a.lead_id=l.id AND a.outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta')) AS approach_attempts,
         EXISTS(SELECT 1 FROM {$t['outreach']} c WHERE c.lead_id=l.id AND c.outcome IN ('reuniao','proposta','sem_interesse') LIMIT 1) AS approach_closed
         FROM {$t['leads']} l WHERE (l.company LIKE %s OR l.trade_name LIKE %s OR l.cnpj LIKE %s OR l.contact_name LIKE %s)
         ORDER BY l.score DESC,l.id DESC LIMIT 40",$like,$like,$like,$like),ARRAY_A);
    return ['items'=>$rows];
}


/**
 * Biblioteca nativa de mensagens por segmento e roteiros pessoais (4.2.1).
 * Absorve o antigo plugin RECONTAR — Abordagens Comerciais sem criar nova tela paralela.
 */
function rcrm_outreach_segment_templates_defaults() {
    return array(
        'advocacia' => array(
            'label' => 'Advocacia e serviços profissionais',
            'short' => 'Advocacia',
            'fallback_activity' => 'serviços jurídicos',
            'tip' => 'Pergunte sobre o modelo de atendimento do escritório antes de oferecer assessoria tributária.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} e entender como vocês organizam a atuação do escritório, já que a rotina de cada equipe jurídica pode ser bem diferente.\n\nHoje vocês trabalham mais com clientes de atendimento contínuo ou com demandas pontuais?"
        ),
        'consultoria' => array(
            'label' => 'Consultoria',
            'short' => 'Consultoria',
            'fallback_activity' => 'consultoria',
            'tip' => 'Descubra se a receita é recorrente ou por projeto; isso abre espaço para falar sobre previsibilidade financeira.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} e os serviços de consultoria que vocês oferecem. Tenho interesse em me aproximar de negócios desse segmento e entender suas particularidades.\n\nO atendimento de vocês funciona mais por projetos específicos ou por acompanhamento mensal?"
        ),
        'educacao' => array(
            'label' => 'Educação',
            'short' => 'Educação',
            'fallback_activity' => 'educação',
            'tip' => 'A forma de oferecer aulas e cursos ajuda a compreender a estrutura do negócio.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de me aproximar do negócio de vocês na área de educação, conhecer melhor a proposta da empresa e entender como funcionam os serviços oferecidos aos alunos.\n\nHoje vocês trabalham mais com aulas regulares, cursos ou treinamentos?"
        ),
        'engenharia' => array(
            'label' => 'Engenharia e arquitetura',
            'short' => 'Engenharia e arquitetura',
            'fallback_activity' => 'engenharia e arquitetura',
            'tip' => 'Serviços de projeto, execução e acompanhamento podem ter dinâmicas e tratamentos tributários diferentes.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} na área de engenharia e arquitetura e entender que tipos de trabalhos vocês desenvolvem. É um segmento com rotinas bem diferentes de acordo com o serviço prestado.\n\nVocês atuam mais na elaboração de projetos ou também na execução e no acompanhamento de obras?"
        ),
        'estetica' => array(
            'label' => 'Estética e cuidados pessoais',
            'short' => 'Estética e cuidados pessoais',
            'fallback_activity' => 'estética e cuidados pessoais',
            'tip' => 'Conheça o formato dos atendimentos sem supor que a empresa tenha problemas de gestão.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} na área de estética e cuidados pessoais, especialmente os tipos de atendimento e a forma como vocês organizam os serviços.\n\nHoje vocês trabalham mais com atendimentos avulsos ou também oferecem pacotes de procedimentos?"
        ),
        'marketing' => array(
            'label' => 'Marketing e publicidade',
            'short' => 'Marketing e publicidade',
            'fallback_activity' => 'marketing e publicidade',
            'tip' => 'Entender projetos e contratos mensais facilita uma futura conversa de planejamento financeiro.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} na área de marketing e publicidade e entender como vocês estruturam os serviços oferecidos aos clientes.\n\nVocês trabalham mais com contratos mensais de gestão ou com campanhas e projetos pontuais?"
        ),
        'prestacao' => array(
            'label' => 'Prestação de serviços',
            'short' => 'Prestação de serviços',
            'fallback_activity' => 'prestação de serviços',
            'tip' => 'Indique a atividade específica para evitar uma mensagem genérica.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} e a atuação de vocês com {{atividade}}. Procuro entender de perto como funcionam diferentes negócios prestadores de serviços.\n\nHoje vocês atendem mais clientes recorrentes ou realizam serviços por demanda?"
        ),
        'saude' => array(
            'label' => 'Saúde',
            'short' => 'Saúde',
            'fallback_activity' => 'serviços de saúde',
            'tip' => 'Adapte a atividade: psicologia, odontologia, nutrição, fisioterapia etc.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} na área da saúde e entender como é organizada a rotina dos atendimentos, pois cada especialidade tem uma dinâmica própria.\n\nHoje os atendimentos são realizados principalmente em consultório próprio, em clínica ou em diferentes locais?"
        ),
        'especializados' => array(
            'label' => 'Serviços especializados',
            'short' => 'Serviços especializados',
            'fallback_activity' => 'serviços especializados',
            'tip' => 'Indique a especialidade antes do envio para demonstrar interesse real.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} e a atuação de vocês com {{atividade}}. Tenho interesse em entender como empresas de serviços especializados estruturam seu atendimento.\n\nVocês costumam trabalhar por demandas pontuais ou por contratos de prestação contínua?"
        ),
        'tecnologia' => array(
            'label' => 'Tecnologia',
            'short' => 'Tecnologia',
            'fallback_activity' => 'tecnologia',
            'tip' => 'A diferenciação entre desenvolvimento, suporte e serviços recorrentes é uma boa pergunta inicial.',
            'message' => "Oi, {{nome}}! Tudo bem?\n\nSou a Rebeca, contadora da RECONTAR Contabilidade.\n\nGostaria de conhecer melhor {{negocio}} na área de tecnologia e entender quais soluções e serviços fazem parte da atuação de vocês.\n\nO foco da empresa é mais o desenvolvimento de projetos ou a prestação de serviços contínuos, como suporte e manutenção?"
        ),
    );
}

function rcrm_outreach_segment_templates_saved() {
    $option = 'rcrm_outreach_segment_templates_v1';
    $saved = get_option($option, null);
    if (!is_array($saved)) {
        $saved = array();
        // Migração transparente do plugin autônomo, se ele já tiver sido utilizado.
        $legacy = get_option('recontar_abordagens_modelos_v1', array());
        if (is_array($legacy)) {
            foreach ($legacy as $key => $message) {
                if (is_string($message) && isset(rcrm_outreach_segment_templates_defaults()[$key])) {
                    $saved[$key] = $message;
                }
            }
        }
        if ($saved) update_option($option, $saved, false);
    }
    return $saved;
}

function rcrm_outreach_segment_templates() {
    $defaults = rcrm_outreach_segment_templates_defaults();
    $saved = rcrm_outreach_segment_templates_saved();
    foreach ($defaults as $key => &$item) {
        if (isset($saved[$key]) && is_string($saved[$key]) && trim($saved[$key]) !== '') {
            $item['message'] = $saved[$key];
            $item['customized'] = true;
        } else {
            $item['customized'] = false;
        }
        $item['key'] = $key;
        $item['template_kind'] = 'segment_'.$key;
    }
    unset($item);
    return $defaults;
}

function rcrm_outreach_can_edit_templates() {
    return current_user_can('manage_options') || current_user_can('rcrm_manage_access');
}

function rcrm_outreach_templates_get() {
    return array(
        'items' => array_values(rcrm_outreach_segment_templates()),
        'can_edit' => rcrm_outreach_can_edit_templates(),
    );
}

function rcrm_outreach_templates_save(WP_REST_Request $r) {
    if (!rcrm_outreach_can_edit_templates()) {
        return rcrm_outreach_error('Seu usuário não possui permissão para editar modelos de abordagem.', 403);
    }
    $body = $r->get_json_params(); if (!is_array($body)) $body = array();
    $key = sanitize_key((string)($body['key'] ?? ''));
    $defaults = rcrm_outreach_segment_templates_defaults();
    if (!$key || !isset($defaults[$key])) return rcrm_outreach_error('Modelo de abordagem inválido.');
    $saved = rcrm_outreach_segment_templates_saved();
    if (!empty($body['reset'])) {
        unset($saved[$key]);
        update_option('rcrm_outreach_segment_templates_v1', $saved, false);
        if (function_exists('rcrm_suite_audit')) rcrm_suite_audit('outreach_template_reset','template',0,$key);
        return array('saved'=>true,'reset'=>true,'item'=>rcrm_outreach_segment_templates()[$key]);
    }
    $message = sanitize_textarea_field((string)($body['message'] ?? ''));
    if (trim($message) === '') return rcrm_outreach_error('O texto do modelo não pode ficar vazio.');
    if (strlen($message) > 8000) return rcrm_outreach_error('O modelo deve ter no máximo 8.000 caracteres.');
    $saved[$key] = $message;
    update_option('rcrm_outreach_segment_templates_v1', $saved, false);
    if (function_exists('rcrm_suite_audit')) rcrm_suite_audit('outreach_template_save','template',0,$key);
    return array('saved'=>true,'item'=>rcrm_outreach_segment_templates()[$key]);
}

function rcrm_outreach_allowed_template_kinds() {
    $allowed = array('apresentacao','diagnostico','acompanhamento','personalizada');
    foreach (array_keys(rcrm_outreach_segment_templates_defaults()) as $key) $allowed[] = 'segment_'.$key;
    return array_values(array_unique($allowed));
}

/**
 * Valida o identificador do modelo sem consultar opções adicionais do WordPress.
 * Assim, uma falha/corrupção na biblioteca de roteiros não impede o registro de uma abordagem.
 */
function rcrm_outreach_template_kind_is_allowed($kind) {
    $kind = sanitize_key((string)$kind);
    if (in_array($kind, rcrm_outreach_allowed_template_kinds(), true)) return true;
    if (strpos($kind, 'script_') === 0 || strpos($kind, 'segment_') === 0) return (bool) preg_match('/^[a-z0-9_-]{1,120}$/', $kind);
    if(function_exists('rcrm_get_scripts')){
        foreach(rcrm_get_scripts() as $script){
            if(!empty($script['active']) && sanitize_key((string)($script['id']??'')) === $kind) return true;
        }
    }
    return false;
}

function rcrm_outreach_stats() {
    global $wpdb;
    $t=rcrm_tables();
    $o=$t['outreach'];
    $row=$wpdb->get_row("SELECT COUNT(*) AS total,
       COUNT(DISTINCT CASE WHEN outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse') THEN lead_id END) AS contactados,
       COUNT(DISTINCT CASE WHEN outcome IN ('segundo_contato','terceiro_contato','reuniao','proposta','sem_interesse') THEN lead_id END) AS responderam,
       COUNT(DISTINCT CASE WHEN outcome='sem_interesse' THEN lead_id END) AS perdidas,
       SUM(CASE WHEN outcome='reuniao' THEN 1 ELSE 0 END) AS reunioes,
       SUM(CASE WHEN outcome='proposta' THEN 1 ELSE 0 END) AS propostas
       FROM {$o}",ARRAY_A);
    $pending=$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['tasks']} ta INNER JOIN {$t['leads']} l ON l.id=ta.lead_id
      WHERE ta.status='pendente' AND l.opt_out=0
        AND (ta.title LIKE %s OR ta.title LIKE %s OR ta.title LIKE %s)",
      $wpdb->esc_like('Primeiro contato:').'%',
      $wpdb->esc_like('Segundo contato:').'%',
      $wpdb->esc_like('Terceiro contato:').'%'));
    $total=(int)($row['contactados']??0);
    $responses=(int)($row['responderam']??0);
    $models=$wpdb->get_results("SELECT template_kind AS modelo,
       COUNT(DISTINCT CASE WHEN outcome IN ('abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse') THEN lead_id END) AS empresas_abordadas,
       COUNT(DISTINCT CASE WHEN outcome IN ('segundo_contato','terceiro_contato','reuniao','proposta','sem_interesse') THEN lead_id END) AS empresas_responderam
       FROM {$o}
       WHERE template_kind<>'' AND outcome NOT IN ('observacao','nao_contatar')
       GROUP BY template_kind ORDER BY empresas_abordadas DESC",ARRAY_A);

    $legacy_labels=['apresentacao'=>'Apresentação inicial','diagnostico'=>'Convite para diagnóstico','acompanhamento'=>'Acompanhamento','personalizada'=>'Mensagem personalizada'];
    $library=[];
    if(function_exists('rcrm_get_scripts')) foreach(rcrm_get_scripts() as $script) $library[(string)($script['id']??'')]=$script;
    foreach($models as &$model){
        $key=(string)($model['modelo']??'');
        if(isset($library[$key])){
            $script=$library[$key];
            $model['label']=$script['title']??$key;
            $model['segment']=$script['segment']??'Geral';
            $model['vertical']=$script['vertical']??'Geral';
            $model['category']=$script['category']??'';
        }else{
            $model['label']=$legacy_labels[$key]??$key;
            $model['segment']='';$model['vertical']='';$model['category']='';
        }
    }
    unset($model);

    $optout_items = $wpdb->get_results("SELECT id,company,trade_name,cnpj,segment FROM {$t['leads']} WHERE opt_out=1 ORDER BY updated_at DESC,id DESC LIMIT 120", ARRAY_A);
    $lost_items = $wpdb->get_results("SELECT DISTINCT l.id,l.company,l.trade_name,l.cnpj,l.segment
      FROM {$t['leads']} l
      INNER JOIN {$o} o ON o.lead_id=l.id AND o.outcome='sem_interesse'
      ORDER BY l.updated_at DESC,l.id DESC LIMIT 120", ARRAY_A);

    return ['total'=>(int)($row['total']??0),'contactados'=>$total,'responderam'=>$responses,
      'taxa_resposta'=>$total?round(100*$responses/$total,1):0,
      'reunioes'=>(int)($row['reunioes']??0),'propostas'=>(int)($row['propostas']??0),
      'perdidas'=>(int)($row['perdidas']??0),
      'followups_pendentes'=>(int)$pending,
      'optout'=>(int)$wpdb->get_var("SELECT COUNT(*) FROM {$t['leads']} WHERE opt_out=1"),
      'lost_items'=>$lost_items?:array(),
      'optout_items'=>$optout_items?:array(),
      'models'=>$models];
}

function rcrm_outreach_entries(WP_REST_Request $r) {
    global $wpdb;
    $t=rcrm_tables();
    $page=max(1,min(100000,absint($r->get_param('page'))?:1));
    $per=max(10,min(50,absint($r->get_param('per_page'))?:20));
    $where='1=1';$params=[];
    $lead=absint($r->get_param('lead_id'));
    if ($lead) {$where.=' AND o.lead_id=%d';$params[]=$lead;}
    $outcome=sanitize_key((string)$r->get_param('outcome'));
    $allowed=['abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse','observacao','nao_contatar'];
    if ($outcome && in_array($outcome,$allowed,true)) {$where.=' AND o.outcome=%s';$params[]=$outcome;}
    $sql="SELECT COUNT(*) FROM {$t['outreach']} o WHERE $where";
    $total=(int)$wpdb->get_var($params?$wpdb->prepare($sql,$params):$sql);
    $offset=($page-1)*$per;
    $rows=$wpdb->get_results($wpdb->prepare("SELECT o.*,l.company,l.trade_name,l.cnpj,l.opt_out,ft.due_at AS scheduled_at,ft.title AS scheduled_title
       FROM {$t['outreach']} o JOIN {$t['leads']} l ON l.id=o.lead_id
       LEFT JOIN {$t['tasks']} ft ON ft.id=o.followup_task_id
       WHERE $where ORDER BY o.created_at DESC,o.id DESC LIMIT %d OFFSET %d",array_merge($params,[$per,$offset])),ARRAY_A);
    return ['items'=>$rows,'total'=>$total,'page'=>$page,'per_page'=>$per,'pages'=>max(1,(int)ceil($total/$per))];
}

function rcrm_outreach_followups() {
    global $wpdb;
    $t=rcrm_tables();
    // Limpa pendências legadas ou incompatíveis com a central.
    $wpdb->query($wpdb->prepare("UPDATE {$t['tasks']} ta INNER JOIN {$t['leads']} l ON l.id=ta.lead_id
       SET ta.status='concluida'
       WHERE ta.status='pendente' AND (
         ta.title LIKE %s OR
         ((ta.title LIKE %s OR ta.title LIKE %s OR ta.title LIKE %s) AND (l.opt_out=1 OR l.approach_closed=1 OR l.stage IN ('negociacao','proposta','perdido','fechado')))
       )",
       $wpdb->esc_like('Follow-up comercial:').'%',$wpdb->esc_like('Primeiro contato:').'%',$wpdb->esc_like('Segundo contato:').'%',$wpdb->esc_like('Terceiro contato:').'%'));
    // Exclusivo da sequência de primeiras abordagens. Reunião e proposta ficam na Agenda/Pipeline.
    $patterns=[
      $wpdb->esc_like('Primeiro contato:').'%',
      $wpdb->esc_like('Segundo contato:').'%',
      $wpdb->esc_like('Terceiro contato:').'%',
    ];
    $rows=$wpdb->get_results($wpdb->prepare("SELECT ta.id,ta.lead_id,ta.title,ta.due_at,l.company,l.trade_name
       FROM {$t['tasks']} ta INNER JOIN {$t['leads']} l ON l.id=ta.lead_id
       WHERE ta.status='pendente' AND l.opt_out=0
         AND (ta.title LIKE %s OR ta.title LIKE %s OR ta.title LIKE %s)
       ORDER BY ta.due_at ASC,ta.id ASC LIMIT 50",
       $patterns[0],$patterns[1],$patterns[2]),ARRAY_A);
    return ['items'=>$rows,'today'=>current_time('Y-m-d')];
}

function rcrm_outreach_create(WP_REST_Request $r) {
    global $wpdb;
    $t=rcrm_tables();
    $b=$r->get_json_params();if(!is_array($b))$b=[];
    $id=absint($b['lead_id']??0);
    $lead=$id?rcrm_outreach_lead($id):null;
    if (!$lead) return rcrm_outreach_error('Selecione uma empresa já cadastrada no CRM.',404);
    if ((int)$lead['opt_out']) return rcrm_outreach_error('Empresa marcada como Não contatar. Registro de abordagem bloqueado.',403);
    if ((int)($lead['approach_closed']??0) && sanitize_key((string)($b['outcome']??''))!=='observacao') return rcrm_outreach_error('A etapa de primeiras abordagens desta empresa já foi encerrada. Continue pelo Pipeline e pelas tarefas da empresa.',409);

    $channel=sanitize_key($b['channel']??'whatsapp');
    $outcome=sanitize_key($b['outcome']??'abordado');
    $template=sanitize_key($b['template_kind']??'personalizada');
    $allowedChannels=['whatsapp','email','telefone','instagram','outro'];
    $allowedOutcomes=['abordado','segundo_contato','terceiro_contato','sem_resposta','reuniao','proposta','sem_interesse','observacao'];
    if (!in_array($channel,$allowedChannels,true)||!in_array($outcome,$allowedOutcomes,true))return rcrm_outreach_error('Canal ou resultado inválido.');
    if (!rcrm_outreach_template_kind_is_allowed($template))$template='personalizada';

    $attempts=(int)($lead['approach_attempts']??0);
    if($outcome==='abordado' && $attempts>0)return rcrm_outreach_error('O primeiro contato desta empresa já foi registrado.');
    if($outcome==='segundo_contato' && $attempts!==1)return rcrm_outreach_error('O segundo contato deve vir depois do primeiro contato/tentativa.');
    if($outcome==='terceiro_contato' && $attempts<2)return rcrm_outreach_error('O terceiro contato deve vir depois do segundo contato/tentativa.');
    if(in_array($outcome,['abordado','segundo_contato','terceiro_contato','sem_resposta'],true) && $attempts>=3)return rcrm_outreach_error('A sequência de três contatos já foi concluída. Registre reunião de fechamento, proposta enviada, sem interesse ou uma anotação.');

    $note=sanitize_textarea_field((string)($b['note']??''));
    $diagnosis=sanitize_textarea_field((string)($b['diagnosis']??''));
    if (strlen($note)>16000) return rcrm_outreach_error('Observação limitada a 4.000 caracteres.');
    if (strlen($diagnosis)>16000) return rcrm_outreach_error('Diagnóstico limitado a 4.000 caracteres.');
    $due=trim((string)($b['followup_at']??''));
    if (in_array($outcome,['reuniao','proposta'],true) && !$due) return rcrm_outreach_error('Informe a data e o horário do próximo compromisso.');
    if ($due) {
        $due=str_replace('T',' ',$due);
        if (preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/',$due))$due.=':00';
        $dt=DateTimeImmutable::createFromFormat('!Y-m-d H:i:s',$due,wp_timezone());
        if (!$dt||$dt->format('Y-m-d H:i:s')!==$due)return rcrm_outreach_error('Informe uma data e horário válidos.');
        if ($due<=current_time('mysql')) return rcrm_outreach_error('O agendamento precisa ser para um horário futuro.');
    }
    if(in_array($outcome,['terceiro_contato','sem_interesse'],true) || ($outcome==='sem_resposta' && $attempts>=2))$due='';

    // Ao registrar o retorno posterior, conclui o compromisso anterior sem apagar o histórico.
    if($outcome!=='observacao'){
        $wpdb->query($wpdb->prepare("UPDATE {$t['tasks']} SET status='concluida' WHERE lead_id=%d AND status='pendente' AND (title LIKE %s OR title LIKE %s OR title LIKE %s OR title LIKE %s)",
          $id,
          $wpdb->esc_like('Follow-up comercial:').'%',
          $wpdb->esc_like('Primeiro contato:').'%',
          $wpdb->esc_like('Segundo contato:').'%',
          $wpdb->esc_like('Terceiro contato:').'%'));
    }

    $task_id=0;$task_title='';
    if ($due) {
        $name=substr($lead['trade_name']?:$lead['company'],0,120);
        if($outcome==='reuniao')$task_title='Reunião de fechamento: '.$name;
        elseif($outcome==='proposta')$task_title='Acompanhamento da proposta: '.$name;
        else {
            $current_attempt=$attempts+1;
            if($outcome==='segundo_contato')$current_attempt=2;
            if($outcome==='terceiro_contato')$current_attempt=3;
            $task_title=($current_attempt<=1?'Segundo contato: ':'Terceiro contato: ').$name;
        }
        $ok=$wpdb->insert($t['tasks'],['lead_id'=>$id,'title'=>$task_title,'due_at'=>$due,'status'=>'pendente','created_at'=>current_time('mysql')]);
        if (!$ok)return rcrm_outreach_error('Não foi possível criar a tarefa/agendamento.',500);
        $task_id=(int)$wpdb->insert_id;
    }

    $saved=$wpdb->insert($t['outreach'],[
      'lead_id'=>$id,'user_id'=>get_current_user_id(),'channel'=>$channel,
      'outcome'=>$outcome,'template_kind'=>$template,'note'=>$note,'diagnosis'=>$diagnosis,
      'followup_task_id'=>$task_id,'created_at'=>current_time('mysql')]);
    if (!$saved) {
        if ($task_id)$wpdb->delete($t['tasks'],['id'=>$task_id]);
        return rcrm_outreach_error('Não foi possível salvar a interação comercial.',500);
    }
    $new_id=(int)$wpdb->insert_id;
    if ($outcome!=='observacao'){
        $lead_update=['last_contact'=>current_time('mysql'),'updated_at'=>current_time('mysql')];
        $lead_update['next_contact']=$due?substr($due,0,10):null;
        $wpdb->update($t['leads'],$lead_update,['id'=>$id]);
    }

    // Pipeline acompanha a fase real da sequência de abordagem.
    $stage_result=null;$current_stage=(string)($lead['stage']??'novo');$target='';
    if($outcome==='abordado')$target='primeiro_contato';
    elseif($outcome==='segundo_contato')$target='segundo_contato';
    elseif($outcome==='terceiro_contato')$target='terceiro_contato';
    elseif($outcome==='sem_resposta'){
        $n=min(3,$attempts+1);
        $target=$n===1?'primeiro_contato':($n===2?'segundo_contato':'terceiro_contato');
    }
    elseif($outcome==='reuniao')$target='negociacao';
    elseif($outcome==='proposta')$target='proposta';
    elseif($outcome==='sem_interesse')$target='perdido';
    if($target && !in_array($current_stage,['fechado','perdido'],true)){
        $stage_result=rcrm_set_lead_stage($id,$target,'Abordagem registrada: '.$outcome.' · etapa sincronizada automaticamente.');
    }

    rcrm_log($id,'abordagem',$channel.' / '.$outcome.($due?' · agendado para '.$due:'').($note?' — '.substr($note,0,300):''));
    $closed=in_array($outcome,['reuniao','proposta','sem_interesse'],true);
    return ['id'=>$new_id,'followup_task_id'=>$task_id,'saved'=>true,'approach_closed'=>$closed,
       'stage'=>is_array($stage_result)?($stage_result['stage']??$current_stage):$current_stage,
       'stage_changed'=>is_array($stage_result)?!empty($stage_result['changed']):false,
       'message'=>$closed?'Interação registrada. A etapa de primeiras abordagens foi encerrada e o próximo compromisso foi enviado ao Pipeline/Tarefas.':'Interação registrada e sequência de contatos atualizada.'];
}

function rcrm_outreach_optout(WP_REST_Request $r) {
    global $wpdb;
    $t=rcrm_tables();
    $b=$r->get_json_params();if(!is_array($b))$b=[];
    $lead_id=absint($b['lead_id']??0);
    $lead=$lead_id?rcrm_outreach_lead($lead_id):null;
    if(!$lead)return rcrm_outreach_error('Empresa não encontrada.',404);
    if ((int)$lead['opt_out']) return ['already_blocked'=>true];
    $reason=substr(sanitize_textarea_field((string)($b['reason']??'Solicitação de não contato')),0,500);
    if (!$wpdb->update($t['leads'],['opt_out'=>1,'updated_at'=>current_time('mysql')],['id'=>$lead_id]))return rcrm_outreach_error('Não foi possível registrar o bloqueio de contato.',500);
    $wpdb->insert($t['outreach'],['lead_id'=>$lead_id,'user_id'=>get_current_user_id(),'channel'=>'outro',
      'outcome'=>'nao_contatar','template_kind'=>'','note'=>$reason,'followup_task_id'=>0,'created_at'=>current_time('mysql')]);
    // Cancela somente follow-ups comerciais automatizados deste módulo.
    $wpdb->query($wpdb->prepare("UPDATE {$t['tasks']} SET status='concluida' WHERE lead_id=%d AND status='pendente' AND title LIKE %s",$lead_id,$wpdb->esc_like('Follow-up comercial:').'%'));
    rcrm_log($lead_id,'bloqueio','Não contatar: '.$reason);
    return ['blocked'=>true];
}

add_action('rest_api_init', function () {
    $p='rcrm_permission';
    register_rest_route('rcrm/v1','/outreach/leads',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_outreach_leads']);
    register_rest_route('rcrm/v1','/outreach/metrics',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_outreach_stats']);
    register_rest_route('rcrm/v1','/outreach/entries',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_outreach_entries']);
    register_rest_route('rcrm/v1','/outreach/entries',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_outreach_create']);
    register_rest_route('rcrm/v1','/outreach/followups',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_outreach_followups']);
    register_rest_route('rcrm/v1','/outreach/optout',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_outreach_optout']);
    register_rest_route('rcrm/v1','/outreach/templates',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_outreach_templates_get']);
    register_rest_route('rcrm/v1','/outreach/templates',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_outreach_templates_save']);
});
