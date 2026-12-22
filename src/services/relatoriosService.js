import * as XLSX from 'xlsx';

import {
  gerarDesempenhoAtendentes
} from './atendentesService.js';

import {
  gerarDesempenhoAnuncios
} from './anunciosService.js';




/* =========================================
   CONFIGURAÇÃO DAS SEÇÕES
========================================= */

export const SECOES_RELATORIO = [
  { id: 'resumo', titulo: 'Resumo geral dos indicadores' },
  { id: 'conversoes', titulo: 'Conversão' },
  { id: 'atendentes', titulo: 'Atendentes' },
  { id: 'anuncios', titulo: 'Anúncios' }
];


/* =========================================
   FUNÇÕES AUXILIARES
========================================= */

export function formatarData(valor) {

  if (!valor) return '—';

  const texto = String(valor);

  const iso = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})(.*)$/
  );

  return iso
    ? `${iso[3]}/${iso[2]}/${iso[1]}${iso[4]}`
    : texto;
}

function percentual(valor, total) {

  return total > 0
    ? valor / total * 100
    : null;

}

function nomeArquivo(nome) {

  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100)
    .toLowerCase()
    || 'relatorio_marketing';
}


/* =========================================
   ORGANIZAR DADOS DO RELATÓRIO
========================================= */

export function identificarRelatorio(nome, analise) {
  const filtros = analise.filtros;
  return [

    ['Nome do relatório', nome.trim()],

    ['Análise', analise.nome],

    [
      'Data inicial',
      formatarData(analise.dataInicial)
    ],

    [
      'Data final',
      formatarData(analise.dataFinal)
    ],

    ['Tag', filtros.tag || 'Todas'],

    [
      'Atendente',
      filtros.atendente || 'Todos'
    ],

    [
      'Status',
      filtros.status || 'Todos'
    ],

    [
      'Gerado em',
      new Date().toLocaleString('pt-BR')
    ]

  ];
}

export function linhasProtocolos(registros = []) {
  return registros.map(item => [
    String(item.Protocolo ?? ''),
    formatarData(item['Data de Solicitação']),
    item.Atendente || 'Não informado',
    item.Status || 'Não informado',
    item.Motivo || 'Não informado'
  ]);
}

export function linhasCriativos(registros = []) {
  return registros.map(item => [
    item.id, item.plataforma, item.contatos, item.link || 'Indisponível'
  ]);
}

export function montarRelatorio({
  detalhes,
  nome,
  analise,
  dadosImportados,
  secoes
}) {

  if (!analise || (!dadosImportados && !analise.resumoAtendentes)) {
    throw new Error(
      'Importe os relatórios da Suri primeiro.'
    );
  }

  if (!nome.trim()) {
    throw new Error(
      'Informe o nome do relatório.'
    );
  }

  if (!secoes.length) {
    throw new Error(
      'Selecione pelo menos uma informação.'
    );
  }

  const indicadores = analise.indicadores;

  const filtros = analise.filtros;

  const tabelas = [];



  const avisos = [
    'A conversão representa atendimentos classificados como compra de fórmula, e não a confirmação financeira do pagamento.'
  ];


  /* =========================================
     IDENTIFICAÇÃO
  ========================================= */

  const identificacao = identificarRelatorio(nome, analise);


  /* =========================================
     RESUMO GERAL
  ========================================= */

  if (secoes.includes('resumo')) {

    tabelas.push({

      aba: 'Resumo',

      titulo: 'Resumo geral dos indicadores',

      colunas: ['Indicador', 'Quantidade / valor'],

      linhas: [

        [
          'Click to WhatsApp',
          indicadores.clicks
        ],

        [
          'Contatos por anúncio',
          indicadores.contatosAnuncio
        ],

        [
          'Atendimentos',
          indicadores.atendimentos
        ],

        [
          'Clientes únicos',
          indicadores.clientes
        ],

        [
          'Atendimentos finalizados',
          indicadores.finalizados
        ],

        [
          'Compras de fórmula',
          indicadores.compras
        ],

        [
          'Taxa de conversão (%)',
          indicadores.conversao === null
            ? null
            : Number(
                indicadores.conversao.toFixed(2)
              )
        ],

        [
          'Orçamentos não convertidos',
          indicadores.orcamentos
        ],

        [
          'Encerrados por inatividade',
          indicadores.inatividade
        ],

        [
          'Em atendimento',
          indicadores.emAtendimento
        ],

        [
          'Esperando atendimento',
          indicadores.esperandoAtendimento
        ],

        [
          'Sem encerramento',
          indicadores.abertos
        ]

      ]

    });

    avisos.push(
      'Click to WhatsApp soma os totais diários do período. Contatos por anúncio soma o arquivo completo. A tag filtra somente os atendimentos de WhatsApp, pela data de solicitação.'
    );

  }


  /* =========================================
     ANÁLISE DE CONVERSÕES
  ========================================= */

  if (secoes.includes('conversoes')) {

    const outros =
      indicadores.atendimentos -
      indicadores.compras -
      indicadores.orcamentos -
      indicadores.inatividade -
      indicadores.abertos;

    const resultados = [

      [
        'Compras de fórmula',
        indicadores.compras
      ],

      [
        'Orçamentos não convertidos',
        indicadores.orcamentos
      ],

      [
        'Encerrados por inatividade',
        indicadores.inatividade
      ],

      [
        'Sem encerramento',
        indicadores.abertos
      ],

      ['Outros resultados', outros]

    ];

    tabelas.push({

      aba: 'Conversões',

      titulo: 'Análise de conversões',

      colunas: [
        'Resultado',
        'Quantidade',
        'Participação (%)'
      ],

      linhas: resultados.map(
        ([descricao, quantidade]) => [

          descricao,

          quantidade,

          percentual(
            quantidade,
            indicadores.atendimentos
          )

        ]
      )

    });

  }


  /* =========================================
     MOTIVOS DE ENCERRAMENTO
  ========================================= */

  const motivos = analise.motivos || [];

  if (
    secoes.includes('resumo') || secoes.includes('conversoes')
  ) {

    tabelas.push({

      aba: 'Motivos',

      titulo: 'Distribuição dos atendimentos',

      colunas: [
        'Motivo ou situação',
        'Quantidade',
        'Participação (%)'
      ],

      linhas: motivos.map(item => [

        item.motivo,

        item.quantidade,

        percentual(
          item.quantidade,
          indicadores.atendimentos
        )

      ])

    });

  }


  /* =========================================
     DESEMPENHO POR ATENDENTE
  ========================================= */

  if (secoes.includes('atendentes')) {

    const desempenho =
      analise.resumoAtendentes ?? gerarDesempenhoAtendentes(
        dadosImportados,
        filtros
      );

    if (desempenho) {

      tabelas.push({

        aba: 'Atendentes',

        titulo:
          'Desempenho por atendente - WhatsApp',

        colunas: [

          'Atendente',

          'Clientes únicos',

          'Atendimentos',

          'Finalizados',

          'Compras',

          'Orçamentos perdidos',

          'Inatividade',

          'Sem encerramento',

          'Conversão (%)'

        ],

        linhas: desempenho.atendentes.map(
          item => [

            item.nome,

            item.clientes,

            item.atendimentos,

            item.finalizados,

            item.compras,

            item.orcamentos,

            item.inatividade,

            item.abertos,

            item.conversao

          ]
        )

      });



    }

    avisos.push(
      'A análise por atendente segue o período e a tag selecionados. Os relatórios de marketing não identificam os clientes.'
    );

    avisos.push(
      'Um cliente atendido por profissionais diferentes é contabilizado uma vez para cada profissional.'
    );

  }


  /* =========================================
     DESEMPENHO POR ANÚNCIO
  ========================================= */

  if (secoes.includes('anuncios')) {

    const desempenho =
      analise.resumoAnuncios ?? gerarDesempenhoAnuncios(
        dadosImportados
      );

    if (desempenho) {

      tabelas.push({

        aba: 'Anúncios',

        titulo: 'Desempenho por anúncio',

        colunas: [

          'ID do anúncio',

          'Criativos',

          'Contatos',

          'Participação (%)'

        ],

        linhas: desempenho.anuncios.map(
          item => [

            item.id,

            item.criativos,

            item.contatos,

            item.percentual

          ]
        )

      });


      /* TIPOS DE LINKS */

      tabelas.push({

        aba: 'Tipos de links',

        titulo: 'Contatos por tipo de link',

        colunas: [

          'Tipo de link',

          'Contatos',

          'Participação (%)'

        ],

        linhas: desempenho.plataformas.map(
          item => [

            item.nome,

            item.quantidade,

            item.percentual

          ]
        )

      });


      /* CRIATIVOS */

      tabelas.push({

        aba: 'Criativos',

        titulo: 'Detalhamento dos criativos',

        colunas: [

          'ID do anúncio',

          'Tipo de link',

          'Contatos',

          'Link do criativo'

        ],

        linhas: detalhes?.linhasCriativos ?? linhasCriativos(desempenho.registros)

      });

      avisos.push(
        `Anúncios: relatório completo importado para o período informado de ${formatarData(desempenho.dataInicial)} a ${formatarData(desempenho.dataFinal)}, sem aplicação dos filtros do dashboard.`
      );

      avisos.push(
        'O tipo de link não comprova a plataforma de veiculação do anúncio.'
      );

      if (desempenho.registrosInvalidos > 0) {

        avisos.push(
          `${desempenho.registrosInvalidos} registro(s) de anúncio possuem quantidade de contatos inválida ou ausente.`
        );

      }

    } else {

      tabelas.push({

        aba: 'Anúncios',

        titulo: 'Desempenho por anúncio',

        colunas: ['Informação'],

        linhas: [
          ['Relatório por anúncio não importado.']
        ]

      });

    }

  }


  /* =========================================
     GRÁFICOS E DADOS DIÁRIOS
  ========================================= */

  if (secoes.includes('resumo')) {

    const contatos =
      analise.contatosPorDia || [];

    tabelas.push({

      aba: 'Contatos por dia',

      titulo: 'Contatos patrocinados por dia',

      colunas: [

        'Data',

        'Contatos'

      ],

      linhas: contatos.map(item => [

        item.dia,

        item.quantidade

      ])

    });

    avisos.push(
      'Os contatos diários não são filtrados por atendente ou status.'
    );

  }


  /* =========================================
     DETALHAMENTO DOS PROTOCOLOS
  ========================================= */

  if (secoes.includes('conversoes')) {

    tabelas.push({

      aba: 'Protocolos',

      titulo: 'Detalhamento dos atendimentos',

      colunas: [

        'Protocolo',

        'Data de solicitação',

        'Atendente',

        'Status',

        'Motivo de encerramento'

      ],

      linhas: detalhes?.linhasProtocolos ?? linhasProtocolos(analise.registros)

    });

  }


  /* =========================================
     QUALIDADE DOS DADOS
  ========================================= */

  if (analise.registrosSemData > 0) {

    avisos.push(
      `${analise.registrosSemData} registros com data ausente ou inválida foram desconsiderados na análise por período.`
    );

  }

  if (analise.registrosSemProtocolo > 0) {

    avisos.push(
      `${analise.registrosSemProtocolo} registros sem protocolo foram desconsiderados.`
    );

  }

  if (analise.registrosDuplicados > 0) {

    avisos.push(
      `${analise.registrosDuplicados} protocolos repetidos foram desconsiderados. Foi mantido o último registro na ordem do arquivo.`
    );

  }

  if (
    secoes.includes('resumo')
  ) {

    if (
      analise.marketingDiasSemRegistro === null
    ) {

      avisos.push(
        'Relatório diário não importado.'
      );

    } else if (
      analise.marketingDiasSemRegistro > 0
    ) {

      avisos.push(
        `O relatório diário possui ${analise.marketingDiasSemRegistro} dia(s) sem registro válido. Os totais podem ser parciais.`
      );

    }

    if (analise.marketingLinhasInvalidas > 0) {

      avisos.push(
        `${analise.marketingLinhasInvalidas} linha(s) inválida(s) do relatório diário foram desconsideradas.`
      );

    }

  }


  /* RETORNAR DADOS ORGANIZADOS */

  return {

    nome: nome.trim(),

    identificacao,

    tabelas,



    avisos: [...new Set(avisos)]

  };
}


/* =========================================
   EXPORTAR EXCEL
========================================= */

export function exportarExcel(relatorio) {

  const workbook = XLSX.utils.book_new();

  const dadosIdentificacao = [

    ['Campos Analytics'],

    [],

    ['Campo', 'Informação'],

    ...relatorio.identificacao,

    [],

    ['Critérios e observações'],

    ...relatorio.avisos.map(
      aviso => [aviso]
    )

  ];

  const planilhaIdentificacao =
    XLSX.utils.aoa_to_sheet(
      dadosIdentificacao
    );

  planilhaIdentificacao['!cols'] = [
    { wch: 35 },
    { wch: 65 }
  ];

  XLSX.utils.book_append_sheet(
    workbook,
    planilhaIdentificacao,
    'Identificação'
  );


  /* CRIAR ABAS DAS SEÇÕES SELECIONADAS */

  for (const tabela of relatorio.tabelas) {

    const dados = [

      tabela.colunas,

      ...tabela.linhas

    ];

    const planilha =
      XLSX.utils.aoa_to_sheet(dados);


    /* AJUSTAR LARGURA DAS COLUNAS */

    planilha['!cols'] =
      tabela.colunas.map((coluna, indice) => {

        const maiorTexto = tabela.linhas
          .reduce((maior, linha) =>

            Math.max(
              maior,
              String(
                linha[indice] ?? ''
              ).length
            ),

            coluna.length

          );

        return {

          wch: Math.min(
            65,
            Math.max(15, maiorTexto + 3)
          )

        };

      });


    /* FORMATAR CÉLULAS PERCENTUAIS */

    tabela.linhas.forEach((linha, i) => {

      linha.forEach((valor, j) => {

        const coluna = tabela.colunas[j];

        const resumoPercentual =
          tabela.aba === 'Resumo' &&
          j === 1 &&
          String(linha[0]).includes('(%)');

        if (
          typeof valor === 'number' &&
          (
            coluna.includes('(%)') ||
            resumoPercentual
          )
        ) {

          const endereco =
            XLSX.utils.encode_cell({
              r: i + 1,
              c: j
            });

          planilha[endereco].v = valor / 100;

          planilha[endereco].z = '0.00%';

        }

      });

    });


    /* HABILITAR FILTRO NO EXCEL */

    if (
      tabela.linhas.length > 0 &&
      planilha['!ref']
    ) {

      planilha['!autofilter'] = {
        ref: planilha['!ref']
      };

    }

    XLSX.utils.book_append_sheet(
      workbook,
      planilha,
      tabela.aba
    );

  }


  /* BAIXAR ARQUIVO */

  XLSX.writeFile(
    workbook,
    `${nomeArquivo(relatorio.nome)}.xlsx`
  );

}


export async function exportarPDF(relatorio, opcoes) {
  const { gerarPDF } = await import('./pdf.jsx');
  return gerarPDF(relatorio, opcoes, nomeArquivo(relatorio.nome));
}
