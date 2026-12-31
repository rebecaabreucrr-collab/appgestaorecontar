<?php
/**
 * Financeiro: anexos privados (fotos de comprovantes, PDFs, extratos).
 *
 * Os arquivos ficam em wp-content/uploads/rcg-anexos/ com nome aleatório e só
 * são entregues pela API, para quem está logado com acesso ao app.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_Fin {

	const MAX_BYTES = 67108864; // 64 MB (a hospedagem pode ter um limite menor)

	private static $types = array(
		'jpg'  => 'image/jpeg',
		'jpeg' => 'image/jpeg',
		'png'  => 'image/png',
		'webp' => 'image/webp',
		'gif'  => 'image/gif',
		'heic' => 'image/heic',
		'pdf'  => 'application/pdf',
		'ofx'  => 'application/x-ofx',
		'csv'  => 'text/csv',
		'txt'  => 'text/plain',
		'xml'  => 'application/xml',
		'xls'  => 'application/vnd.ms-excel',
		'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
		'doc'  => 'application/msword',
		'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		'ppt'  => 'application/vnd.ms-powerpoint',
		'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
		'mp4'  => 'video/mp4',
		'mov'  => 'video/quicktime',
		'mp3'  => 'audio/mpeg',
		'm4a'  => 'audio/mp4',
		'zip'  => 'application/zip',
	);

	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	/** $sub: pasta própria ("cli-5/fin", "cli-5/doc") para os arquivos de cada cliente. */
	public static function dir( $sub = '' ) {
		$up  = wp_upload_dir( null, false );
		$dir = trailingslashit( $up['basedir'] ) . 'rcg-anexos';
		if ( ! is_dir( $dir ) ) {
			wp_mkdir_p( $dir );
		}
		if ( ! file_exists( $dir . '/index.php' ) ) {
			file_put_contents( $dir . '/index.php', "<?php // Silence.\n" ); // phpcs:ignore
		}
		if ( ! file_exists( $dir . '/.htaccess' ) ) {
			file_put_contents( $dir . '/.htaccess', "Require all denied\nDeny from all\n" ); // phpcs:ignore
		}
		if ( $sub ) {
			$dir .= '/' . $sub;
			if ( ! is_dir( $dir ) ) {
				wp_mkdir_p( $dir );
			}
		}
		return $dir;
	}

	public static function routes() {
		$perm = function () { return RCG_REST::can_manage() && RCG_Equipe::pode( 'financeiro' ); }; // só quem tem essa parte liberada
		$nota = array( __CLASS__, 'pode_nota' );
		register_rest_route( RCG_REST::NS, '/arquivo', array( 'methods' => 'POST', 'callback' => array( __CLASS__, 'nota_enviar' ), 'permission_callback' => $nota ) );
		register_rest_route( RCG_REST::NS, '/arquivo/(?P<file>[a-zA-Z0-9._-]+)', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'nota_ver' ), 'permission_callback' => $nota ) );
		register_rest_route(
			RCG_REST::NS,
			'/anexo',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'upload' ),
				'permission_callback' => $perm,
			)
		);
		register_rest_route(
			RCG_REST::NS,
			'/anexo/(?P<file>[a-zA-Z0-9._-]+)',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'serve' ),
					'permission_callback' => $perm,
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'remove' ),
					'permission_callback' => $perm,
				),
			)
		);
	}

	/** Fotos e arquivos postos no texto das notas: pasta própria, para quem usa alguma parte com bloco de notas. */
	public static function pode_nota() {
		return RCG_REST::can_manage() && ( RCG_Equipe::pode( 'marketing' ) || RCG_Equipe::pode( 'crm' ) || RCG_Equipe::pode( 'setores' ) );
	}
	public static function nota_enviar( WP_REST_Request $req ) {
		$r = self::guardar( $req, 'notas' );
		return is_wp_error( $r ) ? $r : rest_ensure_response( $r );
	}
	public static function nota_ver( WP_REST_Request $req ) {
		return self::serve( $req, 'notas' );
	}

	public static function upload( WP_REST_Request $req ) {
		$r = self::guardar( $req );
		return is_wp_error( $r ) ? $r : rest_ensure_response( $r );
	}

	/** Guarda o arquivo enviado e devolve { id, nome, tipo, tam }. */
	public static function guardar( WP_REST_Request $req, $sub = '' ) {
		$files = $req->get_file_params();
		if ( empty( $files['file'] ) || ! empty( $files['file']['error'] ) || empty( $files['file']['tmp_name'] ) ) {
			return new WP_Error( 'rcg_upload', 'Arquivo não recebido. Tente de novo.', array( 'status' => 400 ) );
		}
		$f = $files['file'];
		if ( $f['size'] > self::MAX_BYTES ) {
			return new WP_Error( 'rcg_upload', 'Arquivo grande demais (máximo 64 MB).', array( 'status' => 400 ) );
		}
		$name = sanitize_file_name( wp_basename( $f['name'] ) );
		$ext  = strtolower( pathinfo( $name, PATHINFO_EXTENSION ) );
		if ( ! isset( self::$types[ $ext ] ) ) {
			return new WP_Error( 'rcg_upload', 'Tipo de arquivo não aceito. Use foto, vídeo, áudio, PDF, Word, Excel, PowerPoint, CSV, OFX ou ZIP.', array( 'status' => 400 ) );
		}
		$base = pathinfo( $name, PATHINFO_FILENAME );
		$base = substr( preg_replace( '/[^a-zA-Z0-9_-]/', '-', remove_accents( $base ) ), 0, 60 );
		$id   = strtolower( wp_generate_password( 24, false ) ) . '-' . ( $base ? $base : 'arquivo' ) . '.' . $ext;
		$dest = self::dir( $sub ) . '/' . $id;
		if ( ! @move_uploaded_file( $f['tmp_name'], $dest ) && ! @rename( $f['tmp_name'], $dest ) ) { // phpcs:ignore
			return new WP_Error( 'rcg_upload', 'Não foi possível guardar o arquivo no servidor.', array( 'status' => 500 ) );
		}
		return array(
			'id'   => $id,
			'nome' => mb_substr( sanitize_text_field( $f['name'] ), 0, 120 ),
			'tipo' => self::$types[ $ext ],
			'tam'  => (int) $f['size'],
		);
	}

	public static function path( $file, $sub = '' ) {
		$file = wp_basename( (string) $file );
		if ( ! preg_match( '/^[a-z0-9]{24}-[a-zA-Z0-9_-]*\.[a-z0-9]+$/', $file ) ) {
			return '';
		}
		$p = self::dir( $sub ) . '/' . $file;
		return file_exists( $p ) ? $p : '';
	}

	public static function serve( WP_REST_Request $req, $sub = '' ) {
		$sub = is_string( $sub ) ? $sub : ''; // o WordPress passa outros argumentos ao chamar direto
		$p   = self::path( $req['file'], $sub );
		if ( ! $p ) {
			return new WP_Error( 'rcg_not_found', 'Arquivo não encontrado.', array( 'status' => 404 ) );
		}
		$ext  = strtolower( pathinfo( $p, PATHINFO_EXTENSION ) );
		$type = isset( self::$types[ $ext ] ) ? self::$types[ $ext ] : 'application/octet-stream';
		$name = preg_replace( '/^[a-z0-9]{24}-/', '', wp_basename( $p ) );
		$inline = 0 === strpos( $type, 'image/' ) || 'application/pdf' === $type;
		if ( ! empty( $req['baixar'] ) ) {
			$inline = false;
		}
		nocache_headers();
		header( 'Content-Type: ' . $type );
		header( 'Content-Length: ' . filesize( $p ) );
		header( 'Content-Disposition: ' . ( $inline ? 'inline' : 'attachment' ) . '; filename="' . $name . '"' );
		header( 'X-Content-Type-Options: nosniff' );
		header( 'Cache-Control: private, max-age=86400' );
		readfile( $p ); // phpcs:ignore
		exit;
	}

	public static function remove( WP_REST_Request $req ) {
		$p = self::path( $req['file'] );
		if ( $p ) {
			wp_delete_file( $p );
		}
		return rest_ensure_response( array( 'deleted' => (bool) $p ) );
	}

	/** Apaga os arquivos de um lançamento excluído. */
	public static function delete_files( $item, $sub = '' ) {
		if ( ! $item || empty( $item['anexos'] ) || ! is_array( $item['anexos'] ) ) {
			return;
		}
		foreach ( $item['anexos'] as $a ) {
			$p = self::path( is_array( $a ) && isset( $a['id'] ) ? $a['id'] : '', $sub );
			if ( $p ) {
				wp_delete_file( $p );
			}
		}
	}

	public static function default_settings() {
		return array(
			'capital_social' => 0,
			'saldo_inicial'  => 0,
			'saldo_data'     => '',
			'meta'           => 0,
			'aliquota'       => 6,
			'reserva_meses'  => 6,
			'clientes'       => array(),
			'fornecedores'   => array(),
			'categorias'     => self::default_categorias(),
		);
	}

	/** Mudou o nome de uma categoria ou forma de pagamento: os lançamentos que usam mudam todos de uma vez. */
	public static function renomear( $entity, $p, $cid = 0 ) {
		global $wpdb;
		$campo = isset( $p['campo'] ) && in_array( $p['campo'], array( 'categoria', 'forma' ), true ) ? $p['campo'] : '';
		$de    = isset( $p['de'] ) && is_string( $p['de'] ) ? sanitize_text_field( $p['de'] ) : '';
		$para  = isset( $p['para'] ) && is_string( $p['para'] ) ? mb_substr( sanitize_text_field( $p['para'] ), 0, 60 ) : '';
		$ids   = array_filter( array_map( 'absint', isset( $p['ids'] ) && is_array( $p['ids'] ) ? $p['ids'] : array() ) );
		if ( ! $campo || '' === $de || '' === $para ) {
			return new WP_Error( 'rcg_fin', 'Nome inválido.', array( 'status' => 400 ) );
		}
		$n = 0;
		foreach ( array_chunk( $ids, 500 ) as $parte ) {
			$n += (int) $wpdb->query( $wpdb->prepare( 'UPDATE ' . RCG_DB::table( $entity ) . " SET {$campo} = %s, updated_at = %s WHERE {$campo} = %s AND id IN (" . implode( ',', $parte ) . ')' . ( $cid ? ' AND cliente_id = ' . (int) $cid : '' ), $para, current_time( 'mysql' ), $de ) ); // phpcs:ignore
		}
		return rest_ensure_response( array( 'mudou' => $n ) );
	}

	/** Ligado enquanto se mexe nas configurações da área de um cliente. */
	public static $cliente = false;

	public static function default_categorias() {
		$cats = self::categorias_recontar();
		if ( self::$cliente ) {
			$cats['receita'] = array( 'Vendas', 'Serviços prestados', 'Mensalidades', 'Outras receitas', 'Rendimentos financeiros' );
			$cats['fixa'][5] = 'Contabilidade';
		}
		return $cats;
	}

	private static function categorias_recontar() {
		return array(
			'receita'      => array( 'Honorários mensais', 'Consultoria', 'Serviços avulsos', 'Abertura de empresa', 'Imposto de Renda (IRPF)', 'Outras receitas', 'Rendimentos financeiros' ),
			'fixa'         => array( 'Pró-labore', 'Salários e encargos', 'Aluguel / coworking', 'Internet e telefone', 'Softwares e sistemas', 'Contabilidade e certificado digital', 'Energia e água', 'Plano de saúde', 'Tarifas bancárias', 'Seguros', 'Anuidade do conselho' ),
			'variavel'     => array( 'Impostos (DAS / ISS)', 'Comissões', 'Taxas de cartão e boletos', 'Anúncios e marketing', 'Material de escritório', 'Transporte e deslocamento', 'Alimentação', 'Terceirizados / freelancers', 'Cursos e eventos', 'Outras despesas' ),
			'investimento' => array( 'Equipamentos e computadores', 'Mobiliário', 'Capacitação e mentorias', 'Site e identidade visual', 'Aplicação financeira' ),
			'socio'        => array( 'Aporte de capital', 'Distribuição de lucros', 'Empréstimo do sócio' ),
		);
	}

	public static function sanitize_settings( $in, $cur ) {
		$out = wp_parse_args( is_array( $cur ) ? $cur : array(), self::default_settings() );
		foreach ( array( 'capital_social', 'saldo_inicial', 'meta' ) as $k ) {
			if ( isset( $in[ $k ] ) ) {
				$out[ $k ] = round( (float) $in[ $k ], 2 );
			}
		}
		if ( isset( $in['aliquota'] ) ) {
			$out['aliquota'] = max( 0, min( 100, round( (float) $in['aliquota'], 2 ) ) );
		}
		if ( isset( $in['precif'] ) && is_array( $in['precif'] ) ) { // Precificação: percentuais, gastos do mês (R$) e horas de atendimento por mês
			$pc = isset( $out['precif'] ) && is_array( $out['precif'] ) ? $out['precif'] : array();
			foreach ( array( 'imp' => 100, 'tax' => 100, 'com' => 100, 'fix' => 100, 'luc' => 100, 'fixas' => 99999999, 'pes' => 99999999, 'horas' => 99999 ) as $k => $max ) {
				if ( isset( $in['precif'][ $k ] ) && is_numeric( $in['precif'][ $k ] ) ) {
					$pc[ $k ] = max( 0, min( $max, round( (float) $in['precif'][ $k ], 2 ) ) );
				}
			}
			$out['precif'] = $pc;
		}
		if ( isset( $in['reserva_meses'] ) ) {
			$out['reserva_meses'] = max( 0, min( 36, (int) $in['reserva_meses'] ) );
		}
		if ( isset( $in['saldo_data'] ) ) {
			$d                 = substr( (string) $in['saldo_data'], 0, 10 );
			$out['saldo_data'] = preg_match( '/^\d{4}-\d{2}-\d{2}$/', $d ) ? $d : '';
		}
		foreach ( array( 'clientes', 'fornecedores' ) as $k ) {
			if ( isset( $in[ $k ] ) && is_array( $in[ $k ] ) ) {
				$vals = array();
				foreach ( array_slice( $in[ $k ], 0, 500 ) as $x ) {
					$x = mb_substr( sanitize_text_field( (string) $x ), 0, 80 );
					if ( '' !== $x && ! in_array( $x, $vals, true ) ) {
						$vals[] = $x;
					}
				}
				$out[ $k ] = $vals;
			}
		}
		if ( isset( $in['categorias'] ) && is_array( $in['categorias'] ) ) {
			$cats = array();
			foreach ( array_keys( self::default_categorias() ) as $g ) {
				$vals = array();
				$list = isset( $in['categorias'][ $g ] ) && is_array( $in['categorias'][ $g ] ) ? $in['categorias'][ $g ] : array();
				foreach ( array_slice( $list, 0, 60 ) as $x ) {
					$x = mb_substr( sanitize_text_field( (string) $x ), 0, 60 );
					if ( '' !== $x && ! in_array( $x, $vals, true ) ) {
						$vals[] = $x;
					}
				}
				$cats[ $g ] = $vals ? $vals : self::default_categorias()[ $g ];
			}
			$out['categorias'] = $cats;
		}
		return $out;
	}
}
