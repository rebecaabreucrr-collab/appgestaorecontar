<?php
/**
 * RECONTAR CRM 1.7 — qualificação individual e enriquecimento sob demanda.
 * Não altera tabelas existentes nem dispara comunicações.
 * Fonte da ficha: payload original da Receita; informações adicionais têm origem identificada.
 */
if (!defined('ABSPATH')) exit;

function rcrm_qualification_record($id) {
    global $wpdb;
    $t = rcrm_tables();
    $candidate = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['candidates']} WHERE id=%d", (int)$id), ARRAY_A);
    if (!$candidate) return new WP_Error('missing', 'Candidato não encontrado.', ['status'=>404]);
    $payload = json_decode((string)$candidate['payload'], true);
    if (!is_array($payload)) return new WP_Error('payload', 'Ficha de origem indisponível: nenhum dado foi alterado.', ['status'=>422]);
    return [$candidate, $payload];
}

function rcrm_qualification_profile($id) {
    $record = rcrm_qualification_record($id);
    if (is_wp_error($record)) return $record;
    list($candidate, $payload) = $record;
    $source = (array)($payload['_rcrm_enrichment']??[]);
    $review = (array)($payload['_rcrm_review']??[]);
    $raw_secondary = $payload['secondary_cnaes'] ?? '';
    if (is_array($raw_secondary)) $raw_secondary = implode(', ', $raw_secondary);
    $parts = preg_split('/[,;\s|]+/', (string)$raw_secondary);
    $cnaes = [];
    foreach ((array)$parts as $part) { $code = rcrm_digits($part); if (preg_match('/^\d{7}$/', $code) && $code !== (string)$candidate['cnae']) $cnaes[$code] = $code; }
    $targets = rcrm_discovery_cnaes();
    $matches = [];
    foreach (array_unique(array_merge([(string)$candidate['cnae']], array_values($cnaes))) as $code) {
        foreach ($targets as $target) {
            if (strpos($code, $target) === 0) { $matches[] = $code; break; }
        }
    }
    return [
        'id'=>(int)$candidate['id'], 'cnpj'=>(string)$candidate['cnpj'],
        'company'=>(string)$candidate['company'], 'trade_name'=>(string)($payload['trade_name']??''),
        'city'=>(string)$candidate['city'], 'state'=>'DF', 'cnae'=>(string)$candidate['cnae'],
        'secondary_cnaes'=>array_values($cnaes), 'matching_cnaes'=>array_values(array_unique($matches)),
        'opened_on'=>(string)$candidate['opened_on'], 'company_size'=>(string)$candidate['company_size'],
        'tax_regime'=>(string)$candidate['tax_regime'], 'mei'=>!empty($payload['mei']),
        'segment'=>(string)$candidate['segment'], 'provider'=>(string)$candidate['provider'],
        'data_as_of'=>(string)$candidate['data_as_of'], 'found_at'=>(string)$candidate['found_at'],
        'status'=>(string)$candidate['status'], 'lead_id'=>(int)$candidate['lead_id'],
        'contact_name'=>(string)($payload['contact_name']??''), 'phone'=>(string)($payload['phone']??''),
        'email'=>(string)($payload['email']??''), 'review_note'=>(string)($payload['review_note']??''),
        'opt_out'=>!empty($payload['opt_out']),
        'enrichment_source'=>(string)($source['source']??''),
        'enriched_at'=>(string)($source['checked_at']??''),
        'reviewed_at'=>(string)($review['checked_at']??''),
        'priority_score'=>rcrm_qualification_priority($candidate),
        'score_explanation'=>'Triagem por data de abertura, segmento e porte. Não representa intenção de compra nem direito tributário.',
    ];
}

function rcrm_qualification_priority($row) {
    // Espelha o critério da fila; não permite valores acima de 100.
    $time = 5;
    $opened = (string)($row['opened_on'] ?? '');
    if ($opened && preg_match('/^\d{4}-\d{2}-\d{2}$/', $opened)) {
        $days = (int)floor((current_time('timestamp')-strtotime($opened.' 12:00:00'))/DAY_IN_SECONDS);
        if ($days >= 0 && $days <= 15) $time=45;
        elseif ($days >= 0 && $days <= 30) $time=35;
        elseif ($days >= 0 && $days <= 60) $time=25;
        elseif ($days >= 0 && $days <= 90) $time=15;
    }
    $segment=(string)($row['segment']??'');
    $sector = in_array($segment, ['Saúde','Advocacia e serviços profissionais','Estética e cuidados pessoais','Tecnologia','Marketing e publicidade'],true)?35:($segment==='Prestação de serviços'?15:25);
    $size = in_array((string)($row['company_size']??''), ['ME','EPP'],true)?20:5;
    return min(100,$time+$sector+$size);
}

function rcrm_qualification_review(WP_REST_Request $request) {
    global $wpdb;
    $id = (int)$request['id'];
    $record = rcrm_qualification_record($id);
    if (is_wp_error($record)) return $record;
    list($candidate, $payload) = $record;
    if ($candidate['status'] !== 'novo') return new WP_Error('processed','A revisão só pode ser alterada em candidatos pendentes.',['status'=>409]);
    $data = $request->get_json_params();
    if (!is_array($data)) $data=[];
    // Guarda uma referência imutável aos contatos que vieram da importação antes da primeira revisão.
    if (!isset($payload['_rcrm_original_contact'])) {
        $payload['_rcrm_original_contact'] = [
            'trade_name'=>(string)($payload['trade_name']??''),
            'contact_name'=>(string)($payload['contact_name']??''),
            'phone'=>(string)($payload['phone']??''),
            'email'=>(string)($payload['email']??''),
        ];
    }
    $payload['trade_name'] = substr(sanitize_text_field($data['trade_name']??($payload['trade_name']??'')),0,240);
    $payload['contact_name'] = substr(sanitize_text_field($data['contact_name']??($payload['contact_name']??'')),0,200);
    $phone = rcrm_digits($data['phone']??($payload['phone']??''));
    if ($phone !== '' && !preg_match('/^\d{10,13}$/',$phone)) return new WP_Error('phone','Informe telefone com DDD (10 ou 11 dígitos; opcional +55) ou deixe em branco.',['status'=>422]);
    $email = sanitize_email($data['email']??($payload['email']??''));
    if ($email !== '' && !is_email($email)) return new WP_Error('email','E-mail inválido.',['status'=>422]);
    $payload['phone']=$phone;
    $payload['email']=$email;
    $payload['review_note']=substr(sanitize_textarea_field($data['review_note']??($payload['review_note']??'')),0,4000);
    $payload['opt_out']=!empty($data['opt_out'])?1:0;
    $payload['_rcrm_review']=['checked_at'=>current_time('mysql'),'user_id'=>get_current_user_id()];
    $encoded=wp_json_encode($payload);
    if (!$encoded || strlen($encoded)>100000) return new WP_Error('size','Ficha maior do que o permitido.',['status'=>413]);
    $result=$wpdb->update(rcrm_tables()['candidates'],['payload'=>$encoded,'updated_at'=>current_time('mysql')],['id'=>$id],['%s','%s'],['%d']);
    if ($result === false) return new WP_Error('db','Falha ao salvar a revisão; nenhum dado foi confirmado.',['status'=>500]);
    return rcrm_qualification_profile($id);
}

function rcrm_qualification_enrich(WP_REST_Request $request) {
    global $wpdb;
    $id=(int)$request['id'];
    $record=rcrm_qualification_record($id);
    if(is_wp_error($record))return $record;
    list($candidate,$payload)=$record;
    if($candidate['status']!=='novo')return new WP_Error('processed','Enriquecimento disponível somente para candidatos pendentes.',['status'=>409]);
    if (!empty($payload['opt_out'])) return new WP_Error('optout','Não consultar contatos: candidato marcado como não contatar.',['status'=>409]);
    $lookup=rcrm_lookup_cnpj($candidate['cnpj']);
    if(is_wp_error($lookup))return $lookup;
    $company=$lookup['company']??[];
    if (!is_array($company) || rcrm_digits($company['cnpj']??'') !== $candidate['cnpj'] || strtoupper((string)($company['state']??''))!=='DF') {
        return new WP_Error('mismatch','Dados externos não coincidem com o candidato no DF; nenhuma informação foi gravada.',['status'=>422]);
    }
    // Preserva revisões manuais e os dados oficiais; preenche somente campos vazios.
    $new_fields=[];
    foreach(['trade_name','contact_name','phone','email'] as $field) {
        if (empty($payload[$field]) && !empty($company[$field])) {
            $clean=$field==='email'?sanitize_email($company[$field]):sanitize_text_field($company[$field]);
            if($field==='phone')$clean=rcrm_digits($clean);
            if($clean!==''){$payload[$field]=$clean;$new_fields[]=$field;}
        }
    }
    $payload['_rcrm_enrichment']=['source'=>sanitize_text_field($lookup['source']??'Consulta cadastral pública'),'checked_at'=>current_time('mysql'),'fields'=>$new_fields];
    $result=$wpdb->update(rcrm_tables()['candidates'],['payload'=>wp_json_encode($payload),'updated_at'=>current_time('mysql')],['id'=>$id],['%s','%s'],['%d']);
    if ($result===false)return new WP_Error('db','Não foi possível armazenar os dados complementares.',['status'=>500]);
    return rcrm_qualification_profile($id);
}

add_action('rest_api_init',function(){
    register_rest_route('rcrm/v1','/candidate/(?P<id>\d+)/profile',['methods'=>'GET','permission_callback'=>'rcrm_permission','callback'=>function($request){return rcrm_qualification_profile((int)$request['id']);}]);
    register_rest_route('rcrm/v1','/candidate/(?P<id>\d+)/review',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>'rcrm_qualification_review']);
    register_rest_route('rcrm/v1','/candidate/(?P<id>\d+)/enrich',['methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>'rcrm_qualification_enrich']);
});
