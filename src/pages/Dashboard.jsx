
import { useState } from 'react';

import {
  FileUp,
  MousePointerClick,
  MessagesSquare,
  Users,
  CheckCircle2,
  ShoppingBag,
  TrendingUp,
  ClipboardList,
  Clock,
  MessageCircle,
  SlidersHorizontal,
  Filter,
  RotateCcw
} from 'lucide-react';

import DatePicker, { registerLocale } from 'react-datepicker';

import { ptBR } from 'date-fns/locale';
import { format, parseISO, isValid } from 'date-fns';

import CardIndicador from '../components/CardIndicador';
import GraficosDashboard from '../components/GraficosDashboard';

import 'react-datepicker/dist/react-datepicker.css';
import '../styles/Dashboard.css';
import '../styles/DashboardFiltros.css';

registerLocale('pt-BR', ptBR);


/* =========================================
   INDICADORES
========================================= */

const indicadores = [
  {
    id: 'clicks',
    titulo: 'Click to WhatsApp',
    icone: MousePointerClick,
    descricao: 'Marketing geral no período selecionado',
    cor: 'azul'
  },
  {
    id: 'atendimentos',
    titulo: 'Atendimentos com tag',
    icone: MessagesSquare,
    descricao: 'Atendimentos correspondentes aos filtros',
    cor: 'azul'
  },
  {
    id: 'clientes',
    titulo: 'Clientes únicos',
    icone: Users,
    descricao: 'Números de telefone distintos',
    cor: 'azul'
  },
  {
    id: 'finalizados',
    titulo: 'Atendimentos finalizados',
    icone: CheckCircle2,
    descricao: 'Total de atendimentos encerrados',
    cor: 'azul'
  },
  {
    id: 'compras',
    titulo: 'Compras de fórmula',
    icone: ShoppingBag,
    descricao: 'Atendimentos finalizados como compra',
    cor: 'verde'
  },
  {
    id: 'conversao',
    titulo: 'Taxa de conversão',
    icone: TrendingUp,
    descricao: 'Compras em relação aos atendimentos filtrados',
    cor: 'verde'
  },
  {
    id: 'orcamentos',
    titulo: 'Orçamentos não convertidos',
    icone: ClipboardList,
    descricao: 'Orçamentos com compra não finalizada',
    cor: 'dourado'
  },
  {
    id: 'inatividade',
    titulo: 'Encerrados por inatividade',
    icone: Clock,
    descricao: 'Atendimentos encerrados por inatividade',
    cor: 'vermelho'
  },
  {
    id: 'abertos',
    titulo: 'Sem encerramento',
    icone: MessageCircle,
    descricao: 'Atendimentos ainda não finalizados',
    cor: 'cinza'
  }
];


/* =========================================
   CONFIGURAÇÃO DO CALENDÁRIO
========================================= */

function paraCalendario(valor) {

  if (!valor) return null;

  const data = parseISO(valor);

  return isValid(data) ? data : null;
}

const calendario = {
  locale: 'pt-BR',
  dateFormat: 'dd/MM/yyyy',
  placeholderText: 'DD/MM/AAAA',
  popperPlacement: 'bottom-start',
  showPopperArrow: false,
  showIcon: true,
  toggleCalendarOnIconClick: true,
  strictParsing: true,
  showMonthDropdown: true,
  showYearDropdown: true,
  dropdownMode: 'select',
  autoComplete: 'off'
};


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function Dashboard({
  impressao = false,
  onImportar,
  analise = null,
  onAplicarFiltros
}) {

  const possuiDados = Boolean(analise);

  const filtrosHabilitados =
    possuiDados &&
    typeof onAplicarFiltros === 'function';


  /* ESTADOS DOS FILTROS */

  const [filtros, setFiltros] = useState(() => ({
    dataInicial: '',
    dataFinal: '',
    tag: '',
    atendente: '',
    status: '',
    ...analise?.filtros
  }));

  const [erroFiltro, setErroFiltro] = useState('');


  /* =========================================
     ATUALIZAR FILTROS
  ========================================= */

  function atualizarFiltro(campo, valor) {

    setFiltros(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setErroFiltro('');
  }


  /* SELECIONAR DATA */

  function selecionarData(campo, data) {

    atualizarFiltro(
      campo,
      data && isValid(data)
        ? format(data, 'yyyy-MM-dd')
        : ''
    );

  }


  /* =========================================
     APLICAR FILTROS
  ========================================= */

  function aplicarFiltros(event) {

    event.preventDefault();

    if (!filtrosHabilitados) return;

    if (!filtros.dataInicial || !filtros.dataFinal) {

      setErroFiltro(
        'Informe a data inicial e a data final.'
      );

      return;
    }

    if (filtros.dataInicial > filtros.dataFinal) {

      setErroFiltro(
        'A data inicial não pode ser maior que a data final.'
      );

      return;
    }

    if (
      filtros.dataInicial < analise.periodoImportado.inicio ||
      filtros.dataFinal > analise.periodoImportado.fim
    ) {

      setErroFiltro(
        'Selecione um período dentro do intervalo informado na importação.'
      );

      return;
    }

    setErroFiltro('');

    onAplicarFiltros(filtros);
  }


  /* =========================================
     LIMPAR FILTROS
  ========================================= */

  function limparFiltros() {

    if (!filtrosHabilitados) return;

    const limpos = {
      dataInicial: analise.periodoImportado.inicio,
      dataFinal: analise.periodoImportado.fim,
      tag: '',
      atendente: '',
      status: ''
    };

    setFiltros(limpos);
    setErroFiltro('');

    onAplicarFiltros(limpos);
  }


  /* =========================================
     FORMATAR INDICADORES
  ========================================= */

  function formatarIndicador(id) {

    const valor = analise?.indicadores?.[id];

    if (valor == null) {
      return '—';
    }

    if (id === 'conversao') {

      return `${Number(valor).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}%`;

    }

    return Number(valor).toLocaleString('pt-BR');
  }


  /* =========================================
     INTERFACE
  ========================================= */

  return (
    <div className="dashboard">

      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Dashboard de marketing</h1>

          <p>
            Acompanhe o desempenho dos anúncios
            e a conversão dos atendimentos.
          </p>

          {possuiDados && (

            <div className="identificacao-analise">

              <strong>{analise.nome}</strong>

              <span>
                {format(
                  parseISO(analise.dataInicial),
                  'dd/MM/yyyy'
                )}

                {' a '}

                {format(
                  parseISO(analise.dataFinal),
                  'dd/MM/yyyy'
                )}
              </span>

              <span>
                Tag: {analise.filtros.tag || 'Todas'}
              </span>

            </div>

          )}

        </div>

        <button
          className="primary-button"
          type="button"
          onClick={onImportar}
        >
          <FileUp size={18} />
          Nova análise
        </button>

      </div>


      {/* =====================================
          FILTROS
      ===================================== */}

      <section className="dashboard-filtros">

        <div className="filtros-header">

          <SlidersHorizontal size={21} />

          <h2>Filtros de análise</h2>

        </div>

        <form onSubmit={aplicarFiltros}>

          <fieldset
            className="filtros-grid"
            disabled={!filtrosHabilitados}
          >


            {/* DATA INICIAL */}

            <div className="filtro-group">

              <label htmlFor="filtroDataInicial">
                Data inicial
              </label>

              <DatePicker
                {...calendario}
                id="filtroDataInicial"
                selected={paraCalendario(
                  filtros.dataInicial
                )}
                onChange={data =>
                  selecionarData('dataInicial', data)
                }
                minDate={paraCalendario(
                  analise?.periodoImportado?.inicio
                ) || undefined}
                maxDate={paraCalendario(
                  filtros.dataFinal ||
                  analise?.periodoImportado?.fim
                ) || undefined}
                disabled={!filtrosHabilitados}
              />

            </div>


            {/* DATA FINAL */}

            <div className="filtro-group">

              <label htmlFor="filtroDataFinal">
                Data final
              </label>

              <DatePicker
                {...calendario}
                id="filtroDataFinal"
                selected={paraCalendario(
                  filtros.dataFinal
                )}
                onChange={data =>
                  selecionarData('dataFinal', data)
                }
                minDate={paraCalendario(
                  filtros.dataInicial ||
                  analise?.periodoImportado?.inicio
                ) || undefined}
                maxDate={paraCalendario(
                  analise?.periodoImportado?.fim
                ) || undefined}
                disabled={!filtrosHabilitados}
              />

            </div>


            {/* TAG */}

            <div className="filtro-group">

              <label htmlFor="filtroTag">
                Tag
              </label>

              <select
                id="filtroTag"
                value={filtros.tag}
                onChange={e =>
                  atualizarFiltro('tag', e.target.value)
                }
              >

                <option value="">
                  Todas as tags
                </option>

                {(analise?.tags || []).map(tag => (

                  <option key={tag} value={tag}>
                    {tag}
                  </option>

                ))}

              </select>

            </div>


            {/* ATENDENTE */}

            <div className="filtro-group">

              <label htmlFor="filtroAtendente">
                Atendente
              </label>

              <select
                id="filtroAtendente"
                value={filtros.atendente}
                onChange={e =>
                  atualizarFiltro(
                    'atendente',
                    e.target.value
                  )
                }
              >

                <option value="">
                  Todos os atendentes
                </option>

                {(analise?.atendentes || []).map(atendente => (

                  <option
                    key={atendente}
                    value={atendente}
                  >
                    {atendente}
                  </option>

                ))}

              </select>

            </div>


            {/* STATUS */}

            <div className="filtro-group">

              <label htmlFor="filtroStatus">
                Status
              </label>

              <select
                id="filtroStatus"
                value={filtros.status}
                onChange={e =>
                  atualizarFiltro('status', e.target.value)
                }
              >

                <option value="">
                  Todos os status
                </option>

                {(analise?.status || []).map(status => (

                  <option key={status} value={status}>
                    {status}
                  </option>

                ))}

              </select>

            </div>


            {/* APLICAR FILTROS */}

            <div className="filtro-botao">

              <button
                type="submit"
                className="primary-button"
              >
                <Filter size={17} />
                Aplicar filtros
              </button>

            </div>

          </fieldset>

        </form>


        {/* MENSAGENS */}

        {!possuiDados && (

          <p className="filtros-aviso">
            Importe as planilhas para habilitar os filtros.
          </p>

        )}

        {erroFiltro && (

          <p
            className="filtro-erro"
            role="alert"
          >
            {erroFiltro}
          </p>

        )}


        {/* LIMPAR FILTROS */}

        {possuiDados && (

          <div className="filtros-rodape">

            <p>
              Click to WhatsApp considera apenas o período,
              sem filtro por tag, atendente ou status.
            </p>

            <button
              type="button"
              className="limpar-filtros"
              onClick={limparFiltros}
            >
              <RotateCcw size={15} />
              Limpar filtros
            </button>

          </div>

        )}

      </section>


      {/* =====================================
          CARDS DE INDICADORES
      ===================================== */}

      <section className="dashboard-indicadores">

        {indicadores.map(indicador => (

          <CardIndicador
            key={indicador.id}
            titulo={
              indicador.id === 'atendimentos' &&
              possuiDados &&
              !analise.filtros.tag
                ? 'Atendimentos'
                : indicador.titulo
            }
            valor={formatarIndicador(indicador.id)}
            icone={indicador.icone}
            cor={indicador.cor}
            descricao={indicador.descricao}
          />

        ))}

      </section>


      {/* =====================================
          GRÁFICOS
      ===================================== */}

      <GraficosDashboard
        impressao={impressao}
        contatosPorDia={analise?.contatosPorDia || []}
        motivos={analise?.motivos || []}
      />


      {/* =====================================
          OBSERVAÇÕES DOS DADOS
      ===================================== */}

      {possuiDados && (

        <section className="observacoes-dashboard">

          <h3>Critérios da análise</h3>

          <p>
            Período pela data inicial do atendimento.
            Conversão: atendimentos finalizados como compra
            divididos pelos atendimentos filtrados.
            A classificação não confirma o pagamento.
          </p>

          {!analise.tags.some(tag =>
            tag.normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase() === 'anuncio'
          ) && (

            <p>
              A tag ANÚNCIO não foi encontrada no arquivo.
              A análise inicial considera todas as tags.
            </p>

          )}

          {analise.registrosSemData > 0 && (

            <p>
              {analise.registrosSemData} registros com
              data inicial ausente ou inválida não
              participam dos cálculos por período.
            </p>

          )}

          {analise.registrosSemProtocolo > 0 && (

            <p>
              {analise.registrosSemProtocolo} registros
              sem protocolo foram desconsiderados.
            </p>

          )}

          {analise.registrosDuplicados > 0 && (

            <p>
              {analise.registrosDuplicados} protocolos
              repetidos: mantido o último registro
              na ordem do arquivo.
            </p>

          )}

          {analise.marketingDiasSemRegistro === null && (

            <p>
              Relatório de marketing por dia não importado.
            </p>

          )}

          {analise.marketingDiasSemRegistro > 0 && (

            <p>
              O relatório diário não contém valores válidos
              para {analise.marketingDiasSemRegistro} dia(s)
              do período. O total pode ser parcial.
            </p>

          )}

          {analise.marketingLinhasInvalidas > 0 && (

            <p>
              {analise.marketingLinhasInvalidas} linha(s)
              inválida(s) no relatório diário foram ignoradas.
            </p>

          )}

        </section>

      )}

    </div>
  );
}

export default Dashboard;
