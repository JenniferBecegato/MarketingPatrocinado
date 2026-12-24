import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useId
} from 'react';

import {
  Bell,
  Users,
  UserRound,
  Check,
  X,
  LoaderCircle,
  RefreshCw,
  Inbox
} from 'lucide-react';

import {
  listarSolicitacoesAcesso,
  decidirSolicitacaoAcesso
} from '../services/autorizacaoService';

import '../styles/SolicitacoesAcesso.css';


/* =========================================
   FORMATAR DATA DA SOLICITAÇÃO
========================================= */

function formatarData(valor) {

  if (!valor) return 'Data não informada';

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return 'Data não informada';
  }

  const dia = data.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo'
  });

  const hora = data.toLocaleTimeString('pt-BR', {

    hour: '2-digit',

    minute: '2-digit',

    timeZone: 'America/Sao_Paulo'

  });

  return `${dia} às ${hora}`;

}


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function SolicitacoesAcesso() {

  const modalRef = useRef(null);

  const montadoRef = useRef(false);

  const ocupadoRef = useRef(false);

  const requisicaoRef = useRef(0);

  const tituloId = useId();


  /* ESTADOS */

  const [solicitacoes, setSolicitacoes] =
    useState([]);

  const [carregando, setCarregando] =
    useState(true);

  const [processando, setProcessando] =
    useState(null);

  const [erroConsulta, setErroConsulta] =
    useState('');

  const [erroAcao, setErroAcao] =
    useState('');

  const [aviso, setAviso] =
    useState('');


  const quantidade = solicitacoes.length;


  /* =========================================
     CARREGAR SOLICITAÇÕES
  ========================================= */

  const carregarSolicitacoes = useCallback(

    async (silencioso = false) => {

      if (ocupadoRef.current) return;

      const requisicao = ++requisicaoRef.current;

      if (!silencioso) {

        setCarregando(true);

      }

      try {

        const dados =
          await listarSolicitacoesAcesso();

        if (
          !montadoRef.current ||
          requisicao !== requisicaoRef.current
        ) return;

        setSolicitacoes(dados);

        setErroConsulta('');

      } catch (error) {

        if (
          !montadoRef.current ||
          requisicao !== requisicaoRef.current
        ) return;

        setErroConsulta(error.message);

      } finally {

        if (
          montadoRef.current &&
          requisicao === requisicaoRef.current
        ) {

          setCarregando(false);

        }

      }

    },

    []

  );


  /* =========================================
     ATUALIZAÇÃO AUTOMÁTICA
  ========================================= */

  useEffect(() => {

    montadoRef.current = true;

    const periodo = 30_000;
    let proximaConsulta;
    let temporizador;

    function consultar(silencioso = true) {
      proximaConsulta = Date.now() + periodo;
      temporizador = setTimeout(consultar, periodo);
      carregarSolicitacoes(silencioso);
    }

    function aoRetomar() {
      if (document.hidden || Date.now() < proximaConsulta) return;
      clearTimeout(temporizador);
      consultar();
    }

    consultar(false);
    document.addEventListener('visibilitychange', aoRetomar);


    return () => {

      montadoRef.current = false;

      requisicaoRef.current++;

      clearTimeout(temporizador);
      document.removeEventListener('visibilitychange', aoRetomar);

    };

  }, [carregarSolicitacoes]);


  /* =========================================
     ABRIR MODAL
  ========================================= */

  function abrirModal() {

    setAviso('');

    setErroAcao('');

    if (
      modalRef.current &&
      !modalRef.current.open
    ) {

      modalRef.current.showModal();

    }

    carregarSolicitacoes();

  }


  /* =========================================
     FECHAR MODAL
  ========================================= */

  function fecharModal() {

    if (ocupadoRef.current) return;

    modalRef.current?.close();

  }


  /* =========================================
     PERMITIR OU RECUSAR ACESSO
  ========================================= */

  async function decidirAcesso(item, decisao) {

    if (ocupadoRef.current) return;


    const autorizando =
      decisao === 'autorizado';


    const confirmacao = window.confirm(

      autorizando

        ? `Permitir acesso ao sistema para ${item.email}?`

        : `Recusar a solicitação de ${item.email}?`

    );


    if (!confirmacao) return;


    ocupadoRef.current = true;

    requisicaoRef.current++;

    setCarregando(false);

    setProcessando({

      id: item.usuario_id,

      decisao

    });

    setErroAcao('');

    setAviso('');


    try {

      await decidirSolicitacaoAcesso({

        usuarioId: item.usuario_id,

        email: item.email,

        decisao

      });


      if (!montadoRef.current) return;


      setSolicitacoes(anterior =>

        anterior.filter(
          solicitacao =>
            solicitacao.usuario_id !== item.usuario_id
        )

      );


      setAviso(

        autorizando

          ? 'Acesso autorizado com sucesso.'

          : 'Solicitação recusada com sucesso.'

      );


    } catch (error) {

      if (montadoRef.current) {

        setErroAcao(error.message);

      }

    } finally {

      ocupadoRef.current = false;


      if (montadoRef.current) {

        setProcessando(null);

        carregarSolicitacoes(true);

      }

    }

  }


  /* =========================================
     INTERFACE
  ========================================= */

  return (

    <>


      {/* SINO DE NOTIFICAÇÕES */}

      <button

        type="button"

        className="solicitacoes-notificacao"

        onClick={abrirModal}

        title="Solicitações de acesso"

        aria-label={
          `Solicitações de acesso: ${quantidade} pendentes`
        }

      >

        <Bell size={20} />


        {quantidade > 0 && (

          <span className="solicitacoes-contador">

            {quantidade > 99 ? '99+' : quantidade}

          </span>

        )}

      </button>


      {/* MODAL */}

      <dialog

        ref={modalRef}

        className="solicitacoes-modal"

        aria-labelledby={tituloId}

        onCancel={event => {

          if (ocupadoRef.current) {

            event.preventDefault();

          }

        }}

      >


        {/* CABEÇALHO */}

        <div className="solicitacoes-header">

          <div className="solicitacoes-titulo">

            <Users size={21} />

            <h2 id={tituloId}>
              Solicitações de acesso
            </h2>

          </div>


          <button

            type="button"

            className="solicitacoes-fechar"

            onClick={fecharModal}

            disabled={Boolean(processando)}

            aria-label="Fechar solicitações"

          >

            <X size={19} />

          </button>

        </div>


        {/* SUBTÍTULO */}

        <div className="solicitacoes-subheader">

          <p>

            {quantidade === 1

              ? '1 solicitação aguardando autorização'

              : `${quantidade} solicitações aguardando autorização`

            }

          </p>


          <button

            type="button"

            className="solicitacoes-atualizar"

            onClick={() => carregarSolicitacoes()}

            disabled={
              carregando || Boolean(processando)
            }

            title="Atualizar solicitações"

            aria-label="Atualizar solicitações"

          >

            <RefreshCw size={16} />

          </button>

        </div>


        {/* MENSAGENS */}

        {aviso && (

          <div

            className="solicitacoes-sucesso"

            role="status"

          >

            <Check size={17} />

            {aviso}

          </div>

        )}


        {(erroConsulta || erroAcao) && (

          <div

            className="solicitacoes-erro"

            role="alert"

          >

            {erroAcao || erroConsulta}

          </div>

        )}


        {/* CARREGAMENTO */}

        {carregando && (

          <div className="solicitacoes-vazio">

            <LoaderCircle

              size={30}

              className="solicitacoes-spinner"

            />

            <p>Carregando solicitações...</p>

          </div>

        )}


        {/* NENHUMA SOLICITAÇÃO */}

        {!carregando &&
          quantidade === 0 &&
          !erroConsulta && (

          <div className="solicitacoes-vazio">

            <Inbox size={38} />

            <strong>
              Nenhuma solicitação pendente
            </strong>

            <p>
              Novos cadastros aparecerão aqui.
            </p>

          </div>

        )}


        {/* LISTA DE SOLICITAÇÕES */}

        {!carregando && (

          <div className="solicitacoes-lista">

            {solicitacoes.map(item => (

              <div

                key={item.usuario_id}

                className="solicitacoes-item"

              >


                {/* INFORMAÇÕES DO USUÁRIO */}

                <div className="solicitacoes-usuario">

                  <div className="solicitacoes-avatar">

                    <UserRound size={22} />

                  </div>


                  <div className="solicitacoes-dados">

                    <strong>{item.nome}</strong>

                    <span>{item.setor}</span>

                    <div className="solicitacoes-email">

                      {item.email}

                    </div>

                    <small>

                      Solicitado em {

                        formatarData(
                          item.solicitado_em
                        )

                      }

                    </small>

                  </div>


                  <span className="solicitacoes-status">

                    Pendente

                  </span>

                </div>


                {/* BOTÕES DE DECISÃO */}

                <div className="solicitacoes-acoes">

                  <button

                    type="button"

                    className="solicitacoes-recusar"

                    disabled={Boolean(processando)}

                    onClick={() =>

                      decidirAcesso(
                        item,
                        'recusado'
                      )

                    }

                  >

                    {processando?.id ===
                      item.usuario_id &&
                      processando?.decisao ===
                      'recusado'

                      ? (

                        <LoaderCircle

                          size={15}

                          className="solicitacoes-spinner"

                        />

                      )

                      : <X size={15} />

                    }

                    Recusar

                  </button>


                  <button

                    type="button"

                    className="solicitacoes-permitir"

                    disabled={Boolean(processando)}

                    onClick={() =>

                      decidirAcesso(
                        item,
                        'autorizado'
                      )

                    }

                  >

                    {processando?.id ===
                      item.usuario_id &&
                      processando?.decisao ===
                      'autorizado'

                      ? (

                        <LoaderCircle

                          size={15}

                          className="solicitacoes-spinner"

                        />

                      )

                      : <Check size={15} />

                    }

                    Permitir acesso

                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </dialog>

    </>

  );

}


export default SolicitacoesAcesso;
