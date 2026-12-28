<?php
/** RECONTAR CRM 4.4.0 — modelos de abordagens e biblioteca de objeções. */
if(!defined('ABSPATH')) exit;

function rcrm_sales_objection_categories(){
    return array(
        'objecao'      => array('label'=>'Objeção','tip'=>'Registro livre da objeção informada pelo prospect durante a abordagem.'),
        'preco'        => array('label'=>'Honorários','tip'=>'Entender o que está incluído e comparar escopo, não só valor.'),
        'concorrente'  => array('label'=>'Escritório atual','tip'=>'Perguntar o que funciona e o que poderia melhorar, sem depreciar terceiros.'),
        'tempo'        => array('label'=>'Sem tempo agora','tip'=>'Perguntar quando seria adequado retomar; agendar apenas se concordar.'),
        'duvida'       => array('label'=>'Dúvida sobre escopo','tip'=>'Explicar entregáveis e responsabilidades de forma simples.'),
        'confianca'    => array('label'=>'Confiança','tip'=>'Apresentar processo, contrato e referências verificáveis.'),
        'sem_resposta' => array('label'=>'Sem resposta','tip'=>'Não insistir além do razoável; respeitar eventual bloqueio.'),
        'outro'        => array('label'=>'Outro motivo','tip'=>'Registrar o contexto para orientar a próxima ação.'),
    );
}

function rcrm_sales_objection_contours(){
    $items = get_option('rcrm_sales_objection_contours_v1', array());
    return is_array($items) ? $items : array();
}

function rcrm_sales_save_objection_contours($items){
    update_option('rcrm_sales_objection_contours_v1', is_array($items)?$items:array(), false);
}

function rcrm_sales_parse_objection($note){
    $raw = trim((string)$note);
    $categories = rcrm_sales_objection_categories();
    foreach($categories as $key => $item){
        $prefix = $item['label'].' — ';
        if(strpos($raw, $prefix) === 0){
            return array(
                'category' => $key,
                'category_label' => $item['label'],
                'detail' => trim(substr($raw, strlen($prefix))),
                'tip' => $item['tip'],
            );
        }
    }
    return array(
        'category' => 'outro',
        'category_label' => $categories['outro']['label'],
        'detail' => $raw,
        'tip' => $categories['outro']['tip'],
    );
}

function rcrm_sales_objections(WP_REST_Request $request){
    global $wpdb; $t=rcrm_tables(); $method=$request->get_method();

    if($method==='GET'){
        $lead_id = absint($request->get_param('lead_id'));
        $search = trim(sanitize_text_field((string)$request->get_param('q')));
        $contours = rcrm_sales_objection_contours();
        if($lead_id){
            $rows = $wpdb->get_results($wpdb->prepare("SELECT a.id,a.lead_id,a.note,a.created_at,l.company,l.trade_name,l.cnpj
                FROM {$t['activity']} a
                LEFT JOIN {$t['leads']} l ON l.id=a.lead_id
                WHERE a.lead_id=%d AND a.kind='objecao'
                ORDER BY a.id DESC LIMIT 120", $lead_id), ARRAY_A);
        } else {
            $where = "a.kind='objecao'";
            $params = array();
            if($search !== ''){
                $like = '%'.$wpdb->esc_like($search).'%';
                $where .= " AND (a.note LIKE %s OR l.company LIKE %s OR l.trade_name LIKE %s OR l.cnpj LIKE %s)";
                $params = array($like,$like,$like,$like);
            }
            $sql = "SELECT a.id,a.lead_id,a.note,a.created_at,l.company,l.trade_name,l.cnpj
                FROM {$t['activity']} a
                LEFT JOIN {$t['leads']} l ON l.id=a.lead_id
                WHERE {$where}
                ORDER BY a.id DESC LIMIT 300";
            $rows = $wpdb->get_results($params ? $wpdb->prepare($sql, $params) : $sql, ARRAY_A);
        }
        $items = array();
        foreach(($rows?:array()) as $row){
            $parsed = rcrm_sales_parse_objection($row['note'] ?? '');
            $id = (int)($row['id'] ?? 0);
            $items[] = array(
                'id' => $id,
                'lead_id' => (int)($row['lead_id'] ?? 0),
                'company' => $row['company'] ?? '',
                'trade_name' => $row['trade_name'] ?? '',
                'cnpj' => $row['cnpj'] ?? '',
                'note' => $row['note'] ?? '',
                'detail' => $parsed['detail'],
                'category' => $parsed['category'],
                'category_label' => $parsed['category_label'],
                'tip' => $parsed['tip'],
                'contour' => isset($contours[$id]) ? (string)$contours[$id] : '',
                'created_at' => $row['created_at'] ?? '',
            );
        }
        return array(
            'items' => $items,
            'categories' => array_map(function($key,$item){
                return array('key'=>$key,'label'=>$item['label'],'tip'=>$item['tip']);
            }, array_keys(rcrm_sales_objection_categories()), array_values(rcrm_sales_objection_categories())),
        );
    }

    $b=$request->get_json_params(); if(!is_array($b)) $b=array();

    if(!empty($b['update_contour'])){
        $id = absint($b['id'] ?? 0);
        if(!$id) return new WP_Error('invalid','Objeção inválida.',['status'=>400]);
        $exists = $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$t['activity']} WHERE id=%d AND kind='objecao'", $id));
        if(!$exists) return new WP_Error('missing','Objeção não encontrada.',['status'=>404]);
        $contour = substr(sanitize_textarea_field((string)($b['contour'] ?? '')),0,4000);
        $items = rcrm_sales_objection_contours();
        if($contour==='') unset($items[$id]); else $items[$id] = $contour;
        rcrm_sales_save_objection_contours($items);
        return array('saved'=>true,'id'=>$id,'message'=>'Contorno de objeção salvo.');
    }

    $lead_id=absint($b['lead_id']??0);
    $lead=$wpdb->get_row($wpdb->prepare("SELECT id,opt_out,stage FROM {$t['leads']} WHERE id=%d",$lead_id),ARRAY_A);
    if(!$lead) return new WP_Error('lead','Empresa não encontrada no CRM.',['status'=>404]);

    $categories = rcrm_sales_objection_categories();
    $kind = sanitize_key($b['category'] ?? '');
    if(!isset($categories[$kind])) return new WP_Error('category','Categoria de objeção inválida.',['status'=>400]);

    $detail = substr(sanitize_textarea_field($b['note'] ?? ''),0,1200);
    if($detail==='') return new WP_Error('detail','Descreva o que foi dito pelo cliente.',['status'=>400]);

    $note = $categories[$kind]['label'].' — '.$detail;
    $saved = $wpdb->insert($t['activity'], array(
        'lead_id'=>$lead_id,
        'user_id'=>get_current_user_id(),
        'kind'=>'objecao',
        'note'=>$note,
        'created_at'=>current_time('mysql')
    ));
    if(!$saved) return new WP_Error('db','Não foi possível registrar a objeção.',['status'=>500]);

    if(!empty($b['contour'])){
        $items = rcrm_sales_objection_contours();
        $items[(int)$wpdb->insert_id] = substr(sanitize_textarea_field((string)$b['contour']),0,4000);
        rcrm_sales_save_objection_contours($items);
    }

    return array('saved'=>true,'id'=>(int)$wpdb->insert_id,'message'=>'Objeção registrada na biblioteca da empresa. Nenhuma mensagem foi enviada.');
}

add_action('rest_api_init', function(){
    register_rest_route('rcrm/v1','/sales/objections',array(
        'methods'=>'GET,POST',
        'permission_callback'=>'rcrm_permission',
        'callback'=>'rcrm_sales_objections'
    ));
});
