
import {
  LayoutDashboard,
  FileUp,
  TrendingUp,
  Users,
  Megaphone,
  History,
  FileText,
  CalendarDays,
  CircleUserRound
} from 'lucide-react';

import logoCampos from '../assets/logo-campos.webp';

const menuItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard
  },
  {
    id: 'importacao',
    label: 'Nova análise',
    icon: FileUp
  },
  {
    id: 'conversoes',
    label: 'Conversões',
    icon: TrendingUp
  },
  {
    id: 'atendentes',
    label: 'Atendentes',
    icon: Users
  },
  {
    id: 'anuncios',
    label: 'Anúncios',
    icon: Megaphone
  },
  {
    id: 'relatorios',
    label: 'Relatórios',
    icon: FileText
  },
  {
    id: 'historico',
    label: 'Histórico',
    icon: History
  }
];

function Sidebar({ paginaAtiva, setPaginaAtiva }) {

  const dataAtual = new Date().toLocaleDateString('pt-BR');

  return (
    <header className="topbar">

      {/* CABEÇALHO SUPERIOR */}

      <div className="topbar-header">

        {/* LOGOTIPO CAMPOS */}

        <div className="topbar-logo">

          <svg
            width="0"
            height="0"
            aria-hidden="true"
            style={{ position: 'absolute' }}
          >
            <defs>
              <filter
                id="logo-branco-dourado"
                colorInterpolationFilters="sRGB"
              >

                <feColorMatrix
                  in="SourceGraphic"
                  type="matrix"
                  values="
                     0 0 0 0 0
                     0 0 0 0 0
                     0 0 0 0 0
                    -8 0 8 0 0
                  "
                  result="mascaraAzul"
                />

                <feFlood
                  floodColor="#ffffff"
                  result="branco"
                />

                <feComposite
                  in="branco"
                  in2="mascaraAzul"
                  operator="in"
                  result="partesBrancas"
                />

                <feComposite
                  in="partesBrancas"
                  in2="SourceGraphic"
                  operator="atop"
                />

              </filter>
            </defs>
          </svg>

          <img
            src={logoCampos}
            alt="Farmácia Campos"
            className="logo-campos"
          />

          <svg className="logo-analytics" viewBox="0 0 128 14" role="img" aria-label="Analytics Marketing">
            <text y="11" textLength="128">ANALYTICS MARKETING</text>
          </svg>

        </div>

        {/* INFORMAÇÕES DO USUÁRIO */}

        <div className="topbar-actions">

          <div className="topbar-date">
            <CalendarDays size={18} />
            <span>{dataAtual}</span>
          </div>

          <div className="topbar-user">

            <CircleUserRound size={32} />

            <div>
              <strong>Farmácia Campos</strong>
              <span>Marketing</span>
            </div>

          </div>

        </div>

      </div>

      {/* MENU DE NAVEGAÇÃO */}

      <nav
        className="topbar-menu"
        aria-label="Menu principal"
      >

        {menuItems.map(({ id, label, icon: Icon }) => (

          <button
            key={id}
            type="button"
            className={`menu-item ${
              paginaAtiva === id ? 'active' : ''
            }`}
            aria-current={
              paginaAtiva === id ? 'page' : undefined
            }
            onClick={() => setPaginaAtiva(id)}
          >

            <Icon size={18} />

            <span>{label}</span>

          </button>

        ))}

      </nav>

    </header>
  );
}

export default Sidebar;
