<?php
if (!defined('ABSPATH')) exit;

require_once __DIR__ . '/class-rcrm-fin-db.php';
require_once __DIR__ . '/class-rcrm-fin-calculator.php';
require_once __DIR__ . '/class-rcrm-fin-insights.php';

/**
 * Sistema Financeiro Corporativo integrado ao CRM.
 * Mantém as tabelas rfc_* para preservar os dados do antigo plugin independente.
 */
function rcrm_fin_money($value): float {
    $value = preg_replace('/[^0-9,.-]/', '', (string)$value);
    if (strpos($value, ',') !== false) {
        $value = str_replace('.', '', $value);
        $value = str_replace(',', '.', $value);
    }
    return round((float)$value, 2);
}

function rcrm_fin_date($value, $fallback = ''): ?string {
    $value = sanitize_text_field((string)$value);
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) return $value;
    return $fallback ?: null;
}

function rcrm_fin_period(WP_REST_Request $request): array {
    $month = sanitize_text_field((string)$request->get_param('month'));
    if (preg_match('/^\d{4}-\d{2}$/', $month)) {
        $start = $month . '-01';
        $end = date('Y-m-t', strtotime($start));
        return [$start, $end, $month];
    }
    $start = rcrm_fin_date($request->get_param('start')) ?: current_time('Y-m-01');
    $end = rcrm_fin_date($request->get_param('end')) ?: date('Y-m-t', strtotime($start));
    return [$start, $end, substr($start, 0, 7)];
}

function rcrm_fin_table_exists(string $table): bool {
    global $wpdb;
    return (string)$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $table)) === $table;
}

function rcrm_fin_install(): void {
    RCRM_Fin_DB::activate();
    rcrm_fin_migrate_legacy();
}

add_action('init', function(){
    if (get_option('rcrm_fin_integrated_version') !== RCRM_VERSION) {
        rcrm_fin_install();
        update_option('rcrm_fin_integrated_version', RCRM_VERSION, false);
    }
    // Garante a recorrência mesmo depois da remoção do antigo plugin financeiro,
    // cujo hook de desativação utilizava o mesmo evento cron.
    if (!wp_next_scheduled('rfc_daily_recurring')) {
        wp_schedule_event(time()+300, 'daily', 'rfc_daily_recurring');
    }
}, 17);

/** Migra uma única vez o financeiro simples do CRM 4.0.0 para o financeiro corporativo. */
function rcrm_fin_migrate_legacy(): void {
    if (get_option('rcrm_fin_legacy_migrated_v1')) return;
    global $wpdb;
    $suite = rcrm_suite_tables();
    $legacy = $suite['finance'];
    if (!rcrm_fin_table_exists($legacy)) {
        update_option('rcrm_fin_legacy_migrated_v1', 1, false);
        return;
    }

    $rows = $wpdb->get_results("SELECT * FROM {$legacy} ORDER BY id ASC", ARRAY_A);
    $entries = RCRM_Fin_DB::t('entries');
    $payments = RCRM_Fin_DB::t('payments');
    $cats = RCRM_Fin_DB::t('categories');
    $cid = RCRM_Fin_DB::company_id();
    $now = current_time('mysql');
    $base = rcrm_tables();

    foreach ($rows as $row) {
        $source_id = (string)(int)$row['id'];
        $exists = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$entries} WHERE source='legacy_crm_finance' AND source_id=%s LIMIT 1", $source_id));
        if ($exists) continue;

        $type = ($row['type'] ?? '') === 'despesa' ? 'expense' : 'revenue';
        $cat_name = sanitize_text_field($row['category'] ?? '');
        $cat_id = null;
        if ($cat_name) {
            $cat_id = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$cats} WHERE company_id=%d AND entry_type=%s AND name=%s LIMIT 1", $cid, $type, $cat_name));
            if (!$cat_id) {
                $wpdb->insert($cats, [
                    'company_id'=>$cid, 'name'=>$cat_name, 'entry_type'=>$type,
                    'behavior'=>$type === 'expense' ? 'fixed' : 'variable', 'active'=>1, 'created_at'=>$now,
                ]);
                $cat_id = (int)$wpdb->insert_id;
            }
        }

        $lead_id = absint($row['lead_id'] ?? 0);
        $client_name = '';
        if ($lead_id) {
            $lead = $wpdb->get_row($wpdb->prepare("SELECT company,trade_name FROM {$base['leads']} WHERE id=%d", $lead_id), ARRAY_A);
            if ($lead) $client_name = $lead['trade_name'] ?: $lead['company'];
        }
        $comp = rcrm_fin_date($row['competence_date'] ?? '') ?: substr(($row['created_at'] ?? $now), 0, 10);
        $due = rcrm_fin_date($row['due_date'] ?? '');
        $legacy_status = sanitize_key($row['status'] ?? 'previsto');
        $status = $legacy_status === 'pago' ? 'paid' : 'open';
        $notes = trim((string)($row['notes'] ?? ''));
        if ($row['recurring'] ?? 0) $notes .= ($notes ? "\n" : '') . 'Migrado do financeiro antigo do CRM; lançamento originalmente marcado como recorrente.';

        $wpdb->insert($entries, [
            'company_id'=>$cid, 'entry_type'=>$type, 'description'=>sanitize_text_field($row['description'] ?? 'Lançamento migrado'),
            'client_id'=>$lead_id ?: null, 'client_name'=>$client_name, 'supplier_name'=>$type === 'expense' ? $client_name : '',
            'service_id'=>null, 'category_id'=>$cat_id ?: null, 'account_id'=>null,
            'amount'=>(float)($row['amount'] ?? 0), 'competence_date'=>$comp, 'due_date'=>$due,
            'status'=>$status, 'recurring_rule_id'=>null, 'notes'=>$notes,
            'source'=>'legacy_crm_finance', 'source_id'=>$source_id,
            'created_at'=>$row['created_at'] ?: $now, 'updated_at'=>$row['updated_at'] ?: $now,
        ]);
        $entry_id = (int)$wpdb->insert_id;

        if ($entry_id && $legacy_status === 'pago') {
            $paid_at = rcrm_fin_date($row['paid_date'] ?? '') ?: ($due ?: $comp);
            $wpdb->insert($payments, [
                'company_id'=>$cid, 'entry_id'=>$entry_id, 'account_id'=>null,
                'amount'=>(float)($row['amount'] ?? 0), 'paid_at'=>$paid_at,
                'method'=>'Migração CRM', 'notes'=>'Baixa migrada automaticamente do financeiro anterior.', 'created_at'=>$now,
            ]);
        }
    }
    update_option('rcrm_fin_legacy_migrated_v1', 1, false);
}

function rcrm_fin_clients(): array {
    global $wpdb;
    $t = rcrm_tables();
    return $wpdb->get_results("SELECT id,company,trade_name,stage FROM {$t['leads']} ORDER BY COALESCE(NULLIF(trade_name,''),company) ASC LIMIT 5000", ARRAY_A) ?: [];
}

function rcrm_fin_bootstrap(WP_REST_Request $request) {
    global $wpdb;
    [$start,$end,$month] = rcrm_fin_period($request);
    $cid = RCRM_Fin_DB::company_id();
    $calc = new RCRM_Fin_Calculator($cid,$start,$end);
    $snapshot = $calc->snapshot();
    $prev_start = date('Y-m-01', strtotime($start.' -1 month'));
    $prev_end = date('Y-m-t', strtotime($prev_start));
    $prev = (new RCRM_Fin_Calculator($cid,$prev_start,$prev_end))->snapshot();
    $accounts = $wpdb->get_results($wpdb->prepare("SELECT * FROM ".RCRM_Fin_DB::t('accounts')." WHERE company_id=%d ORDER BY active DESC,name",$cid),ARRAY_A) ?: [];
    $categories = $wpdb->get_results($wpdb->prepare("SELECT * FROM ".RCRM_Fin_DB::t('categories')." WHERE company_id=%d ORDER BY entry_type,name",$cid),ARRAY_A) ?: [];
    $services = $wpdb->get_results($wpdb->prepare("SELECT * FROM ".RCRM_Fin_DB::t('services')." WHERE company_id=%d ORDER BY active DESC,name",$cid),ARRAY_A) ?: [];
    return [
        'period'=>compact('start','end','month'),
        'company_id'=>$cid,
        'snapshot'=>$snapshot,
        'previous'=>$prev,
        'insights'=>RCRM_Fin_Insights::generate($cid,$start,$end),
        'accounts'=>$accounts,
        'categories'=>$categories,
        'services'=>$services,
        'clients'=>rcrm_fin_clients(),
        'permissions'=>[
            'manage'=>current_user_can('manage_options')||current_user_can('rfc_manage')||current_user_can('rcrm_finance_access'),
            'export'=>current_user_can('manage_options')||current_user_can('rfc_export')||current_user_can('rcrm_finance_access'),
        ],
    ];
}

function rcrm_fin_entries(WP_REST_Request $request) {
    global $wpdb;
    $cid = RCRM_Fin_DB::company_id();
    $entries = RCRM_Fin_DB::t('entries'); $payments=RCRM_Fin_DB::t('payments');
    $cats=RCRM_Fin_DB::t('categories'); $services=RCRM_Fin_DB::t('services'); $accounts=RCRM_Fin_DB::t('accounts');
    if ($request->get_method() === 'POST') {
        $b=(array)$request->get_json_params();
        $id=absint($b['id']??0);
        $creating=!$id;
        $type=in_array(($b['entry_type']??''),['revenue','expense'],true)?$b['entry_type']:'expense';
        $amount=rcrm_fin_money($b['amount']??0);
        if (!$amount || empty(trim((string)($b['description']??'')))) return new WP_Error('invalid_entry','Descrição e valor são obrigatórios.',['status'=>400]);
        $now=current_time('mysql');
        $data=[
            'company_id'=>$cid,'entry_type'=>$type,'description'=>sanitize_text_field($b['description']??''),
            'client_id'=>absint($b['client_id']??0)?:null,'client_name'=>sanitize_text_field($b['client_name']??''),
            'supplier_name'=>sanitize_text_field($b['supplier_name']??''),'service_id'=>absint($b['service_id']??0)?:null,
            'category_id'=>absint($b['category_id']??0)?:null,'account_id'=>absint($b['account_id']??0)?:null,
            'amount'=>$amount,'competence_date'=>rcrm_fin_date($b['competence_date']??'')?:current_time('Y-m-d'),
            'due_date'=>rcrm_fin_date($b['due_date']??''),'notes'=>sanitize_textarea_field($b['notes']??''),'updated_at'=>$now,
        ];
        if ($id) {
            $wpdb->update($entries,$data,['id'=>$id,'company_id'=>$cid]);
        } else {
            $data['status']='open';$data['created_at']=$now;
            $wpdb->insert($entries,$data);$id=(int)$wpdb->insert_id;
        }
        if (!empty($b['recurring'])) {
            $rules=RCRM_Fin_DB::t('recurring_rules');
            $existing=(int)$wpdb->get_var($wpdb->prepare("SELECT recurring_rule_id FROM {$entries} WHERE id=%d",$id));
            if (!$existing) {
                $due_day=(int)date('d',strtotime($data['due_date']?:$data['competence_date']));
                $rule=[
                    'company_id'=>$cid,'entry_type'=>$type,'description'=>$data['description'],'client_id'=>$data['client_id'],'client_name'=>$data['client_name'],
                    'supplier_name'=>$data['supplier_name'],'service_id'=>$data['service_id'],'category_id'=>$data['category_id'],'account_id'=>$data['account_id'],
                    'amount'=>$amount,'due_day'=>max(1,min(28,$due_day)),'start_date'=>$data['competence_date'],'end_date'=>null,'frequency'=>'monthly',
                    'active'=>1,'created_at'=>$now,'updated_at'=>$now,
                ];
                $wpdb->insert($rules,$rule);$rid=(int)$wpdb->insert_id;
                if($rid)$wpdb->update($entries,['recurring_rule_id'=>$rid],['id'=>$id]);
            }
        }
        RCRM_Fin_DB::audit($creating?'create':'save','entry',$id,$data,$cid);
        return ['id'=>$id];
    }
    [$start,$end]=rcrm_fin_period($request);
    $type=sanitize_key((string)$request->get_param('entry_type'));
    $where='e.company_id=%d AND e.competence_date BETWEEN %s AND %s';$args=[$cid,$start,$end];
    if(in_array($type,['revenue','expense'],true)){$where.=' AND e.entry_type=%s';$args[]=$type;}
    $sql="SELECT e.*,c.name category_name,s.name service_name,a.name account_name,COALESCE(px.paid,0) paid_amount,GREATEST(e.amount-COALESCE(px.paid,0),0) open_amount FROM {$entries} e LEFT JOIN {$cats} c ON c.id=e.category_id LEFT JOIN {$services} s ON s.id=e.service_id LEFT JOIN {$accounts} a ON a.id=e.account_id LEFT JOIN (SELECT entry_id,SUM(amount) paid FROM {$payments} GROUP BY entry_id) px ON px.entry_id=e.id WHERE {$where} ORDER BY e.competence_date DESC,e.id DESC LIMIT 3000";
    return $wpdb->get_results($wpdb->prepare($sql,$args),ARRAY_A) ?: [];
}

function rcrm_fin_entry_item(WP_REST_Request $request){
    global $wpdb;$id=absint($request['id']);$cid=RCRM_Fin_DB::company_id();$entries=RCRM_Fin_DB::t('entries');
    if($request->get_method()==='DELETE'){
        $payments=RCRM_Fin_DB::t('payments');$wpdb->delete($payments,['entry_id'=>$id,'company_id'=>$cid]);
        $wpdb->delete($entries,['id'=>$id,'company_id'=>$cid]);RCRM_Fin_DB::audit('delete','entry',$id,[],$cid);return ['deleted'=>true];
    }
    return new WP_Error('method','Método inválido.',['status'=>405]);
}

function rcrm_fin_payment(WP_REST_Request $request){
    global $wpdb;$b=(array)$request->get_json_params();$cid=RCRM_Fin_DB::company_id();$entry=absint($b['entry_id']??0);$amt=rcrm_fin_money($b['amount']??0);
    if(!$entry||$amt<=0)return new WP_Error('invalid_payment','Informe o lançamento e um valor válido.',['status'=>400]);
    $entries=RCRM_Fin_DB::t('entries');$payments=RCRM_Fin_DB::t('payments');
    $row=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$entries} WHERE id=%d AND company_id=%d",$entry,$cid),ARRAY_A);if(!$row)return new WP_Error('not_found','Lançamento não encontrado.',['status'=>404]);
    $paid=(float)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(SUM(amount),0) FROM {$payments} WHERE entry_id=%d AND company_id=%d",$entry,$cid));$remaining=max(0,(float)$row['amount']-$paid);
    if($amt>$remaining+0.005)return new WP_Error('overpayment','O valor da baixa é maior que o saldo em aberto.',['status'=>400]);
    $wpdb->insert($payments,['company_id'=>$cid,'entry_id'=>$entry,'account_id'=>absint($b['account_id']??0)?:null,'amount'=>$amt,'paid_at'=>rcrm_fin_date($b['paid_at']??'')?:current_time('Y-m-d'),'method'=>sanitize_text_field($b['method']??''),'notes'=>sanitize_textarea_field($b['notes']??''),'created_at'=>current_time('mysql')]);
    $newpaid=$paid+$amt;$status=$newpaid>=((float)$row['amount']-0.005)?'paid':($newpaid>0?'partial':'open');$wpdb->update($entries,['status'=>$status,'updated_at'=>current_time('mysql')],['id'=>$entry]);RCRM_Fin_DB::audit('create','payment',$wpdb->insert_id,['entry_id'=>$entry,'amount'=>$amt],$cid);return ['id'=>(int)$wpdb->insert_id,'status'=>$status];
}

function rcrm_fin_payment_item(WP_REST_Request $request){
    global $wpdb;$id=absint($request['id']);$cid=RCRM_Fin_DB::company_id();$payments=RCRM_Fin_DB::t('payments');$entries=RCRM_Fin_DB::t('entries');
    $p=$wpdb->get_row($wpdb->prepare("SELECT * FROM {$payments} WHERE id=%d AND company_id=%d",$id,$cid),ARRAY_A);if(!$p)return new WP_Error('not_found','Baixa não encontrada.',['status'=>404]);
    $wpdb->delete($payments,['id'=>$id,'company_id'=>$cid]);$paid=(float)$wpdb->get_var($wpdb->prepare("SELECT COALESCE(SUM(amount),0) FROM {$payments} WHERE entry_id=%d AND company_id=%d",$p['entry_id'],$cid));$total=(float)$wpdb->get_var($wpdb->prepare("SELECT amount FROM {$entries} WHERE id=%d",$p['entry_id']));$status=$paid>=($total-0.005)?'paid':($paid>0?'partial':'open');$wpdb->update($entries,['status'=>$status,'updated_at'=>current_time('mysql')],['id'=>$p['entry_id']]);RCRM_Fin_DB::audit('delete','payment',$id,$p,$cid);return ['deleted'=>true,'status'=>$status];
}

function rcrm_fin_master(WP_REST_Request $request,string $entity){
    global $wpdb;$cid=RCRM_Fin_DB::company_id();$now=current_time('mysql');
    $map=[
        'accounts'=>['table'=>'accounts','fields'=>['name'=>'text','type'=>'key','initial_balance'=>'money','active'=>'bool']],
        'categories'=>['table'=>'categories','fields'=>['name'=>'text','entry_type'=>'key','behavior'=>'key','active'=>'bool']],
        'services'=>['table'=>'services','fields'=>['name'=>'text','price'=>'money','direct_cost'=>'money','tax_rate'=>'float','hours'=>'float','active'=>'bool']],
    ];
    if(!isset($map[$entity]))return new WP_Error('entity','Entidade inválida.',['status'=>400]);$cfg=$map[$entity];$table=RCRM_Fin_DB::t($cfg['table']);
    if($request->get_method()==='POST'){
        $b=(array)$request->get_json_params();$id=absint($b['id']??0);$data=['company_id'=>$cid];
        if($entity!=='categories')$data['updated_at']=$now;
        foreach($cfg['fields'] as $k=>$type){if(!array_key_exists($k,$b))continue;$v=$b[$k];if($type==='text')$v=sanitize_text_field($v);elseif($type==='key')$v=sanitize_key($v);elseif($type==='money')$v=rcrm_fin_money($v);elseif($type==='float')$v=(float)str_replace(',','.',(string)$v);elseif($type==='bool')$v=!empty($v)?1:0;$data[$k]=$v;}
        if(!$id)$data['created_at']=$now;
        if($entity==='categories'&&!in_array($data['entry_type']??'', ['revenue','expense'],true))$data['entry_type']='expense';
        if($entity==='categories'&&!in_array($data['behavior']??'', ['fixed','variable'],true))$data['behavior']='fixed';
        if($id)$wpdb->update($table,$data,['id'=>$id,'company_id'=>$cid]);else{$wpdb->insert($table,$data);$id=(int)$wpdb->insert_id;}
        RCRM_Fin_DB::audit('save',rtrim($entity,'s'),$id,$data,$cid);return ['id'=>$id];
    }
    return $wpdb->get_results($wpdb->prepare("SELECT * FROM {$table} WHERE company_id=%d ORDER BY active DESC,name",$cid),ARRAY_A)?:[];
}

function rcrm_fin_master_item(WP_REST_Request $request,string $entity){
    global $wpdb;$cid=RCRM_Fin_DB::company_id();$id=absint($request['id']);$allowed=['account'=>'accounts','category'=>'categories','service'=>'services'];if(!isset($allowed[$entity]))return new WP_Error('entity','Entidade inválida.',['status'=>400]);$table=RCRM_Fin_DB::t($allowed[$entity]);$data=['active'=>0];if($entity!=='category')$data['updated_at']=current_time('mysql');$wpdb->update($table,$data,['id'=>$id,'company_id'=>$cid]);RCRM_Fin_DB::audit('deactivate',$entity,$id,[],$cid);return ['deactivated'=>true];
}

function rcrm_fin_tax(WP_REST_Request $request){
    global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('tax_provisions');
    if($request->get_method()==='POST'){$b=(array)$request->get_json_params();$id=absint($b['id']??0);$data=['company_id'=>$cid,'competence_date'=>rcrm_fin_date($b['competence_date']??'')?:current_time('Y-m-d'),'name'=>sanitize_text_field($b['name']??'Impostos'),'amount'=>rcrm_fin_money($b['amount']??0),'reserved_amount'=>rcrm_fin_money($b['reserved_amount']??0),'due_date'=>rcrm_fin_date($b['due_date']??''),'paid'=>!empty($b['paid'])?1:0];if($id)$wpdb->update($table,$data,['id'=>$id,'company_id'=>$cid]);else{$data['created_at']=current_time('mysql');$wpdb->insert($table,$data);$id=(int)$wpdb->insert_id;}RCRM_Fin_DB::audit('save','tax',$id,$data,$cid);return ['id'=>$id];}
    [$start,$end]=rcrm_fin_period($request);return $wpdb->get_results($wpdb->prepare("SELECT * FROM {$table} WHERE company_id=%d AND competence_date BETWEEN %s AND %s ORDER BY competence_date DESC,id DESC",$cid,$start,$end),ARRAY_A)?:[];
}
function rcrm_fin_tax_item(WP_REST_Request $r){global $wpdb;$id=absint($r['id']);$cid=RCRM_Fin_DB::company_id();$wpdb->delete(RCRM_Fin_DB::t('tax_provisions'),['id'=>$id,'company_id'=>$cid]);RCRM_Fin_DB::audit('delete','tax',$id,[],$cid);return ['deleted'=>true];}

function rcrm_fin_withdrawals(WP_REST_Request $request){
    global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('withdrawals');
    if($request->get_method()==='POST'){$b=(array)$request->get_json_params();$kind=in_array($b['kind']??'', ['prolabore','profit','other'],true)?$b['kind']:'other';$data=['company_id'=>$cid,'kind'=>$kind,'amount'=>rcrm_fin_money($b['amount']??0),'occurred_at'=>rcrm_fin_date($b['occurred_at']??'')?:current_time('Y-m-d'),'description'=>sanitize_text_field($b['description']??''),'account_id'=>absint($b['account_id']??0)?:null,'created_at'=>current_time('mysql')];$wpdb->insert($table,$data);$id=(int)$wpdb->insert_id;RCRM_Fin_DB::audit('create','withdrawal',$id,$data,$cid);return ['id'=>$id];}
    [$start,$end]=rcrm_fin_period($request);return $wpdb->get_results($wpdb->prepare("SELECT w.*,a.name account_name FROM {$table} w LEFT JOIN ".RCRM_Fin_DB::t('accounts')." a ON a.id=w.account_id WHERE w.company_id=%d AND w.occurred_at BETWEEN %s AND %s ORDER BY w.occurred_at DESC,w.id DESC",$cid,$start,$end),ARRAY_A)?:[];
}
function rcrm_fin_withdrawal_item(WP_REST_Request $r){global $wpdb;$id=absint($r['id']);$cid=RCRM_Fin_DB::company_id();$wpdb->delete(RCRM_Fin_DB::t('withdrawals'),['id'=>$id,'company_id'=>$cid]);RCRM_Fin_DB::audit('delete','withdrawal',$id,[],$cid);return ['deleted'=>true];}

function rcrm_fin_reserve(WP_REST_Request $request){global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('reserves');if($request->get_method()==='POST'){$b=(array)$request->get_json_params();$data=['company_id'=>$cid,'amount'=>rcrm_fin_money($b['amount']??0),'target_months'=>max(0,(float)str_replace(',','.',(string)($b['target_months']??3))),'reference_date'=>rcrm_fin_date($b['reference_date']??'')?:current_time('Y-m-d'),'notes'=>sanitize_textarea_field($b['notes']??''),'created_at'=>current_time('mysql')];$wpdb->insert($table,$data);$id=(int)$wpdb->insert_id;RCRM_Fin_DB::audit('create','reserve',$id,$data,$cid);return ['id'=>$id];}return $wpdb->get_results($wpdb->prepare("SELECT * FROM {$table} WHERE company_id=%d ORDER BY reference_date DESC,id DESC LIMIT 24",$cid),ARRAY_A)?:[];}

function rcrm_fin_goals(WP_REST_Request $request){global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('goals');if($request->get_method()==='POST'){$b=(array)$request->get_json_params();$id=absint($b['id']??0);$type=in_array($b['goal_type']??'', ['revenue','profit'],true)?$b['goal_type']:'revenue';$data=['company_id'=>$cid,'goal_type'=>$type,'period_start'=>rcrm_fin_date($b['period_start']??'')?:current_time('Y-m-01'),'period_end'=>rcrm_fin_date($b['period_end']??'')?:current_time('Y-m-t'),'target_value'=>rcrm_fin_money($b['target_value']??0),'updated_at'=>current_time('mysql')];if($id)$wpdb->update($table,$data,['id'=>$id,'company_id'=>$cid]);else{$data['created_at']=current_time('mysql');$wpdb->insert($table,$data);$id=(int)$wpdb->insert_id;}RCRM_Fin_DB::audit('save','goal',$id,$data,$cid);return ['id'=>$id];}return $wpdb->get_results($wpdb->prepare("SELECT * FROM {$table} WHERE company_id=%d ORDER BY period_start DESC,id DESC LIMIT 100",$cid),ARRAY_A)?:[];}
function rcrm_fin_goal_item(WP_REST_Request $r){global $wpdb;$id=absint($r['id']);$cid=RCRM_Fin_DB::company_id();$wpdb->delete(RCRM_Fin_DB::t('goals'),['id'=>$id,'company_id'=>$cid]);RCRM_Fin_DB::audit('delete','goal',$id,[],$cid);return ['deleted'=>true];}

function rcrm_fin_capacity(WP_REST_Request $request){global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('capacity');if($request->get_method()==='POST'){$b=(array)$request->get_json_params();$period=sanitize_text_field($b['period_start']??current_time('Y-m'));if(preg_match('/^\d{4}-\d{2}$/',$period))$period.='-01';$period=rcrm_fin_date($period)?:current_time('Y-m-01');$data=['company_id'=>$cid,'period_start'=>$period,'unit_label'=>sanitize_text_field($b['unit_label']??'atendimentos'),'max_units'=>(float)str_replace(',','.',(string)($b['max_units']??0)),'actual_units'=>(float)str_replace(',','.',(string)($b['actual_units']??0)),'productive_hours'=>(float)str_replace(',','.',(string)($b['productive_hours']??0)),'worked_hours'=>(float)str_replace(',','.',(string)($b['worked_hours']??0)),'created_at'=>current_time('mysql'),'updated_at'=>current_time('mysql')];$wpdb->replace($table,$data);RCRM_Fin_DB::audit('upsert','capacity',$wpdb->insert_id,$data,$cid);return ['saved'=>true];}return $wpdb->get_results($wpdb->prepare("SELECT * FROM {$table} WHERE company_id=%d ORDER BY period_start DESC LIMIT 24",$cid),ARRAY_A)?:[];}

function rcrm_fin_recurring(WP_REST_Request $request){global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('recurring_rules');if($request->get_method()==='POST'){$b=(array)$request->get_json_params();$id=absint($b['id']??0);$data=['active'=>!empty($b['active'])?1:0,'updated_at'=>current_time('mysql')];if(isset($b['amount']))$data['amount']=rcrm_fin_money($b['amount']);if(isset($b['due_day']))$data['due_day']=max(1,min(28,absint($b['due_day'])));if(isset($b['end_date']))$data['end_date']=rcrm_fin_date($b['end_date']);if($id)$wpdb->update($table,$data,['id'=>$id,'company_id'=>$cid]);return ['id'=>$id];}return $wpdb->get_results($wpdb->prepare("SELECT r.*,s.name service_name,c.name category_name FROM {$table} r LEFT JOIN ".RCRM_Fin_DB::t('services')." s ON s.id=r.service_id LEFT JOIN ".RCRM_Fin_DB::t('categories')." c ON c.id=r.category_id WHERE r.company_id=%d ORDER BY r.active DESC,r.description",$cid),ARRAY_A)?:[];}
function rcrm_fin_recurring_item(WP_REST_Request $r){global $wpdb;$id=absint($r['id']);$cid=RCRM_Fin_DB::company_id();$wpdb->update(RCRM_Fin_DB::t('recurring_rules'),['active'=>0,'updated_at'=>current_time('mysql')],['id'=>$id,'company_id'=>$cid]);RCRM_Fin_DB::audit('deactivate','recurring_rule',$id,[],$cid);return ['deactivated'=>true];}

function rcrm_fin_generate_recurring(){global $wpdb;$rules=$wpdb->get_results("SELECT * FROM ".RCRM_Fin_DB::t('recurring_rules')." WHERE active=1",ARRAY_A);$today=current_time('Y-m-d');$count=0;foreach($rules as $r){if($r['frequency']!=='monthly')continue;$month=date('Y-m-01',strtotime($today));if($r['start_date']>$today||($r['end_date']&&$r['end_date']<$month))continue;$exists=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM ".RCRM_Fin_DB::t('entries')." WHERE recurring_rule_id=%d AND competence_date BETWEEN %s AND %s",$r['id'],$month,date('Y-m-t',strtotime($month))));if($exists)continue;$due=date('Y-m-d',strtotime($month.' +'.(max(1,min(28,(int)$r['due_day']))-1).' days'));$wpdb->insert(RCRM_Fin_DB::t('entries'),['company_id'=>$r['company_id'],'entry_type'=>$r['entry_type'],'description'=>$r['description'],'client_id'=>$r['client_id'],'client_name'=>$r['client_name'],'supplier_name'=>$r['supplier_name'],'service_id'=>$r['service_id'],'category_id'=>$r['category_id'],'account_id'=>$r['account_id'],'amount'=>$r['amount'],'competence_date'=>$month,'due_date'=>$due,'status'=>'open','recurring_rule_id'=>$r['id'],'source'=>'recurring','source_id'=>(string)$r['id'],'created_at'=>current_time('mysql'),'updated_at'=>current_time('mysql')]);$count++;}return ['generated'=>$count];}
add_action('rfc_daily_recurring','rcrm_fin_generate_recurring');

function rcrm_fin_audit(WP_REST_Request $request){global $wpdb;$cid=RCRM_Fin_DB::company_id();$table=RCRM_Fin_DB::t('audit');return $wpdb->get_results($wpdb->prepare("SELECT a.*,u.display_name user_name FROM {$table} a LEFT JOIN {$wpdb->users} u ON u.ID=a.user_id WHERE a.company_id=%d ORDER BY a.id DESC LIMIT 200",$cid),ARRAY_A)?:[];}

add_action('rest_api_init',function(){
    $p='rcrm_suite_finance_permission';
    register_rest_route('rcrm/v1','/finance-corp/bootstrap',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_fin_bootstrap']);
    register_rest_route('rcrm/v1','/finance-corp/entries',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_entries']);
    register_rest_route('rcrm/v1','/finance-corp/entry/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_fin_entry_item']);
    register_rest_route('rcrm/v1','/finance-corp/payment',['methods'=>'POST','permission_callback'=>$p,'callback'=>'rcrm_fin_payment']);
    register_rest_route('rcrm/v1','/finance-corp/payment/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_fin_payment_item']);
    register_rest_route('rcrm/v1','/finance-corp/accounts',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>function($r){return rcrm_fin_master($r,'accounts');}]);
    register_rest_route('rcrm/v1','/finance-corp/account/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>function($r){return rcrm_fin_master_item($r,'account');}]);
    register_rest_route('rcrm/v1','/finance-corp/categories',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>function($r){return rcrm_fin_master($r,'categories');}]);
    register_rest_route('rcrm/v1','/finance-corp/category/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>function($r){return rcrm_fin_master_item($r,'category');}]);
    register_rest_route('rcrm/v1','/finance-corp/services',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>function($r){return rcrm_fin_master($r,'services');}]);
    register_rest_route('rcrm/v1','/finance-corp/service/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>function($r){return rcrm_fin_master_item($r,'service');}]);
    register_rest_route('rcrm/v1','/finance-corp/taxes',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_tax']);
    register_rest_route('rcrm/v1','/finance-corp/tax/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_fin_tax_item']);
    register_rest_route('rcrm/v1','/finance-corp/withdrawals',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_withdrawals']);
    register_rest_route('rcrm/v1','/finance-corp/withdrawal/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_fin_withdrawal_item']);
    register_rest_route('rcrm/v1','/finance-corp/reserve',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_reserve']);
    register_rest_route('rcrm/v1','/finance-corp/goals',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_goals']);
    register_rest_route('rcrm/v1','/finance-corp/goal/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_fin_goal_item']);
    register_rest_route('rcrm/v1','/finance-corp/capacity',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_capacity']);
    register_rest_route('rcrm/v1','/finance-corp/recurring',['methods'=>'GET,POST','permission_callback'=>$p,'callback'=>'rcrm_fin_recurring']);
    register_rest_route('rcrm/v1','/finance-corp/recurring/(?P<id>\d+)',['methods'=>'DELETE','permission_callback'=>$p,'callback'=>'rcrm_fin_recurring_item']);
    register_rest_route('rcrm/v1','/finance-corp/generate-recurring',['methods'=>'POST','permission_callback'=>$p,'callback'=>function(){return rcrm_fin_generate_recurring();}]);
    register_rest_route('rcrm/v1','/finance-corp/audit',['methods'=>'GET','permission_callback'=>$p,'callback'=>'rcrm_fin_audit']);
});
