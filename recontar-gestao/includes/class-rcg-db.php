<?php
/**
 * Banco de dados: tabelas, definição das entidades e dados iniciais.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RCG_DB {

	const DB_VERSION = '1.40.0';

	/**
	 * Definição das entidades: tabela => campos (nome => tipo).
	 * Tipos: text, longtext, url, date, int, float, json, bool.
	 */
	public static function entities() {
		return array(
			'conteudos'   => array(
				'titulo'          => 'text',
				'etapa'           => 'text',
				'data_planejada'  => 'date',
				'horario'         => 'text',
				'plataformas'     => 'json',
				'formatos'        => 'json',
				'linha_editorial' => 'text',
				'objetivos'       => 'json',
				'referencia_url'  => 'url',
				'gancho'          => 'longtext',
				'roteiro'         => 'md',
				'cta'             => 'longtext',
				'legenda'         => 'md',
				'hashtags'        => 'md',
				'observacoes'     => 'md',
				'link_publicado'  => 'url',
				'metricas'        => 'json',
				'checklist'       => 'json',
				'ordem'           => 'int',
				'gcal_id'         => 'text',
				'ig_tipo'         => 'text',
				'perfis'          => 'json',
				'postado_em'      => 'date',
				'lembrete_gcal'   => 'text',
				'extras'          => 'json', // colunas que a equipe criou na tabela
			),
			'referencias' => array(
				'titulo'          => 'text',
				'criador'         => 'text',
				'link'            => 'url',
				'plataformas'     => 'json',
				'formato'         => 'text',
				'tema'            => 'text',
				'tipo_gancho'     => 'text',
				'gancho'          => 'longtext',
				'estrutura'       => 'longtext',
				'por_que'         => 'md', // bloco de notas
				'ideia_adaptada'  => 'longtext',
				'potencial'       => 'text',
				'status'          => 'text',
				'metricas'        => 'json',
				'conteudo_id'     => 'int',
				'resultado_teste' => 'longtext',
				'data_analise'    => 'date',
				'tags'            => 'json',
				'pasta'           => 'int',
				'extras'          => 'json', // campos que a equipe criou na nota
			),
			'ganchos'     => array(
				'texto'    => 'longtext',
				'tipo'     => 'text',
				'origem'   => 'text',
				'favorito' => 'bool',
				'usos'     => 'int',
			),
			'pautas'      => array(
				'titulo'    => 'text',
				'categoria' => 'text',
				'notas'     => 'longtext',
				'links'     => 'longtext',
			),
			'datas'       => array(
				'dia'       => 'int',
				'mes'       => 'int',
				'ano'       => 'int',
				'titulo'    => 'text',
				'descricao' => 'longtext',
				'ideia'     => 'longtext',
				'tipo'      => 'text',
				'fonte'     => 'url',
			),
			'fontes'      => array(
				'titulo'    => 'text',
				'url'       => 'url',
				'categoria' => 'text',
			),
			// Biblioteca: pastas e arquivos (fotos, PDFs...). tipo: pasta | arquivo. pasta = id da pasta-mãe (0 = início).
			'arquivos'    => array(
				'titulo' => 'text',
				'tipo'   => 'text',
				'pasta'  => 'int',
				'cor'    => 'text', // só nas pastas
				'anexos' => 'json',
			),
			// Financeiro. tipo: receita | despesa | investimento | aporte | retirada.
			'lancamentos' => array(
				'tipo'        => 'text',
				'natureza'    => 'text',
				'categoria'   => 'text',
				'descricao'   => 'text',
				'valor'       => 'float',
				'data'        => 'date',
				'status'      => 'text',
				'pago_em'     => 'date',
				'cliente'     => 'text',
				'forma'       => 'text',
				'anexos'      => 'json',
				'ref'         => 'text',
				'grupo'       => 'text',
				'banco'       => 'text', // como o lançamento veio escrito no extrato
				'parcela'     => 'text', // "2/6"
				'observacoes' => 'longtext',
				'extras'      => 'json', // colunas que a equipe criou na tabela
			),
			// Precificação. cobranca: por serviço, por mês...; etapas (serviço): [{n: etapa, h: horas}]; custos: [{n: item, q: quantidade, v: valor de cada}]; percentuais: só os que este item tem diferentes dos da empresa.
			'precos'      => array(
				'nome'        => 'text',
				'tipo'        => 'text',
				'cobranca'    => 'text',
				'etapas'      => 'json',
				'rende'       => 'float',
				'custos'      => 'json',
				'preco'       => 'float',
				'percentuais' => 'json',
				'extras'      => 'json', // colunas que a equipe criou na tabela
			),
			// Escritório: compromissos do mês (como no Notion). status: Não iniciada | Pendente | Em andamento | Concluído.
			'compromissos' => array(
				'servico'       => 'text',
				'setores'       => 'json',
				'status'        => 'text',
				'classificacao' => 'text',
				'mes'           => 'text',
				'tipo'          => 'text',
				'prazo'         => 'date',
				'responsavel'   => 'text',
				'gcal_id'       => 'text', // evento na agenda principal do Google (controlado pelo servidor)
				'extras'        => 'json', // colunas que a equipe criou na tabela
				'observacoes'   => 'longtext', // como fazer / observações
			),
			// Controle de atividades por setor (fiscal | dp), uma linha por empresa no mês. valores: coluna => opção.
			'controles'    => array(
				'setor'   => 'text',
				'ano'     => 'int',
				'mes'     => 'int',
				'empresa' => 'text',
				'valores' => 'json',
				'ordem'   => 'int',
			),
			// Processos internos: páginas de cada setor. pai = chave da página-mãe ('' = página do setor).
			'paginas'      => array(
				'setor'    => 'text',
				'chave'    => 'text',
				'pai'      => 'text',
				'tipo'     => 'text', // 'pasta' ou 'nota'; vazio nas páginas antigas (o app decide pelo conteúdo)
				'titulo'   => 'text',
				'conteudo' => 'md',
				'cor'      => 'text', // só nas pastas
				'ordem'    => 'int',
			),
		);
	}

	/**
	 * Área dos clientes: tabelas à parte. Ficam fora de entities() de propósito, para nunca
	 * passarem pelas rotas gerais do app, pelo backup nem pela restauração.
	 */
	public static function internas() {
		return array(
			'clientes'        => array(
				'nome'      => 'text',
				'pessoa'    => 'text',
				'email'     => 'text',
				'user_id'   => 'int',
				'ativo'     => 'bool',
				'convite'   => 'text',
				'aceite'    => 'text',
				'acesso_em' => 'text',
				'config'    => 'md',
				'extras'    => 'json',
			),
			'cli_lancamentos' => array_merge( array( 'cliente_id' => 'int' ), self::entities()['lancamentos'] ),
			'cli_precos'      => array_merge( array( 'cliente_id' => 'int' ), self::entities()['precos'] ),
			'cli_documentos'  => array(
				'cliente_id'  => 'int',
				'nome'        => 'text',
				'categoria'   => 'text',
				'competencia' => 'text',
				'observacoes' => 'longtext',
				'origem'      => 'text',
				'autor'       => 'text',
				'arquivo'     => 'json',
				'visto'       => 'bool',
				'extras'      => 'json',
			),
		);
	}

	private static function fields( $entity ) {
		$e = self::entities();
		return isset( $e[ $entity ] ) ? $e[ $entity ] : self::internas()[ $entity ];
	}

	public static function table( $entity ) {
		global $wpdb;
		return $wpdb->prefix . 'rcg_' . $entity;
	}

	private static function column_sql( $type ) {
		switch ( $type ) {
			case 'date':
				return 'date NULL DEFAULT NULL';
			case 'int':
				return 'bigint(20) NULL DEFAULT NULL';
			case 'bool':
				return 'tinyint(1) NOT NULL DEFAULT 0';
			case 'float':
				return 'double NULL DEFAULT NULL';
			case 'text':
				return 'varchar(255) NOT NULL DEFAULT \'\'';
			default:
				return 'longtext NULL';
		}
	}

	public static function install_tables() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$charset = $wpdb->get_charset_collate();

		foreach ( array_merge( self::entities(), self::internas() ) as $entity => $fields ) {
			$table = self::table( $entity );
			$cols  = "id bigint(20) unsigned NOT NULL AUTO_INCREMENT,\n";
			foreach ( $fields as $name => $type ) {
				$cols .= "{$name} " . self::column_sql( $type ) . ",\n";
			}
			$cols .= "created_at datetime NULL DEFAULT NULL,\n";
			$cols .= "updated_at datetime NULL DEFAULT NULL,\n";
			$cols .= 'PRIMARY KEY  (id)' . ( isset( $fields['cliente_id'] ) ? ",\nKEY cliente_id (cliente_id)" : '' ) . "\n";
			dbDelta( "CREATE TABLE {$table} (\n{$cols}) {$charset};" );
		}
		update_option( 'rcg_db_version', self::DB_VERSION );
	}

	public static function activate() {
		self::install_tables();

		foreach ( array( 'administrator', 'editor' ) as $role_name ) {
			$role = get_role( $role_name );
			if ( $role ) {
				$role->add_cap( RCG_CAP );
			}
		}

		if ( ! get_option( 'rcg_settings' ) ) {
			update_option( 'rcg_settings', self::default_settings() );
		}

		self::seed();

		RCG_App::add_rewrite_rules();
		RCG_Cliente_App::regras();
		flush_rewrite_rules();
	}

	public static function maybe_upgrade() {
		if ( get_option( 'rcg_db_version' ) !== self::DB_VERSION ) {
			self::install_tables();
		}
		$installed = get_option( 'rcg_version', '1.0.0' );
		if ( RCG_VERSION !== $installed ) {
			// 1.1.0: nova identidade visual (logo azul-marinho). Troca a cor antiga padrão.
			$s = get_option( 'rcg_settings' );
			if ( is_array( $s ) && isset( $s['cor'] ) && '#8B2C5A' === strtoupper( $s['cor'] ) ) {
				$s['cor'] = '#04316A';
				update_option( 'rcg_settings', $s );
			}
			if ( version_compare( $installed, '1.26.0', '<' ) ) {
				// Regime de caixa: a data do pagamento passou a valer. Antes ela não aparecia na tela e ficava
				// parada quando a data do lançamento mudava; aqui as duas voltam a ser iguais.
				global $wpdb;
				$wpdb->query( 'UPDATE ' . self::table( 'lancamentos' ) . " SET pago_em = data WHERE status <> 'pendente' AND data IS NOT NULL" ); // phpcs:ignore
			}
			if ( version_compare( $installed, '1.39.0', '<' ) ) {
				self::migrate_1390();
			}
			if ( version_compare( $installed, '1.19.0', '<' ) ) {
				// Compromissos do mês e Processos internos copiados do Notion (só se ainda estiverem vazios).
				foreach ( array( 'compromissos', 'controles', 'paginas' ) as $e ) {
					self::seed( $e );
				}
			}
			if ( version_compare( $installed, '1.19.1', '<' ) ) {
				// Nomes dos setores como a equipe usa.
				global $wpdb;
				foreach ( array( 'fiscal' => 'Fiscal e Tributário', 'contabil' => 'Contábil', 'societario' => 'Societário' ) as $chave => $titulo ) {
					$wpdb->update( self::table( 'paginas' ), array( 'titulo' => $titulo ), array( 'chave' => $chave, 'pai' => '' ) );
				}
			}
			if ( version_compare( $installed, '1.19.4', '<' ) ) {
				// Compromissos com prazo vão para o Google Agenda (em segundo plano, para não travar a página).
				wp_schedule_single_event( time(), 'rcg_sync_compromissos' );
			}
			if ( version_compare( $installed, '1.7.0', '<' ) ) {
				self::migrate_170();
			}
			if ( version_compare( $installed, '1.17.0', '<' ) ) {
				// Estudos viram referências (a aba Estudos saiu da Biblioteca).
				foreach ( self::all( 'pautas' ) as $pa ) {
					$links = array_values( array_filter( array_map( 'trim', explode( "\n", (string) $pa['links'] ) ), function ( $l ) {
						return preg_match( '#^https?://#', $l );
					} ) );
					$notas = trim( (string) $pa['notas'] );
					if ( count( $links ) > 1 ) {
						$notas .= "\n\nLinks:\n" . implode( "\n", array_slice( $links, 1 ) );
					}
					self::insert( 'referencias', array(
						'titulo'       => $pa['titulo'],
						'link'         => $links ? $links[0] : '',
						'por_que'      => ( $pa['categoria'] ? 'Estudo (' . $pa['categoria'] . ")\n" : '' ) . $notas,
						'status'       => 'Analisado',
						'tags'         => array(),
						'data_analise' => current_time( 'Y-m-d' ),
						'pasta'        => 0,
					) );
					self::delete( 'pautas', $pa['id'] );
				}
			}
			if ( version_compare( $installed, '1.15.5', '<' ) ) {
				// Data só de Pronto em diante: tira a data dos posts nas etapas anteriores.
				foreach ( self::all( 'conteudos' ) as $c ) {
					if ( ! in_array( $c['etapa'], array( 'Pronto', 'Postado' ), true ) && ( $c['data_planejada'] || $c['horario'] || $c['gcal_id'] ) ) {
						if ( $c['gcal_id'] && class_exists( 'RCG_Google' ) ) {
							RCG_Google::remove_content( $c );
						}
						self::update( 'conteudos', $c['id'], array( 'data_planejada' => null, 'horario' => '', 'gcal_id' => '' ) );
					}
				}
			}
			if ( version_compare( $installed, '1.15.4', '<' ) && class_exists( 'RCG_Google' ) ) {
				// Só Pronto e Postado ficam na agenda: apaga os eventos de posts em outras etapas.
				foreach ( self::all( 'conteudos' ) as $c ) {
					if ( ! empty( $c['gcal_id'] ) ) {
						$c = RCG_Google::sync_content( $c );
					}
					if ( 'Postado' === $c['etapa'] && ! empty( $c['lembrete_gcal'] ) ) {
						RCG_Google::sync_reminder( $c );
					}
				}
			} elseif ( version_compare( $installed, '1.14.1', '<' ) && class_exists( 'RCG_Google' ) ) {
				// Eventos já criados no Google ficam sem emoji: só o título.
				foreach ( self::all( 'conteudos' ) as $c ) {
					if ( ! empty( $c['gcal_id'] ) ) {
						$c = RCG_Google::sync_content( $c );
					}
					if ( 'Postado' === $c['etapa'] && ! empty( $c['lembrete_gcal'] ) ) {
						RCG_Google::sync_reminder( $c );
					}
				}
			} elseif ( version_compare( $installed, '1.13.1', '<' ) && class_exists( 'RCG_Google' ) ) {
				// Lembretes já criados passam a abrir direto a aba Resultados.
				foreach ( self::all( 'conteudos' ) as $c ) {
					if ( 'Postado' === $c['etapa'] && ! empty( $c['lembrete_gcal'] ) ) {
						RCG_Google::sync_reminder( $c );
					}
				}
			}
			if ( version_compare( $installed, '1.12.0', '<' ) ) {
				self::migrate_1120();
			}
			if ( version_compare( $installed, '1.8.4', '<' ) ) {
				self::truncate( 'fontes' ); // Fontes saíram da Biblioteca
			}
			update_option( 'rcg_need_flush', 1 ); // novas rotas (ex.: agenda.ics na 1.3.0)
			update_option( 'rcg_version', RCG_VERSION );
		}
	}

	/**
	 * 1.7.0: começar do zero nos posts (remove os postados que vieram do Notion),
	 * tira as análises de referência antigas, classifica as datas e cria as fontes.
	 */
	private static function migrate_170() {
		global $wpdb;
		$c = self::table( 'conteudos' );
		$wpdb->query( "DELETE FROM {$c} WHERE etapa = 'Postado' AND link_publicado = '' AND (metricas IS NULL OR metricas = '[]' OR metricas = '{}') AND created_at < '2026-11-26 00:00:00'" ); // phpcs:ignore
		$r = self::table( 'referencias' );
		$wpdb->query( "DELETE FROM {$r} WHERE status = 'Analisado' AND data_analise = '2026-11-24'" ); // phpcs:ignore

		$d = self::table( 'datas' );
		$wpdb->delete( $d, array( 'titulo' => 'Vencimento do DAS-MEI' ) ); // substituída por "DAS do MEI e do Simples Nacional"
		$existing = $wpdb->get_col( "SELECT titulo FROM {$d}" ); // phpcs:ignore
		foreach ( self::default_datas() as $row ) {
			if ( in_array( $row['titulo'], $existing, true ) ) {
				$wpdb->update( $d, array( 'tipo' => $row['tipo'] ), array( 'titulo' => $row['titulo'] ) );
			} else {
				self::insert( 'datas', $row );
			}
		}
		$wpdb->query( "UPDATE {$d} SET tipo = 'conteudo' WHERE tipo = ''" ); // phpcs:ignore
	}

	/**
	 * 1.39.0: prazos que mudaram na lei (CNPJ técnico/CBS foi para março de 2027; opção pelo Simples foi para setembro).
	 * Só corrige o que ainda está com a data antiga; o que a gerente já tiver mudado fica como está.
	 */
	private static function migrate_1390() {
		$velhas = array(
			'Reforma Tributária: CNPJ técnico e CBS' => array( 1, 1, 2027 ),
			'Opção pelo Simples Nacional'            => array( 31, 1, 0 ),
		);
		$novas = array();
		foreach ( self::default_datas() as $n ) {
			$novas[ $n['titulo'] ] = $n;
		}
		foreach ( self::all( 'datas' ) as $d ) {
			$v = isset( $velhas[ $d['titulo'] ] ) ? $velhas[ $d['titulo'] ] : null;
			if ( $v && array( (int) $d['dia'], (int) $d['mes'], (int) $d['ano'] ) === $v ) {
				$n = $novas[ $d['titulo'] ];
				self::update( 'datas', $d['id'], array( 'dia' => $n['dia'], 'mes' => $n['mes'], 'descricao' => $n['descricao'], 'fonte' => $n['fonte'] ) );
			}
		}
		// A mesma informação no estudo que veio com o app.
		$txt = array(
			'recolher IBS/CBS, a partir de 1º/01/2027 (não é abrir empresa)' => 'recolher IBS/CBS, a partir de 1º/03/2027, adiado pelo Ato Conjunto RFB/CGIBS nº 30 (não é abrir empresa)',
			'• Opção pelo Simples: em janeiro, até o último dia útil.'       => '• Opção pelo Simples: em setembro, para valer em janeiro do ano seguinte.',
		);
		foreach ( self::all( 'pautas' ) as $p ) {
			$t = strtr( (string) $p['notas'], $txt );
			if ( $t !== (string) $p['notas'] ) {
				self::update( 'pautas', $p['id'], array( 'notas' => $t ) );
			}
		}
	}

	/** Datas estratégicas: prazos fiscais (lembretes) e datas para conteúdo. mes 0 = todo mês. */
	public static function default_datas() {
		$f = 'fiscal';
		$c = 'conteudo';
		$rows = array(
			array( 20, 0, null, $f, 'DAS do MEI e do Simples Nacional', 'A guia mensal do MEI e das empresas do Simples vence todo dia 20.', 'Lembrete nos Stories: “o que acontece se atrasar o DAS”.' ),
			array( 20, 0, null, $f, 'FGTS e INSS da folha', 'FGTS Digital e contribuições previdenciárias (DCTFWeb) vencem dia 20 — para quem tem funcionário ou pró-labore.', 'Conteúdo para quem tem equipe: o custo real de um funcionário.' ),
			array( 5, 0, null, $f, 'Salários até o 5º dia útil', 'Pagamento dos salários do mês anterior até o 5º dia útil.', '' ),
			array( 30, 0, null, $f, 'Carnê-Leão', 'Vence no último dia útil do mês seguinte ao recebimento (autônomos que recebem de pessoa física).', 'Explicar Carnê-Leão para profissionais da saúde.' ),
			array( 30, 9, null, $f, 'Opção pelo Simples Nacional', 'Empresa já aberta escolhe o Simples em setembro, para valer em janeiro do ano seguinte. Confira a data oficial do ano.', 'Reels “Sua empresa está no regime certo?” + CTA de planejamento tributário.', 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/simples-nacional-2027-entenda-os-novos-prazos-e-faca-sua-escolha-com-consciencia-e-tranquilidade' ),
			array( 15, 1, null, $f, 'Retorno ao MEI / regularização', 'Janeiro é o mês para o MEI excluído regularizar pendências e pedir o retorno.', 'Passo a passo para descobrir se foi desenquadrado.' ),
			array( 15, 3, null, $f, 'Início típico do IRPF', 'A entrega do IRPF costuma começar em meados de março. Confira a data oficial do ano.', '“Vamos descobrir juntos se você precisa declarar?” + abrir agenda.' ),
			array( 31, 3, null, $f, 'Prazo da DEFIS', 'Declaração anual das empresas do Simples Nacional.', 'Bastidores: o que a contabilidade entrega por você no início do ano.' ),
			array( 29, 5, null, $f, 'Fim típico do prazo do IRPF', 'O prazo do IRPF costuma terminar no fim de maio. Confira a data oficial do ano.', 'Última chamada + malha fina + dependentes.' ),
			array( 31, 5, null, $f, 'Prazo da DASN-SIMEI', 'Declaração anual do MEI.', '“Declaração anual do MEI x IRPF: não é a mesma coisa.”' ),
			array( 30, 11, null, $f, '1ª parcela do 13º salário', 'Prazo para empresas com funcionários.', 'Educativo para quem tem equipe.' ),
			array( 20, 12, null, $f, '2ª parcela do 13º salário', 'Prazo para empresas com funcionários.', 'Checklist de fim de ano para a sua empresa.' ),
			array( 1, 3, 2027, $f, 'Reforma Tributária: CNPJ técnico e CBS', 'Começam a cobrança da CBS e do IBS e a exigência de CNPJ para pessoas físicas contribuintes. Era 1º de janeiro e foi adiado pelo Ato Conjunto RFB/CGIBS nº 30, de 30/12/2026.', 'Série “Reforma Tributária em 1 minuto”.', 'https://www.cgibs.gov.br/upload/arquivos/202612/31111003-ato-conjunto-rfb-cgibs-30-30-12-261231-110537.pdf' ),
			array( 20, 1, null, $c, 'Dia do Farmacêutico', 'Data de um público do seu nicho.', 'Conteúdo específico: farmacêutico com CNPJ.' ),
			array( 8, 3, null, $c, 'Dia Internacional da Mulher', 'Identificação com empresárias.', '“O que toda empresária deveria saber” (versão impostos).' ),
			array( 15, 3, null, $c, 'Dia do Consumidor', 'Data comercial.', 'Nota fiscal e direitos do cliente do prestador de serviço.' ),
			array( 1, 5, null, $c, 'Dia do Trabalhador', 'Data para falar de autônomo x CLT x PJ.', '“Contratação PJ: o que pode e o que não pode.”' ),
			array( 11, 8, null, $c, 'Dia do Advogado', 'Data de um público do seu nicho.', 'Advogado: sociedade unipessoal x MEI x autônomo.' ),
			array( 27, 8, null, $c, 'Dia do Psicólogo', 'Data de um público do seu nicho.', 'Psicóloga com CNPJ: quanto sobra no bolso.' ),
			array( 31, 8, null, $c, 'Dia do Nutricionista', 'Data de um público do seu nicho.', 'Nutricionista: Fator R e Simples Nacional.' ),
			array( 15, 9, null, $c, 'Dia do Cliente', 'Data comercial para relacionamento.', 'Depoimento de cliente + bastidores do onboarding.' ),
			array( 22, 9, null, $c, 'Dia do Contador', 'Data da sua profissão.', '“Coisas óbvias para mim que sou contadora.”' ),
			array( 5, 10, null, $c, 'Dia da Micro e Pequena Empresa', 'Data do seu público principal.', '5 números que toda pequena empresa deveria acompanhar.' ),
			array( 13, 10, null, $c, 'Dia do Fisioterapeuta', 'Data de um público do seu nicho.', 'Fisioterapeuta com CNPJ: erros comuns.' ),
			array( 18, 10, null, $c, 'Dia do Médico', 'Data de um público do seu nicho.', 'Médico: PJ, Fator R e distribuição de lucros.' ),
			array( 25, 10, null, $c, 'Dia do Dentista', 'Data de um público do seu nicho.', 'Dentista: como pagar menos imposto dentro da lei.' ),
			array( 19, 11, null, $c, 'Dia do Empreendedorismo Feminino', 'Identificação com o público feminino.', 'Inspiracional: “Muitas pessoas vão duvidar de você…”.' ),
		);
		return array_map(
			function ( $r ) {
				return array( 'dia' => $r[0], 'mes' => $r[1], 'ano' => $r[2], 'tipo' => $r[3], 'titulo' => $r[4], 'descricao' => $r[5], 'ideia' => $r[6], 'fonte' => isset( $r[7] ) ? $r[7] : '' );
			},
			$rows
		);
	}

	public static function default_fontes() {
		$rows = array(
			array( 'Receita Federal — notícias', 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias', 'Oficial' ),
			array( 'Portal do Simples Nacional', 'https://www8.receita.fazenda.gov.br/SimplesNacional/', 'Oficial' ),
			array( 'Portal do Empreendedor (MEI)', 'https://www.gov.br/empresas-e-negocios/pt-br/empreendedor', 'Oficial' ),
			array( 'e-CAC (Receita Federal)', 'https://cav.receita.fazenda.gov.br/', 'Oficial' ),
			array( 'Contábeis — notícias', 'https://www.contabeis.com.br/noticias/', 'Notícias' ),
			array( 'Jornal Contábil', 'https://jornalcontabil.com.br/', 'Notícias' ),
			array( 'Sebrae', 'https://sebrae.com.br/', 'Gestão' ),
		);
		return array_map(
			function ( $r ) {
				return array( 'titulo' => $r[0], 'url' => $r[1], 'categoria' => $r[2] );
			},
			$rows
		);
	}

	/** 1.12.0: perfis do Instagram com os @ verdadeiros. */
	private static function migrate_1120() {
		$map = array(
			'Marca pessoal' => '@rebecacontadora',
			'Escritório'    => '@recontarcontabilidade',
		);
		$s = get_option( 'rcg_settings' );
		if ( is_array( $s ) ) {
			$l = isset( $s['listas'] ) && is_array( $s['listas'] ) ? $s['listas'] : array();
			$p = isset( $l['perfis'] ) && is_array( $l['perfis'] ) && $l['perfis'] ? $l['perfis'] : array_keys( $map );
			$l['perfis'] = array_values( array_unique( array_map( function ( $x ) use ( $map ) {
				return isset( $map[ $x ] ) ? $map[ $x ] : $x;
			}, $p ) ) );
			$s['listas'] = $l;
			update_option( 'rcg_settings', $s );
		}
		foreach ( self::all( 'conteudos' ) as $c ) {
			if ( empty( $c['perfis'] ) ) {
				continue;
			}
			$new = array_values( array_unique( array_map( function ( $x ) use ( $map ) {
				return isset( $map[ $x ] ) ? $map[ $x ] : $x;
			}, $c['perfis'] ) ) );
			if ( $new !== $c['perfis'] ) {
				self::update( 'conteudos', $c['id'], array( 'perfis' => $new ) );
			}
		}
	}

	public static function default_settings() {
		return array(
			'marca'        => 'RECONTAR',
			'slug'         => 'gestao',
			'cor'          => '#04316A',
			'cor2'         => '#D33B76',
			'calendly'     => array(
				'url'   => 'https://calendly.com/rebecaacontadora',
				'tipos' => array(
					array(
						'nome'    => 'Agenda Abreu Contabilidade',
						'duracao' => 60,
						'url'     => 'https://calendly.com/rebecaacontadora/agenda-rebeca-abreu-contabilidade',
						'desc'    => 'Onboarding de novos clientes, reuniões e consultoria para MEI (Google Meet).',
					),
				),
			),
			'fin'          => RCG_Fin::default_settings(),
			'meta_semanal' => 3,
			'mix'          => array(
				'Educacional estratégico' => 50,
				'Bastidores + Vendas'     => 30,
				'Inspiracional / Humor'   => 20,
			),
		);
	}

	public static function get_settings() {
		$s   = get_option( 'rcg_settings', array() );
		$out = wp_parse_args( is_array( $s ) ? $s : array(), self::default_settings() );
		$out['fin'] = wp_parse_args( is_array( $out['fin'] ) ? $out['fin'] : array(), RCG_Fin::default_settings() );
		return $out;
	}

	/* --------------------------------------------------------------------
	 * Dados iniciais (snapshot do Notion + base de conhecimento)
	 * ------------------------------------------------------------------ */

	private static function load_seed( $name ) {
		$file = RCG_DIR . 'data/' . sanitize_key( $name ) . '.php';
		if ( ! file_exists( $file ) ) {
			return array();
		}
		$data = include $file;
		return is_array( $data ) ? $data : array();
	}

	private static function is_empty( $entity ) {
		global $wpdb;
		$table = self::table( $entity );
		return 0 === (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$table}" ); // phpcs:ignore
	}

	/**
	 * Popula cada tabela apenas se ela estiver vazia (reativar não duplica).
	 *
	 * @param string|null $only Limita a uma entidade.
	 */
	public static function seed( $only = null ) {
		$result = array();
		foreach ( array_keys( self::entities() ) as $entity ) {
			if ( $only && $only !== $entity ) {
				continue;
			}
			if ( ! self::is_empty( $entity ) ) {
				continue;
			}
			$rows = 'datas' === $entity ? self::default_datas() : ( 'fontes' === $entity ? array() : self::load_seed( $entity ) );
			foreach ( $rows as $row ) {
				self::insert( $entity, $row );
			}
			$result[ $entity ] = count( $rows );
		}

		if ( ! get_option( 'rcg_dna' ) ) {
			$dna = self::load_seed( 'dna' );
			if ( $dna ) {
				update_option( 'rcg_dna', $dna, false );
			}
		}
		return $result;
	}

	/* --------------------------------------------------------------------
	 * CRUD genérico
	 * ------------------------------------------------------------------ */

	public static function sanitize_value( $type, $value ) {
		switch ( $type ) {
			case 'int':
				return ( '' === $value || null === $value ) ? null : (int) $value;
			case 'float':
				return ( '' === $value || null === $value ) ? null : (float) $value;
			case 'bool':
				return empty( $value ) ? 0 : 1;
			case 'date':
				$value = is_string( $value ) ? substr( trim( $value ), 0, 10 ) : '';
				return preg_match( '/^\d{4}-\d{2}-\d{2}$/', $value ) ? $value : null;
			case 'url':
				return is_string( $value ) ? esc_url_raw( trim( $value ) ) : '';
			case 'text':
				return is_scalar( $value ) ? mb_substr( sanitize_text_field( (string) $value ), 0, 255 ) : '';
			case 'json':
				return wp_json_encode( self::sanitize_deep( is_array( $value ) ? $value : array() ) );
			case 'md': // texto das páginas: guardado como está (links com %20 etc.); o app sempre mostra escapado
				return is_scalar( $value ) ? mb_substr( wp_check_invalid_utf8( str_replace( chr( 0 ), '', (string) $value ) ), 0, 200000 ) : '';
			default: // longtext
				return is_scalar( $value ) ? sanitize_textarea_field( (string) $value ) : '';
		}
	}

	private static function sanitize_deep( $value ) {
		if ( is_array( $value ) ) {
			$out = array();
			foreach ( $value as $k => $v ) {
				$key         = is_int( $k ) ? $k : sanitize_text_field( (string) $k );
				$out[ $key ] = self::sanitize_deep( $v );
			}
			return $out;
		}
		if ( is_bool( $value ) || is_int( $value ) || is_float( $value ) ) {
			return $value;
		}
		if ( is_numeric( $value ) && '' !== $value ) {
			return $value + 0;
		}
		return sanitize_text_field( (string) $value );
	}

	public static function prepare( $entity, $data, $partial = false ) {
		$fields = self::fields( $entity );
		$row    = array();
		foreach ( $fields as $name => $type ) {
			if ( array_key_exists( $name, $data ) ) {
				$row[ $name ] = self::sanitize_value( $type, $data[ $name ] );
			} elseif ( ! $partial ) {
				$row[ $name ] = self::sanitize_value( $type, null );
				if ( 'json' === $type ) {
					$row[ $name ] = wp_json_encode( array() );
				}
			}
		}
		return $row;
	}

	public static function format_row( $entity, $row ) {
		if ( ! $row ) {
			return null;
		}
		$fields    = self::fields( $entity );
		$out       = array( 'id' => (int) $row['id'] );
		foreach ( $fields as $name => $type ) {
			$v = isset( $row[ $name ] ) ? $row[ $name ] : null;
			switch ( $type ) {
				case 'json':
					$decoded      = $v ? json_decode( $v, true ) : array();
					$out[ $name ] = is_array( $decoded ) ? $decoded : array();
					break;
				case 'int':
					$out[ $name ] = ( null === $v || '' === $v ) ? null : (int) $v;
					break;
				case 'float':
					$out[ $name ] = ( null === $v || '' === $v ) ? null : (float) $v;
					break;
				case 'bool':
					$out[ $name ] = ! empty( $v );
					break;
				default:
					$out[ $name ] = null === $v ? '' : $v;
			}
		}
		$out['created_at'] = $row['created_at'];
		$out['updated_at'] = $row['updated_at'];
		return $out;
	}

	public static function all( $entity ) {
		global $wpdb;
		$table = self::table( $entity );
		$rows  = $wpdb->get_results( "SELECT * FROM {$table} ORDER BY id DESC", ARRAY_A ); // phpcs:ignore
		return array_map(
			function ( $r ) use ( $entity ) {
				return RCG_DB::format_row( $entity, $r );
			},
			$rows ? $rows : array()
		);
	}

	/** Linhas de um cliente só (tabelas cli_*). */
	public static function do_cliente( $entity, $cid ) {
		global $wpdb;
		$table = self::table( $entity );
		$rows  = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$table} WHERE cliente_id = %d ORDER BY id DESC", $cid ), ARRAY_A ); // phpcs:ignore
		return array_map( function ( $r ) use ( $entity ) { return RCG_DB::format_row( $entity, $r ); }, $rows ? $rows : array() );
	}

	public static function get( $entity, $id ) {
		global $wpdb;
		$table = self::table( $entity );
		$row   = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$table} WHERE id = %d", $id ), ARRAY_A ); // phpcs:ignore
		return self::format_row( $entity, $row );
	}

	public static function insert( $entity, $data, $keep_id = false ) {
		global $wpdb;
		$row               = self::prepare( $entity, $data );
		if ( $keep_id && ! empty( $data['id'] ) ) {
			$row['id'] = (int) $data['id'];
		}
		$now               = current_time( 'mysql' );
		$row['created_at'] = $now;
		$row['updated_at'] = $now;
		$ok                = $wpdb->insert( self::table( $entity ), $row );
		return $ok ? self::get( $entity, $wpdb->insert_id ) : null;
	}

	public static function update( $entity, $id, $data ) {
		global $wpdb;
		$row               = self::prepare( $entity, $data, true );
		$row['updated_at'] = current_time( 'mysql' );
		$wpdb->update( self::table( $entity ), $row, array( 'id' => (int) $id ) );
		return self::get( $entity, $id );
	}

	public static function delete( $entity, $id ) {
		global $wpdb;
		return (bool) $wpdb->delete( self::table( $entity ), array( 'id' => (int) $id ) );
	}

	public static function truncate( $entity ) {
		global $wpdb;
		$table = self::table( $entity );
		$wpdb->query( "DELETE FROM {$table}" ); // phpcs:ignore
	}
}
