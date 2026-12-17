
import { useState } from 'react';

import {

  FileText,
  FileSpreadsheet,
  Download,
  FileUp,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Settings2

} from 'lucide-react';

import {

  SECOES_RELATORIO,

  montarRelatorio,

  exportarPDF,

  exportarExcel,

  formatarData

} from '../services/relatoriosService';

import '../styles/Relatorios.css';


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function Relatorios({

  analise,

  dadosImportados,

  onImportar,

  onVoltar

}) {


  /* =========================================
     ESTADOS
  ========================================= */

  const [nome, setNome] = useState(
    analise?.nome || ''
  );

  const [secoes, setSecoes] = useState(

    SECOES_RELATORIO
      .map(item => item.id)

  );

  const [formato, setFormato] =
    useState('pdf');

  const [exportando, setExportando] =
    useState(false);

  const [erro, setErro] =
    useState('');

  const [sucesso, setSucesso] =
    useState('');


  /* =========================================
     ALTERAR CONFIGURAÇÕES
  ========================================= */

  function limparMensagens() {

    setErro('');

    setSucesso('');

  }


  /* MARCAR OU DESMARCAR SEÇÃO */

  function alternarSecao(id) {

    setSecoes(anterior =>

      anterior.includes(id)

        ? anterior.filter(
            item => item !== id
          )

        : [...anterior, id]

    );

    limparMensagens();

  }


  /* SELECIONAR TODAS AS SEÇÕES */

  function selecionarTodas() {

    if (
      secoes.length ===
      SECOES_RELATORIO.length
    ) {

      setSecoes([]);

    } else {

      setSecoes(
        SECOES_RELATORIO.map(
          item => item.id
        )
      );

    }

    limparMensagens();

  }


  /* =========================================
     PREPARAR RELATÓRIO
  ========================================= */

  function prepararRelatorio() {

    return montarRelatorio({

      nome,

      analise,

      dadosImportados,

      secoes

    });

  }


  /* =========================================
     EXPORTAR RELATÓRIO
  ========================================= */

  async function gerarArquivo() {

    if (exportando) return;

    setErro('');

    setSucesso('');

    setExportando(true);

    try {

      const relatorio =
        prepararRelatorio();

      if (formato === 'pdf') {

        await exportarPDF(relatorio, { analise, dadosImportados, secoes });

      } else {

        exportarExcel(relatorio);

      }

      setSucesso(

        `Relatório ${formato.toUpperCase()} gerado. Confira os downloads do navegador.`

      );

    } catch (erro) {

      setErro(

        erro.message ||
        'Não foi possível exportar o relatório.'

      );

    } finally {

      setExportando(false);

    }

  }


  /* =========================================
     TELA SEM ANÁLISE
  ========================================= */

  if (!analise) {

    return (

      <div className="relatorios">

        <div className="page-heading">

          <div>

            <h1>Gerar relatório</h1>

            <p>

              Personalize e exporte os resultados
              da análise de marketing.

            </p>

          </div>

        </div>

        <div className="empty-state">

          <FileText size={44} />

          <h2>Nenhuma análise disponível</h2>

          <p>

            Importe os relatórios da Suri antes
            de gerar um relatório.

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
     INTERFACE
  ========================================= */

  return (

    <div className="relatorios">


      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Gerar relatório</h1>

          <p>

            Personalize e exporte os resultados
            da análise atual.

          </p>

        </div>

        <button

          type="button"

          className="relatorios-secondary-button"

          onClick={onVoltar}

        >

          <ArrowLeft size={17} />

          Dashboard

        </button>

      </div>


      {/* =====================================
          IDENTIFICAÇÃO
      ===================================== */}

      <section className="relatorios-section">

        <div className="relatorios-section-header">

          <h2>Identificação do relatório</h2>

        </div>

        <div className="relatorios-fields">


          {/* NOME DO RELATÓRIO */}

          <div className="relatorios-field relatorios-nome">

            <label htmlFor="nomeRelatorio">

              Nome do relatório

            </label>

            <input

              id="nomeRelatorio"

              type="text"

              maxLength={100}

              value={nome}

              disabled={exportando}

              onChange={event => {

                setNome(event.target.value);

                limparMensagens();

              }}

              placeholder="Informe o nome do relatório"

            />

          </div>


          {/* DATA INICIAL */}

          <div className="relatorios-field">

            <label>Data inicial</label>

            <div className="relatorios-readonly">

              {formatarData(
                analise.dataInicial
              )}

            </div>

          </div>


          {/* DATA FINAL */}

          <div className="relatorios-field">

            <label>Data final</label>

            <div className="relatorios-readonly">

              {formatarData(
                analise.dataFinal
              )}

            </div>

          </div>


          {/* TAG */}

          <div className="relatorios-field">

            <label>Tag</label>

            <div className="relatorios-readonly">

              {analise.filtros.tag || 'Todas'}

            </div>

          </div>


          {/* ATENDENTE */}

          <div className="relatorios-field">

            <label>Atendente</label>

            <div className="relatorios-readonly">

              {analise.filtros.atendente || 'Todos'}

            </div>

          </div>


          {/* STATUS */}

          <div className="relatorios-field">

            <label>Status</label>

            <div className="relatorios-readonly">

              {analise.filtros.status || 'Todos'}

            </div>

          </div>

        </div>


        <div className="relatorios-aviso">

          <Settings2 size={18} />

          <p>

            O relatório utiliza os filtros aplicados
            no dashboard. As seções Atendentes e
            Anúncios preservam os critérios
            próprios dessas páginas.

          </p>

        </div>

      </section>


      {/* =====================================
          CONFIGURAÇÕES
      ===================================== */}

      <div className="relatorios-config-grid">


        {/* SELEÇÃO DAS INFORMAÇÕES */}

        <section className="relatorios-section">

          <div className="relatorios-section-header">

            <h2>Informações do relatório</h2>

            <span>

              {secoes.length} de
              {' '}
              {SECOES_RELATORIO.length}

            </span>

          </div>


          {/* SELECIONAR TODAS */}

          <label className="relatorios-checkbox-todas">

            <input

              type="checkbox"

              checked={

                secoes.length ===
                SECOES_RELATORIO.length

              }

              disabled={exportando}

              onChange={selecionarTodas}

            />

            Selecionar todas

          </label>


          {/* OPÇÕES */}

          <div className="relatorios-opcoes">

            {SECOES_RELATORIO.map(item => (

              <label

                key={item.id}

                className={`relatorios-checkbox ${
                  secoes.includes(item.id)
                    ? 'selecionado'
                    : ''
                }`}

              >

                <input

                  type="checkbox"

                  checked={
                    secoes.includes(item.id)
                  }

                  disabled={exportando}

                  onChange={() =>
                    alternarSecao(item.id)
                  }

                />

                <span>{item.titulo}</span>

              </label>

            ))}

          </div>

        </section>


        {/* ===================================
            FORMATO DO ARQUIVO
        =================================== */}

        <section className="relatorios-section">

          <div className="relatorios-section-header">

            <h2>Formato de exportação</h2>

          </div>

          <div

            className="relatorios-formatos"

            role="group"

            aria-label="Formato de exportação"

          >


            {/* PDF */}

            <button

              type="button"

              aria-pressed={formato === 'pdf'}

              disabled={exportando}

              className={`relatorios-formato ${
                formato === 'pdf'
                  ? 'formato-selecionado'
                  : ''
              }`}

              onClick={() => {

                setFormato('pdf');

                setSucesso('');

              }}

            >

              <div className="formato-icone formato-pdf">

                <FileText size={28} />

              </div>

              <div className="formato-descricao">

                <strong>PDF</strong>

                <span>

                  Relatório gerencial com
                  identidade visual da Campos.

                </span>

              </div>

              {formato === 'pdf' && (

                <CheckCircle2

                  size={20}

                  className="formato-check"

                />

              )}

            </button>


            {/* EXCEL */}

            <button

              type="button"

              aria-pressed={formato === 'excel'}

              disabled={exportando}

              className={`relatorios-formato ${
                formato === 'excel'
                  ? 'formato-selecionado'
                  : ''
              }`}

              onClick={() => {

                setFormato('excel');

                setSucesso('');

              }}

            >

              <div className="formato-icone formato-excel">

                <FileSpreadsheet size={28} />

              </div>

              <div className="formato-descricao">

                <strong>Excel</strong>

                <span>

                  Planilhas editáveis com os
                  dados organizados em abas.

                </span>

              </div>

              {formato === 'excel' && (

                <CheckCircle2

                  size={20}

                  className="formato-check"

                />

              )}

            </button>

          </div>

        </section>

      </div>


      {/* =====================================
          MENSAGENS
      ===================================== */}

      {erro && (

        <div

          className="relatorios-mensagem mensagem-erro"

          role="alert"

        >

          <AlertCircle size={19} />

          <span>{erro}</span>

        </div>

      )}

      {sucesso && (

        <div

          className="relatorios-mensagem mensagem-sucesso"

          role="status"

        >

          <CheckCircle2 size={19} />

          <span>{sucesso}</span>

        </div>

      )}


      {/* =====================================
          BOTÕES DE AÇÃO
      ===================================== */}

      <div className="relatorios-actions">

        <button

          type="button"

          className="primary-button"

          disabled={exportando}

          onClick={gerarArquivo}

        >

          {exportando ? (

            <>

              <LoaderCircle

                size={18}

                className="relatorios-carregando"

              />

              Gerando arquivo...

            </>

          ) : (

            <>

              <Download size={18} />

              Exportar
              {' '}
              {formato === 'pdf'
                ? 'PDF'
                : 'Excel'}

            </>

          )}

        </button>

      </div>

    </div>

  );

}

export default Relatorios;
