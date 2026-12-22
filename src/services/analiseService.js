import { gerarDesempenhoAnuncios } from './anunciosService.js';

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

export function normalizarTelefone(valor) {
  const numero = String(valor ?? '').replace(/\D/g, '');
  return /^55\d{10,11}$/.test(numero) ? numero.slice(2) : numero;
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

function extrairTags(item) {
  return String(item.Tags ?? '').split(/[,;|\n]/).map(tag => tag.trim()).filter(Boolean);
}

export function tagInicial(relatorios) {
  return obterOpcoesFiltros(relatorios).tags.find(tag => normalizar(tag) === 'anuncio') || '';
}

export function obterOpcoesFiltros(relatorios) {

  const dados = relatorios.atendimentos?.dados || [];

  return {
    tags: valoresUnicos(dados.flatMap(extrairTags)),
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
      item['Data de Solicitação']
    );

    if (!dentroDoPeriodo(data, filtros)) {
      return false;
    }


    if (filtros.tag && !extrairTags(item).some(tag => normalizar(tag) === normalizar(filtros.tag))) {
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

export function classificarAtendimento(item) {
  const status = normalizar(item.Status);
  if (status === 'em atendimento') return 'emAtendimento';
  if (status === 'esperando atendimento') return 'esperandoAtendimento';
  if (status === 'sem encerramento') return 'abertos';
  if (status === 'finalizado') {
    const motivo = normalizar(item.Motivo);
    if (motivo === MOTIVOS.compra) return 'compras';
    if (motivo === MOTIVOS.orcamento) return 'orcamentos';
    if (motivo === MOTIVOS.inatividade) return 'inatividade';
  }
  return 'outros';
}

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
   EXTRATO CLICK TO WHATSAPP
========================================= */

function processarCTWA(relatorio, filtros) {
  const grupos = new Map();


  let linhasInvalidas = 0;

  for (const item of relatorio?.dados || []) {

    const data = converterDataISO(item.Data);

    const texto = String(item['Total no dia'] ?? '').trim();
    const quantidade = Number(texto);
    if (!data || !texto || !Number.isSafeInteger(quantidade) || quantidade < 0) {
      linhasInvalidas++;
      continue;
    }

    if (!dentroDoPeriodo(data, filtros)) {
      continue;
    }

    grupos.set(data, (grupos.get(data) || 0) + quantidade);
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
    total: relatorio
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

  const marketing = processarCTWA(relatorios.marketingDia, filtrosAtivos);
  const whatsapp = unicos.filter(item =>
    normalizar(item['Tipo do Canal']) === 'whatsapp'
  );
  const atendimentos = filtrarAtendimentos(
    whatsapp,
    filtrosAtivos
  );


  /* CLIENTES ÚNICOS */

  const clientes = new Set(
    atendimentos
      .map(item => normalizarTelefone(item.Número))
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
      contatosAnuncio: gerarDesempenhoAnuncios(dadosImportados)?.totalContatos ?? null,

      atendimentos: atendimentos.length,

      clientes: clientes.size,

      finalizados: finalizados.length,

      compras: compras.length,

      conversao: atendimentos.length
        ? compras.length / atendimentos.length * 100
        : null,

      orcamentos: orcamentos.length,

      inatividade: inatividade.length,

      emAtendimento: atendimentos.filter(
        item => normalizar(item.Status) === 'em atendimento'
      ).length,
      esperandoAtendimento: atendimentos.filter(
        item => normalizar(item.Status) === 'esperando atendimento'
      ).length,
      abertos: abertos.length
    },

    contatosPorDia: marketing.contatosPorDia,

    motivos: agruparMotivos(atendimentos),

    registros: atendimentos,

    registrosSemData: whatsapp.filter(
      item => !converterDataISO(item['Data de Solicitação'])
    ).length,

    registrosSemProtocolo: semProtocolo,

    registrosDuplicados:
      dados.length - semProtocolo - unicos.length,

    marketingDiasSemRegistro: marketing.diasSemRegistro,

    marketingLinhasInvalidas: marketing.linhasInvalidas
  };
}
