import { exportarPDF, identificarRelatorio, montarRelatorio, exportarExcel } from './relatoriosService.js';

export function prepararHistorico(r) {
  const i = r.indicadores;
  const periodo = { nome: r.nome, dataInicial: r.dataInicial, dataFinal: r.dataFinal };
  const analise = {
    ...periodo,
    ...r.conferencias,
    filtros: r.filtros,
    indicadores: { ...i, contatosAnuncio: i.contatosPorAnuncio },
    contatosPorDia: r.contatosPorDia,
    motivos: r.motivos,
    resumoAtendentes: {
      ...periodo,
      totalAtendentes: r.atendentes.filter(a => a.nome !== 'Sem atendente informado').length,
      totalClientes: i.clientes,
      totalAtendimentos: i.atendimentos,
      totalCompras: i.compras,
      atendentes: r.atendentes
    }
  };
  const secoes = ['resumo', 'conversoes', 'atendentes'];
  // Registros antigos só têm os totais por anúncio, sem dados de criativos.
  if (r.resumoAnuncios || r.anuncios?.length) {
    analise.resumoAnuncios = {
      ...periodo,
      registros: [],
      ...(r.resumoAnuncios ?? {
        totalAnuncios: r.anuncios.length,
        totalContatos: i.contatosPorAnuncio,
        plataformas: [],
        anuncios: r.anuncios.map(a => ({
          ...a, identificado: true,
          percentual: i.contatosPorAnuncio ? a.contatos * 100 / i.contatosPorAnuncio : null
        }))
      })
    };
    secoes.push('anuncios');
  }
  return { analise, secoes };
}

export function baixarHistorico(registro, formato) {
  const nome = registro.nome.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 90);
  const base = [nome, registro.dataInicial, registro.dataFinal].join('_');
  if (formato === 'pdf') {
    const opcoes = prepararHistorico(registro);
    const identificacao = identificarRelatorio(base, opcoes.analise);
    return exportarPDF({ nome: base, identificacao }, opcoes);
  }
  return exportarExcel(montarExcelHistorico(registro));
}

export function montarExcelHistorico(registro) {
  const opcoes = prepararHistorico(registro);
  const relatorio = montarRelatorio({
    ...opcoes,
    nome: registro.nome,
    detalhes: registro.detalhesExcel
  });
  if (!registro.detalhesExcel) {
    relatorio.avisos.push('Este histórico antigo não contém protocolos individuais nem detalhes de criativos.');
    if (!registro.resumoAnuncios) {
      relatorio.avisos.push('Os tipos de links e as quantidades de criativos não foram salvos nesta análise.');
    }
  }
  return relatorio;
}
