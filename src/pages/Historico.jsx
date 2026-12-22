import { useEffect, useState } from 'react';

import {
  Archive,
  Eye,
  Trash2,
  ArrowLeft,
  X,
  Search
} from 'lucide-react';

import {
  listarHistorico,
  excluirAnaliseDoHistorico,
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
  ['conversao', 'Taxa de conversão por atendimento'],
  ['finalizados', 'Atendimentos finalizados'],
  ['orcamentos', 'Orçamentos não convertidos'],
  ['inatividade', 'Encerrados por inatividade'],
  ['emAtendimento', 'Em atendimento'],
  ['esperandoAtendimento', 'Esperando atendimento'],
  ['abertos', 'Sem encerramento'],
  ['totalEmAberto', 'Total em aberto'],
  ['clicks', 'Marketing por dia']
];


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
  return `${formatarDataHistorico(item.dataInicial)} a ${formatarDataHistorico(item.dataFinal)}`;
}


function filtros(item) {
  return [
    `Tag: ${item.filtros?.tag || 'Todas'}`,
    `Atendente: ${item.filtros?.atendente || 'Todos'}`,
    `Status: ${item.filtros?.status || 'Todos'}`
  ].join(' · ');
}


/* =========================================
   DETALHAMENTO DA ANÁLISE SALVA
========================================= */

function DetalheHistorico({ registro, onVoltar }) {

  const indicadores = registro.indicadores;

  return (

    <div className="historico-detalhe">

      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>{registro.nome}</h1>

          <p>
            {periodo(registro)} · Salvo em{' '}
            {formatarSalvoEm(registro.salvoEm)}
          </p>

        </div>

        <button
          className="historico-button"
          type="button"
          onClick={onVoltar}
        >
          <ArrowLeft size={16} />
          Voltar ao histórico
        </button>

      </div>


      {/* IDENTIFICAÇÃO */}

      <section className="historico-card historico-metadados">

        <strong>
          Critério: {registro.criterioData}
        </strong>

        <span>{filtros(registro)}</span>

        <span>
          Base identificada: {numero(indicadores.atendimentos)}
          {' protocolos · '}
          Taxa de conversão calculada sobre essa base.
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
                : numero(indicadores[chave])}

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
              Registros sem data de solicitação válida (arquivo)
            </dt>

            <dd>
              {numero(
                registro.conferencias?.registrosSemData
              )}
            </dd>

          </div>

        </dl>

        <p className="historico-nota">
          As diferenças são numéricas; não identificam
          individualmente os contatos.
        </p>

        {registro.conferencias?.marketingPeriodoDivergente && (

          <p className="historico-nota">
            Datas divergentes detectadas no relatório diário;
            total por anúncio indisponível.
          </p>

        )}

        {registro.conferencias?.marketingDiasSemRegistro > 0 && (

          <p className="historico-nota">
            Há dias sem registro válido no relatório diário.
            O total pode ser parcial.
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
              Detalhamento indisponível para a seleção salva.
            </p>

          )}

        </section>

      </div>


      {/* DESEMPENHO POR ATENDENTE */}

      <section className="historico-card">

        <h2>Desempenho por atendente</h2>

        <p className="historico-nota">
          Considera os mesmos filtros da análise salva.
          Um cliente pode ter sido atendido por mais
          de um profissional.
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

function abrirDialogo(elemento) {
  if (elemento && !elemento.open) elemento.showModal();
}

function EscolherFormato({ registro, fechar }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  async function baixar(formato) {
    setOcupado(true);
    setErro('');
    try {
      const { baixarHistorico } = await import('../services/exportarHistorico');
      await baixarHistorico(registro, formato);
      fechar();
    } catch {
      setErro('Não foi possível gerar o arquivo. Tente novamente.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <dialog className="historico-formato historico-card" ref={abrirDialogo}
      aria-labelledby="titulo-formato" onClose={fechar}>
      <button type="button" className="historico-fechar" aria-label="Fechar" onClick={fechar}>
        <X size={20} strokeWidth={3} />
      </button>
      <h2 id="titulo-formato">Visualizar em PDF ou Excel?</h2>
      <strong>{registro.nome}</strong>
      <p>{periodo(registro)}</p>
      <p>Escolha o formato para baixar os resultados salvos.</p>
      <div>
        <button className="primary-button" disabled={ocupado} onClick={() => baixar('pdf')}>Baixar PDF</button>
        <button className="primary-button" disabled={ocupado} onClick={() => baixar('xlsx')}>Baixar Excel</button>
      </div>
      {ocupado && <p role="status">Preparando arquivo…</p>}
      {erro && <p role="alert">{erro}</p>}
    </dialog>
  );
}

function Historico() {

  const [historico, setHistorico] = useState([]);
  const [busca, setBusca] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [carregado, setCarregado] = useState(false);


  /* =========================================
     CARREGAR HISTÓRICO
  ========================================= */

  useEffect(() => {

    function carregar() {

      try {

        setHistorico(listarHistorico());
        setErro('');
        setCarregado(true);

      } catch (e) {

        setErro(e.message);
        setCarregado(false);

      }

    }

    carregar();

    window.addEventListener('storage', carregar);

    return () =>
      window.removeEventListener('storage', carregar);

  }, []);


  /* =========================================
     EXCLUIR ANÁLISE
  ========================================= */

  function excluir(registro) {

    if (
      !window.confirm(
        `Excluir a análise salva "${registro.nome}"? Esta ação não poderá ser desfeita.`
      )
    ) {
      return;
    }

    setErro('');
    setAviso('');

    try {

      setHistorico(
        excluirAnaliseDoHistorico(registro.id)
      );

      setAviso('Análise excluída do histórico.');

    } catch (e) {

      setErro(e.message);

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
     FILTRAR HISTÓRICO
  ========================================= */

  const termo = busca
    .trim()
    .toLocaleLowerCase('pt-BR');

  const filtrados = historico.filter(item =>

    [
      item.nome,
      periodo(item),
      filtros(item)
    ].some(valor =>
      valor.toLocaleLowerCase('pt-BR').includes(termo)
    )

  );


  /* =========================================
     INTERFACE
  ========================================= */

  return (

    <div className="historico">

      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Histórico de análises</h1>

          <p>
            Consulte os resultados de marketing
            salvos anteriormente.
          </p>

        </div>

      </div>


      {arquivo && (
        <EscolherFormato registro={arquivo} fechar={() => setArquivo(null)} />
      )}

      {/* AVISOS */}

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


      {/* ANÁLISES SALVAS */}

      <section className="historico-card">

        <div className="historico-lista-header">

          <div>

            <h2>Análises salvas</h2>

            <p>

              {historico.length}{' '}

              {historico.length === 1
                ? 'análise salva'
                : 'análises salvas'}

            </p>

          </div>

          <label className="historico-busca">

            <Search size={16} />

            <input
              type="search"
              placeholder="Buscar por nome ou período"
              aria-label="Buscar análise salva"
              value={busca}
              onChange={e => setBusca(e.target.value)}
            />

          </label>

        </div>


        {/* TABELA */}

        {filtrados.length ? (

          <div className="historico-tabela-scroll">

            <table className="historico-tabela">

              <thead>

                <tr>
                  <th>Análise</th>
                  <th>Período selecionado</th>
                  <th>Contatos por anúncio</th>
                  <th>Compras</th>
                  <th>Conversão</th>
                  <th>Salva em</th>
                  <th>Ações</th>
                </tr>

              </thead>

              <tbody>

                {filtrados.map(item => (

                  <tr key={item.id}>

                    <td>

                      <strong>{item.nome}</strong>

                      <small>{filtros(item)}</small>

                    </td>

                    <td>{periodo(item)}</td>

                    <td>
                      {numero(item.indicadores.contatosPorAnuncio)}
                    </td>

                    <td>
                      {numero(item.indicadores.compras)}
                    </td>

                    <td>
                      {percentual(item.indicadores.conversao)}
                    </td>

                    <td>
                      {formatarSalvoEm(item.salvoEm)}
                    </td>

                    <td>

                      <div className="historico-acoes">

                        <button
                          type="button"
                          className="historico-button"
                          onClick={() =>
                            setArquivo(item)
                          }
                          aria-label={`Visualizar ${item.nome}`}
                        >

                          <Eye size={16} />
                          Visualizar

                        </button>

                        <button
                          type="button"
                          className="historico-button historico-excluir"
                          onClick={() => excluir(item)}
                          aria-label={`Excluir ${item.nome}`}
                        >

                          <Trash2 size={16} />

                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        ) : (

          <div className="historico-vazio">

            <Archive size={36} />

            <strong>

              {!carregado && erro
                ? 'Histórico indisponível'
                : historico.length
                  ? 'Nenhuma análise encontrada'
                  : 'Nenhuma análise salva'}

            </strong>

            <p>

              {!carregado && erro
                ? 'Confira a mensagem acima.'
                : historico.length
                  ? 'Altere a busca para encontrar uma análise.'
                  : 'Salve a análise atual para começar o histórico.'}

            </p>

          </div>

        )}

      </section>


      {/* OBSERVAÇÃO */}

      <p className="historico-rodape">

        Os resultados são salvos neste navegador.
        Novas análises incluem protocolos e detalhes dos criativos para o Excel.
        As planilhas originais e a coluna de telefone não são salvas.

      </p>

    </div>

  );

}

export default Historico;
