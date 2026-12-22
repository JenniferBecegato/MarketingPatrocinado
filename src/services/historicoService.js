import { linhasProtocolos, linhasCriativos } from './relatoriosService.js';
import { classificarAtendimento, normalizarTelefone } from './analiseService.js';

import { gerarDesempenhoAnuncios } from './anunciosService.js';

const CHAVE = 'campos.analytics.historico.v1';
const VERSAO = 1;

const CAMPOS_INDICADORES = [
  'clicks',
  'contatosPorAnuncio',
  'atendimentos',
  'clientes',
  'finalizados',
  'compras',
  'conversao',
  'orcamentos',
  'inatividade',
  'emAtendimento',
  'esperandoAtendimento',
  'abertos',
  'totalEmAberto',
  'outrosStatus'
];

function texto(valor) {
  return String(valor ?? '').trim();
}

function normalizar(valor) {
  return texto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function numeroOuNulo(valor) {
  return typeof valor === 'number' && Number.isFinite(valor)
    ? valor
    : null;
}

/* Os números de telefone são usados apenas em memória para contar
   clientes distintos por atendente. Nunca são incluídos no histórico. */

function resumirAtendentes(registros) {
  const grupos = new Map();

  for (const item of registros || []) {
    const nome = texto(item.Atendente);
    const chave = normalizar(nome);

    if (!grupos.has(chave)) {
      grupos.set(chave, {
        nome: nome || 'Sem atendente informado',
        clientes: new Set(),
        atendimentos: 0,
        finalizados: 0,
        compras: 0,
        orcamentos: 0,
        inatividade: 0,
        emAtendimento: 0,
        esperandoAtendimento: 0,
        abertos: 0,
        outros: 0
      });
    }

    const grupo = grupos.get(chave);
    const telefone = normalizarTelefone(item.Número);

    grupo.atendimentos++;

    if (telefone) grupo.clientes.add(telefone);

    if (normalizar(item.Status) === 'finalizado') {
      grupo.finalizados++;
    }

    const categoria = classificarAtendimento(item);

    if (Object.hasOwn(grupo, categoria)) {
      grupo[categoria]++;
    }
  }

  return [...grupos.values()]
    .map(grupo => ({
      nome: grupo.nome,
      clientes: grupo.clientes.size,
      atendimentos: grupo.atendimentos,
      finalizados: grupo.finalizados,
      compras: grupo.compras,
      orcamentos: grupo.orcamentos,
      inatividade: grupo.inatividade,
      emAtendimento: grupo.emAtendimento,
      esperandoAtendimento: grupo.esperandoAtendimento,
      abertos: grupo.abertos,
      outros: grupo.outros,
      conversao: grupo.atendimentos
        ? grupo.compras / grupo.atendimentos * 100
        : null
    }))
    .sort((a, b) =>
      b.clientes - a.clientes ||
      a.nome.localeCompare(b.nome, 'pt-BR')
    );
}


// A planilha por anúncio não tem datas individuais.
// Só guardar o detalhamento quando o serviço de análise
// disponibilizou o total.

function resumirAnuncios(analise, dadosImportados) {
  const totalEsperado = numeroOuNulo(
    analise.indicadores.contatosAnuncio ?? analise.indicadores.contatosPorAnuncio
  );

  const linhas =
    dadosImportados?.relatorios?.marketingAnuncio?.dados;

  if (
    totalEsperado === null ||
    !Array.isArray(linhas)
  ) {
    return null;
  }

  const grupos = new Map();

  for (const item of linhas) {
    const id = texto(item['Anúncio']);
    const valor = texto(item.Contatos);

    if (
      !id ||
      !/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,0+)?$/.test(valor)
    ) {
      continue;
    }

    const contatos = Number(
      valor.replace(/\./g, '').replace(',', '.')
    );

    if (
      !Number.isSafeInteger(contatos) ||
      contatos < 0
    ) {
      continue;
    }

    grupos.set(id, (grupos.get(id) || 0) + contatos);
  }

  const resultado = [...grupos.entries()]
    .map(([id, contatos]) => ({
      id,
      contatos
    }))
    .sort((a, b) =>
      b.contatos - a.contatos ||
      a.id.localeCompare(b.id)
    );

  return resultado.reduce(
    (soma, item) => soma + item.contatos, 0
  ) === totalEsperado
    ? resultado
    : null;
}


export function criarRegistroHistorico(
  analise,
  dadosImportados = null
) {
  if (
    !analise?.indicadores ||
    !analise.dataInicial ||
    !analise.dataFinal
  ) {
    throw new Error(
      'Importe e processe uma análise antes de salvar.'
    );
  }

  const publicidade = dadosImportados && gerarDesempenhoAnuncios(dadosImportados);
  const origem = analise.indicadores;
  const indicadores = Object.fromEntries(
    CAMPOS_INDICADORES.map(campo => [
      campo,
      numeroOuNulo(analise.indicadores[campo])
    ])
  );

  indicadores.contatosPorAnuncio = numeroOuNulo(
    origem.contatosAnuncio ?? origem.contatosPorAnuncio
  );
  if (indicadores.totalEmAberto == null &&
      [origem.emAtendimento, origem.esperandoAtendimento, origem.abertos].every(Number.isFinite)) {
    indicadores.totalEmAberto = origem.emAtendimento + origem.esperandoAtendimento + origem.abertos;
  }

  return {
    versao: VERSAO,

    id: globalThis.crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(36).slice(2)}`,

    nome: texto(analise.nome) || 'Análise sem nome',

    salvoEm: new Date().toISOString(),

    dataInicial: analise.dataInicial,

    dataFinal: analise.dataFinal,

    criterioData:
      analise.criterioData || 'Data de Solicitação',

    filtros: {
      tag: texto(analise.filtros?.tag),
      atendente: texto(analise.filtros?.atendente),
      status: texto(analise.filtros?.status)
    },

    indicadores,

    motivos: (analise.motivos || []).map(item => ({
      motivo: texto(item.motivo),
      quantidade: numeroOuNulo(item.quantidade),
      cor: texto(item.cor)
    })),

    contatosPorDia: (analise.contatosPorDia || []).map(item => ({
      data: texto(item.data),
      dia: texto(item.dia),
      quantidade: numeroOuNulo(item.quantidade)
    })),

    atendentes: resumirAtendentes(analise.registros),

    anuncios: resumirAnuncios(analise, dadosImportados),

    detalhesExcel: {
      linhasProtocolos: linhasProtocolos(analise.registros),
      linhasCriativos: linhasCriativos(publicidade?.registros)
    },

    resumoAnuncios: publicidade ? {
      anuncios: publicidade.anuncios,
      plataformas: publicidade.plataformas,
      totalAnuncios: publicidade.totalAnuncios,
      totalContatos: publicidade.totalContatos,
      totalCriativos: publicidade.totalCriativos,
      registrosInvalidos: publicidade.registrosInvalidos
    } : null,

    conferencias: {
      registrosSemProtocolo: numeroOuNulo(analise.registrosSemProtocolo),
      registrosDuplicados: numeroOuNulo(analise.registrosDuplicados),
      marketingLinhasInvalidas: numeroOuNulo(analise.marketingLinhasInvalidas),
      diferencaMarketing:
        numeroOuNulo(analise.diferencaMarketing),

      diferencaAnunciosTag:
        numeroOuNulo(analise.diferencaAnunciosTag),

      registrosSemData:
        numeroOuNulo(analise.registrosSemData),

      marketingDiasSemRegistro:
        numeroOuNulo(analise.marketingDiasSemRegistro),

      marketingPeriodoDivergente:
        Boolean(analise.marketingPeriodoDivergente),

      marketingAnuncioLinhasInvalidas:
        numeroOuNulo(analise.marketingAnuncioLinhasInvalidas)
    }
  };
}


function obterStorage(storage) {
  try {
    const destino = storage || globalThis.localStorage;

    if (!destino) {
      throw new Error('Indisponível');
    }

    return destino;

  } catch {
    throw new Error(
      'O armazenamento local do navegador está indisponível.'
    );
  }
}


export function listarHistorico(storage) {
  const destino = obterStorage(storage);

  let bruto;

  try {
    bruto = destino.getItem(CHAVE);

  } catch {
    throw new Error(
      'Não foi possível acessar o histórico no navegador.'
    );
  }

  if (!bruto) return [];

  try {
    const dados = JSON.parse(bruto);

    if (
      !Array.isArray(dados) ||
      dados.some(item =>
        !item ||
        item.versao !== VERSAO ||
        typeof item.id !== 'string' ||
        typeof item.nome !== 'string' ||
        !item.salvoEm ||
        !item.indicadores ||
        !item.filtros ||
        !Array.isArray(item.motivos) ||
        !Array.isArray(item.atendentes) ||
        !Array.isArray(item.contatosPorDia)
      )
    ) {
      throw new Error('Formato inválido');
    }

    return dados.sort(
      (a, b) => b.salvoEm.localeCompare(a.salvoEm)
    );

  } catch {
    // Não sobrescrever um histórico corrompido silenciosamente.
    throw new Error(
      'Não foi possível ler o histórico salvo. Os dados existentes foram preservados.'
    );
  }
}


function gravarHistorico(itens, storage) {
  const destino = obterStorage(storage);

  try {
    destino.setItem(
      CHAVE,
      JSON.stringify(itens)
    );

  } catch {
    throw new Error(
      'Não foi possível salvar. Verifique o espaço e as permissões do navegador.'
    );
  }
}


export function salvarAnaliseNoHistorico(
  analise,
  dadosImportados,
  storage
) {
  const itens = listarHistorico(storage);

  const registro = criarRegistroHistorico(
    analise,
    dadosImportados
  );

  // Uma nova extração é uma nova fotografia:
  // não substituir nem somar análises anteriores
  // que tenham o mesmo intervalo.

  const atualizado = [
    registro,
    ...itens
  ];

  gravarHistorico(atualizado, storage);

  return {
    registro,
    historico: atualizado
  };
}


export function excluirAnaliseDoHistorico(id, storage) {
  const itens = listarHistorico(storage);

  const atualizado = itens.filter(
    item => item.id !== id
  );

  gravarHistorico(atualizado, storage);

  return atualizado;
}


export function formatarDataHistorico(valor) {
  if (!valor) return '—';

  const iso = texto(valor).match(
    /^(\d{4})-(\d{2})-(\d{2})$/
  );

  return iso
    ? `${iso[3]}/${iso[2]}/${iso[1]}`
    : texto(valor);
}


export function formatarSalvoEm(valor) {
  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return '—';

  return data.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo'
  });
}
