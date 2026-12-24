import { supabase } from '../lib/supabaseClient';


/* =========================================
   CONSULTAR SITUAÇÃO DO PRÓPRIO ACESSO
========================================= */

export async function consultarSituacaoAcesso() {

  const { data, error } = await supabase.rpc(
    'minha_situacao_acesso'
  );

  if (error) {
    throw new Error(error.message);
  }

  const situacoesValidas = [
    'autorizado',
    'pendente',
    'recusado',
    'bloqueado',
    'email_nao_confirmado',
    'nao_autenticado'
  ];

  if (!situacoesValidas.includes(data)) {

    throw new Error(
      'Não foi possível identificar a situação do acesso.'
    );

  }

  return data;

}


/* =========================================
   LISTAR SOLICITAÇÕES PENDENTES
========================================= */

export async function listarSolicitacoesAcesso() {

  const { data, error } = await supabase.rpc(
    'listar_solicitacoes_acesso'
  );

  if (error) {
    throw new Error(error.message);
  }

  return data || [];

}


/* =========================================
   AUTORIZAR OU RECUSAR SOLICITAÇÃO
========================================= */

export async function decidirSolicitacaoAcesso({

  usuarioId,
  email,
  decisao

}) {

  if (!usuarioId || !email) {

    throw new Error(
      'Usuário ou e-mail não identificado.'
    );

  }

  if (
    decisao !== 'autorizado' &&
    decisao !== 'recusado'
  ) {

    throw new Error('Decisão inválida.');

  }


  const { data, error } = await supabase.rpc(

    'decidir_solicitacao_acesso',

    {
      p_usuario_id: usuarioId,
      p_email: email,
      p_decisao: decisao
    }

  );


  if (error) {
    throw new Error(error.message);
  }

  return data;

}