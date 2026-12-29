<?php
/**
 * Testa a separação entre clientes e o "só visualização" da gerente e da equipe.
 * Uso (só em site de teste, cria e apaga dados): WP=/caminho/do/wordpress php tests/clientes.php
 */
if ( 'cli' !== PHP_SAPI ) {
	exit;
}
$_SERVER['HTTP_HOST']   = 'localhost:8899';
$_SERVER['REQUEST_URI'] = '/';
require rtrim( (string) getenv( 'WP' ), '/' ) . '/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/user.php';
$falhas = 0;
function ok( $nome, $cond, $x = null ) {
	global $falhas;
	echo ( $cond ? 'ok     ' : 'FALHOU ' ) . $nome . ( $cond ? '' : ' ' . wp_json_encode( $x ) ) . "\n";
	$falhas += $cond ? 0 : 1;
}
function chama( $quem, $metodo, $rota, $body = null, $arquivo = null ) {
	wp_set_current_user( $quem );
	$r = new WP_REST_Request( $metodo, 0 === strpos( $rota, '/' ) ? $rota : '/rcg/v1/' . $rota );
	if ( $arquivo ) {
		$tmp = tempnam( sys_get_temp_dir(), 'rcg' );
		file_put_contents( $tmp, 'conteudo de teste' );
		$r->set_file_params( array( 'file' => array( 'name' => $arquivo, 'tmp_name' => $tmp, 'size' => 17, 'error' => 0 ) ) );
		$r->set_body_params( (array) $body );
	} elseif ( null !== $body ) {
		$r->set_header( 'Content-Type', 'application/json' );
		$r->set_body( wp_json_encode( $body ) );
	}
	$res = rest_do_request( $r );
	return array( $res->get_status(), json_decode( wp_json_encode( $res->get_data() ), true ) );
}
function equipe( $login, $acesso, $clientes ) {
	$u = get_user_by( 'login', $login );
	if ( $u ) {
		wp_delete_user( $u->ID );
	}
	$id = wp_insert_user( array( 'user_login' => $login, 'user_pass' => wp_generate_password(), 'role' => RCG_Equipe::ROLE ) );
	update_user_meta( $id, RCG_Equipe::META, $acesso );
	update_user_meta( $id, RCG_Equipe::META_CLI, $clientes );
	return $id;
}
$g = (int) get_users( array( 'role' => 'administrator', 'fields' => 'ID' ) )[0];

echo "-- Cadastro\n";
$ids = array();
foreach ( array( 'a', 'b' ) as $n ) {
	$e = get_user_by( 'email', "t-$n@example.com" );
	if ( $e ) {
		wp_delete_user( $e->ID );
	}
	$r = chama( $g, 'POST', 'clientes', array( 'nome' => "Teste $n", 'pessoa' => $n, 'email' => "t-$n@example.com" ) );
	ok( "cria cliente $n com link", 200 === $r[0] && false !== strpos( $r[1]['convite'], 'convite=' ), $r );
	$ids[ $n ] = $r[1]['cliente']['id'];
	$conv      = $r[1]['convite'];
}
list( $a, $b ) = array( $ids['a'], $ids['b'] );
$ua = RCG_Clientes::get( $a )['user_id'];
$ub = RCG_Clientes::get( $b )['user_id'];
ok( 'e-mail repetido é recusado', 400 === chama( $g, 'POST', 'clientes', array( 'nome' => 'X', 'email' => 't-a@example.com' ) )[0] );
preg_match( '/convite=([^&]+)/', $conv, $m );
ok( 'convite certo vale', (bool) RCG_Clientes::convite_ok( $m[1] ) );
ok( 'convite trocado não vale', ! RCG_Clientes::convite_ok( substr( $m[1], 0, -1 ) . ( 'a' === substr( $m[1], -1 ) ? 'b' : 'a' ) ) && ! RCG_Clientes::convite_ok( preg_replace( '/^\d+/', $a, $m[1] ) ) );
ok( 'convite não aparece na lista', false === strpos( wp_json_encode( chama( $g, 'GET', 'bootstrap' )[1]['clientes'] ), 'convite' ) );

echo "-- Termo\n";
ok( 'sem aceitar o termo não vê nem grava', 403 === chama( $ua, 'GET', "c/$a/bootstrap" )[0] && 403 === chama( $ua, 'POST', "c/$a/lancamentos", array( 'valor' => 1 ) )[0] );
foreach ( array( $a, $b ) as $c ) {
	RCG_DB::update( 'clientes', $c, array( 'aceite' => md5( RCG_Clientes::termo() ) . '|x' ) );
}

echo "-- Cliente no que é dele\n";
$l = chama( $ua, 'POST', "c/$a/lancamentos", array( 'tipo' => 'receita', 'valor' => 100, 'descricao' => 'Venda A', 'data' => '2026-12-01', 'status' => 'pago', 'cliente_id' => $b ) );
ok( 'lança, e o número do cliente é o dele mesmo forçando outro', 200 === $l[0] && $a === $l[1]['cliente_id'], $l );
$lid = $l[1]['id'];
ok( 'altera, sem conseguir passar para outro cliente', $a === chama( $ua, 'PUT', "c/$a/lancamentos/$lid", array( 'valor' => 150, 'cliente_id' => $b ) )[1]['cliente_id'] );
ok( 'vários de uma vez', 2 === count( chama( $ua, 'POST', "c/$a/lancamentos/bulk", array( 'items' => array( array( 'valor' => 1 ), array( 'valor' => 2, 'cliente_id' => $b ) ) ) )[1] ) );
$pr = chama( $ua, 'POST', "c/$a/precos", array( 'nome' => 'Bolo', 'tipo' => 'Produto', 'rende' => 1, 'custos' => array( array( 'n' => 'Farinha', 'q' => 0.125, 'v' => 20.5 ) ), 'preco' => 45, 'cliente_id' => $b ) );
ok( 'cadastra preço no que é dele', 200 === $pr[0] && $a === $pr[1]['cliente_id'] && 0.125 === $pr[1]['custos'][0]['q'], $pr );
$pid = $pr[1]['id'];
$pc  = chama( $ua, 'POST', "c/$a/settings", array( 'fin' => array( 'precif' => array( 'imp' => 6, 'luc' => 150, 'horas' => 120, 'fixas' => 2400.5, 'x' => 9 ) ) ) );
ok( 'percentuais com limite e só os campos previstos', array( 'imp' => 6, 'luc' => 100, 'fixas' => 2400.5, 'horas' => 120 ) == $pc[1]['fin']['precif'], $pc[1]['fin'] ); // phpcs:ignore
ok( 'percentuais não passam para o outro cliente nem para o Gestão', ! isset( chama( $ub, 'GET', "c/$b/bootstrap" )[1]['settings']['fin']['precif']['imp'] ) && 100 != ( RCG_DB::get_settings()['fin']['precif']['luc'] ?? 0 ) ); // phpcs:ignore
$an = chama( $ua, 'POST', "c/$a/anexo", null, 'nota.pdf' );
ok( 'anexa comprovante', 200 === $an[0] && file_exists( RCG_Fin::dir( "cli-$a/fin" ) . '/' . $an[1]['id'] ), $an );
$antes = get_option( 'rcg_settings' );
$s     = chama( $ua, 'POST', "c/$a/settings", array( 'marca' => 'Invasao', 'fin' => array( 'saldo_inicial' => 500 ), 'custom_patch' => array( 'opcoes' => array( 'fi.cat.receita' => array( array( 't' => 'Bolos', 'c' => 'pink' ) ), 'cp.status' => array( array( 't' => 'x', 'c' => 'red' ) ) ) ) ) );
ok( 'configura saldo e categoria', 200 === $s[0] && 500 == $s[1]['fin']['saldo_inicial'] && array( 'Bolos' ) === $s[1]['fin']['categorias']['receita'], $s ); // phpcs:ignore
ok( 'só o que é do financeiro entra', 'Invasao' !== $s[1]['marca'] && ! isset( $s[1]['custom']['opcoes']['cp.status'] ) );
ok( 'configurações do Gestão não mudam', get_option( 'rcg_settings' ) === $antes );
ok( 'configurações do outro cliente não mudam', 0 == chama( $ub, 'GET', "c/$b/bootstrap" )[1]['settings']['fin']['saldo_inicial'] ); // phpcs:ignore

echo "-- Um cliente no do outro\n";
$da = chama( $ua, 'POST', "c/$a/documentos", array( 'nome' => 'Contrato', 'origem' => 'recontar', 'cliente_id' => $b ), 'contrato.pdf' );
ok( 'envia documento como cliente', 200 === $da[0] && 'cliente' === $da[1]['origem'] && $a === $da[1]['cliente_id'], $da );
$dg = chama( $g, 'POST', "c/$a/documentos", array( 'nome' => 'Guia DAS', 'categoria' => 'Guias e impostos', 'competencia' => '2026-12' ), 'das.pdf' );
ok( 'gerente coloca documento', 200 === $dg[0] && 'recontar' === $dg[1]['origem'], $dg );
$did = $da[1]['id'];
$gid = $dg[1]['id'];
$arq = $an[1]['id'];
$y = RCG_DB::insert( 'cli_lancamentos', array( 'cliente_id' => $b, 'tipo' => 'despesa', 'valor' => 1, 'categoria' => 'Antiga' ) );
$z = RCG_DB::insert( 'cli_lancamentos', array( 'cliente_id' => $a, 'tipo' => 'despesa', 'valor' => 1, 'categoria' => 'Antiga' ) );
$n = chama( $ua, 'POST', "c/$a/lancamentos/nome", array( 'campo' => 'categoria', 'de' => 'Antiga', 'para' => 'Nova', 'ids' => array( $y['id'], $z['id'] ) ) );
ok( 'mudar o nome da categoria só alcança os próprios lançamentos', 1 === $n[1]['mudou'] && 'Antiga' === RCG_DB::get( 'cli_lancamentos', $y['id'] )['categoria'] && 'Nova' === RCG_DB::get( 'cli_lancamentos', $z['id'] )['categoria'], $n );
ok( 'mudar nome não aceita outro campo', 400 === chama( $ua, 'POST', "c/$a/lancamentos/nome", array( 'campo' => 'valor', 'de' => '1', 'para' => '2', 'ids' => array( $z['id'] ) ) )[0] );
RCG_DB::delete( 'cli_lancamentos', $y['id'] );
RCG_DB::delete( 'cli_lancamentos', $z['id'] );
$rotas = array( array( 'GET', 'bootstrap' ), array( 'POST', 'settings' ), array( 'POST', 'lancamentos' ), array( 'POST', 'lancamentos/bulk' ), array( 'POST', 'lancamentos/nome' ), array( 'PUT', "lancamentos/$lid" ), array( 'DELETE', "lancamentos/$lid" ), array( 'POST', 'precos' ), array( 'PUT', "precos/$pid" ), array( 'DELETE', "precos/$pid" ), array( 'POST', 'anexo' ), array( 'GET', "anexo/$arq" ), array( 'DELETE', "anexo/$arq" ), array( 'POST', 'documentos' ), array( 'PUT', "documentos/$did" ), array( 'DELETE', "documentos/$did" ), array( 'GET', "documentos/$did/arquivo" ) );
foreach ( $rotas as $r ) {
	ok( "B não faz $r[0] $r[1] em A", 403 === chama( $ub, $r[0], "c/$a/$r[1]", array() )[0] );
	ok( "sem login não faz $r[0] $r[1]", 401 === chama( 0, $r[0], "c/$a/$r[1]", array() )[0] );
}
ok( 'B não alcança A trocando só o número do item', 404 === chama( $ub, 'PUT', "c/$b/lancamentos/$lid", array( 'valor' => 9 ) )[0] && 404 === chama( $ub, 'DELETE', "c/$b/lancamentos/$lid" )[0] && 404 === chama( $ub, 'PUT', "c/$b/precos/$pid", array( 'preco' => 9 ) )[0] && 404 === chama( $ub, 'DELETE', "c/$b/precos/$pid" )[0] && 404 === chama( $ub, 'GET', "c/$b/anexo/$arq" )[0] && 404 === chama( $ub, 'GET', "c/$b/documentos/$did/arquivo" )[0] && 404 === chama( $ub, 'DELETE', "c/$b/documentos/$did" )[0] );

echo "-- Gerente: vê e exporta, nunca edita o financeiro\n";
$bs = chama( $g, 'GET', "c/$a/bootstrap" );
ok( 'vê lançamentos, preços e documentos', 1 === count( $bs[1]['precos'] ) && 3 === count( $bs[1]['lancamentos'] ) && 2 === count( $bs[1]['documentos'] ) );
foreach ( $rotas as $r ) {
	if ( 'GET' !== $r[0] && 0 !== strpos( $r[1], 'documentos' ) ) {
		ok( "gerente não faz $r[0] $r[1]", 403 === chama( $g, $r[0], "c/$a/$r[1]", array( 'valor' => 9 ) )[0] );
	}
}
ok( 'o valor continua o do cliente', 150 == RCG_DB::get( 'cli_lancamentos', $lid )['valor'] ); // phpcs:ignore
ok( 'tabelas dos clientes não existem nas rotas gerais', 404 === chama( $g, 'GET', 'cli_lancamentos' )[0] && 404 === chama( $g, 'PUT', "cli_lancamentos/$lid", array( 'valor' => 9 ) )[0] );
ok( 'excluir cliente com dados é recusado', 400 === chama( $g, 'DELETE', "clientes/$a" )[0] );

echo "-- Documentos: cada lado só altera o seu\n";
ok( 'gerente não muda nem apaga o do cliente', 403 === chama( $g, 'PUT', "c/$a/documentos/$did", array( 'nome' => 'x' ) )[0] && 403 === chama( $g, 'DELETE', "c/$a/documentos/$did" )[0] );
ok( 'cliente não muda nem apaga o da contabilidade', 403 === chama( $ua, 'PUT', "c/$a/documentos/$gid", array( 'nome' => 'x' ) )[0] && 403 === chama( $ua, 'DELETE', "c/$a/documentos/$gid" )[0] );
ok( 'cada um muda o seu', 'G2' === chama( $g, 'PUT', "c/$a/documentos/$gid", array( 'nome' => 'G2' ) )[1]['nome'] && 'C2' === chama( $ua, 'PUT', "c/$a/documentos/$did", array( 'nome' => 'C2', 'origem' => 'recontar', 'arquivo' => array( 'id' => 'x' ) ) )[1]['nome'] );
ok( 'origem e arquivo não mudam por fora', 'cliente' === RCG_DB::get( 'cli_documentos', $did )['origem'] && $da[1]['arquivo'] === RCG_DB::get( 'cli_documentos', $did )['arquivo'] );
ok( 'arquivo perigoso é recusado', 400 === chama( $ua, 'POST', "c/$a/documentos", array(), 'x.php' )[0] && 400 === chama( $ua, 'POST', "c/$a/documentos", array(), 'x.html' )[0] );

echo "-- Equipe\n";
$efin  = equipe( 't-cfin', array( 'cli:financeiro' ), array( $a ) );
$edoc  = equipe( 't-cdoc', array( 'cli:documentos' ), 'todos' );
$enada = equipe( 't-cnada', array( 'financeiro' ), 'todos' );
$x     = chama( $efin, 'GET', "c/$a/bootstrap" );
ok( 'com o financeiro: vê lançamentos, não vê documentos', 3 === count( $x[1]['lancamentos'] ) && array() === $x[1]['documentos'] );
ok( 'com o financeiro: não edita', 403 === chama( $efin, 'PUT', "c/$a/lancamentos/$lid", array( 'valor' => 9 ) )[0] && 403 === chama( $efin, 'POST', "c/$a/settings", array() )[0] );
ok( 'só o cliente escolhido', 403 === chama( $efin, 'GET', "c/$b/bootstrap" )[0] && 1 === count( chama( $efin, 'GET', 'bootstrap' )[1]['clientes'] ) );
$x = chama( $edoc, 'GET', "c/$a/bootstrap" );
ok( 'com documentos: não vê lançamentos, preços, saldo nem nomes', array() === $x[1]['precos'] && array() === $x[1]['lancamentos'] && 2 === count( $x[1]['documentos'] ) && ! isset( $x[1]['settings']['fin'] ) && false === strpos( wp_json_encode( $x ), 'Bolos' ) );
ok( 'com documentos: não abre comprovante', 403 === chama( $edoc, 'GET', "c/$a/anexo/$arq" )[0] );
ok( 'sem a parte Clientes: nada', 403 === chama( $enada, 'GET', "c/$a/bootstrap" )[0] && array() === chama( $enada, 'GET', 'bootstrap' )[1]['clientes'] );
foreach ( array( 'POST clientes', "PUT clientes/$a", "DELETE clientes/$a", "POST clientes/$a/convite", 'GET clientes-config', 'POST clientes-config' ) as $r ) {
	list( $me, $ro ) = explode( ' ', $r );
	ok( "equipe e cliente não fazem $r", 403 === chama( $efin, $me, $ro, array() )[0] && 403 === chama( $ua, $me, $ro, array() )[0] );
}

echo "-- Precificação do Gestão\n";
$ant = RCG_DB::get_settings();
$gp  = chama( $enada, 'POST', 'precos', array( 'nome' => 'Teste preço' ) );
ok( 'equipe com o Financeiro cadastra', 200 === $gp[0], $gp );
chama( $enada, 'POST', 'settings', array( 'marca' => 'X', 'fin' => array( 'saldo_inicial' => 987654, 'precif' => array( 'luc' => 21 ) ) ) );
$dep = RCG_DB::get_settings();
ok( 'e muda só os percentuais, não o saldo', 21.0 === (float) $dep['fin']['precif']['luc'] && $dep['fin']['saldo_inicial'] === $ant['fin']['saldo_inicial'] && $dep['marca'] === $ant['marca'] );
chama( $edoc, 'POST', 'settings', array( 'fin' => array( 'precif' => array( 'luc' => 77 ) ) ) );
ok( 'sem o Financeiro: não vê, não cadastra, não muda', array() === chama( $edoc, 'GET', 'bootstrap' )[1]['precos'] && 403 === chama( $edoc, 'POST', 'precos', array( 'nome' => 'x' ) )[0] && 21.0 === (float) RCG_DB::get_settings()['fin']['precif']['luc'] );
RCG_DB::delete( 'precos', $gp[1]['id'] );
update_option( 'rcg_settings', $ant );

echo "-- Cliente fora da área dele\n";
wp_set_current_user( $ua );
$abertas = array();
foreach ( rest_get_server()->get_routes() as $rota => $hs ) {
	if ( ! preg_match( '#^/(rcg|rcrm)#', $rota ) || preg_match( '#^/(rcg/v1|rcrm/v1|rcrm)$#', $rota ) || false !== strpos( $rota, '/c/(' ) ) {
		continue;
	}
	$c = preg_replace( array( '#\(\?P<entity>[^)]*\)#', '#\(\?P<id>\\\\d\+\)#', '#\(\?P<\w+>[^)]*\)#' ), array( 'lancamentos', '1', 'abc' ), $rota );
	foreach ( $hs as $h ) {
		foreach ( array_keys( $h['methods'] ) as $me ) {
			$q = new WP_REST_Request( $me, $c );
			$p = $h['permission_callback'];
			$q->set_url_params( array( 'entity' => 'lancamentos', 'id' => 1 ) );
			if ( is_callable( $p ) && true === call_user_func( $p, $q ) ) {
				$abertas[] = "$me $rota";
			}
		}
	}
}
echo '       abertas a um cliente: ' . wp_json_encode( $abertas, JSON_UNESCAPED_SLASHES ) . "\n";
wp_set_current_user( 0 );
ok( 'nenhuma rota do Gestão abre para cliente (fora as públicas do site)', ! array_filter( $abertas, function ( $r ) { return false !== strpos( $r, '/rcg/' ); } ), $abertas );

echo "-- Bloqueio e troca de e-mail\n";
update_user_meta( $ua, RCG_Clientes::META_GSUB, '123' );
chama( $g, 'PUT', "clientes/$a", array( 'email' => 't-a2@example.com' ) );
ok( 'trocar o e-mail desliga a conta Google antiga', 't-a2@example.com' === get_userdata( $ua )->user_email && '' === get_user_meta( $ua, RCG_Clientes::META_GSUB, true ) );
chama( $g, 'PUT', "clientes/$a", array( 'ativo' => false ) );
ok( 'bloqueado não vê nada', 403 === chama( $ua, 'GET', "c/$a/bootstrap" )[0] );
ok( 'bloqueado não ganha link', 400 === chama( $g, 'POST', "clientes/$a/convite" )[0] );
ok( 'gerente continua vendo', 200 === chama( $g, 'GET', "c/$a/bootstrap" )[0] );

global $wpdb;
foreach ( $ids as $c ) {
	foreach ( array( 'cli_lancamentos', 'cli_documentos', 'cli_precos' ) as $t ) {
		$wpdb->delete( RCG_DB::table( $t ), array( 'cliente_id' => $c ) );
	}
	foreach ( array( 'fin', 'doc' ) as $p ) {
		array_map( 'unlink', glob( RCG_Fin::dir( "cli-$c/$p" ) . '/*' ) );
	}
}
ok( 'cadastro vazio pode ser excluído', 200 === chama( $g, 'DELETE', "clientes/$a" )[0] && 200 === chama( $g, 'DELETE', "clientes/$b" )[0] && ! get_userdata( $ua ) );
foreach ( array( $efin, $edoc, $enada ) as $u ) {
	wp_delete_user( $u );
}
echo $falhas ? "\n$falhas falha(s).\n" : "\nTudo certo.\n";
exit( $falhas ? 1 : 0 );
