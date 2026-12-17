
import { useState, useMemo } from 'react';

import {
  Megaphone,
  Image,
  MessagesSquare,
  Search,
  ExternalLink,
  FileUp,
  ArrowLeft,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip
} from 'recharts';

import CardIndicador from '../components/CardIndicador';

import {
  gerarDesempenhoAnuncios
} from '../services/anunciosService';

import '../styles/Anuncios.css';


/* =========================================
   FUNÇÕES AUXILIARES
========================================= */

function formatarNumero(valor) {

  if (valor == null) return '—';

  return Number(valor).toLocaleString('pt-BR');
}

function formatarPercentual(valor) {

  if (valor == null) return '—';

  return `${Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}%`;
}

function formatarData(valor) {

  return valor
    ? valor.split('-').reverse().join('/')
    : '—';
}

function normalizar(valor) {

  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}


/* =========================================
   CONFIGURAÇÕES
========================================= */

const CORES_PLATAFORMAS = {

  Instagram: '#a35c91',

  Facebook: '#365f8e',

  WhatsApp: '#24966c',

  Outros: '#ae945b',

  'Não identificado': '#94a3b8'

};

const REGISTROS_POR_PAGINA = 10;


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function Anuncios({
  impressao = false,
  dadosImportados,
  onImportar,
  onVoltar
}) {

  /* ESTADOS */

  const [busca, setBusca] = useState('');

  const [plataforma, setPlataforma] =
    useState('');

  const [ordenacao, setOrdenacao] =
    useState('contatos');

  const [pagina, setPagina] =
    useState(1);


  /* PROCESSAR DADOS */

  const desempenho = useMemo(
    () => gerarDesempenhoAnuncios(
      dadosImportados
    ),
    [dadosImportados]
  );


  /* =========================================
     ESTADO SEM RELATÓRIO
  ========================================= */

  if (!desempenho) {

    return (
      <div className="anuncios">

        <div className="page-heading">

          <div>

            <h1>Desempenho por anúncio</h1>

            <p>
              Identifique os anúncios e criativos
              que mais geram contatos.
            </p>

          </div>

        </div>

        <div className="empty-state">

          <Megaphone size={44} />

          <h2>
            Relatório de anúncios não disponível
          </h2>

          <p>
            Importe o relatório de marketing
            por anúncio da Suri.
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={onImportar}
          >
            <FileUp size={18} />
            Nova análise
          </button>

        </div>

      </div>
    );

  }


  /* =========================================
     INDICADORES
  ========================================= */

  const cards = [

    {
      titulo: 'Anúncios identificados',
      valor: formatarNumero(
        desempenho.totalAnuncios
      ),
      icone: Megaphone,
      cor: 'azul',
      descricao: 'IDs distintos de anúncios'
    },

    {
      titulo: 'Registros de criativos',
      valor: formatarNumero(
        desempenho.totalCriativos
      ),
      icone: Image,
      cor: 'azul',
      descricao: 'Registros do relatório'
    },

    {
      titulo: 'Contatos gerados',
      valor: formatarNumero(
        desempenho.totalContatos
      ),
      icone: MessagesSquare,
      cor: 'azul',
      descricao: 'Contatos informados pela Suri'
    }

  ];


  /* =========================================
     DADOS DOS GRÁFICOS
  ========================================= */

  const maiorQuantidade = Math.max(
    1,
    ...desempenho.anuncios.map(
      item => item.contatos ?? 0
    )
  );

  const dadosGrafico =
    desempenho.plataformas.filter(
      item => item.quantidade > 0
    );


  /* =========================================
     FILTRAR CRIATIVOS
  ========================================= */

  const registrosFiltrados =
    desempenho.registros
      .filter(item => {

        const texto = normalizar(busca);

        const correspondeBusca =
          !texto ||
          normalizar(item.id).includes(texto) ||
          normalizar(item.link).includes(texto);

        const correspondePlataforma =
          !plataforma ||
          item.plataforma === plataforma;

        return correspondeBusca &&
          correspondePlataforma;

      })
      .sort((a, b) => {

        if (ordenacao === 'id') {

          return a.id.localeCompare(
            b.id,
            'pt-BR'
          );

        }

        if (ordenacao === 'plataforma') {

          return a.plataforma.localeCompare(
            b.plataforma,
            'pt-BR'
          );

        }

        if (a.contatos === null) {
          return b.contatos === null ? 0 : 1;
        }

        if (b.contatos === null) {
          return -1;
        }

        if (ordenacao === 'menosContatos') {

          return a.contatos - b.contatos;

        }

        return b.contatos - a.contatos;

      });


  /* =========================================
     PAGINAÇÃO
  ========================================= */

  const totalPaginas = Math.max(
    1,
    Math.ceil(
      registrosFiltrados.length /
      REGISTROS_POR_PAGINA
    )
  );

  const paginaAtual = Math.min(
    pagina,
    totalPaginas
  );

  const inicio =
    (paginaAtual - 1) *
    REGISTROS_POR_PAGINA;

  const registrosPagina =
    impressao ? registrosFiltrados : registrosFiltrados.slice(
      inicio,
      inicio + REGISTROS_POR_PAGINA
    );


  /* =========================================
     INTERFACE
  ========================================= */

  return (
    <div className="anuncios">

      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Desempenho por anúncio</h1>

          <p>
            Identifique os anúncios e criativos
            que mais geram contatos.
          </p>

        </div>

        <button
          type="button"
          className="anuncios-secondary-button"
          onClick={onVoltar}
        >
          <ArrowLeft size={17} />
          Dashboard
        </button>

      </div>


      {/* IDENTIFICAÇÃO DA ANÁLISE */}

      <div className="anuncios-identificacao">

        <strong>{desempenho.nome}</strong>

        <span>

          Período informado na importação:
          {' '}

          {formatarData(desempenho.dataInicial)}

          {' a '}

          {formatarData(desempenho.dataFinal)}

        </span>

      </div>


      {/* =====================================
          INDICADORES
      ===================================== */}

      <section className="anuncios-indicadores">

        {cards.map(card => (

          <CardIndicador
            key={card.titulo}
            titulo={card.titulo}
            valor={card.valor}
            icone={card.icone}
            cor={card.cor}
            descricao={card.descricao}
          />

        ))}

      </section>


      {/* =====================================
          GRÁFICOS
      ===================================== */}

      <section className="anuncios-graficos">


        {/* RANKING DE ANÚNCIOS */}

        <div className="anuncios-section">

          <div className="anuncios-section-header">

            <div>

              <h2>
                Anúncios que mais geraram contatos
              </h2>

              <p>
                Agrupamento por ID do anúncio.
              </p>

            </div>

          </div>

          <div className="anuncios-ranking">

            {desempenho.anuncios.map(item => (

              <div
                key={
                  item.identificado
                    ? `id-${item.id}`
                    : 'sem-id'
                }
                className="anuncio-barra-item"
              >

                <div className="anuncio-barra-info">

                  <span title={item.id}>

                    {item.id}

                  </span>

                  <div>

                    <strong>

                      {formatarNumero(
                        item.contatos
                      )}

                    </strong>

                    <small>

                      {formatarPercentual(
                        item.percentual
                      )}

                    </small>

                  </div>

                </div>

                <div className="anuncio-barra-fundo">

                  <div
                    className="anuncio-barra-valor"
                    style={{
                      width: `${
                        (item.contatos ?? 0) /
                        maiorQuantidade * 100
                      }%`
                    }}
                  />

                </div>

              </div>

            ))}

            {!desempenho.anuncios.length && (

              <p className="anuncios-sem-dados">
                Nenhum anúncio encontrado.
              </p>

            )}

          </div>

        </div>


        {/* GRÁFICO DE PLATAFORMAS */}

        <div className="anuncios-section">

          <div className="anuncios-section-header">

            <div>

              <h2>
                Contatos por tipo de link
              </h2>

              <p>
                Classificação pelo endereço
                do criativo.
              </p>

            </div>

          </div>

          {dadosGrafico.length > 0 &&
          desempenho.totalContatos !== null ? (

            <>

              <div className="anuncios-rosca">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <PieChart>

                    <Pie
                  isAnimationActive={impressao ? false : undefined}
                      data={dadosGrafico}
                      dataKey="quantidade"
                      nameKey="nome"
                      innerRadius="60%"
                      outerRadius="85%"
                      paddingAngle={2}
                      stroke="none"
                    >

                      {dadosGrafico.map(item => (

                        <Cell
                          key={item.nome}
                          fill={
                            CORES_PLATAFORMAS[
                              item.nome
                            ] || '#94a3b8'
                          }
                        />

                      ))}

                    </Pie>

                    <Tooltip
                      formatter={valor => [
                        formatarNumero(valor),
                        'Contatos'
                      ]}
                    />

                  </PieChart>

                </ResponsiveContainer>

                <div className="anuncios-rosca-total">

                  <strong>

                    {formatarNumero(
                      desempenho.totalContatos
                    )}

                  </strong>

                  <span>Contatos</span>

                </div>

              </div>


              {/* LEGENDA */}

              <div className="anuncios-legenda">

                {desempenho.plataformas.map(item => (

                  <div
                    key={item.nome}
                    className="anuncios-legenda-item"
                  >

                    <span
                      className="anuncios-legenda-cor"
                      style={{
                        background:
                          CORES_PLATAFORMAS[
                            item.nome
                          ] || '#94a3b8'
                      }}
                    />

                    <span className="anuncios-legenda-nome">

                      {item.nome}

                    </span>

                    <strong>

                      {formatarNumero(
                        item.quantidade
                      )}

                    </strong>

                    <small>

                      {formatarPercentual(
                        item.percentual
                      )}

                    </small>

                  </div>

                ))}

              </div>

            </>

          ) : (

            <p className="anuncios-sem-dados">

              Não há dados suficientes para
              exibir o gráfico.

            </p>

          )}

        </div>

      </section>


      {/* =====================================
          RESUMO POR ANÚNCIO
      ===================================== */}

      <section className="anuncios-section">

        <div className="anuncios-section-header">

          <div>

            <h2>Resumo por anúncio</h2>

            <p>
              Resultados consolidados dos
              criativos de cada anúncio.
            </p>

          </div>

        </div>

        <div className="anuncios-tabela-container">

          <table className="anuncios-tabela">

            <thead>

              <tr>

                <th>ID do anúncio</th>

                <th>Criativos</th>

                <th>Contatos</th>

                <th>Participação</th>

              </tr>

            </thead>

            <tbody>

              {desempenho.anuncios.map(item => (

                <tr
                  key={
                    item.identificado
                      ? `id-${item.id}`
                      : 'sem-id'
                  }
                >

                  <td>

                    {item.id}

                  </td>

                  <td>

                    {formatarNumero(
                      item.criativos
                    )}

                  </td>

                  <td className="anuncios-coluna-contatos">

                    {formatarNumero(
                      item.contatos
                    )}

                  </td>

                  <td>

                    {formatarPercentual(
                      item.percentual
                    )}

                  </td>

                </tr>

              ))}

              {!desempenho.anuncios.length && (

                <tr>

                  <td
                    colSpan={4}
                    className="anuncios-sem-dados"
                  >
                    Nenhum anúncio encontrado.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>


      {/* =====================================
          DETALHAMENTO DOS CRIATIVOS
      ===================================== */}

      <section className="anuncios-section">

        <div className="anuncios-section-header">

          <div>

            <h2>Detalhamento dos criativos</h2>

            <p>
              Consulte individualmente os links
              e contatos gerados.
            </p>

          </div>

        </div>


        {/* FILTROS */}

        <div className="anuncios-filtros">

          <div className="anuncios-busca">

            <Search size={18} />

            <input
              type="search"
              placeholder="Pesquisar ID ou link"
              aria-label="Pesquisar anúncio"
              value={busca}
              onChange={event => {
                setBusca(event.target.value);
                setPagina(1);
              }}
            />

          </div>


          {/* TIPO DE LINK */}

          <select
            aria-label="Tipo de link"
            value={plataforma}
            onChange={event => {
              setPlataforma(event.target.value);
              setPagina(1);
            }}
          >

            <option value="">

              Todos os tipos

            </option>

            {desempenho.plataformas.map(item => (

              <option
                key={item.nome}
                value={item.nome}
              >

                {item.nome}

              </option>

            ))}

          </select>


          {/* ORDENAÇÃO */}

          <select
            aria-label="Ordenar resultados"
            value={ordenacao}
            onChange={event => {
              setOrdenacao(event.target.value);
              setPagina(1);
            }}
          >

            <option value="contatos">

              Mais contatos

            </option>

            <option value="menosContatos">

              Menos contatos

            </option>

            <option value="id">

              ID do anúncio

            </option>

            <option value="plataforma">

              Tipo de link

            </option>

          </select>


          {/* LIMPAR FILTROS */}

          <button
            type="button"
            className="anuncios-secondary-button"
            onClick={() => {

              setBusca('');
              setPlataforma('');
              setOrdenacao('contatos');
              setPagina(1);

            }}
          >

            Limpar

          </button>

        </div>


        {/* TABELA DE CRIATIVOS */}

        <div className="anuncios-tabela-container">

          <table className="anuncios-tabela">

            <thead>

              <tr>

                <th>ID do anúncio</th>

                <th>Tipo de link</th>

                <th>Contatos</th>

                <th>Criativo</th>

              </tr>

            </thead>

            <tbody>

              {registrosPagina.map(item => (

                <tr key={item.chave}>

                  <td>

                    {item.id}

                  </td>

                  <td>

                    <span className="anuncios-plataforma">

                      <span
                        className="anuncios-legenda-cor"
                        style={{
                          background:
                            CORES_PLATAFORMAS[
                              item.plataforma
                            ] || '#94a3b8'
                        }}
                      />

                      {item.plataforma}

                    </span>

                  </td>

                  <td className="anuncios-coluna-contatos">

                    {formatarNumero(
                      item.contatos
                    )}

                  </td>

                  <td>

                    {item.link ? (

                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="anuncios-link"
                      >

                        Visualizar

                        <ExternalLink size={14} />

                      </a>

                    ) : (

                      <span>Indisponível</span>

                    )}

                  </td>

                </tr>

              ))}

              {!registrosPagina.length && (

                <tr>

                  <td
                    colSpan={4}
                    className="anuncios-sem-dados"
                  >
                    Nenhum registro encontrado.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        {/* =====================================
            PAGINAÇÃO
        ===================================== */}

        <div className="anuncios-paginacao">

          <span>

            {formatarNumero(
              registrosFiltrados.length
            )}

            {' registros encontrados'}

          </span>

          <div className="anuncios-paginacao-botoes">

            <button
              type="button"
              aria-label="Página anterior"
              disabled={paginaAtual <= 1}
              onClick={() =>
                setPagina(paginaAtual - 1)
              }
            >

              <ChevronLeft size={18} />

            </button>

            <span>

              Página {paginaAtual}

              {' de '}

              {totalPaginas}

            </span>

            <button
              type="button"
              aria-label="Próxima página"
              disabled={
                paginaAtual >= totalPaginas
              }
              onClick={() =>
                setPagina(paginaAtual + 1)
              }
            >

              <ChevronRight size={18} />

            </button>

          </div>

        </div>

      </section>


      {/* =====================================
          CRITÉRIOS DA ANÁLISE
      ===================================== */}

      <section className="anuncios-section">

        <div className="anuncios-section-header">

          <h2>Critérios da análise</h2>

        </div>

        <div className="anuncios-observacoes">

          <p>

            Os resultados foram extraídos
            exclusivamente do relatório de
            marketing por anúncio da Suri.

          </p>

          <p>

            O arquivo não possui datas por registro.
            O período exibido foi informado pelo
            usuário durante a importação.

          </p>

          <p>

            Os contatos representam os valores
            registrados no relatório e não
            necessariamente clientes únicos.

          </p>

          <p>

            Os tipos de link são identificados
            pelo endereço do criativo, sem
            comprovar a plataforma de veiculação.

          </p>

          <p>

            Os resultados comerciais dos atendimentos
            estão disponíveis nos menus Dashboard,
            Conversões e Atendentes.

          </p>

          {desempenho.registrosInvalidos > 0 && (

            <p>

              {desempenho.registrosInvalidos}

              {' '}registro(s) possuem quantidades
              de contatos ausentes ou inválidas.

              Os totais afetados são exibidos
              como indisponíveis.

            </p>

          )}

          {desempenho.nomeArquivo && (

            <p>

              <strong>Arquivo de origem: </strong>

              {desempenho.nomeArquivo}

            </p>

          )}

        </div>

      </section>

    </div>
  );
}

export default Anuncios;
