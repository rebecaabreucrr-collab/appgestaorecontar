<?php
/**
 * RECONTAR CRM 2.0.1 — rotas de honorários: listagem, gravação e exclusão verificadas.
 * Tabela existente preservada: wp_prefix_rcrm_quotes.
 */
if (!defined('ABSPATH')) exit;

function rcrm_pricing_clean_number($value) {
    if (is_string($value)) {
        $value=trim(str_replace(["\xc2\xa0",'R$',' '], '', $value));
        // Accept both 1.234,56 and 1234.56; reject malformed text.
        if (strpos($value, ',')!==false) $value=str_replace(',', '.', str_replace('.', '', $value));
    }
    if (!is_numeric($value) || !is_finite((float) $value)) return 0.0;
    return max(0, (float)$value);
}
function rcrm_pricing_details($value) {
    $details = json_decode((string)$value, true);
    return is_array($details) ? $details : [];
}
function rcrm_pricing_serialize_row($row) {
    if (!is_array($row)) return [];
    $row['details_data'] = rcrm_pricing_details($row['details'] ?? '');
    return $row;
}
function rcrm_pricing_confirm_lead($lead_id) {
    global $wpdb;
    if (!$lead_id) return true;
    $t = rcrm_tables();
    return (bool)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE id=%d",$lead_id));
}
function rcrm_pricing_quotes_list(WP_REST_Request $request) {
    global $wpdb;
    $t = rcrm_tables();
    // Preserva identificadores e dados originais. Não executa exclusões.
    $rows = $wpdb->get_results("SELECT q.*, l.company, l.trade_name FROM {$t['quotes']} q LEFT JOIN {$t['leads']} l ON l.id=q.lead_id ORDER BY q.id DESC LIMIT 500", ARRAY_A);
    if ($wpdb->last_error) return new WP_Error('db_read','Não foi possível consultar simulações: '.$wpdb->last_error,['status'=>500]);
    return array_map('rcrm_pricing_serialize_row',(array)$rows);
}
function rcrm_pricing_quotes_save(WP_REST_Request $request) {
    global $wpdb;
    $t = rcrm_tables();
    $data = $request->get_json_params();
    if (!is_array($data)) return new WP_Error('invalid','Dados inválidos.',['status'=>400]);
    $id = absint($data['quote_id'] ?? 0);
    $existing = null;
    if ($id) {
        $existing = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['quotes']} WHERE id=%d",$id),ARRAY_A);
        if (!$existing) return new WP_Error('missing','Simulação não encontrada para edição.',['status'=>404]);
    }
    $lead_id = absint($data['lead_id'] ?? ($existing['lead_id'] ?? 0));
    if (!rcrm_pricing_confirm_lead($lead_id)) return new WP_Error('lead','Empresa vinculada não encontrada.',['status'=>400]);
    $employees = min(10000,absint($data['employees'] ?? 0));
    $invoices = min(100000,absint($data['invoices'] ?? 0));
    $complexity = min(3,absint($data['complexity'] ?? 0));
    $extra = rcrm_pricing_clean_number($data['monthly_extra'] ?? 0);
    $setup = rcrm_pricing_clean_number($data['setup_value'] ?? 0);
    $status = sanitize_key($data['status'] ?? 'rascunho');
    if (!in_array($status,['rascunho','enviada','aceita','recusada','expirada'],true))return new WP_Error('status','Situação da proposta inválida.',['status'=>400]);
    $settings = get_option('rcrm_settings',[]);
    $base = rcrm_pricing_clean_number($settings['base_fee'] ?? 0);
    $employee_unit = rcrm_pricing_clean_number($settings['employee_fee'] ?? 0);
    $invoice_unit = rcrm_pricing_clean_number($settings['invoice_fee'] ?? 0);
    $complexity_unit = rcrm_pricing_clean_number($settings['complexity_fee'] ?? 0);
    $monthly = round($base + $employees * $employee_unit + $invoices * $invoice_unit + $complexity * $complexity_unit + $extra, 2);
    $setup = round($setup,2);
    $details = [
        'lead_id' => $lead_id, 'employees' => $employees, 'invoices' => $invoices,
        'complexity' => $complexity, 'monthly_extra' => $extra, 'setup_value' => $setup,
        'monthly_value' => $monthly, 'status' => $status,
        'calculation' => [
            'base' => $base, 'employee_unit' => $employee_unit,
            'invoice_unit' => $invoice_unit, 'complexity_unit' => $complexity_unit,
            'first_month' => round($monthly+$setup,2),
        ],
    ];
    $payload = [
        'lead_id' => $lead_id, 'details' => wp_json_encode($details),
        'monthly_value' => $monthly, 'setup_value' => $setup, 'status' => $status,
    ];
    if ($id) {
        $result = $wpdb->update($t['quotes'],$payload,['id'=>$id]);
        if ($result === false) return new WP_Error('db_write','Erro ao atualizar simulação. '.$wpdb->last_error,['status'=>500]);
        $action = 'updated';
    } else {
        $payload['created_at'] = current_time('mysql');
        $result = $wpdb->insert($t['quotes'],$payload);
        if ($result === false) return new WP_Error('db_write','Erro ao salvar simulação. '.$wpdb->last_error,['status'=>500]);
        $id = (int)$wpdb->insert_id;
        if (!$id) return new WP_Error('db_write','Banco não confirmou a criação.',['status'=>500]);
        $action = 'created';
    }
    $saved = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['quotes']} WHERE id=%d",$id),ARRAY_A);
    if (!$saved) return new WP_Error('verify','O banco não confirmou a simulação após salvar.',['status'=>500]);
    $confirmed_details=rcrm_pricing_details($saved['details'] ?? '');
    if (
        abs((float)$saved['monthly_value']-$monthly)>0.001 ||
        abs((float)$saved['setup_value']-$setup)>0.001 ||
        (int)$saved['lead_id']!==$lead_id ||
        (string)$saved['status']!==$status ||
        abs((float)($confirmed_details['monthly_extra'] ?? -1)-$extra)>0.001 ||
        (int)($confirmed_details['complexity'] ?? -1)!==$complexity ||
        (int)($confirmed_details['employees'] ?? -1)!==$employees ||
        (int)($confirmed_details['invoices'] ?? -1)!==$invoices
    ) return new WP_Error('verify','O banco devolveu dados diferentes dos valores enviados. A alteração não foi confirmada; confira a ficha antes de repetir.',['status'=>409]);
    // Não altera honorários do lead: rascunhos e simulações não são contratos fechados.
    return ['ok'=>true,'action'=>$action,'id'=>$id,'quote'=>rcrm_pricing_serialize_row($saved),'verified'=>true];
}
function rcrm_pricing_quotes_remove(WP_REST_Request $request) {
    global $wpdb;
    $t = rcrm_tables();
    $data = $request->get_json_params();
    $id = absint(is_array($data)?($data['id'] ?? 0):0);
    if (!$id) return new WP_Error('invalid','Informe o identificador da simulação.',['status'=>400]);
    $found = $wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['quotes']} WHERE id=%d",$id));
    if (!$found) return new WP_Error('missing','Esta simulação já não existe. Atualize a lista.',['status'=>404]);
    $result = $wpdb->delete($t['quotes'],['id'=>$id],['%d']);
    if ($result !== 1) return new WP_Error('db_delete','Banco não confirmou a exclusão. '.$wpdb->last_error,['status'=>500]);
    $remaining = $wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['quotes']} WHERE id=%d",$id));
    if ($remaining) return new WP_Error('verify','A simulação continua no banco.',['status'=>500]);
    return ['ok'=>true,'deleted'=>true,'id'=>$id];
}
add_action('rest_api_init',function(){
    $permission = 'rcrm_permission';
    register_rest_route('rcrm/v1','/pricing/quotes',[
        ['methods'=>'GET','permission_callback'=>$permission,'callback'=>'rcrm_pricing_quotes_list'],
        ['methods'=>'POST','permission_callback'=>$permission,'callback'=>'rcrm_pricing_quotes_save'],
    ]);
    register_rest_route('rcrm/v1','/pricing/remove',[
        'methods'=>'POST','permission_callback'=>$permission,'callback'=>'rcrm_pricing_quotes_remove',
    ]);
});
