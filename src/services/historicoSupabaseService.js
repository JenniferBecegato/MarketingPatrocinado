import { supabase } from '../lib/supabaseClient';

import {
  criarRegistroHistorico
} from './historicoService';


/* =========================================
   VERIFICAR AUTORIZAÇÃO
========================================= */

async function verificarAcesso() {

  const { data, error } = await supabase.rpc(
    'colaborador_campos_autorizado'
  );

  if (error) {

    throw new Error(error.message);

  }

  if (data !== true) {

    throw new Error(
      'Você não possui autorização para acessar o histórico.'
    );

  }

}


/* =========================================
   CONVERTER REGISTRO DO BANCO DE DADOS
========================================= */

function converterRegistro(item) {

  const resultado = item.resultado || {};

  return {

    id: item.id,

    versao: item.versao,

    nome: item.nome,

    dataInicial: item.data_inicial,

    dataFinal: item.data_final,

    criterioData: item.criterio_data,

    salvoEm: item.salvo_em,

    registradoEm: item.registrado_em,

    criadoPor: item.criado_por,

    autorNome:
      item.autor_nome || 'Não identificado',

    autorSetor:
      item.autor_setor || 'Não informado',

    filtros: resultado.filtros || {},

    indicadores: resultado.indicadores || {},

    motivos: resultado.motivos || [],

    contatosPorDia:
      resultado.contatosPorDia || [],

    atendentes: resultado.atendentes || [],

    anuncios: resultado.anuncios || null,

    conferencias: resultado.conferencias || {}

  };

}


/* =========================================
   SALVAR ANÁLISE NO SUPABASE
========================================= */

export async function salvarAnaliseNoSupabase(

  analise,

  dadosImportados

) {


  /* VERIFICAR PERMISSÃO */

  await verificarAcesso();


  /* ORGANIZAR OS RESULTADOS */

  const registro = criarRegistroHistorico(

    analise,

    dadosImportados

  );


  /* SELECIONAR SOMENTE DADOS CONSOLIDADOS */

  const resultado = {

    filtros: registro.filtros,

    indicadores: registro.indicadores,

    motivos: registro.motivos,

    contatosPorDia: registro.contatosPorDia,

    atendentes: registro.atendentes,

    anuncios: registro.anuncios,

    conferencias: registro.conferencias

  };


  /* SALVAR NO BANCO */

  const { data, error } = await supabase.rpc(

    'salvar_analise_campos',

    {

      p_id: registro.id,

      p_nome: registro.nome,

      p_data_inicial: registro.dataInicial,

      p_data_final: registro.dataFinal,

      p_criterio_data: registro.criterioData,

      p_versao: registro.versao,

      p_resultado: resultado

    }

  );


  if (error) {

    throw new Error(error.message);

  }


  if (!data) {

    throw new Error(
      'Não foi possível confirmar o salvamento da análise.'
    );

  }


  return data;

}


/* =========================================
   LISTAR HISTÓRICO COMPARTILHADO
========================================= */

export async function listarHistoricoSupabase() {

  await verificarAcesso();


  const registros = [];

  const tamanhoPagina = 200;

  let inicio = 0;


  while (true) {

    const { data, error } = await supabase

      .from('analises')

      .select(`

        id,

        nome,

        data_inicial,

        data_final,

        criterio_data,

        salvo_em,

        registrado_em,

        criado_por,

        autor_nome,

        autor_setor,

        versao,

        resultado

      `)

      .order('salvo_em', {
        ascending: false
      })

      .order('id', {
        ascending: false
      })

      .range(
        inicio,
        inicio + tamanhoPagina - 1
      );


    if (error) {

      throw new Error(error.message);

    }


    const pagina = data || [];


    registros.push(...pagina);


    if (pagina.length < tamanhoPagina) {

      break;

    }


    inicio += tamanhoPagina;

  }


  /* EVITAR REGISTROS DUPLICADOS */

  const registrosUnicos = [

    ...new Map(

      registros.map(item => [
        item.id,
        item
      ])

    ).values()

  ];


  return registrosUnicos.map(
    converterRegistro
  );

}


/* =========================================
   EXCLUIR ANÁLISE DO HISTÓRICO
========================================= */

export async function excluirAnaliseSupabase(id) {

  if (!id) {

    throw new Error(
      'Análise não identificada.'
    );

  }


  await verificarAcesso();


  const { data, error } = await supabase

    .from('analises')

    .delete()

    .eq('id', id)

    .select('id');


  if (error) {

    throw new Error(error.message);

  }


  if (!data?.length) {

    throw new Error(

      'A análise não foi encontrada ou você ' +
      'não possui permissão para excluí-la.'

    );

  }


  return true;

}