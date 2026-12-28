<?php
/**
 * RECONTAR CRM 1.6.0 — consulta paginada e indexação gradual dos CNAEs secundários.
 * Operações exclusivamente de leitura ou enriquecimento do índice; não removem candidatos.
 */
if (!defined('ABSPATH')) exit;

function rcrm_candidate_priority_sql() {
    // Score de TRIAGEM, não indica direito a benefícios fiscais nem intenção de contratar.
    return "(CASE
        WHEN opened_on BETWEEN DATE_SUB(CURDATE(), INTERVAL 15 DAY) AND CURDATE() THEN 45
        WHEN opened_on BETWEEN DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND CURDATE() THEN 35
        WHEN opened_on BETWEEN DATE_SUB(CURDATE(), INTERVAL 60 DAY) AND CURDATE() THEN 25
        WHEN opened_on BETWEEN DATE_SUB(CURDATE(), INTERVAL 90 DAY) AND CURDATE() THEN 15
        ELSE 5 END
      + CASE
        WHEN segment IN ('Saúde','Advocacia e serviços profissionais','Estética e cuidados pessoais','Tecnologia','Marketing e publicidade') THEN 35
        WHEN segment = 'Prestação de serviços' THEN 15
        ELSE 25 END
      + CASE WHEN company_size IN ('ME','EPP') THEN 20 ELSE 5 END)";
}

function rcrm_candidates_valid_date($value) {
    $value = (string) $value;
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) return '';
    $date = DateTime::createFromFormat('!Y-m-d', $value);
    return $date && $date->format('Y-m-d') === $value ? $value : '';
}

function rcrm_candidates_advanced(WP_REST_Request $request) {
    global $wpdb;
    $table = rcrm_tables()['candidates'];
    $status = sanitize_key((string)$request->get_param('status'));
    if (!in_array($status, ['novo','cadastrado','descartado'], true)) $status = 'novo';
    $page = max(1, min(1000000, (int)$request->get_param('page')));
    $per_page = (int)$request->get_param('per_page');
    if (!in_array($per_page, [25,50,100], true)) $per_page = 25;
    $clauses = ['status = %s'];
    $params = [$status];

    $q = sanitize_text_field((string)$request->get_param('q'));
    $q = trim(substr($q, 0, 120));
    if ($q !== '') {
        $like = '%' . $wpdb->esc_like($q) . '%';
        $digits = rcrm_digits($q);
        if ($digits !== '' && strlen($digits) >= 3) {
            $clauses[] = '(company LIKE %s OR city LIKE %s OR cnpj LIKE %s)';
            array_push($params, $like, $like, '%' . $wpdb->esc_like($digits) . '%');
        } else {
            $clauses[] = '(company LIKE %s OR city LIKE %s)';
            array_push($params, $like, $like);
        }
    }

    $city = sanitize_text_field((string)$request->get_param('city'));
    $city = trim(substr($city, 0, 90));
    if ($city !== '') {
        $clauses[] = 'city LIKE %s';
        $params[] = '%' . $wpdb->esc_like($city) . '%';
    }
    $segment = sanitize_text_field((string)$request->get_param('segment'));
    if ($segment !== '') {
        $clauses[] = 'segment = %s';
        $params[] = substr($segment,0,120);
    }
    $size = strtoupper(sanitize_text_field((string)$request->get_param('size')));
    if (in_array($size, ['ME','EPP'], true)) {
        $clauses[] = 'company_size = %s';
        $params[] = $size;
    }
    $opened_from = rcrm_candidates_valid_date($request->get_param('opened_from'));
    $opened_to = rcrm_candidates_valid_date($request->get_param('opened_to'));
    if ($opened_from !== '') {$clauses[]='opened_on >= %s';$params[]=$opened_from;}
    if ($opened_to !== '') {$clauses[]='opened_on <= %s';$params[]=$opened_to;}

    $cnae = rcrm_digits($request->get_param('cnae'));
    if (strlen($cnae) > 0) {
        if (strlen($cnae) > 7) return new WP_Error('invalid_cnae','Informe CNAE com no máximo 7 dígitos.',['status'=>400]);
        // Prefixos curtos também são aceitos (ex.: 86). A coluna de secundários
        // usa tokens |8650003|. Linhas legadas ainda sem índice são pesquisadas
        // no JSON somente durante a atualização gradual.
        $primary = $wpdb->esc_like($cnae) . '%';
        $secondary = '%|' . $wpdb->esc_like($cnae) . '%';
        $legacy = '%"secondary_cnaes"%' . $wpdb->esc_like($cnae) . '%';
        $clauses[] = '(cnae LIKE %s OR secondary_cnaes LIKE %s OR (secondary_cnaes IS NULL AND payload LIKE %s))';
        array_push($params, $primary, $secondary, $legacy);
    }

    $score = rcrm_candidate_priority_sql();
    $priority = sanitize_key((string)$request->get_param('priority'));
    if ($priority === 'alta') $clauses[] = "$score >= 80";
    if ($priority === 'media') $clauses[] = "$score >= 60 AND $score < 80";
    if ($priority === 'baixa') $clauses[] = "$score < 60";
    $where = implode(' AND ',array_map(function($x){return '(' . $x . ')';}, $clauses));

    $sort = sanitize_key((string)$request->get_param('sort'));
    $sorts = [
        'prioridade' => 'priority_score DESC, opened_on DESC, id DESC',
        'recentes' => 'opened_on DESC, id DESC',
        'antigas' => 'opened_on ASC, id ASC',
        'empresa' => 'company ASC, id ASC',
        'adicionados' => 'found_at DESC, id DESC',
    ];
    if (!isset($sorts[$sort])) $sort = 'prioridade';

    $count_sql = "SELECT COUNT(*) FROM $table WHERE $where";
    $total = (int)$wpdb->get_var($wpdb->prepare($count_sql, $params));
    $pages = max(1,(int)ceil($total/$per_page));
    $page = min($page,$pages);
    $offset = ($page-1)*$per_page;
    $sql = "SELECT id,cnpj,company,city,cnae,opened_on,company_size,tax_regime,segment,provider,data_as_of,status,found_at,$score AS priority_score
        FROM $table WHERE $where ORDER BY {$sorts[$sort]} LIMIT %d OFFSET %d";
    $items = $wpdb->get_results($wpdb->prepare($sql,array_merge($params,[$per_page,$offset])),ARRAY_A);
    $counts = ['novo'=>0,'cadastrado'=>0,'descartado'=>0];
    $rows = $wpdb->get_results("SELECT status,COUNT(*) AS total FROM $table GROUP BY status",ARRAY_A);
    foreach ((array)$rows as $row) if(isset($counts[$row['status']])) $counts[$row['status']] = (int)$row['total'];
    $segments = $wpdb->get_col("SELECT DISTINCT segment FROM $table WHERE segment<>'' ORDER BY segment ASC LIMIT 100");
    $not_indexed = (int)$wpdb->get_var("SELECT COUNT(*) FROM $table WHERE secondary_cnaes IS NULL");
    return [
        'items' => $items ?: [], 'total'=>$total, 'page'=>$page,
        'per_page'=>$per_page,'total_pages'=>$pages,'counts'=>$counts,
        'segments'=>$segments ?: [], 'index_pending'=>$not_indexed,
        'index_total'=>array_sum($counts), 'sort'=>$sort,
    ];
}

function rcrm_candidates_reindex(WP_REST_Request $request) {
    global $wpdb;
    $table = rcrm_tables()['candidates'];
    $batch = 250; // Lotes pequenos, seguros em hospedagem compartilhada.
    $rows = $wpdb->get_results("SELECT id,payload FROM $table WHERE secondary_cnaes IS NULL ORDER BY id ASC LIMIT $batch",ARRAY_A);
    $processed=0;
    foreach ((array)$rows as $row) {
        $payload = json_decode((string)$row['payload'],true);
        $second = is_array($payload) ? ($payload['secondary_cnaes']??'') : '';
        if (is_array($second)) $second = implode(',',$second);
        $parts = preg_split('/[,;\s|]+/',(string)$second);
        $codes = [];
        foreach ((array)$parts as $part) {
            $code = rcrm_digits($part);
            if(preg_match('/^\d{7}$/',$code)) $codes[$code] = $code;
        }
        // Não altera payload, situação comercial nem id/índice único do CNPJ.
        $tokens = $codes ? '|'.implode('|',$codes).'|' : '';
        $ok=$wpdb->update($table,['secondary_cnaes'=>$tokens],['id'=>(int)$row['id']],['%s'],['%d']);
        if ($ok !== false) $processed++;
    }
    $pending = (int)$wpdb->get_var("SELECT COUNT(*) FROM $table WHERE secondary_cnaes IS NULL");
    return ['ok'=>true,'processed'=>$processed,'remaining'=>$pending,'finished'=>$pending===0];
}

add_action('rest_api_init', function () {
    register_rest_route('rcrm/v1','/candidates-reindex',[
        'methods'=>'POST','permission_callback'=>'rcrm_permission','callback'=>'rcrm_candidates_reindex'
    ]);
});
