<?php
/**
 * Testa permissões da equipe e a gravação de configurações por duas pessoas.
 * Uso (só em site de teste, cria e apaga usuários): WP=/caminho/do/wordpress php tests/seguranca.php
 */
if ( 'cli' !== PHP_SAPI ) {
	exit;
}
$_SERVER['HTTP_HOST']   = 'localhost:8899';
$_SERVER['REQUEST_URI'] = '/';
require rtrim( (string) getenv( 'WP' ), '/' ) . '/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/user.php';

// Rotas do iCal: hoje o plugin não ativa; aqui entram para conferir a permissão caso voltem.
add_action( 'rest_api_init', array( 'RCG_Calendar', 'routes' ) );

$falhas = 0;
function ok( $nome, $cond ) {
	global $falhas;
	echo ( $cond ? 'ok     ' : 'FALHOU ' ) . $nome . "\n";
	$falhas += $cond ? 0 : 1;
}
function pessoa( $login, $acesso ) {
	$u = get_user_by( 'login', $login );
	if ( $u ) {
		wp_delete_user( $u->ID );
	}
	$id = wp_insert_user( array( 'user_login' => $login, 'user_pass' => wp_generate_password(), 'role' => RCG_Equipe::ROLE, 'display_name' => $login ) );
	update_user_meta( $id, RCG_Equipe::META, $acesso );
	return $id;
}
function chama( $quem, $metodo, $rota, $body = null, $query = array() ) {
	wp_set_current_user( $quem );
	$r = new WP_REST_Request( $metodo, '/rcg/v1/' . $rota );
	$r->set_query_params( $query );
	if ( null !== $body ) {
		$r->set_header( 'Content-Type', 'application/json' );
		$r->set_body( wp_json_encode( $body ) );
	}
	$res = rest_do_request( $r );
	return array( $res->get_status(), json_decode( wp_json_encode( $res->get_data() ), true ) );
}

$g      = (int) get_users( array( 'role' => 'administrator', 'fields' => 'ID' ) )[0];
$agenda = pessoa( 't-agenda', array( 'agenda' ) );
$mkt    = pessoa( 't-mkt', array( 'marketing' ) );
$cp     = pessoa( 't-cp', array( 'compromissos', 'agendamentos' ) );
$fiscal = pessoa( 't-fiscal', array( 'setor:fiscal' ) );
$fin    = pessoa( 't-fin', array( 'financeiro' ) );
$antes  = get_option( 'rcg_settings' );
$cfg    = get_option( RCG_Google::OPT_CFG );
update_option( RCG_Google::OPT_CFG, array( 'email' => 'dona@example.com', 'marketing_id' => 'mk', 'ocultas' => array(), 'calendars' => array( array( 'id' => 'mk', 'nome' => 'Marketing', 'cor' => '#F6BF26' ) ) ) );

echo "-- Google Agenda\n";
foreach ( array( 'google', 'google/events', 'agenda' ) as $r ) {
	ok( "GET $r: responsável da Agenda lê", 200 === chama( $agenda, 'GET', $r )[0] );
	ok( "GET $r: sem a Agenda não lê", 403 === chama( $mkt, 'GET', $r )[0] );
	ok( "GET $r: gerente lê", 200 === chama( $g, 'GET', $r )[0] );
}
foreach ( array( 'google', 'google/config', 'google/evento', 'google/client', 'gcal', 'gcal/token', 'calendly/token' ) as $r ) {
	ok( "POST $r: responsável da Agenda não muda", 403 === chama( $agenda, 'POST', $r, array() )[0] );
	ok( "POST $r: outro responsável não muda", 403 === chama( $cp, 'POST', $r, array() )[0] );
}
ok( 'GET gcal (link secreto): só a gerente', 403 === chama( $agenda, 'GET', 'gcal' )[0] && 200 === chama( $g, 'GET', 'gcal' )[0] );
ok( 'script da ponte (com a chave) não vai para a equipe', ! isset( chama( $agenda, 'GET', 'google', null, array( 'script' => 1 ) )[1]['script'] ) );
ok( 'script da ponte vai para a gerente', isset( chama( $g, 'GET', 'google', null, array( 'script' => 1 ) )[1]['script'] ) );
$b = chama( $mkt, 'GET', 'bootstrap' )[1];
ok( 'bootstrap sem Agenda: sem e-mail nem nomes das agendas', empty( $b['google']['email'] ) && empty( $b['google']['calendars'] ) );
ok( 'bootstrap sem Financeiro: sem saldo e capital', ! isset( $b['settings']['fin'] ) );
ok( 'bootstrap da gerente: completo', 'dona@example.com' === chama( $g, 'GET', 'bootstrap' )[1]['google']['email'] && isset( chama( $g, 'GET', 'bootstrap' )[1]['settings']['fin'] ) );

echo "-- Fontes\n";
ok( 'equipe não importa fonte', 403 === chama( $mkt, 'POST', 'fontes', array() )[0] );
ok( 'equipe não apaga fonte', 403 === chama( $mkt, 'DELETE', 'fontes/abc' )[0] );
ok( 'gerente chega na rota de fontes', 400 === chama( $g, 'POST', 'fontes', array() )[0] );

echo "-- Setores\n";
$l  = array( 'setor' => 'fiscal', 'ano' => 2026, 'mes' => 1, 'empresa' => 'Empresa Exemplo' );
$r  = chama( $fiscal, 'POST', 'controles', $l );
$id = isset( $r[1]['id'] ) ? $r[1]['id'] : 0;
ok( 'fiscal cria linha do fiscal', 200 === $r[0] && $id );
ok( 'fiscal edita a própria linha', 200 === chama( $fiscal, 'PUT', "controles/$id", array( 'empresa' => 'Outra' ) )[0] );
ok( 'fiscal não manda a linha para o DP', 403 === chama( $fiscal, 'PUT', "controles/$id", array( 'setor' => 'dp' ) )[0] && 'fiscal' === RCG_DB::get( 'controles', $id )['setor'] );
ok( 'fiscal não cria no DP', 403 === chama( $fiscal, 'POST', 'controles', array( 'setor' => 'dp' ) + $l )[0] );
ok( 'nem passando o id de uma linha dele', 403 === chama( $fiscal, 'POST', 'controles', array( 'setor' => 'dp', 'id' => $id ) + $l )[0] );
ok( 'nem em lote', 403 === chama( $fiscal, 'POST', 'controles/bulk', array( 'items' => array( $l, array( 'setor' => 'dp' ) + $l ) ) )[0] );
ok( 'lote do próprio setor passa', 200 === chama( $fiscal, 'POST', 'controles/bulk', array( 'items' => array() ) )[0] );
$pg = chama( $fiscal, 'POST', 'paginas', array( 'setor' => 'dp', 'titulo' => 'x' ) );
ok( 'fiscal não cria página no DP', 403 === $pg[0] );
// Blocos de notas da Biblioteca: páginas do setor "marketing", só para quem tem Marketing.
$nb = chama( $mkt, 'POST', 'paginas', array( 'setor' => 'marketing', 'pai' => 'biblioteca', 'chave' => 't-nb', 'tipo' => 'nota', 'titulo' => 'Nota' ) );
ok( 'marketing escreve na Biblioteca', 201 === $nb[0] || 200 === $nb[0] );
ok( 'e recebe a nota de volta', in_array( 't-nb', array_column( json_decode( wp_json_encode( chama( $mkt, 'GET', 'bootstrap' )[1] ), true )['paginas'], 'chave' ), true ) );
ok( 'marketing não escreve no setor', 403 === chama( $mkt, 'POST', 'paginas', array( 'setor' => 'fiscal', 'titulo' => 'x' ) )[0] );
ok( 'marketing não leva a nota para outro setor', 403 === chama( $mkt, 'PUT', 'paginas/' . $nb[1]['id'], array( 'setor' => 'fiscal' ) )[0] );
ok( 'marketing não recebe páginas dos setores', ! array_diff( array_unique( array_column( json_decode( wp_json_encode( chama( $mkt, 'GET', 'bootstrap' )[1] ), true )['paginas'], 'setor' ) ), array( 'marketing' ) ) );
ok( 'fiscal não vê nem muda a nota do marketing', 403 === chama( $fiscal, 'PUT', 'paginas/' . $nb[1]['id'], array( 'titulo' => 'x' ) )[0] && ! in_array( 't-nb', array_column( json_decode( wp_json_encode( chama( $fiscal, 'GET', 'bootstrap' )[1] ), true )['paginas'], 'chave' ), true ) );
ok( 'quem tem só o Financeiro não escreve páginas', 403 === chama( $fin, 'POST', 'paginas', array( 'setor' => 'marketing', 'titulo' => 'x' ) )[0] );
RCG_DB::delete( 'paginas', $nb[1]['id'] );
// Setor Escritório: vai junto da liberação das tarefas.
$es = chama( $cp, 'POST', 'paginas', array( 'setor' => 'escritorio', 'pai' => 'sobre-escritorio', 'chave' => 't-es', 'tipo' => 'nota', 'titulo' => 'Nota' ) );
ok( 'quem tem as tarefas escreve no Escritório', in_array( $es[0], array( 200, 201 ), true ) );
ok( 'e não escreve no Fiscal', 403 === chama( $cp, 'POST', 'paginas', array( 'setor' => 'fiscal', 'titulo' => 'x' ) )[0] && 403 === chama( $cp, 'POST', 'controles', $l )[0] );
ok( 'fiscal não vê o Escritório', 403 === chama( $fiscal, 'PUT', 'paginas/' . $es[1]['id'], array( 'titulo' => 'x' ) )[0] && 403 === chama( $fiscal, 'POST', 'compromissos', array( 'servico' => 'x' ) )[0] );
$bc = json_decode( wp_json_encode( chama( $cp, 'GET', 'bootstrap' )[1] ), true );
ok( 'recebe só o Escritório', array( 'escritorio' ) === array_values( array_unique( array_column( $bc['paginas'], 'setor' ) ) ) && ! $bc['controles'] );
RCG_DB::delete( 'paginas', $es[1]['id'] );
ok( 'gerente muda o setor', 200 === chama( $g, 'PUT', "controles/$id", array( 'setor' => 'dp' ) )[0] );
ok( 'depois disso o fiscal não apaga mais', 403 === chama( $fiscal, 'DELETE', "controles/$id" )[0] );
RCG_DB::delete( 'controles', $id );

echo "-- Duas pessoas mudando opções\n";
$op = function ( $t, $c = 'blue' ) { return array( 't' => $t, 'c' => $c ); };
$po = function ( $quem, $lista, $novo, $base, $grupo = 'opcoes' ) {
	return chama( $quem, 'POST', 'settings', array( 'custom_patch' => array( $grupo => array( $lista => $novo ) ), 'custom_base' => array( $grupo => array( $lista => $base ) ) ) );
};
$le = function ( $grupo, $k ) { return array_column( RCG_DB::get_settings()['custom'][ $grupo ][ $k ], 't' ); };
$s  = get_option( 'rcg_settings' );
unset( $s['custom']['opcoes'], $s['custom']['ctl_cols'], $s['custom']['cores'] );
$s['custom']['nomes'] = array( 'inicio' => 'Casa' );
update_option( 'rcg_settings', $s );
$base = array( $op( 'A' ), $op( 'B' ) );
$po( $g, 'cp.status', array_merge( $base, array( $op( 'Da gerente' ) ) ), $base );
$po( $cp, 'cp.status', array_merge( $base, array( $op( 'Da equipe' ) ) ), $base );
ok( 'mesma lista: as duas opções novas ficam', array( 'A', 'B', 'Da equipe', 'Da gerente' ) === $le( 'opcoes', 'cp.status' ) );
$po( $cp, 'cp.tipo', array( $op( 'T' ) ), array() );
ok( 'listas diferentes: uma não apaga a outra', 4 === count( $le( 'opcoes', 'cp.status' ) ) && array( 'T' ) === $le( 'opcoes', 'cp.tipo' ) );
ok( 'o resto da personalização continua', 'Casa' === RCG_DB::get_settings()['custom']['nomes']['inicio'] );
$todas = RCG_DB::get_settings()['custom']['opcoes']['cp.status'];
$po( $g, 'cp.status', array_values( array_filter( $todas, function ( $o ) { return 'B' !== $o['t']; } ) ), $todas );
$verde = $todas; $verde[0]['c'] = 'green';
$po( $cp, 'cp.status', $verde, $todas );
$fim = RCG_DB::get_settings()['custom']['opcoes']['cp.status'];
ok( 'tirada por uma continua fora quando a outra troca uma cor', ! in_array( 'B', array_column( $fim, 't' ), true ) && 'green' === $fim[0]['c'] );
$inv = array_reverse( $fim );
$po( $cp, 'cp.status', $inv, $fim );
ok( 'mudar a ordem funciona', array_column( $inv, 't' ) === $le( 'opcoes', 'cp.status' ) );
$c0 = array( array( 'k' => 'das', 't' => 'DAS', 'o' => array( 'SIM', 'NÃO' ) ) );
$po( $fiscal, 'fiscal', array_merge( $c0, array( array( 'k' => 'n1', 't' => 'Nova' ) ) ), $c0, 'ctl_cols' );
$ren = $c0; $ren[0]['t'] = 'Guia DAS';
$po( $g, 'fiscal', $ren, $c0, 'ctl_cols' );
ok( 'colunas do Controle: uma renomeia, a outra cria', array( 'Guia DAS', 'Nova' ) === $le( 'ctl_cols', 'fiscal' ) );
$po( $fiscal, 'dp', $c0, array(), 'ctl_cols' );
$po( $fiscal, 'cp.status', array(), $fim );
ok( 'responsável não mexe em lista de parte que não vê', ! isset( RCG_DB::get_settings()['custom']['ctl_cols']['dp'] ) && 3 === count( $le( 'opcoes', 'cp.status' ) ) );
chama( $cp, 'POST', 'settings', array( 'custom' => array( 'nomes' => array( 'inicio' => 'Invadido' ) ), 'marca' => 'X' ) );
ok( 'responsável não troca o bloco inteiro nem a marca', 'Casa' === RCG_DB::get_settings()['custom']['nomes']['inicio'] && 'X' !== RCG_DB::get_settings()['marca'] );
chama( $g, 'POST', 'settings', array( 'custom' => array( 'nomes' => array( 'inicio' => 'Início' ), 'opcoes' => array() ) ) );
ok( 'salvar Configurações não apaga as opções criadas', 3 === count( $le( 'opcoes', 'cp.status' ) ) && 'Início' === RCG_DB::get_settings()['custom']['nomes']['inicio'] );
$r = chama( $mkt, 'POST', 'settings', array( 'listas_patch' => array( 'formatos' => array( 'Reels', 'Novo' ) ), 'listas_base' => array( 'formatos' => array( 'Reels' ) ), 'custom_patch' => array( 'cores' => array( 'formatos' => array( 'Reels' => 'blue', 'Novo' => 'green' ) ) ) ) );
ok( 'marketing cria etiqueta com cor', in_array( 'Novo', $r[1]['listas']['formatos'], true ) && 'green' === $r[1]['custom']['cores']['formatos']['Novo'] );
ok( 'resposta para a equipe não traz o financeiro', ! isset( $r[1]['fin'] ) );
chama( $mkt, 'POST', 'settings', array( 'custom_patch' => array( 'ordem_conteudos' => array( 3, 1, 2 ) ) ) );
ok( 'ordem dos conteúdos', array( 3, 1, 2 ) === RCG_DB::get_settings()['custom']['ordem_conteudos'] );

echo "-- Financeiro\n";
$s0 = RCG_DB::get_settings();
unset( $s0['custom']['opcoes']['fi.fornecedor'], $s0['custom']['opcoes']['fi.cat.variavel'] );
$s0['fin'] = RCG_Fin::default_settings();
update_option( 'rcg_settings', $s0 );
$f0 = array( array( 't' => 'Alfa', 'c' => 'orange' ) );
$r  = $po( $fin, 'fi.fornecedor', array_merge( $f0, array( array( 't' => 'Beta', 'c' => 'blue' ) ) ), $f0 );
ok( 'responsável do Financeiro cria fornecedor e ele vai para as Configurações', array( 'Alfa', 'Beta' ) === RCG_DB::get_settings()['fin']['fornecedores'] );
$po( $mkt, 'fi.fornecedor', array(), $f0 );
$po( $mkt, 'aportes', array( array( 'k' => 'x', 't' => 'X' ) ), array(), 'tabelas' );
ok( 'sem o Financeiro não mexe nas listas nem nas tabelas dele', array( 'Alfa', 'Beta' ) === $le( 'opcoes', 'fi.fornecedor' ) && ! isset( RCG_DB::get_settings()['custom']['tabelas']['aportes'] ) );
$r = chama( $mkt, 'POST', 'settings', array( 'custom_patch' => array( 'ordem_conteudos' => array( 1 ) ) ) );
ok( 'sem o Financeiro não recebe nomes de fornecedores', false === strpos( wp_json_encode( $r[1] ), 'Beta' ) );
chama( $g, 'POST', 'settings', array( 'fin' => array( 'fornecedores' => array( 'Beta', 'Gama' ) ) ) );
$ops = RCG_DB::get_settings()['custom']['opcoes']['fi.fornecedor'];
ok( 'mudar em Configurar atualiza o menu e mantém as cores', array( 'Beta', 'Gama' ) === array_column( $ops, 't' ) && 'blue' === $ops[0]['c'] );
$v0 = array_map( function ( $t ) { return array( 't' => $t, 'c' => 'yellow' ); }, RCG_Fin::default_categorias()['variavel'] );
$po( $fin, 'fi.cat.variavel', array_merge( $v0, array( array( 't' => 'Brindes', 'c' => 'pink' ) ) ), $v0 );
$cats = RCG_DB::get_settings()['fin']['categorias'];
ok( 'categoria criada no menu entra no grupo certo e não mexe nos outros', in_array( 'Brindes', $cats['variavel'], true ) && RCG_Fin::default_categorias()['fixa'] === $cats['fixa'] );
$l = chama( $fin, 'POST', 'lancamentos', array( 'tipo' => 'despesa', 'descricao' => 'Teste', 'valor' => 10, 'data' => '2026-03-10', 'status' => 'pago', 'pago_em' => '2026-02-01', 'extras' => array( 'xa' => 'Banco' ) ) );
$p = chama( $fin, 'POST', 'lancamentos', array( 'tipo' => 'despesa', 'descricao' => 'Aberto', 'valor' => 10, 'data' => '2026-03-10', 'status' => 'pendente' ) );
ok( 'lançamento guarda as colunas novas', isset( $l[1]['extras']['xa'] ) && 'Banco' === $l[1]['extras']['xa'] );
update_option( 'rcg_version', '1.25.0' );
RCG_DB::maybe_upgrade();
ok( 'atualização: data do pagamento volta a ser a do lançamento, em aberto continua sem', '2026-03-10' === RCG_DB::get( 'lancamentos', $l[1]['id'] )['pago_em'] && ! RCG_DB::get( 'lancamentos', $p[1]['id'] )['pago_em'] );
RCG_DB::delete( 'lancamentos', $l[1]['id'] );
RCG_DB::delete( 'lancamentos', $p[1]['id'] );

update_option( 'rcg_settings', $antes );
false === $cfg ? delete_option( RCG_Google::OPT_CFG ) : update_option( RCG_Google::OPT_CFG, $cfg );
foreach ( array( $agenda, $mkt, $cp, $fiscal, $fin ) as $u ) {
	wp_delete_user( $u );
}
echo $falhas ? "\n$falhas teste(s) falharam.\n" : "\nTudo certo.\n";
exit( $falhas ? 1 : 0 );
