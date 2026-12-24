import { useEffect, useState } from 'react';

import {
  LoaderCircle,
  ShieldAlert
} from 'lucide-react';

import { supabase } from '../lib/supabaseClient';

import Login from '../pages/Login';

import '../styles/Login.css';


function obterPerfil(...fontes) {
  function primeiro(...campos) {
    for (const fonte of fontes) {
      for (const campo of campos) {
        const valor = fonte?.[campo];
        if (typeof valor === 'string' && valor.trim()) return valor.trim();
      }
    }
    return '';
  }
  return {
    nome: primeiro('nome', 'nome_completo', 'full_name', 'display_name', 'name'),
    setor: primeiro('setor', 'departamento', 'department')
  };
}

function AcessoProtegido({ children }) {

  const [sessao, setSessao] =
    useState(undefined);

  const [permissao, setPermissao] =
    useState(null);

  const [tentativa, setTentativa] =
    useState(0);


  /* =========================================
     MONITORAR AUTENTICAÇÃO
  ========================================= */

  useEffect(() => {

    const { data } =
      supabase.auth.onAuthStateChange(

        (evento, sessaoAtual) => {

          setSessao(sessaoAtual);

        }

      );

    return () => {

      data.subscription.unsubscribe();

    };

  }, []);


  /* =========================================
     VERIFICAR AUTORIZAÇÃO
  ========================================= */

  const usuarioId = sessao?.user?.id;

  useEffect(() => {

    let cancelado = false;

    setPermissao(null);

    if (!usuarioId) return;

    async function verificarPermissao() {

      try {

        const { data, error } =
          await supabase

            .from('usuarios_autorizados')

            .select('*')

            .eq('usuario_id', usuarioId)

            .maybeSingle();

        if (error) throw error;

        if (cancelado) return;

        const autorizado = Boolean(

          data?.ativo &&

          ['admin', 'analista'].includes(
            data.papel
          )

        );

        let perfil = {};
        if (autorizado) {
          const { data: atual } = await supabase.auth.getUser().catch(() => ({ data: null }));
          if (cancelado) return;
          const meta = atual?.user?.id === usuarioId ? atual.user.user_metadata : {};
          perfil = obterPerfil(meta, data);
        }

        setPermissao({

          perfil,

          usuarioId,

          autorizado,

          papel: data?.papel || null,

          erro: ''

        });

      } catch {

        if (cancelado) return;

        setPermissao({

          usuarioId,

          autorizado: false,

          papel: null,

          erro:
            'Não foi possível verificar sua autorização.'

        });

      }

    }

    verificarPermissao();

    return () => {

      cancelado = true;

    };

  }, [usuarioId, tentativa]);


  /* =========================================
     ENCERRAR SESSÃO
  ========================================= */

  async function sair() {

    try {

      const { error } =
        await supabase.auth.signOut({

          scope: 'local'

        });

      if (error) throw error;

    } catch {

      window.alert(
        'Não foi possível confirmar o encerramento ' +
        'da sessão no servidor.'
      );

    }

  }


  /* =========================================
     SEM AUTENTICAÇÃO
  ========================================= */

  if (sessao === null) {

    return <Login />;

  }


  /* =========================================
     CARREGAMENTO
  ========================================= */

  if (

    sessao === undefined ||

    !permissao ||

    permissao.usuarioId !== usuarioId

  ) {

    return (

      <div className="login-container">

        <div className="login-status">

          <LoaderCircle
            size={32}
            className="login-spinner"
          />

          <p>Verificando acesso...</p>

        </div>

      </div>

    );

  }


  /* =========================================
     USUÁRIO NÃO AUTORIZADO
  ========================================= */

  if (!permissao.autorizado) {

    return (

      <div className="login-container">

        <div className="login-status">

          <ShieldAlert size={38} />

          <h2>Acesso restrito</h2>

          <p>

            {permissao.erro ||

              'Seu usuário não possui autorização ' +
              'para acessar o Campos Analytics.'}

          </p>

          {permissao.erro && (

            <button

              className="login-submit"

              onClick={() => {

                setPermissao(null);

                setTentativa(
                  anterior => anterior + 1
                );

              }}

            >

              Tentar novamente

            </button>

          )}

          <button

            className="login-submit"

            onClick={sair}

          >

            Sair

          </button>

        </div>

      </div>

    );

  }


  /* =========================================
     ACESSO AUTORIZADO
  ========================================= */

  return children({

    usuario: {
      ...sessao.user,
      perfil: obterPerfil(permissao.perfil, sessao.user.user_metadata)
    },

    atualizarPerfil: perfil => setPermissao(anterior =>
      anterior?.usuarioId === usuarioId ? { ...anterior, perfil } : anterior
    ),

    papel: permissao.papel,

    onSair: sair

  });

}

export default AcessoProtegido;
