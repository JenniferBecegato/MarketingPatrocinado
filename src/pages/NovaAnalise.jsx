import { offset, shift } from '@floating-ui/react';

import { useState, useRef } from 'react';

import {

  FileSpreadsheet,
  UploadCloud,
  ChartNoAxesCombined,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Save,
  X

} from 'lucide-react';

import DatePicker, {
  registerLocale
} from 'react-datepicker';

import { ptBR } from 'date-fns/locale';

import { format, isValid } from 'date-fns';

import {
  importarRelatorios
} from '../services/excelService';

import 'react-datepicker/dist/react-datepicker.css';

import '../styles/NovaAnalise.css';


registerLocale('pt-BR', ptBR);


/* =========================================
   CONFIGURAÇÃO DO CALENDÁRIO
========================================= */

const calendario = {

  locale: 'pt-BR',

  dateFormat: 'dd/MM/yyyy',

  placeholderText: 'DD/MM/AAAA',

  popperPlacement: 'bottom-start',

  popperProps: {

    middleware: [

      offset(6),

      shift({ padding: 8 })

    ]

  },

  showPopperArrow: false,


  onCalendarOpen() {

    requestAnimationFrame(() => {

      document

        .querySelector(
          '.analise-fields .react-datepicker-popper'
        )

        ?.scrollIntoView({
          block: 'nearest'
        });

    });

  }

};


/* =========================================
   ABRIR MODAL DE RESULTADO
========================================= */

function abrirResumo(dialog) {

  if (dialog && !dialog.open) {

    dialog.showModal();

  }

}


/* =========================================
   RELATÓRIOS DA SURI
========================================= */

const relatorios = [

  {

    id: 'atendimentos',

    titulo: 'Relatório de atendimentos',

    descricao:
      'Tags, protocolos, status e motivos de encerramento.',

    obrigatorio: true

  },

  {

    id: 'marketingDia',

    titulo: 'Marketing por dia',

    descricao:
      'Quantidade de contatos recebidos por dia.',

    obrigatorio: false

  },

  {

    id: 'marketingAnuncio',

    titulo: 'Marketing por anúncio',

    descricao:
      'Identificação dos anúncios, links e quantidade de contatos.',

    obrigatorio: false

  }

];


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function NovaAnalise({ onAnaliseConcluida }) {


  /* =========================================
     ESTADOS
  ========================================= */

  const [nome, setNome] = useState('');

  const [dataInicial, setDataInicial] =
    useState(null);

  const [dataFinal, setDataFinal] =
    useState(null);

  const [arquivos, setArquivos] =
    useState({});

  const [erros, setErros] =
    useState({});

  const [processando, setProcessando] =
    useState(false);

  const [erroGeral, setErroGeral] =
    useState('');

  const [resultado, setResultado] =
    useState(null);


  /* ESTADOS DE SALVAMENTO */

  const [salvando, setSalvando] =
    useState(false);

  const [erroSalvamento, setErroSalvamento] =
    useState('');

  const salvandoRef = useRef(false);

  const ocupado = processando || salvando;


  /* =========================================
     SELECIONAR ARQUIVO
  ========================================= */

  function selecionarArquivo(event, tipo) {

    const arquivo = event.target.files?.[0];

    if (!arquivo || ocupado) return;


    setResultado(null);

    setErroGeral('');

    setErroSalvamento('');


    if (!arquivo.name.toLowerCase().endsWith('.xlsx')) {

      setErros(anterior => ({

        ...anterior,

        [tipo]: 'Selecione um arquivo no formato .xlsx.'

      }));


      event.target.value = '';

      return;

    }


    setArquivos(anterior => ({

      ...anterior,

      [tipo]: arquivo

    }));


    setErros(anterior => ({

      ...anterior,

      [tipo]: ''

    }));


    event.target.value = '';

  }


  /* =========================================
     REMOVER ARQUIVO
  ========================================= */

  function removerArquivo(tipo) {

    if (ocupado) return;


    setArquivos(anterior => {

      const novosArquivos = {
        ...anterior
      };

      delete novosArquivos[tipo];

      return novosArquivos;

    });


    setErros(anterior => ({

      ...anterior,

      [tipo]: ''

    }));


    setResultado(null);

    setErroGeral('');

    setErroSalvamento('');

  }


  /* =========================================
     LIMPAR ANÁLISE
  ========================================= */

  function limparAnalise() {

    if (ocupado) return;

    setNome('');

    setDataInicial(null);

    setDataFinal(null);

    setArquivos({});

    setErros({});

    setErroGeral('');

    setResultado(null);

    setErroSalvamento('');

  }


  /* =========================================
     PROCESSAR ANÁLISE
  ========================================= */

  async function processarAnalise() {

    if (ocupado) return;


    setErroGeral('');

    setResultado(null);

    setErroSalvamento('');


    /* VALIDAR NOME */

    if (!nome.trim()) {

      setErros(anterior => ({

        ...anterior,

        nome: 'Informe o nome da análise.'

      }));


      document

        .getElementById('nomeAnalise')

        ?.focus();


      return;

    }


    /* VALIDAR ARQUIVO OBRIGATÓRIO */

    if (!arquivos.atendimentos) {

      setErroGeral(

        'Selecione o relatório de atendimentos da Suri. ' +

        'Esse arquivo é obrigatório para realizar a análise.'

      );

      return;

    }


    /* VALIDAR DATA INICIAL */

    if (!dataInicial || !isValid(dataInicial)) {

      setErroGeral(
        'Selecione uma data inicial válida.'
      );

      return;

    }


    /* VALIDAR DATA FINAL */

    if (!dataFinal || !isValid(dataFinal)) {

      setErroGeral(
        'Selecione uma data final válida.'
      );

      return;

    }


    /* CONVERTER DATAS */

    const inicio = format(
      dataInicial,
      'yyyy-MM-dd'
    );

    const fim = format(
      dataFinal,
      'yyyy-MM-dd'
    );


    /* VALIDAR PERÍODO */

    if (inicio > fim) {

      setErroGeral(

        'A data inicial não pode ser maior que a data final.'

      );

      return;

    }


    /* IMPORTAR PLANILHAS */

    setProcessando(true);


    try {

      const dadosImportados =
        await importarRelatorios(arquivos);


      setResultado({

        nome: nome.trim(),

        dataInicial: inicio,

        dataFinal: fim,

        relatorios: dadosImportados

      });


    } catch (erro) {

      setErroGeral(

        erro.message ||

        'Erro ao processar os arquivos.'

      );


    } finally {

      setProcessando(false);

    }

  }


  /* =========================================
     SALVAR ANÁLISE NO SUPABASE
  ========================================= */

  async function salvarResultado(event) {

    event.preventDefault();


    if (salvandoRef.current || !resultado) {

      return;

    }


    if (
      typeof onAnaliseConcluida !== 'function'
    ) {

      setErroSalvamento(

        'Não foi possível iniciar o salvamento.'

      );

      return;

    }


    salvandoRef.current = true;

    setSalvando(true);

    setErroSalvamento('');


    try {

      await onAnaliseConcluida(resultado);


    } catch (erro) {

      setErroSalvamento(

        erro.message ||

        'Não foi possível salvar a análise.'

      );


    } finally {

      salvandoRef.current = false;

      setSalvando(false);

    }

  }


  /* =========================================
     INTERFACE
  ========================================= */

  return (

    <div className="nova-analise">


      {/* CABEÇALHO */}

      <div className="page-heading">

        <div>

          <h1>Nova análise</h1>

          <p>

            Importe os relatórios da Suri para iniciar
            uma análise de marketing.

          </p>

        </div>

      </div>


      {/* IDENTIFICAÇÃO DA ANÁLISE */}

      <section className="analise-section">

        <h2>Identificação da análise</h2>


        <div className="analise-fields">


          {/* NOME DA ANÁLISE */}

          <div className="form-group campo-nome">

            <label htmlFor="nomeAnalise">

              Nome da análise

            </label>


            <input

              id="nomeAnalise"

              required

              aria-invalid={Boolean(erros.nome)}

              aria-describedby={
                erros.nome ? 'erroNome' : undefined
              }

              type="text"

              placeholder="Ex.: Campanha de dezembro"

              value={nome}

              disabled={ocupado}

              onChange={e => {

                setNome(e.target.value);


                if (
                  erros.nome &&
                  e.target.value.trim()
                ) {

                  setErros(anterior => ({

                    ...anterior,

                    nome: ''

                  }));

                }


                setResultado(null);

                setErroGeral('');

                setErroSalvamento('');

              }}

            />


            {erros.nome && (

              <span

                id="erroNome"

                className="mensagem-erro"

                role="alert"

              >

                {erros.nome}

              </span>

            )}

          </div>


          {/* DATA INICIAL */}

          <div className="form-group">

            <label htmlFor="dataInicial">

              Data inicial

            </label>


            <DatePicker

              id="dataInicial"

              selected={dataInicial}

              onChange={data => {

                setDataInicial(data);

                setResultado(null);

                setErroGeral('');

                setErroSalvamento('');

              }}

              {...calendario}

              maxDate={dataFinal || undefined}

              disabled={ocupado}

              showIcon

              toggleCalendarOnIconClick

              showMonthDropdown

              showYearDropdown

              dropdownMode="select"

              strictParsing

              autoComplete="off"

            />

          </div>


          {/* DATA FINAL */}

          <div className="form-group">

            <label htmlFor="dataFinal">

              Data final

            </label>


            <DatePicker

              id="dataFinal"

              selected={dataFinal}

              onChange={data => {

                setDataFinal(data);

                setResultado(null);

                setErroGeral('');

                setErroSalvamento('');

              }}

              {...calendario}

              minDate={dataInicial || undefined}

              disabled={ocupado}

              showIcon

              toggleCalendarOnIconClick

              showMonthDropdown

              showYearDropdown

              dropdownMode="select"

              strictParsing

              autoComplete="off"

            />

          </div>

        </div>

      </section>


      {/* RELATÓRIOS DA SURI */}

      <section className="analise-section">


        <div className="section-heading">

          <h2>Relatórios da Suri</h2>

          <span>

            {Object.keys(arquivos).length}
            {' de 3 arquivos selecionados'}

          </span>

        </div>


        {/* CARDS DE IMPORTAÇÃO */}

        <div className="upload-grid">

          {relatorios.map(relatorio => (

            <div

              key={relatorio.id}

              className={`upload-card ${

                arquivos[relatorio.id]

                  ? 'arquivo-carregado'

                  : ''

              }`}

            >


              <div className="upload-icon">

                <FileSpreadsheet size={22} />

              </div>


              <h3>{relatorio.titulo}</h3>


              <p>{relatorio.descricao}</p>


              <span

                className={`tipo-arquivo ${

                  relatorio.obrigatorio

                    ? 'obrigatorio'

                    : ''

                }`}

              >

                {relatorio.obrigatorio

                  ? 'Obrigatório'

                  : 'Opcional'

                }

              </span>


              {/* ARQUIVO SELECIONADO */}

              {arquivos[relatorio.id] ? (

                <div className="arquivo-info">


                  <CheckCircle2 size={22} />


                  <div className="arquivo-detalhes">

                    <strong

                      title={
                        arquivos[relatorio.id].name
                      }

                    >

                      {arquivos[relatorio.id].name}

                    </strong>


                    <span>

                      {(

                        arquivos[relatorio.id].size /
                        1024

                      ).toFixed(1)} KB

                    </span>

                  </div>


                  <button

                    type="button"

                    className="remover-arquivo"

                    disabled={ocupado}

                    title="Remover arquivo"

                    aria-label={
                      `Remover ${relatorio.titulo}`
                    }

                    onClick={() =>

                      removerArquivo(relatorio.id)

                    }

                  >

                    <X size={18} />

                  </button>

                </div>

              ) : (

                <label className="upload-area">

                  <UploadCloud size={21} />

                  <strong>Selecionar arquivo</strong>

                  <span>Formato Excel (.xlsx)</span>


                  <input

                    type="file"

                    accept=".xlsx"

                    disabled={ocupado}

                    aria-label={relatorio.titulo}

                    onChange={event =>

                      selecionarArquivo(

                        event,

                        relatorio.id

                      )

                    }

                  />

                </label>

              )}


              {/* ERRO DO ARQUIVO */}

              {erros[relatorio.id] && (

                <p

                  className="mensagem-erro"

                  role="alert"

                >

                  {erros[relatorio.id]}

                </p>

              )}

            </div>

          ))}

        </div>


        {/* AVISO DE PRIVACIDADE */}

        <div className="aviso-privacidade">


          <ShieldCheck size={22} />


          <p>

            As planilhas são processadas localmente.
            Somente os resultados consolidados são
            armazenados no histórico compartilhado.

          </p>

        </div>

      </section>


      {/* MENSAGEM DE ERRO GERAL */}

      {erroGeral && (

        <div

          className="analise-erro-geral"

          role="alert"

        >

          <AlertCircle

            size={16}

            aria-hidden="true"

          />

          <p>{erroGeral}</p>

        </div>

      )}


      {/* BOTÕES DE AÇÃO */}

      <div className="analise-actions">


        <button

          type="button"

          className="secondary-button"

          disabled={ocupado}

          onClick={limparAnalise}

        >

          Limpar

        </button>


        <button

          type="button"

          className="primary-button"

          disabled={ocupado}

          onClick={processarAnalise}

        >

          {processando ? (

            <>

              <LoaderCircle

                size={19}

                className="icone-carregando"

              />

              Processando arquivos...

            </>

          ) : (

            <>

              <ChartNoAxesCombined size={19} />

              Processar análise

            </>

          )}

        </button>

      </div>


      {/* MODAL DE CONFIRMAÇÃO */}

      {resultado && (

        <dialog

          ref={abrirResumo}

          className="resultado-importacao"

          aria-labelledby="titulo-resultado"

          onCancel={event => {

            if (salvandoRef.current) {

              event.preventDefault();

            }

          }}

          onClose={() => {

            setResultado(null);

            setErroSalvamento('');

          }}

        >


          {/* CABEÇALHO DO MODAL */}

          <div className="resultado-header">

            <CheckCircle2 size={32} />


            <div>

              <h2 id="titulo-resultado">

                Importação concluída com sucesso!

              </h2>


              <p>

                Os arquivos foram lidos e validados
                corretamente.

              </p>

            </div>

          </div>


          {/* RESUMO DOS RELATÓRIOS */}

          <div className="resultado-grid">

            {Object.entries(resultado.relatorios)

              .filter(([, relatorio]) =>
                Boolean(relatorio)
              )

              .map(([tipo, relatorio]) => (

                <div

                  className="resultado-item"

                  key={tipo}

                >


                  <FileSpreadsheet size={24} />


                  <h3>{relatorio.nome}</h3>


                  <strong>

                    {relatorio.totalRegistros

                      .toLocaleString('pt-BR')

                    }

                  </strong>


                  <span>Registros importados</span>


                  <small>

                    {relatorio.totalColunas}
                    {' colunas encontradas'}

                  </small>

                </div>

              ))}

          </div>


          {/* OBSERVAÇÃO */}

          <p className="resultado-observacao">

            As quantidades apresentadas correspondem
            aos registros importados, antes dos filtros
            de análise.

          </p>


          {/* ERRO DE SALVAMENTO */}

          {erroSalvamento && (

            <div

              className="erro-salvamento"

              role="alert"

            >

              <AlertCircle size={18} />

              <span>{erroSalvamento}</span>

            </div>

          )}


          {/* SALVAR E ABRIR DASHBOARD */}

          <form onSubmit={salvarResultado}>


            <button

              className="primary-button"

              type="submit"

              disabled={salvando}

            >

              {salvando ? (

                <>

                  <LoaderCircle

                    size={18}

                    className="spinner-salvamento"

                  />

                  Salvando análise...

                </>

              ) : (

                <>

                  <Save size={18} />

                  Salvar

                </>

              )}

            </button>

          </form>

        </dialog>

      )}

    </div>

  );

}


export default NovaAnalise;