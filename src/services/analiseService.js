
/* =========================================
   NORMALIZAÇÃO DOS DADOS
========================================= */

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function extrairTags(valor) {
  return String(valor ?? '')
    .split(',')
    .map(tag => tag.trim())
    .filter(Boolean);
}


/* =========================================
   TRATAMENTO DAS DATAS
========================================= */

function converterDataISO(valor) {

  const texto = String(valor ?? '').trim();

  const br = texto.match(
    /^(\d{2})\/(\d{2})\/(\d{4})(?:\s|$)/
  );

  const iso = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T|\s|$)/
  );

  if (!br && !iso) return null;

  const [ano, mes, dia] = br
    ? [br[3], br[2], br[1]]
    : iso.slice(1);

  const data = new Date(
    Number(ano),
    Number(mes) - 1,
    Number(dia)
  );

  if (
    data.getFullYear() !== Number(ano) ||
    data.getMonth() !== Number(mes) - 1 ||
    data.getDate() !== Number(dia)
  ) {
    return null;
  }

  return `${ano}-${mes}-${dia}`;
}

function dentroDoPeriodo(
  data,
  { dataInicial, dataFinal }
) {
  return Boolean(
    data &&
    data >= dataInicial &&
    data <= dataFinal
  );
}


/* =========================================
   OPÇÕES DOS FILTROS
========================================= */

function valoresUnicos(valores) {

  const mapa = new Map();

  for (const valor of valores) {

    const texto = String(valor ?? '').trim();

    if (texto && !mapa.has(normalizar(texto))) {
      mapa.set(normalizar(texto), texto);
    }

  }

  return [...mapa.values()].sort(
    (a, b) => a.localeCompare(b, 'pt-BR')
  );
}

export function obterOpcoesFiltros(relatorios) {

  const dados = relatorios.atendimentos?.dados || [];

  return {
    tags: valoresUnicos(
      dados.flatMap(item => extrairTags(item.Tags))
    ),

    atendentes: valoresUnicos(
      dados.map(item => item.Atendente)
    ),

    status: valoresUnicos(
      dados.map(item => item.Status)
    )
  };
}


/* =========================================
   REMOVER PROTOCOLOS DUPLICADOS
========================================= */

function semDuplicidade(dados) {

  const protocolos = new Map();

  for (const item of dados) {

    const protocolo = String(
      item.Protocolo ?? ''
    ).trim();

    if (protocolo) {
      protocolos.set(protocolo, item);
    }

  }

  return [...protocolos.values()];
}


/* =========================================
   FILTRAR ATENDIMENTOS
========================================= */

function filtrarAtendimentos(dados, filtros) {

  return dados.filter(item => {

    const data = converterDataISO(
      item['Data Inicial']
    );

    if (!dentroDoPeriodo(data, filtros)) {
      return false;
    }

    if (
      filtros.tag &&
      !extrairTags(item.Tags).some(
        tag => normalizar(tag) === normalizar(filtros.tag)
      )
    ) {
      return false;
    }

    if (
      filtros.atendente &&
      normalizar(item.Atendente) !==
      normalizar(filtros.atendente)
    ) {
      return false;
    }

    if (
      filtros.status &&
      normalizar(item.Status) !==
      normalizar(filtros.status)
    ) {
      return false;
    }

    return true;

  });
}


/* =========================================
   MOTIVOS DE ENCERRAMENTO
========================================= */

const MOTIVOS = {
  compra: normalizar(
    'Pedido / Compra de fórmula'
  ),

  orcamento: normalizar(
    'Orçamento de fórmula - Compra não finalizada'
  ),

  inatividade: normalizar(
    'Encerrado por inatividade do cliente'
  )
};

const CORES = {
  'sem encerramento': '#94a3b8',
  'atendimento por telefone ou presencial': '#365f8e',
  [MOTIVOS.inatividade]: '#c45c5c',
  [MOTIVOS.orcamento]: '#ae945b',
  [MOTIVOS.compra]: '#24966c',
  'prazo / entrega / retirada de pedido': '#8b85b7'
};


/* =========================================
   AGRUPAR MOTIVOS
========================================= */

function agruparMotivos(atendimentos) {

  const grupos = new Map();

  for (const item of atendimentos) {

    const motivo =
      normalizar(item.Status) === 'sem encerramento'
        ? 'Sem encerramento'
        : String(item.Motivo ?? '').trim()
          || 'Motivo não informado';

    const chave = normalizar(motivo);

    if (!grupos.has(chave)) {

      grupos.set(chave, {
        motivo,
        quantidade: 0,
        cor: CORES[chave]
      });

    }

    grupos.get(chave).quantidade++;
  }

  return [...grupos.values()].sort(
    (a, b) => b.quantidade - a.quantidade
  );
}


/* =========================================
   CONVERTER QUANTIDADES
========================================= */

function quantidadeInteira(valor) {

  const texto = String(valor ?? '').trim();

  if (
    !/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,0+)?$/.test(texto)
  ) {
    return null;
  }

  const numero = Number(
    texto.replace(/\./g, '').replace(',', '.')
  );

  return Number.isSafeInteger(numero) && numero >= 0
    ? numero
    : null;
}


/* =========================================
   MARKETING POR DIA
========================================= */

function processarMarketingDia(relatorio, filtros) {

  const grupos = new Map();

  let linhasInvalidas = 0;

  for (const item of relatorio?.dados || []) {

    const data = converterDataISO(item.Data);

    const quantidade = quantidadeInteira(
      item['Total no dia']
    );

    if (!data || quantidade === null) {
      linhasInvalidas++;
      continue;
    }

    if (!dentroDoPeriodo(data, filtros)) {
      continue;
    }

    grupos.set(
      data,
      (grupos.get(data) || 0) + quantidade
    );
  }

  const contatosPorDia = [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, quantidade]) => ({
      data,
      dia: data.split('-').reverse().join('/'),
      quantidade
    }));

  const diasEsperados = (
    Date.parse(filtros.dataFinal) -
    Date.parse(filtros.dataInicial)
  ) / 86400000 + 1;

  return {
    total: contatosPorDia.length
      ? contatosPorDia.reduce(
          (soma, item) => soma + item.quantidade,
          0
        )
      : null,

    contatosPorDia,
    linhasInvalidas,

    diasSemRegistro: relatorio
      ? Math.max(
          0,
          diasEsperados - contatosPorDia.length
        )
      : null
  };
}


/* =========================================
   PROCESSAMENTO PRINCIPAL DA ANÁLISE
========================================= */

export function processarAnalise(
  dadosImportados,
  filtros = {}
) {

  const relatorios = dadosImportados.relatorios;

  const filtrosAtivos = {
    dataInicial: dadosImportados.dataInicial,
    dataFinal: dadosImportados.dataFinal,
    tag: '',
    atendente: '',
    status: '',
    ...filtros
  };

  if (
    !filtrosAtivos.dataInicial ||
    !filtrosAtivos.dataFinal ||
    filtrosAtivos.dataInicial > filtrosAtivos.dataFinal ||
    filtrosAtivos.dataInicial < dadosImportados.dataInicial ||
    filtrosAtivos.dataFinal > dadosImportados.dataFinal
  ) {

    throw new Error(
      'Selecione um período válido dentro do intervalo da análise.'
    );

  }

  const dados = relatorios.atendimentos?.dados || [];

  const unicos = semDuplicidade(dados);

  const atendimentos = filtrarAtendimentos(
    unicos,
    filtrosAtivos
  );


  /* CLIENTES ÚNICOS */

  const clientes = new Set(
    atendimentos
      .map(item =>
        String(item['Número'] ?? '').replace(/\D/g, '')
      )
      .filter(Boolean)
  );


  /* ATENDIMENTOS FINALIZADOS */

  const finalizados = atendimentos.filter(
    item => normalizar(item.Status) === 'finalizado'
  );


  /* COMPRAS DE FÓRMULA */

  const compras = finalizados.filter(
    item => normalizar(item.Motivo) === MOTIVOS.compra
  );


  /* ORÇAMENTOS NÃO CONVERTIDOS */

  const orcamentos = finalizados.filter(
    item => normalizar(item.Motivo) === MOTIVOS.orcamento
  );


  /* INATIVIDADE */

  const inatividade = finalizados.filter(
    item => normalizar(item.Motivo) === MOTIVOS.inatividade
  );


  /* SEM ENCERRAMENTO */

  const abertos = atendimentos.filter(
    item => normalizar(item.Status) === 'sem encerramento'
  );


  /* MARKETING */

  const marketing = processarMarketingDia(
    relatorios.marketingDia,
    filtrosAtivos
  );

  const semProtocolo = dados.filter(
    item => !String(item.Protocolo ?? '').trim()
  ).length;


  /* RESULTADO FINAL */

  return {

    nome: dadosImportados.nome,

    dataInicial: filtrosAtivos.dataInicial,
    dataFinal: filtrosAtivos.dataFinal,

    periodoImportado: {
      inicio: dadosImportados.dataInicial,
      fim: dadosImportados.dataFinal
    },

    filtros: filtrosAtivos,

    ...obterOpcoesFiltros(relatorios),

    indicadores: {
      clicks: marketing.total,

      atendimentos: atendimentos.length,

      clientes: clientes.size,

      finalizados: finalizados.length,

      compras: compras.length,

      conversao: atendimentos.length
        ? compras.length / atendimentos.length * 100
        : null,

      orcamentos: orcamentos.length,

      inatividade: inatividade.length,

      abertos: abertos.length
    },

    contatosPorDia: marketing.contatosPorDia,

    motivos: agruparMotivos(atendimentos),

    registros: atendimentos,

    registrosSemData: unicos.filter(
      item => !converterDataISO(item['Data Inicial'])
    ).length,

    registrosSemProtocolo: semProtocolo,

    registrosDuplicados:
      dados.length - semProtocolo - unicos.length,

    marketingDiasSemRegistro: marketing.diasSemRegistro,

    marketingLinhasInvalidas: marketing.linhasInvalidas
  };
}
