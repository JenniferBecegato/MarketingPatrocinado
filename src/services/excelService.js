
import * as XLSX from 'xlsx';

/* =========================================
   ESTRUTURA DOS RELATÓRIOS DA SURI
========================================= */

const MODELOS = {
  atendimentos: {
    nome: 'Relatório de atendimentos',
    colunas: [
      'Status',
      'Data de Solicitação',
      'Data Final',
      'Atendente',
      'Protocolo',
      'Motivo',
      'Número',
      'Nome do Canal',
      'Tipo do Canal'
    ]
  },

  marketingDia: {
    nome: 'Click to WhatsApp por dia',
    colunas: ['Data', 'Total no dia']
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

  let modelo = MODELOS[tipo];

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

  // Evita arredondamento de telefones e IDs exibidos em notação científica.
  for (const endereco of Object.keys(planilha)) {
    const celula = planilha[endereco];
    if (celula.t === 'n' && Number.isSafeInteger(celula.v) && celula.v >= 1e9) {
      celula.w = String(celula.v);
    }
  }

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

  // Os dois WidgetExport têm nomes semelhantes. Identifique-os pelo conteúdo.
  if (tipo === 'marketingDia' || tipo === 'marketingAnuncio') {
    tipo = ['marketingDia', 'marketingAnuncio'].find(chave =>
      MODELOS[chave].colunas.every(coluna =>
        cabecalhosNormalizados.includes(normalizarTexto(coluna))
      )
    ) || tipo;
    modelo = MODELOS[tipo];
  }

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

  if (tipo === 'atendimentos' && cabecalhosNormalizados.includes('tags')) {
    indices.push({ nome: 'Tags', indice: cabecalhosNormalizados.indexOf('tags') });
  }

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
    colunas: indices.map(item => item.nome),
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
    atendimentos: await lerArquivoExcel(arquivos.atendimentos, 'atendimentos'),
    marketingDia: null,
    marketingAnuncio: null
  };

  for (const chave of ['marketingAnuncio', 'marketingDia']) {
    const arquivo = arquivos[chave];
    if (!arquivo) continue;
    const relatorio = await lerArquivoExcel(arquivo, chave);
    if (resultado[relatorio.tipo]) {
      throw new Error('Dois arquivos do mesmo tipo. Selecione um relatório por anúncio e um por dia.');
    }
    resultado[relatorio.tipo] = relatorio;
  }
  if (!resultado.marketingDia || !resultado.marketingAnuncio) {
    throw new Error('Selecione os dois WidgetExport da Suri, por anúncio e por dia.');
  }
  return resultado;
}
