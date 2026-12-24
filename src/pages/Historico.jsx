import { useEffect, useState } from 'react';

import {

  Archive,
  Eye,
  Trash2,
  ArrowLeft,
  Search,
  LoaderCircle,
  RefreshCw

} from 'lucide-react';

import {

  listarHistoricoSupabase,
  excluirAnaliseSupabase

} from '../services/historicoSupabaseService';

import {

  formatarDataHistorico,
  formatarSalvoEm

} from '../services/historicoService';

import '../styles/Historico.css';


/* =========================================
   INDICADORES
========================================= */

const METRICAS = [

  ['contatosPorAnuncio', 'Contatos por anúncio'],

  ['clientes', 'Clientes únicos'],

  ['compras', 'Compras de fórmula'],

  ['conversao', 'Taxa de conversão'],

  ['finalizados', 'Atendimentos finalizados'],

  ['orcamentos', 'Orçamentos não convertidos'],

  ['inatividade', 'Encerrados por inatividade'],

  ['emAtendimento', 'Em atendimento'],

  ['esperandoAtendimento', 'Esperando atendimento'],

  ['abertos', 'Sem encerramento'],

  ['totalEmAberto', 'Total em aberto'],

  ['clicks', 'Click to WhatsApp']

];


/* =========================================
   FORMATAR VALORES
========================================= */

function numero(valor) {

  return valor == null

    ? '—'

    : Number(valor).toLocaleString('pt-BR');

}


function percentual(valor) {

  return valor == null

    ? '—'

    : Number(valor).toLocaleString('pt-BR', {

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

      }) + '%';

}


function periodo(item) {

  return `${formatarDataHistorico(
    item.dataInicial
  )} a ${formatarDataHistorico(
    item.dataFinal
  )}`;

}


function filtros(item) {

  return [

    `Tag: ${item.filtros?.tag || 'Todas'}`,

    `Atendente: ${item.filtros?.atendente || 'Todos'}`,

    `Status: ${item.filtros?.status || 'Todos'}`

  ].join(' · ');

}


function normalizar(valor) {

  return String(valor ?? '')

    .normalize('NFD')

    .replace(/[\u0300-\u036f]/g, '')

    .trim()

    .toLowerCase();

}


/* =========================================
   FORMATAR DATA E HORÁRIO DO SALVAMENTO
========================================= */

function formatarRealizacao(valor) {

  const data = new Date(valor);

  if (!valor || Number.isNaN(data.getTime())) {

    return {

      dia: '—',

      hora: ''

    };

  }


  return {

    dia: data.toLocaleDateString('pt-BR', {

      timeZone: 'America/Sao_Paulo'

    }),

    hora: data.toLocaleTimeString('pt-BR', {

      hour: '2-digit',

      minute: '2-digit',

      timeZone: 'America/Sao_Paulo'

    })

  };

}


/* =========================================
   DETALHES DA ANÁLISE
========================================= */

function DetalheHistorico({

  registro,
  onVoltar

}) {

  const indicadores = registro.indicadores;


  return (

    <div className="historico-detalhe">


      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>{registro.nome}</h1>

          <p>{periodo(registro)}</p>

        </div>


        <button

          type="button"

          className="historico-button"

          onClick={onVoltar}

        >

          <ArrowLeft size={16} />

          Voltar ao histórico

        </button>

      </div>


      {/* INFORMAÇÕES DA ANÁLISE */}

      <section className="historico-card historico-metadados">

        <strong>

          Critério: {registro.criterioData}

        </strong>


        <span>

          Realizado por:

          {' '}

          {registro.autorNome || 'Não identificado'}

          {' · '}

          {registro.autorSetor || 'Não informado'}

        </span>


        <span>

          Realizada em: {

            formatarSalvoEm(registro.salvoEm)

          }

        </span>


        <span>{filtros(registro)}</span>


        <span>

          Base identificada:

          {' '}

          {numero(indicadores.atendimentos)}

          {' protocolos.'}

        </span>

      </section>


      {/* INDICADORES */}

      <section className="historico-metricas">

        {METRICAS.map(([chave, titulo]) => (

          <div

            className="historico-card historico-metrica"

            key={chave}

          >

            <span>{titulo}</span>


            <strong

              className={

                chave === 'compras' ||

                chave === 'conversao'

                  ? 'historico-verde'

                  : ''

              }

            >

              {chave === 'conversao'

                ? percentual(indicadores[chave])

                : numero(indicadores[chave])

              }

            </strong>

          </div>

        ))}

      </section>


      {/* CONFERÊNCIA DOS DADOS */}

      <section className="historico-card">

        <h2>Conferência dos dados</h2>


        <dl className="historico-conferencia">

          <div>

            <dt>
              Diferença entre relatórios de marketing
            </dt>

            <dd>

              {numero(
                registro.conferencias?.diferencaMarketing
              )}

            </dd>

          </div>


          <div>

            <dt>
              Diferença entre anúncios e protocolos com tag
            </dt>

            <dd>

              {numero(
                registro.conferencias?.diferencaAnunciosTag
              )}

            </dd>

          </div>


          <div>

            <dt>
              Registros sem data de solicitação válida
            </dt>

            <dd>

              {numero(
                registro.conferencias?.registrosSemData
              )}

            </dd>

          </div>

        </dl>


        <p className="historico-nota">

          As diferenças são numéricas e não identificam
          individualmente os contatos.

        </p>


        {registro.conferencias?.marketingPeriodoDivergente && (

          <p className="historico-nota">

            Foram detectadas datas divergentes no
            relatório diário.

          </p>

        )}


        {registro.conferencias?.marketingDiasSemRegistro > 0 && (

          <p className="historico-nota">

            Há dias sem registro válido no relatório
            diário. O total pode ser parcial.

          </p>

        )}


        {registro.conferencias?.marketingAnuncioLinhasInvalidas > 0 && (

          <p className="historico-nota">

            Há linhas inválidas na planilha por anúncio.
            O total pode ser parcial.

          </p>

        )}

      </section>


      {/* MOTIVOS E ANÚNCIOS */}

      <div className="historico-paineis">


        {/* MOTIVOS DE FINALIZAÇÃO */}

        <section className="historico-card">

          <h2>Motivos e situações dos atendimentos</h2>


          {registro.motivos.length ? (

            <div className="historico-tabela-scroll">

              <table className="historico-tabela">

                <thead>

                  <tr>

                    <th>Motivo / situação</th>

                    <th className="historico-numero">
                      Quantidade
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {registro.motivos.map((item, i) => (

                    <tr key={`${item.motivo}-${i}`}>

                      <td>{item.motivo}</td>

                      <td className="historico-numero">

                        {numero(item.quantidade)}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          ) : (

            <p className="historico-nota">

              Nenhum registro para este período.

            </p>

          )}

        </section>


        {/* CONTATOS POR ANÚNCIO */}

        <section className="historico-card">

          <h2>Contatos por anúncio</h2>


          {registro.anuncios?.length ? (

            <div className="historico-tabela-scroll">

              <table className="historico-tabela">

                <thead>

                  <tr>

                    <th>ID do anúncio</th>

                    <th className="historico-numero">
                      Contatos
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {registro.anuncios.map(item => (

                    <tr key={item.id}>

                      <td>{item.id}</td>

                      <td className="historico-numero">

                        {numero(item.contatos)}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          ) : (

            <p className="historico-nota">

              Detalhamento indisponível para esta análise.

            </p>

          )}

        </section>

      </div>


      {/* DESEMPENHO POR ATENDENTE */}

      <section className="historico-card">

        <h2>Desempenho por atendente</h2>


        <p className="historico-nota">

          Considera os filtros utilizados na análise
          salva. Um cliente pode ter sido atendido por
          mais de um profissional.

        </p>


        {registro.atendentes.length ? (

          <div className="historico-tabela-scroll">

            <table className="historico-tabela">

              <thead>

                <tr>

                  <th>Atendente</th>

                  <th>Clientes únicos</th>

                  <th>Atendimentos</th>

                  <th>Finalizados</th>

                  <th>Compras</th>

                  <th>Conversão</th>

                </tr>

              </thead>


              <tbody>

                {registro.atendentes.map(item => (

                  <tr key={item.nome}>

                    <td>{item.nome}</td>

                    <td>{numero(item.clientes)}</td>

                    <td>{numero(item.atendimentos)}</td>

                    <td>{numero(item.finalizados)}</td>

                    <td>{numero(item.compras)}</td>

                    <td>{percentual(item.conversao)}</td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        ) : (

          <p className="historico-nota">

            Nenhum atendimento registrado.

          </p>

        )}

      </section>

    </div>

  );

}


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function Historico({

  usuarioId

}) {


  /* ESTADOS */

  const [historico, setHistorico] =
    useState([]);

  const [busca, setBusca] =
    useState('');

  const [selecionadoId, setSelecionadoId] =
    useState(null);

  const [erro, setErro] =
    useState('');

  const [aviso, setAviso] =
    useState('');

  const [carregando, setCarregando] =
    useState(true);

  const [excluindoId, setExcluindoId] =
    useState(null);

  const [atualizacao, setAtualizacao] =
    useState(0);


  /* =========================================
     CONSULTAR HISTÓRICO NO SUPABASE
  ========================================= */

  useEffect(() => {

    let cancelado = false;


    async function carregarHistorico() {

      setCarregando(true);

      setErro('');


      try {

        const dados =
          await listarHistoricoSupabase();


        if (!cancelado) {

          setHistorico(dados);

        }


      } catch (error) {

        if (!cancelado) {

          setHistorico([]);

          setErro(error.message);

        }


      } finally {

        if (!cancelado) {

          setCarregando(false);

        }

      }

    }


    carregarHistorico();


    return () => {

      cancelado = true;

    };

  }, [atualizacao, usuarioId]);


  /* =========================================
     ATUALIZAR HISTÓRICO
  ========================================= */

  function atualizarHistorico() {

    setAviso('');

    setAtualizacao(anterior => anterior + 1);

  }


  /* =========================================
     VERIFICAR PERMISSÃO DE EXCLUSÃO
  ========================================= */

  function podeExcluir(registro) {

    return Boolean(

      usuarioId &&

      registro.criadoPor &&

      registro.criadoPor === usuarioId

    );

  }


  /* =========================================
     EXCLUIR ANÁLISE
  ========================================= */

  async function excluir(registro) {

    if (
      excluindoId ||
      !podeExcluir(registro)
    ) {

      return;

    }


    const confirmar = window.confirm(

      `Deseja excluir a análise "${registro.nome}"? ` +

      'Esta ação não poderá ser desfeita.'

    );


    if (!confirmar) return;


    setExcluindoId(registro.id);

    setErro('');

    setAviso('');


    try {

      await excluirAnaliseSupabase(registro.id);


      setHistorico(anterior =>

        anterior.filter(
          item => item.id !== registro.id
        )

      );


      setAviso(

        'Análise excluída do histórico com sucesso.'

      );


    } catch (error) {

      setErro(error.message);


    } finally {

      setExcluindoId(null);

    }

  }


  /* =========================================
     VISUALIZAR ANÁLISE
  ========================================= */

  const selecionado = historico.find(

    item => item.id === selecionadoId

  );


  if (selecionado) {

    return (

      <div className="historico">

        <DetalheHistorico

          registro={selecionado}

          onVoltar={() => setSelecionadoId(null)}

        />

      </div>

    );

  }


  /* =========================================
     PESQUISAR ANÁLISES
  ========================================= */

  const termo = normalizar(busca);


  const filtrados = historico.filter(item =>

    [

      item.nome,

      periodo(item),

      filtros(item),

      item.autorNome,

      item.autorSetor,

      formatarSalvoEm(item.salvoEm)

    ].some(valor =>

      normalizar(valor).includes(termo)

    )

  );


  /* =========================================
     INTERFACE PRINCIPAL
  ========================================= */

  return (

    <div className="historico">


      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Histórico de análises</h1>

          <p>

            Consulte as análises de marketing realizadas
            pelos colaboradores da Campos.

          </p>

        </div>



      </div>


      {/* MENSAGENS */}

      {erro && (

        <p

          className="historico-alerta historico-erro"

          role="alert"

        >

          {erro}

        </p>

      )}


      {aviso && (

        <p

          className="historico-alerta historico-sucesso"

          role="status"

        >

          {aviso}

        </p>

      )}


      {/* LISTA DE ANÁLISES */}

      <section className="historico-card">


        <div className="historico-lista-header">

          <div>

            <h2>Análises salvas</h2>

            <p>

              {historico.length}

              {' '}

              {historico.length === 1

                ? 'análise salva'

                : 'análises salvas'

              }

            </p>

          </div>


          <div className="historico-ferramentas">


            {/* PESQUISA */}

            <label className="historico-busca">

              <Search size={16} />


              <input

                type="search"

                placeholder="Buscar por nome, período ou responsável"

                aria-label="Buscar análise salva"

                value={busca}

                onChange={e => setBusca(e.target.value)}

              />

            </label>


            {/* ATUALIZAR */}

            <button

              type="button"

              className="historico-button"

              disabled={
                carregando || Boolean(excluindoId)
              }

              onClick={atualizarHistorico}

            >

              <RefreshCw size={16} />

              Atualizar

            </button>

          </div>

        </div>


        {/* CARREGAMENTO */}

        {carregando ? (

          <div className="historico-vazio">

            <LoaderCircle

              size={30}

              className="historico-spinner"

            />

            <strong>Carregando histórico...</strong>

          </div>

        ) : filtrados.length ? (


          /* TABELA DE ANÁLISES */

          <div className="historico-tabela-scroll">

            <table className="historico-tabela historico-tabela-principal">


              <thead>

                <tr>

                  <th>Análise</th>

                  <th>Período analisado</th>

                  <th>Contatos por anúncio</th>

                  <th>Compras</th>

                  <th>Conversão</th>

                  <th>Realizado por</th>

                  <th>Realizada em</th>

                  <th>Ações</th>

                </tr>

              </thead>


              <tbody>

                {filtrados.map(item => {

                  const realizacao =
                    formatarRealizacao(item.salvoEm);


                  return (

                    <tr key={item.id}>


                      {/* NOME DA ANÁLISE */}

                      <td>

                        <strong>{item.nome}</strong>

                        <small>{filtros(item)}</small>

                      </td>


                      {/* PERÍODO */}

                      <td>{periodo(item)}</td>


                      {/* CONTATOS */}

                      <td>

                        {numero(
                          item.indicadores.contatosPorAnuncio
                        )}

                      </td>


                      {/* COMPRAS */}

                      <td>

                        {numero(item.indicadores.compras)}

                      </td>


                      {/* CONVERSÃO */}

                      <td>

                        {percentual(
                          item.indicadores.conversao
                        )}

                      </td>


                      {/* RESPONSÁVEL */}

                      <td>

                        <div className="historico-autor">

                          <strong>

                            {item.autorNome ||
                              'Não identificado'}

                          </strong>


                          <small>

                            {item.autorSetor ||
                              'Não informado'}

                          </small>

                        </div>

                      </td>


                      {/* DATA E HORÁRIO */}

                      <td>

                        <div className="historico-realizacao">

                          <strong>{realizacao.dia}</strong>

                          <small>{realizacao.hora}</small>

                        </div>

                      </td>


                      {/* AÇÕES */}

                      <td>

                        <div className="historico-acoes">


                          <button

                            type="button"

                            className="historico-button"

                            onClick={() =>

                              setSelecionadoId(item.id)

                            }

                            aria-label={
                              `Visualizar ${item.nome}`
                            }

                          >

                            <Eye size={16} />

                            Visualizar

                          </button>


                          {podeExcluir(item) && (

                            <button

                              type="button"

                              className="historico-button historico-excluir"

                              disabled={
                                Boolean(excluindoId)
                              }

                              onClick={() => excluir(item)}

                              title="Excluir análise"

                              aria-label={
                                `Excluir ${item.nome}`
                              }

                            >

                              {excluindoId === item.id ? (

                                <LoaderCircle

                                  size={16}

                                  className="historico-spinner"

                                />

                              ) : (

                                <Trash2 size={16} />

                              )}

                            </button>

                          )}

                        </div>

                      </td>

                    </tr>

                  );

                })}

              </tbody>

            </table>

          </div>


        ) : (


          /* HISTÓRICO VAZIO */

          <div className="historico-vazio">

            <Archive size={36} />


            <strong>

              {erro

                ? 'Histórico indisponível'

                : historico.length

                  ? 'Nenhuma análise encontrada'

                  : 'Nenhuma análise salva'

              }

            </strong>


            <p>

              {erro

                ? 'Verifique a mensagem de erro acima.'

                : historico.length

                  ? 'Altere a busca para encontrar uma análise.'

                  : 'Realize uma nova análise para começar o histórico.'

              }

            </p>

          </div>

        )}

      </section>


      {/* RODAPÉ */}

      <p className="historico-rodape">

        Os resultados consolidados são armazenados
        no banco de dados e compartilhados entre os
        colaboradores autorizados. As planilhas originais,
        números de telefone e protocolos individuais não
        são enviados por este serviço de histórico.

      </p>

    </div>

  );

}


export default Historico;
