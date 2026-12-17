
import { useState } from 'react';

import {
  Users,
  UserRound,
  MessagesSquare,
  ShoppingBag,
  Search,
  FileUp,
  ArrowLeft,
  BarChart3
} from 'lucide-react';

import CardIndicador from '../components/CardIndicador';

import {
  gerarDesempenhoAtendentes
} from '../services/atendentesService';

import '../styles/Atendentes.css';


/* =========================================
   FUNÇÕES AUXILIARES
========================================= */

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
   COMPONENTE PRINCIPAL
========================================= */

function Atendentes({
  dadosImportados,
  filtros,
  onImportar,
  onVoltar
}) {

  const [busca, setBusca] = useState('');

  const [ordenacao, setOrdenacao] =
    useState('clientes');

  const desempenho = gerarDesempenhoAtendentes(
    dadosImportados,
    filtros
  );


  /* =========================================
     ESTADO SEM ANÁLISE
  ========================================= */

  if (!desempenho) {

    return (
      <div className="atendentes">

        <div className="page-heading">

          <div>
            <h1>Desempenho por atendente</h1>

            <p>
              Acompanhe os resultados comerciais
              dos atendentes.
            </p>
          </div>

        </div>

        <div className="empty-state">

          <Users size={44} />

          <h2>Nenhuma análise disponível</h2>

          <p>
            Importe os relatórios da Suri para
            visualizar os indicadores por atendente.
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
     CARDS DE INDICADORES
  ========================================= */

  const cards = [
    {
      titulo: 'Atendentes envolvidos',
      valor: desempenho.totalAtendentes,
      icone: Users,
      cor: 'azul',
      descricao: 'Atendentes identificados'
    },
    {
      titulo: 'Clientes únicos',
      valor: desempenho.totalClientes,
      icone: UserRound,
      cor: 'azul',
      descricao: 'Clientes com a tag ANÚNCIO'
    },
    {
      titulo: 'Atendimentos',
      valor: desempenho.totalAtendimentos,
      icone: MessagesSquare,
      cor: 'azul',
      descricao: 'Protocolos com a tag ANÚNCIO'
    },
    {
      titulo: 'Compras de fórmula',
      valor: desempenho.totalCompras,
      icone: ShoppingBag,
      cor: 'verde',
      descricao: 'Atendimentos finalizados como compra'
    }
  ];


  /* =========================================
     GRÁFICO
  ========================================= */

  const maiorQuantidade = Math.max(
    1,
    ...desempenho.atendentes.map(
      item => item.clientes
    )
  );


  /* =========================================
     FILTRAR E ORDENAR TABELA
  ========================================= */

  const atendentesFiltrados =
    desempenho.atendentes
      .filter(item =>
        normalizar(item.nome)
          .includes(normalizar(busca))
      )
      .sort((a, b) => {

        if (ordenacao === 'nome') {

          return a.nome.localeCompare(
            b.nome,
            'pt-BR'
          );

        }

        return (
          (b[ordenacao] ?? -1) -
          (a[ordenacao] ?? -1)
        );

      });


  /* =========================================
     INTERFACE
  ========================================= */

  return (
    <div className="atendentes">

      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Desempenho por atendente</h1>

          <p>
            Acompanhe a distribuição dos clientes
            provenientes dos anúncios e seus
            resultados comerciais.
          </p>

        </div>

        <button
          type="button"
          className="atendentes-secondary-button"
          onClick={onVoltar}
        >
          <ArrowLeft size={17} />
          Dashboard
        </button>

      </div>


      {/* IDENTIFICAÇÃO DA ANÁLISE */}

      <div className="atendentes-identificacao">

        <strong>{desempenho.nome}</strong>

        <span>
          {formatarData(desempenho.dataInicial)}
          {' a '}
          {formatarData(desempenho.dataFinal)}
        </span>

        <span>Tag: ANÚNCIO</span>

      </div>


      {/* AVISO CASO A TAG NÃO EXISTA */}

      {!desempenho.tagEncontrada && (

        <div className="atendentes-aviso">

          A tag ANÚNCIO não foi encontrada
          no relatório importado.

        </div>

      )}


      {/* CARDS DE INDICADORES */}

      <section className="atendentes-indicadores">

        {cards.map(card => (

          <CardIndicador
            key={card.titulo}
            titulo={card.titulo}
            valor={
              formatarNumero(card.valor)
            }
            icone={card.icone}
            cor={card.cor}
            descricao={card.descricao}
          />

        ))}

      </section>


      {/* GRÁFICO DE CLIENTES POR ATENDENTE */}

      <section className="atendentes-section">

        <div className="atendentes-section-header">

          <div>

            <h2>
              Clientes com tag ANÚNCIO por atendente
            </h2>

            <p>
              Quantidade de clientes distintos
              atendidos por cada profissional.
            </p>

          </div>

          <BarChart3 size={23} />

        </div>


        <div className="atendentes-grafico">

          {desempenho.atendentes.map(item => (

            <div
              key={item.nome}
              className="atendente-barra-linha"
            >

              <span className="atendente-barra-nome">

                {item.nome}

              </span>

              <div className="atendente-barra-fundo">

                <div
                  className="atendente-barra-valor"
                  style={{
                    width: `${
                      item.clientes /
                      maiorQuantidade * 100
                    }%`
                  }}
                />

              </div>

              <strong>
                {formatarNumero(item.clientes)}
              </strong>

            </div>

          ))}

          {desempenho.atendentes.length === 0 && (

            <p className="atendentes-sem-dados">
              Nenhum atendimento encontrado
              para o período selecionado.
            </p>

          )}

        </div>

      </section>


      {/* TABELA DE DESEMPENHO */}

      <section className="atendentes-section">

        <div className="atendentes-section-header">

          <div>

            <h2>Detalhamento por atendente</h2>

            <p>
              Compare os resultados individuais.
            </p>

          </div>

        </div>


        {/* FILTROS DA TABELA */}

        <div className="atendentes-filtros">

          <div className="atendentes-busca">

            <Search size={18} />

            <input
              type="search"
              placeholder="Pesquisar atendente"
              aria-label="Pesquisar atendente"
              value={busca}
              onChange={event =>
                setBusca(event.target.value)
              }
            />

          </div>

          <select
            value={ordenacao}
            aria-label="Ordenar atendentes"
            onChange={event =>
              setOrdenacao(event.target.value)
            }
          >

            <option value="clientes">
              Maior quantidade de clientes
            </option>

            <option value="atendimentos">
              Maior quantidade de atendimentos
            </option>

            <option value="compras">
              Maior quantidade de compras
            </option>

            <option value="conversao">
              Maior taxa de conversão
            </option>

            <option value="orcamentos">
              Maior quantidade de orçamentos perdidos
            </option>

            <option value="nome">
              Ordem alfabética
            </option>

          </select>

        </div>


        {/* TABELA */}

        <div className="atendentes-tabela-container">

          <table className="atendentes-tabela">

            <thead>

              <tr>
                <th>Atendente</th>
                <th>Clientes únicos</th>
                <th>Atendimentos</th>
                <th>Finalizados</th>
                <th>Compras</th>
                <th>Orçamentos perdidos</th>
                <th>Inatividade</th>
                <th>Sem encerramento</th>
                <th>Conversão</th>
              </tr>

            </thead>

            <tbody>

              {atendentesFiltrados.map(item => (

                <tr key={item.nome}>

                  <td>{item.nome}</td>

                  <td className="coluna-clientes">

                    {formatarNumero(item.clientes)}

                  </td>

                  <td>{item.atendimentos}</td>

                  <td>{item.finalizados}</td>

                  <td className="coluna-compras">

                    {item.compras}

                  </td>

                  <td>{item.orcamentos}</td>

                  <td>{item.inatividade}</td>

                  <td>{item.abertos}</td>

                  <td className="coluna-conversao">

                    {formatarPercentual(
                      item.conversao
                    )}

                  </td>

                </tr>

              ))}


              {atendentesFiltrados.length === 0 && (

                <tr>

                  <td
                    colSpan={9}
                    className="atendentes-sem-dados"
                  >
                    Nenhum registro encontrado.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        <div className="atendentes-tabela-rodape">

          {atendentesFiltrados.length}
          {' registros encontrados'}

        </div>

      </section>


      {/* CRITÉRIOS DA ANÁLISE */}

      <section className="atendentes-section">

        <div className="atendentes-section-header">

          <h2>Critérios da análise</h2>

        </div>

        <div className="atendentes-observacoes">

          <p>
            São considerados exclusivamente os
            atendimentos com a tag ANÚNCIO.
            O período é herdado do dashboard.
          </p>

          <p>
            Clientes únicos são identificados
            pelo número de telefone.
          </p>

          <p>
            Um cliente atendido por profissionais
            diferentes será contabilizado para
            cada um deles.
          </p>

          <p>
            Registros sem telefone são contabilizados
            como atendimentos, mas não como clientes
            únicos.
          </p>

          <p>
            A taxa de conversão corresponde às
            compras classificadas no atendimento,
            divididas pelo total de atendimentos.
          </p>

        </div>

      </section>

    </div>
  );
}

export default Atendentes;
