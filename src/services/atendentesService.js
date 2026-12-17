
import { processarAnalise } from './analiseService';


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

function normalizarTelefone(valor) {
  return String(valor ?? '')
    .replace(/\D/g, '');
}


/* =========================================
   DESEMPENHO POR ATENDENTE
========================================= */

export function gerarDesempenhoAtendentes(
  dadosImportados,
  filtros = {}
) {

  if (!dadosImportados) {
    return null;
  }


  /* CONSIDERAR SOMENTE A TAG ANÚNCIO */

  const analise = processarAnalise(
    dadosImportados,
    {
      dataInicial:
        filtros.dataInicial ||
        dadosImportados.dataInicial,

      dataFinal:
        filtros.dataFinal ||
        dadosImportados.dataFinal,

      tag: 'ANÚNCIO',
      atendente: '',
      status: ''
    }
  );

  const registros = analise.registros || [];

  const grupos = new Map();


  /* =========================================
     AGRUPAR POR ATENDENTE
  ========================================= */

  for (const item of registros) {

    const nomeAtendente = String(
      item.Atendente ?? ''
    ).trim();

    const chave = normalizar(nomeAtendente);

    if (!grupos.has(chave)) {

      grupos.set(chave, {
        nome: nomeAtendente ||
          'Sem atendente informado',

        identificado: Boolean(nomeAtendente),

        clientes: new Set(),

        atendimentos: 0,

        finalizados: 0,

        compras: 0,

        orcamentos: 0,

        inatividade: 0,

        abertos: 0
      });

    }

    const atendente = grupos.get(chave);

    const telefone = normalizarTelefone(
      item['Número']
    );

    const status = normalizar(item.Status);

    const motivo = normalizar(item.Motivo);


    /* TOTAL DE ATENDIMENTOS */

    atendente.atendimentos++;


    /* CLIENTES ÚNICOS */

    if (telefone) {
      atendente.clientes.add(telefone);
    }


    /* ATENDIMENTOS FINALIZADOS */

    if (status === 'finalizado') {

      atendente.finalizados++;


      /* COMPRAS */

      if (
        motivo ===
        'pedido / compra de formula'
      ) {
        atendente.compras++;
      }


      /* ORÇAMENTOS NÃO CONVERTIDOS */

      if (
        motivo ===
        'orcamento de formula - compra nao finalizada'
      ) {
        atendente.orcamentos++;
      }


      /* INATIVIDADE */

      if (
        motivo ===
        'encerrado por inatividade do cliente'
      ) {
        atendente.inatividade++;
      }

    }


    /* SEM ENCERRAMENTO */

    if (status === 'sem encerramento') {
      atendente.abertos++;
    }

  }


  /* =========================================
     CONVERTER OS RESULTADOS
  ========================================= */

  const atendentes = [...grupos.values()]
    .map(item => ({

      nome: item.nome,

      identificado: item.identificado,

      clientes: item.clientes.size,

      atendimentos: item.atendimentos,

      finalizados: item.finalizados,

      compras: item.compras,

      orcamentos: item.orcamentos,

      inatividade: item.inatividade,

      abertos: item.abertos,

      conversao: item.atendimentos > 0
        ? item.compras / item.atendimentos * 100
        : null

    }))
    .sort((a, b) =>
      b.clientes - a.clientes ||
      a.nome.localeCompare(b.nome, 'pt-BR')
    );


  /* =========================================
     RETORNO
  ========================================= */

  return {

    nome: analise.nome,

    dataInicial: analise.dataInicial,

    dataFinal: analise.dataFinal,

    tagEncontrada: analise.tags.some(
      tag => normalizar(tag) === 'anuncio'
    ),

    totalAtendentes: atendentes.filter(
      item => item.identificado
    ).length,

    totalClientes: analise.indicadores.clientes,

    totalAtendimentos:
      analise.indicadores.atendimentos,

    totalCompras: analise.indicadores.compras,

    atendentes

  };
}
