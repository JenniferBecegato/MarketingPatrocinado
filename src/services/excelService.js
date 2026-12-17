
import * as XLSX from 'xlsx';

/* =========================================
   ESTRUTURA DOS RELATÓRIOS DA SURI
========================================= */

const MODELOS = {
  atendimentos: {
    nome: 'Relatório de atendimentos',
    colunas: [
      'Status',
      'Data Inicial',
      'Data Final',
      'Atendente',
      'Protocolo',
      'Motivo',
      'Número',
      'Tags',
      'Nome do Canal'
    ]
  },

  marketingDia: {
    nome: 'Marketing por dia',
    colunas: [
      'Data',
      'Total no dia'
    ]
  },

  marketingAnuncio: {
    nome: 'Marketing por anúncio',
    colunas: [
      'Anúncio',
      'Criativo',
      'Contatos',
      'Pedidos Criados',
      'Pedidos Pagos',
      'Receita'
    ]
  }
};


/* =========================================
   NORMALIZAÇÃO DOS CABEÇALHOS
========================================= */

function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}


/* =========================================
   LEITURA DO ARQUIVO EXCEL
========================================= */

export async function lerArquivoExcel(arquivo, tipo) {

  const modelo = MODELOS[tipo];

  if (!modelo) {
    throw new Error('Tipo de relatório inválido.');
  }

  if (!arquivo) {
    throw new Error(`Selecione o arquivo: ${modelo.nome}.`);
  }

  if (!arquivo.name.toLowerCase().endsWith('.xlsx')) {
    throw new Error('O arquivo precisa estar no formato .xlsx.');
  }

  let workbook;

  try {

    const buffer = await arquivo.arrayBuffer();

    workbook = XLSX.read(buffer, {
      type: 'array'
    });

  } catch {

    throw new Error(
      `Não foi possível abrir o arquivo "${arquivo.name}".`
    );

  }

  const nomeAba = workbook.SheetNames[0];

  if (!nomeAba) {
    throw new Error('O arquivo não possui planilhas.');
  }

  const planilha = workbook.Sheets[nomeAba];

  const linhas = XLSX.utils.sheet_to_json(planilha, {
    header: 1,
    defval: '',
    blankrows: false,
    raw: false
  });

  if (linhas.length === 0) {
    throw new Error(`O relatório ${modelo.nome} está vazio.`);
  }


  /* =========================================
     IDENTIFICAÇÃO DOS CABEÇALHOS
  ========================================= */

  const cabecalhos = linhas[0].map(
    coluna => String(coluna ?? '').trim()
  );

  const cabecalhosNormalizados = cabecalhos.map(
    normalizarTexto
  );

  const colunasAusentes = modelo.colunas.filter(
    coluna => !cabecalhosNormalizados.includes(
      normalizarTexto(coluna)
    )
  );

  if (colunasAusentes.length > 0) {

    throw new Error(
      `O arquivo "${arquivo.name}" não corresponde ao ` +
      `${modelo.nome}. Colunas ausentes: ` +
      colunasAusentes.join(', ') + '.'
    );

  }


  /* =========================================
     CONVERSÃO DAS LINHAS EM OBJETOS
  ========================================= */

  const indices = modelo.colunas.map(coluna => ({
    nome: coluna,
    indice: cabecalhosNormalizados.indexOf(
      normalizarTexto(coluna)
    )
  }));

  const dados = linhas
    .slice(1)
    .filter(linha =>
      linha.some(valor => String(valor ?? '').trim() !== '')
    )
    .map(linha =>
      Object.fromEntries(
        indices.map(({ nome, indice }) => [
          nome,
          String(linha[indice] ?? '').trim()
        ])
      )
    );


  /* =========================================
     RETORNO DO RELATÓRIO
  ========================================= */

  return {
    tipo,
    nome: modelo.nome,
    nomeArquivo: arquivo.name,
    nomeAba,
    totalRegistros: dados.length,
    totalColunas: cabecalhos.filter(Boolean).length,
    colunas: modelo.colunas,
    dados
  };
}


/* =========================================
   LEITURA DOS RELATÓRIOS SELECIONADOS
========================================= */

export async function importarRelatorios(arquivos) {

  if (!arquivos.atendimentos) {
    throw new Error(
      'O relatório de atendimentos é obrigatório.'
    );
  }

  const resultado = {
    atendimentos: null,
    marketingDia: null,
    marketingAnuncio: null
  };

  for (const tipo of Object.keys(MODELOS)) {

    if (arquivos[tipo]) {

      resultado[tipo] = await lerArquivoExcel(
        arquivos[tipo],
        tipo
      );

    }

  }

  return resultado;
}
