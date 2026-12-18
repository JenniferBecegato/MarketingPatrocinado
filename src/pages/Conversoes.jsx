
import { useState } from 'react';

import {
  MessagesSquare,
  ShoppingBag,
  TrendingUp,
  ClipboardList,
  Clock,
  MessageCircle,
  Search,
  FileUp,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChartNoAxesCombined
} from 'lucide-react';

import CardIndicador from '../components/CardIndicador';

import '../styles/Conversoes.css';


/* =========================================
   NORMALIZAÇÃO DOS TEXTOS
========================================= */

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function formatarNumero(valor) {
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

  if (!valor) return '—';

  const texto = String(valor);

  if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
    return texto.slice(0, 10)
      .split('-')
      .reverse()
      .join('/');
  }

  return texto;
}


/* =========================================
   CLASSIFICAÇÃO DOS ATENDIMENTOS
========================================= */

function classificarAtendimento(item) {

  const status = normalizar(item.Status);
  const motivo = normalizar(item.Motivo);

  if (status === 'sem encerramento') {
    return 'abertos';
  }

  if (status === 'finalizado') {

    if (motivo === 'pedido / compra de formula') {
      return 'compras';
    }

    if (
      motivo ===
      'orcamento de formula - compra nao finalizada'
    ) {
      return 'orcamentos';
    }

    if (
      motivo ===
      'encerrado por inatividade do cliente'
    ) {
      return 'inatividade';
    }

  }

  return 'outros';
}


/* =========================================
   CONFIGURAÇÃO DAS CATEGORIAS
========================================= */

const categorias = [
  {
    id: 'compras',
    titulo: 'Compras de fórmula',
    cor: '#24966c'
  },
  {
    id: 'orcamentos',
    titulo: 'Orçamentos não convertidos',
    cor: '#ae945b'
  },
  {
    id: 'inatividade',
    titulo: 'Encerrados por inatividade',
    cor: '#c45c5c'
  },
  {
    id: 'abertos',
    titulo: 'Sem encerramento',
    cor: '#94a3b8'
  },
  {
    id: 'outros',
    titulo: 'Outros resultados',
    cor: '#365f8e'
  }
];

const REGISTROS_POR_PAGINA = 10;


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function Conversoes({
  impressao = false,
  analise,
  onImportar,
  onVoltar
}) {

  /* ESTADOS */

  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [pagina, setPagina] = useState(1);


  /* =========================================
     TELA SEM ANÁLISE
  ========================================= */

  if (!analise) {

    return (
      <div className="conversoes">

        <div className="page-heading">
          <div>
            <h1>Análise de conversões</h1>

            <p>
              Acompanhe os resultados comerciais dos
              atendimentos.
            </p>
          </div>
        </div>

        <div className="empty-state">

          <ChartNoAxesCombined size={44} />

          <h2>Nenhuma análise disponível</h2>

          <p>
            Importe os relatórios da Suri para
            visualizar as conversões.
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
     DADOS DA ANÁLISE
  ========================================= */

  const indicadores = analise.indicadores;

  const registros = analise.registros || [];

  const classificados = registros.map(item => ({
    ...item,
    categoria: classificarAtendimento(item)
  }));

  const total = classificados.length;


  /* =========================================
     CARDS DE INDICADORES
  ========================================= */

  const cards = [
    {
      titulo: 'Atendimentos',
      valor: formatarNumero(indicadores.atendimentos),
      icone: MessagesSquare,
      cor: 'azul',
      descricao: 'Atendimentos filtrados'
    },
    {
      titulo: 'Compras de fórmula',
      valor: formatarNumero(indicadores.compras),
      icone: ShoppingBag,
      cor: 'verde',
      descricao: 'Atendimentos finalizados como compra'
    },
    {
      titulo: 'Taxa de conversão',
      valor: formatarPercentual(indicadores.conversao),
      icone: TrendingUp,
      cor: 'verde',
      descricao: 'Compras em relação aos atendimentos'
    },
    {
      titulo: 'Orçamentos não convertidos',
      valor: formatarNumero(indicadores.orcamentos),
      icone: ClipboardList,
      cor: 'dourado',
      descricao: 'Orçamentos com compra não finalizada'
    },
    {
      titulo: 'Inatividade',
      valor: formatarNumero(indicadores.inatividade),
      icone: Clock,
      cor: 'vermelho',
      descricao: 'Encerrados por inatividade'
    },
    {
      titulo: 'Sem encerramento',
      valor: formatarNumero(indicadores.abertos),
      icone: MessageCircle,
      cor: 'cinza',
      descricao: 'Atendimentos sem encerramento'
    }
  ];


  /* =========================================
     DISTRIBUIÇÃO DOS RESULTADOS
  ========================================= */

  const distribuicao = categorias.map(item => {

    const quantidade = classificados.filter(
      registro => registro.categoria === item.id
    ).length;

    return {
      ...item,
      quantidade,
      percentual: total > 0
        ? quantidade / total * 100
        : 0
    };

  });


  /* =========================================
     FILTROS DA TABELA
  ========================================= */

  const registrosFiltrados = classificados.filter(item => {

    const correspondeCategoria =
      !categoria || item.categoria === categoria;

    const texto = normalizar(busca);

    const correspondeBusca =
      !texto ||
      normalizar(item.Protocolo).includes(texto) ||
      normalizar(item.Atendente).includes(texto);

    return correspondeCategoria && correspondeBusca;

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

  const paginaAtual = Math.min(pagina, totalPaginas);

  const inicio =
    (paginaAtual - 1) * REGISTROS_POR_PAGINA;

  const registrosPagina = impressao ? registrosFiltrados : registrosFiltrados.slice(
    inicio,
    inicio + REGISTROS_POR_PAGINA
  );


  /* =========================================
     INTERFACE
  ========================================= */

  return (
    <div className="conversoes">

      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Análise de conversões</h1>

          <p>
            Acompanhe as compras, orçamentos perdidos
            e oportunidades comerciais.
          </p>

        </div>

        <button
          type="button"
          className="conversoes-voltar"
          onClick={onVoltar}
        >
          <ArrowLeft size={17} />
          Dashboard
        </button>

      </div>


      {/* IDENTIFICAÇÃO DA ANÁLISE */}

      <div className="conversoes-identificacao">

        <strong>{analise.nome}</strong>

        <span>
          {formatarData(analise.dataInicial)}
          {' a '}
          {formatarData(analise.dataFinal)}
        </span>

        <span>
          WhatsApp · Tag: {analise.filtros.tag || 'Todas'}
        </span>

        <span>
          Atendente: {analise.filtros.atendente || 'Todos'}
        </span>

        <span>
          Status: {analise.filtros.status || 'Todos'}
        </span>

      </div>


      {/* INDICADORES */}

      <section className="conversoes-indicadores">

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


      {/* DISTRIBUIÇÃO DOS RESULTADOS */}

      <section className="conversoes-section">

        <div className="conversoes-section-header">

          <div>

            <h2>Resultado dos atendimentos</h2>

            <p>
              Distribuição dos resultados comerciais
              da análise atual.
            </p>

          </div>

          <strong>
            {formatarNumero(total)} atendimentos
          </strong>

        </div>


        <div className="conversoes-barras">

          {distribuicao.map(item => (

            <div
              key={item.id}
              className="conversoes-barra-item"
            >

              <div className="conversoes-barra-info">

                <span>{item.titulo}</span>

                <div>

                  <strong>
                    {formatarNumero(item.quantidade)}
                  </strong>

                  <small>
                    {formatarPercentual(item.percentual)}
                  </small>

                </div>

              </div>

              <div className="conversoes-barra-fundo">

                <div
                  className="conversoes-barra-preenchimento"
                  style={{
                    width: `${item.percentual}%`,
                    backgroundColor: item.cor
                  }}
                />

              </div>

            </div>

          ))}

        </div>

      </section>


      {/* DETALHAMENTO */}

      <section className="conversoes-section">

        <div className="conversoes-section-header">

          <div>

            <h2>Detalhamento dos atendimentos</h2>

            <p>
              Consulte os protocolos e seus respectivos
              resultados.
            </p>

          </div>

        </div>


        {/* FILTROS DA TABELA */}

        <div className="conversoes-filtros">

          <div className="conversoes-busca">

            <Search size={18} />

            <input
              type="search"
              aria-label="Buscar protocolo ou atendente"
              placeholder="Buscar protocolo ou atendente"
              value={busca}
              onChange={event => {
                setBusca(event.target.value);
                setPagina(1);
              }}
            />

          </div>

          <select
            aria-label="Filtrar por resultado"
            value={categoria}
            onChange={event => {
              setCategoria(event.target.value);
              setPagina(1);
            }}
          >

            <option value="">
              Todos os resultados
            </option>

            {categorias.map(item => (

              <option
                key={item.id}
                value={item.id}
              >
                {item.titulo}
              </option>

            ))}

          </select>

          <button
            type="button"
            className="conversoes-voltar"
            onClick={() => {
              setBusca('');
              setCategoria('');
              setPagina(1);
            }}
          >
            Limpar
          </button>

        </div>


        {/* TABELA */}

        <div className="conversoes-tabela-container">

          <table className="conversoes-tabela">

            <thead>

              <tr>
                <th>Protocolo</th>
                <th>Data de solicitação</th>
                <th>Atendente</th>
                <th>Status</th>
                <th>Motivo de encerramento</th>
              </tr>

            </thead>

            <tbody>

              {registrosPagina.map(item => (

                <tr key={item.Protocolo}>

                  <td>
                    {item.Protocolo}
                  </td>

                  <td>
                    {formatarData(item['Data de Solicitação'])}
                  </td>

                  <td>
                    {item.Atendente || 'Não informado'}
                  </td>

                  <td>
                    {item.Status || 'Não informado'}
                  </td>

                  <td>

                    <span
                      className={
                        `resultado-tag ${item.categoria}`
                      }
                    >
                      {item.categoria === 'abertos'
                        ? 'Sem encerramento'
                        : item.Motivo ||
                          'Motivo não informado'}
                    </span>

                  </td>

                </tr>

              ))}

              {registrosPagina.length === 0 && (

                <tr>

                  <td
                    colSpan={5}
                    className="conversoes-sem-registros"
                  >
                    Nenhum atendimento encontrado.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        {/* PAGINAÇÃO */}

        <div className="conversoes-paginacao">

          <span>
            {formatarNumero(registrosFiltrados.length)}
            {' registros encontrados'}
          </span>

          <div className="conversoes-paginacao-botoes">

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
              Página {paginaAtual} de {totalPaginas}
            </span>

            <button
              type="button"
              aria-label="Próxima página"
              disabled={paginaAtual >= totalPaginas}
              onClick={() =>
                setPagina(paginaAtual + 1)
              }
            >
              <ChevronRight size={18} />
            </button>

          </div>

        </div>

      </section>


      {/* OBSERVAÇÕES */}

      <p className="conversoes-observacao">

        Os indicadores utilizam os filtros aplicados
        no dashboard. A classificação como compra de
        fórmula não representa uma confirmação
        financeira do pagamento.

      </p>

    </div>
  );
}

export default Conversoes;
