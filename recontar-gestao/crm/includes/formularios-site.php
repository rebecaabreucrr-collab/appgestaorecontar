<?php
/**
 * Formulários do site -> CRM > Base cadastral > Leads (origem "Site").
 * Funciona com Elementor, Contact Form 7, WPForms, Gravity Forms, Fluent Forms e Ninja Forms:
 * qualquer formulário enviado no site que tenha e-mail ou telefone vira um lead.
 */
if (!defined('ABSPATH')) exit;

/** Recebe pares rótulo => valor de qualquer formulário e cria (ou atualiza) o lead. */
function rcrm_site_lead(array $pares, $formulario = '') {
    global $wpdb;
    $t = rcrm_tables();
    $d = ['nome' => '', 'email' => '', 'phone' => '', 'empresa' => '', 'cnpj' => '', 'msg' => []];
    foreach ($pares as $rotulo => $valor) {
        if (is_array($valor)) $valor = implode(' ', array_filter(array_map('strval', $valor)));
        $valor = trim(wp_strip_all_tags((string)$valor));
        if ($valor === '') continue;
        $k = strtolower(remove_accents((string)$rotulo));
        if (!$d['email'] && (strpos($k, 'mail') !== false || is_email($valor))) { $d['email'] = sanitize_email($valor); continue; }
        if (!$d['cnpj'] && strpos($k, 'cnpj') !== false) { $d['cnpj'] = rcrm_digits($valor); continue; }
        if (!$d['phone'] && preg_match('/fone|whats|cel|phone|tel/', $k)) { $d['phone'] = rcrm_digits($valor); continue; }
        if (!$d['empresa'] && preg_match('/empresa|razao|company|negocio/', $k)) { $d['empresa'] = $valor; continue; }
        if (!$d['nome'] && preg_match('/nome|name|responsavel/', $k)) { $d['nome'] = $valor; continue; }
        if (preg_match('/^\+?[\d\s().-]{10,16}$/', $valor) && !$d['phone']) { $d['phone'] = rcrm_digits($valor); continue; }
        if (strpos((string)$rotulo, '_') === 0) continue; // campo interno do formulário
        $d['msg'][] = ucfirst(trim(str_replace(['-', '_'], ' ', preg_replace('/^your[-_]/i', '', (string)$rotulo)))) . ': ' . $valor;
    }
    if (!$d['email'] && strlen($d['phone']) < 10) return null; // sem como falar com a pessoa
    $nota = 'Formulário do site' . ($formulario ? ' "' . $formulario . '"' : '') . ' em ' . current_time('d/m/Y H:i') .
        ($d['msg'] ? "\n" . implode("\n", $d['msg']) : '') .
        (!empty($_SERVER['HTTP_REFERER']) ? "\nPágina: " . esc_url_raw(wp_unslash($_SERVER['HTTP_REFERER'])) : '');
    // Mesma pessoa de novo: não duplica, só registra o novo contato.
    $ja = 0;
    if ($d['email']) $ja = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE email=%s LIMIT 1", $d['email']));
    if (!$ja && strlen($d['phone']) >= 10) $ja = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE phone=%s LIMIT 1", $d['phone']));
    if (!$ja && strlen($d['cnpj']) === 14) $ja = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE cnpj=%s LIMIT 1", $d['cnpj']));
    if ($ja) {
        rcrm_log($ja, 'site', $nota);
        $wpdb->update($t['leads'], ['last_contact' => current_time('mysql'), 'updated_at' => current_time('mysql')], ['id' => $ja]);
        return $ja;
    }
    $r = rcrm_upsert([
        'company' => $d['empresa'] ?: ($d['nome'] ?: ($d['email'] ?: $d['phone'])),
        'contact_name' => $d['nome'], 'email' => $d['email'], 'phone' => $d['phone'],
        'cnpj' => strlen($d['cnpj']) === 14 ? $d['cnpj'] : '', 'source' => 'site', 'stage' => 'novo', 'notes' => $nota,
    ]);
    if (is_wp_error($r)) return null;
    $id = is_array($r) ? (int)($r['id'] ?? 0) : (int)$r;
    if ($id) rcrm_log($id, 'site', $nota);
    return $id;
}

/** Junta campos aninhados (ex.: nome[primeiro], nome[ultimo]) em pares simples. */
function rcrm_site_flat($dados, $prefixo = '') {
    $out = [];
    foreach ((array)$dados as $k => $v) {
        if (strpos((string)$k, '_') === 0) continue; // campos internos do plugin (_wpnonce, _wpcf7...)
        $chave = $prefixo === '' ? (string)$k : $prefixo . ' ' . $k;
        if (is_array($v) && array_keys($v) !== range(0, count($v) - 1)) $out += rcrm_site_flat($v, $chave);
        else $out[$chave] = $v;
    }
    return $out;
}

// Elementor (Pro)
add_action('elementor_pro/forms/new_record', function ($record) {
    $pares = [];
    foreach ((array)$record->get('fields') as $id => $f) $pares[($f['title'] ?? '') ?: ($f['id'] ?? $id)] = $f['value'] ?? '';
    rcrm_site_lead($pares, (string)$record->get_form_settings('form_name'));
}, 10, 1);
// Contact Form 7
add_action('wpcf7_mail_sent', function ($form) {
    if (!class_exists('WPCF7_Submission') || !($s = WPCF7_Submission::get_instance())) return;
    rcrm_site_lead(rcrm_site_flat($s->get_posted_data()), method_exists($form, 'title') ? $form->title() : '');
});
// WPForms
add_action('wpforms_process_complete', function ($fields, $entry, $form_data) {
    $pares = [];
    foreach ((array)$fields as $f) $pares[($f['name'] ?? '') ?: ($f['id'] ?? '')] = $f['value'] ?? '';
    rcrm_site_lead($pares, $form_data['settings']['form_title'] ?? '');
}, 10, 3);
// Gravity Forms
add_action('gform_after_submission', function ($entry, $form) {
    $pares = [];
    foreach ((array)($form['fields'] ?? []) as $f) {
        $id = (string)(is_object($f) ? $f->id : ($f['id'] ?? ''));
        $rot = is_object($f) ? $f->label : ($f['label'] ?? $id);
        $v = [];
        foreach ((array)$entry as $ek => $ev) if ((string)$ek === $id || strpos((string)$ek, $id . '.') === 0) $v[] = $ev;
        $pares[$rot] = implode(' ', array_filter($v));
    }
    rcrm_site_lead($pares, $form['title'] ?? '');
}, 10, 2);
// Fluent Forms
add_action('fluentform/submission_inserted', function ($entry_id, $form_data, $form) {
    rcrm_site_lead(rcrm_site_flat($form_data), is_object($form) ? (string)($form->title ?? '') : '');
}, 10, 3);
// Ninja Forms
add_action('ninja_forms_after_submission', function ($data) {
    $pares = [];
    foreach ((array)($data['fields'] ?? []) as $f) $pares[($f['label'] ?? '') ?: ($f['key'] ?? '')] = $f['value'] ?? '';
    rcrm_site_lead($pares, $data['settings']['title'] ?? '');
});

/**
 * Site Recontar (plugin recontar-principal): o formulário "uma pergunta por vez" e o chat "Agendar reunião"
 * mandam cada etapa para admin-ajax (ação recontar_lead), com um token por pessoa.
 * Aqui o mesmo envio vira (ou atualiza) o lead. Roda antes do plugin do site e não interrompe nada.
 */
add_action('wp_ajax_nopriv_recontar_lead', 'rcrm_site_ajax', 1);
add_action('wp_ajax_recontar_lead', 'rcrm_site_ajax', 1);
function rcrm_site_ajax() {
    $p = json_decode(wp_unslash((string)($_POST['lead'] ?? '')), true); // phpcs:ignore WordPress.Security.NonceVerification
    if (!is_array($p)) return;
    try { rcrm_site_evento($p); } catch (Throwable $e) { /* nunca atrapalha o site */ }
}
function rcrm_site_evento(array $p) {
    global $wpdb;
    $t = rcrm_tables();
    $tok = substr(preg_replace('/[^a-f0-9]/', '', strtolower((string)($p['token'] ?? ''))), 0, 64);
    if (strlen($tok) < 16) return null;
    $txt = function ($k, $max = 300) use ($p) { return isset($p[$k]) && !is_array($p[$k]) ? mb_substr(sanitize_text_field((string)$p[$k]), 0, $max) : ''; };
    $nome = $txt('nome', 120); $email = sanitize_email($txt('email', 190)); $fone = rcrm_digits($txt('whatsapp', 30));
    $utm = is_array($p['utm'] ?? null) ? array_map('sanitize_text_field', $p['utm']) : [];
    $de = strtolower(($utm['utm_source'] ?? '') . ' ' . $txt('ref'));
    $origem = strpos($de, 'instagram') !== false ? 'instagram' : (strpos($de, 'google') !== false ? 'google' : 'site');
    $tipo = $txt('tipo', 30) === 'agenda' ? 'chat "Agendar reunião"' : 'formulário';
    $etapa = $txt('etapa', 40);
    $linhas = [];
    $rotulos = ['situacao' => 'Situação', 'atividade' => 'Atividade', 'faturamento' => 'Faturamento', 'servico' => 'Serviço', 'ajuda' => 'Como podemos ajudar', 'motivo' => 'Motivo', 'extra' => 'Detalhe'];
    $sistema = ['token', 'origem', 'tipo', 'etapa', 'pagina', 'ref', 'utm', 'nome', 'email', 'whatsapp'];
    // Tudo o que a pessoa respondeu vai para o app, inclusive perguntas novas que o site ganhar.
    foreach ($p as $k => $v) {
        if (in_array($k, $sistema, true) || !is_scalar($v) || ($v = $txt($k, 1000)) === '') continue;
        $linhas[] = ($rotulos[$k] ?? ucfirst(str_replace(['_', '-'], ' ', sanitize_key($k)))) . ': ' . $v;
    }
    $resumo = 'Formulário do site (' . $tipo . ($etapa === 'completo' ? ', preenchido até o fim' : ($etapa ? ', parou em: ' . $etapa : '')) . ')' .
        ($linhas ? "\n" . implode("\n", $linhas) : '') . ($txt('pagina') ? "\nPágina: " . $txt('pagina') : '') .
        ($utm ? "\nCampanha: " . implode(' · ', $utm) : '');
    $mapa = get_option('rcrm_site_tokens', []);
    if (!is_array($mapa)) $mapa = [];
    $id = (int)($mapa[$tok] ?? 0);
    if ($id && !$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE id=%d", $id))) $id = 0;
    if (!$id) {
        if (!$nome && !$email && strlen($fone) < 10) return null; // ainda não deu nenhum dado
        if ($email) $id = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE email=%s LIMIT 1", $email));
        if (!$id && strlen($fone) >= 10) $id = (int)$wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['leads']} WHERE phone=%s LIMIT 1", $fone));
    }
    if (!$id) {
        $r = rcrm_upsert(['company' => $nome ?: ($email ?: $fone), 'contact_name' => $nome, 'email' => $email, 'phone' => $fone,
            'segment' => $txt('atividade', 120), 'source' => $origem, 'stage' => 'novo', 'notes' => $resumo]);
        if (is_wp_error($r)) return null;
        $id = is_array($r) ? (int)($r['id'] ?? 0) : (int)$r;
    } else {
        $lead = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['leads']} WHERE id=%d", $id), ARRAY_A);
        $up = ['updated_at' => current_time('mysql'), 'last_contact' => current_time('mysql')];
        foreach (['contact_name' => $nome, 'email' => $email, 'phone' => $fone, 'segment' => $txt('atividade', 120)] as $k => $v) if ($v && empty($lead[$k])) $up[$k] = $v;
        // O resumo do site acompanha as etapas, a não ser que a equipe já tenha escrito nas observações.
        // Envio sem respostas (ex.: clicou em "Escolher dia e horário") não apaga o que já veio; a linha da reunião fica.
        if ($linhas && strpos((string)$lead['notes'], 'Formulário do site') === 0) {
            $pos = strpos((string)$lead['notes'], "\n\nReunião marcada");
            $up['notes'] = $resumo . ($pos !== false ? substr((string)$lead['notes'], $pos) : '');
        }
        $wpdb->update($t['leads'], $up, ['id' => $id]);
    }
    if (!$id) return null;
    rcrm_log($id, 'site', $resumo);
    $mapa[$tok] = $id;
    if (count($mapa) > 3000) $mapa = array_slice($mapa, -3000, null, true);
    update_option('rcrm_site_tokens', $mapa, false);
    return $id;
}
