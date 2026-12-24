import { useState } from 'react';

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';

import { supabase } from '../lib/supabaseClient';

import Cadastro from './Cadastro';

import LogoAcesso from '../components/LogoAcesso';

import '../styles/Login.css';


function Login() {

  /* =========================================
     ESTADOS
  ========================================= */

  const [email, setEmail] = useState('');

  const [senha, setSenha] = useState('');

  const [mostrarSenha, setMostrarSenha] =
    useState(false);

  const [carregando, setCarregando] =
    useState(false);

  const [erro, setErro] = useState('');

  const [exibirCadastro, setExibirCadastro] =
    useState(false);


  /* =========================================
     REALIZAR LOGIN
  ========================================= */

  async function realizarLogin(event) {

    event.preventDefault();

    if (carregando) return;

    setErro('');

    setCarregando(true);

    try {

      const { error } =
        await supabase.auth.signInWithPassword({

          email: email.trim(),

          password: senha

        });

      if (error) {

        throw error;

      }

    } catch (error) {

      if (error.code === 'invalid_credentials') {

        setErro(
          'E-mail ou senha incorretos.'
        );

      } else if (
        error.code === 'email_not_confirmed'
      ) {

        setErro(
          'Confirme seu e-mail antes de entrar.'
        );

      } else {

        setErro(
          'Não foi possível entrar. Tente novamente.'
        );

      }

    } finally {

      setCarregando(false);

    }

  }


  /* =========================================
     EXIBIR TELA DE CADASTRO
  ========================================= */

  if (exibirCadastro) {

    return (

      <Cadastro

        onVoltar={() =>
          setExibirCadastro(false)
        }

      />

    );

  }


  /* =========================================
     INTERFACE DO LOGIN
  ========================================= */

  return (

    <div className="login-container">

      <div className="login-card">

        {/* IDENTIDADE VISUAL */}

        <div className="login-brand">

          <LogoAcesso />

          <span>Analytics</span>

        </div>


        {/* CONTEÚDO */}

        <div className="login-content">

          <div className="login-heading">

            <h1>Bem-vindo!</h1>

            <p>
              Entre com sua conta para acessar
              o sistema.
            </p>

          </div>


          {/* FORMULÁRIO */}

          <form onSubmit={realizarLogin}>

            {/* E-MAIL */}

            <div className="login-group">

              <label htmlFor="login-email">

                E-mail

              </label>

              <div className="login-input">

                <Mail size={19} />

                <input

                  id="login-email"

                  type="email"

                  placeholder="Digite seu e-mail"

                  value={email}

                  onChange={event =>

                    setEmail(event.target.value)

                  }

                  autoComplete="username"

                  disabled={carregando}

                  required

                />

              </div>

            </div>


            {/* SENHA */}

            <div className="login-group">

              <label htmlFor="login-senha">

                Senha

              </label>

              <div className="login-input">

                <LockKeyhole size={19} />

                <input

                  id="login-senha"

                  type={

                    mostrarSenha
                      ? 'text'
                      : 'password'

                  }

                  placeholder="Digite sua senha"

                  value={senha}

                  onChange={event =>

                    setSenha(event.target.value)

                  }

                  autoComplete="current-password"

                  disabled={carregando}

                  required

                />


                {/* MOSTRAR / OCULTAR SENHA */}

                <button

                  type="button"

                  className="login-toggle-password"

                  aria-label={

                    mostrarSenha
                      ? 'Ocultar senha'
                      : 'Mostrar senha'

                  }

                  onClick={() =>

                    setMostrarSenha(
                      anterior => !anterior
                    )

                  }

                >

                  {mostrarSenha
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}

                </button>

              </div>

            </div>


            {/* MENSAGEM DE ERRO */}

            {erro && (

              <div

                className="login-error"

                role="alert"

              >

                <AlertCircle size={18} />

                <span>{erro}</span>

              </div>

            )}


            {/* BOTÃO ENTRAR */}

            <button

              type="submit"

              className="login-submit"

              disabled={carregando}

            >

              {carregando ? (

                <>

                  <LoaderCircle

                    size={19}

                    className="login-spinner"

                  />

                  Entrando...

                </>

              ) : (

                <>

                  Entrar

                  <ArrowRight size={18} />

                </>

              )}

            </button>

          </form>


          {/* CRIAR CONTA */}

          <div className="login-switch">

            <span>

              Não possui uma conta?

            </span>

            <button

              type="button"

              disabled={carregando}

              onClick={() => {

                setErro('');

                setSenha('');

                setExibirCadastro(true);

              }}

            >

              Criar conta

            </button>

          </div>


          {/* RODAPÉ */}

          <div className="login-footer">

            <ShieldCheck size={17} />

            <span>

              Acesso restrito aos usuários autorizados

            </span>

          </div>

        </div>

      </div>

    </div>

  );

}

export default Login;