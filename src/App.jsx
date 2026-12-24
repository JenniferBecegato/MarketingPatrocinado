import { useState, useMemo } from 'react';

import Sidebar from './components/Sidebar';
import AcessoProtegido from './components/AcessoProtegido';

import Dashboard from './pages/Dashboard';
import NovaAnalise from './pages/NovaAnalise';
import Conversoes from './pages/Conversoes';
import Atendentes from './pages/Atendentes';
import Anuncios from './pages/Anuncios';
import Relatorios from './pages/Relatorios';
import Historico from './pages/Historico';

import {
  processarAnalise,
  obterOpcoesFiltros
} from './services/analiseService';

import {
  salvarAnaliseNoSupabase
} from './services/historicoSupabaseService';

import './App.css';


/* =========================================
   TÍTULOS DAS PÁGINAS
========================================= */

const titulos = {

  dashboard: 'Dashboard',
  importacao: 'Nova análise',
  conversoes: 'Conversões',
  atendentes: 'Atendentes',
  anuncios: 'Anúncios',
  historico: 'Histórico',
  relatorios: 'Relatórios'

};


/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

function App({

  usuario,
  perfil,
  papel,
  onSair

}) {


  /* =========================================
     ESTADOS GLOBAIS
  ========================================= */

  const [paginaAtiva, setPaginaAtiva] =
    useState('dashboard');

  const [dadosImportados, setDadosImportados] =
    useState(null);

  const [filtros, setFiltros] =
    useState({});


  /* =========================================
     RECEBER E SALVAR ANÁLISE
  ========================================= */

  async function receberAnalise(dados) {


    /* IDENTIFICAR TAG ANÚNCIO */

    const { tags } = obterOpcoesFiltros(
      dados.relatorios
    );


    const tagAnuncio = tags.find(tag =>

      tag
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase() === 'anuncio'

    );


    /* CONFIGURAR FILTROS INICIAIS */

    const filtrosIniciais = {

      dataInicial: dados.dataInicial,

      dataFinal: dados.dataFinal,

      tag: tagAnuncio || 'ANÚNCIO',

      atendente: '',

      status: ''

    };


    /* PROCESSAR INDICADORES */

    const resultado = processarAnalise(

      dados,

      filtrosIniciais

    );


    /* SALVAR NO SUPABASE */

    await salvarAnaliseNoSupabase(

      resultado,

      dados

    );


    /* ATUALIZAR DADOS DO SISTEMA */

    setDadosImportados(dados);

    setFiltros(filtrosIniciais);


    /* ABRIR DASHBOARD APÓS SALVAMENTO */

    setPaginaAtiva('dashboard');

  }


  /* =========================================
     PROCESSAR INDICADORES
  ========================================= */

  const analise = useMemo(() => {

    if (!dadosImportados) {

      return null;

    }

    return processarAnalise(

      dadosImportados,

      filtros

    );

  }, [dadosImportados, filtros]);


  /* =========================================
     RENDERIZAR PÁGINAS
  ========================================= */

  function renderizarPagina() {

    switch (paginaAtiva) {


      /* DASHBOARD */

      case 'dashboard':

        return (

          <Dashboard

            onImportar={() =>
              setPaginaAtiva('importacao')
            }

            analise={analise}

            onAplicarFiltros={setFiltros}

          />

        );


      /* NOVA ANÁLISE */

      case 'importacao':

        return (

          <NovaAnalise

            onAnaliseConcluida={receberAnalise}

          />

        );


      /* CONVERSÕES */

      case 'conversoes':

        return (

          <Conversoes

            analise={analise}

            onImportar={() =>
              setPaginaAtiva('importacao')
            }

            onVoltar={() =>
              setPaginaAtiva('dashboard')
            }

          />

        );


      /* ATENDENTES */

      case 'atendentes':

        return (

          <Atendentes

            dadosImportados={dadosImportados}

            filtros={filtros}

            onImportar={() =>
              setPaginaAtiva('importacao')
            }

            onVoltar={() =>
              setPaginaAtiva('dashboard')
            }

          />

        );


      /* ANÚNCIOS */

      case 'anuncios':

        return (

          <Anuncios

            dadosImportados={dadosImportados}

            onImportar={() =>
              setPaginaAtiva('importacao')
            }

            onVoltar={() =>
              setPaginaAtiva('dashboard')
            }

          />

        );


      /* RELATÓRIOS */

      case 'relatorios':

        return (

          <Relatorios

            analise={analise}

            dadosImportados={dadosImportados}

            onImportar={() =>
              setPaginaAtiva('importacao')
            }

            onVoltar={() =>
              setPaginaAtiva('dashboard')
            }

          />

        );


      /* HISTÓRICO */

      case 'historico':

        return (

          <Historico

            usuarioId={usuario.id}

            analise={analise}

            dadosImportados={dadosImportados}

          />

        );


      /* DEMAIS PÁGINAS */

      default:

        return (

          <div className="empty-state">

            <h2>{titulos[paginaAtiva]}</h2>

            <p>
              Esta funcionalidade será implementada
              em breve.
            </p>

          </div>

        );

    }

  }


  /* =========================================
     INTERFACE PRINCIPAL
  ========================================= */

  return (

    <div className="app-layout">

      <Sidebar

        paginaAtiva={paginaAtiva}

        setPaginaAtiva={setPaginaAtiva}

        usuario={usuario}

        perfil={perfil}

        papel={papel}

        onSair={onSair}

      />


      <main className="main-content">

        {renderizarPagina()}

      </main>

    </div>

  );

}


/* =========================================
   PROTEÇÃO DE ACESSO
========================================= */

function AppProtegido() {

  return (

    <AcessoProtegido>

      {({

        usuario,

        perfil,

        papel,

        onSair

      }) => (

        <App

          key={usuario.id}

          usuario={usuario}

          perfil={perfil}

          papel={papel}

          onSair={onSair}

        />

      )}

    </AcessoProtegido>

  );

}


export default AppProtegido;
