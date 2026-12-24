import { useState } from 'react';

import {
  User,
  Building2,
  Mail,
  LockKeyhole, Eye, EyeOff,
  UserPlus,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  LoaderCircle
} from 'lucide-react';

import { supabase } from '../lib/supabaseClient';

import LogoAcesso from '../components/LogoAcesso';

import '../styles/Login.css';


function CampoSenha({ descricao, ...props }) {
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div className="login-input">
      <LockKeyhole size={19} />
      <input {...props} type={visivel ? 'text' : 'password'} />
      <button
        type="button"
        className="login-toggle-password"
        disabled={props.disabled}
        aria-controls={props.id}
        aria-label={(visivel ? 'Ocultar ' : 'Mostrar ') + descricao}
        onClick={() => setVisivel(valor => !valor)}
      >
        <Icone size={19} aria-hidden="true" />
      </button>
    </div>
  );
}

function Cadastro({ onVoltar }) {

  const [nome, setNome] = useState('');
  const [setor, setSetor] = useState('');

  const [email, setEmail] = useState('');

  const [senha, setSenha] = useState('');

  const [confirmarSenha, setConfirmarSenha] =
    useState('');

  const [carregando, setCarregando] =
    useState(false);

  const [erro, setErro] = useState('');

  const [sucesso, setSucesso] =
    useState(false);


  /* =========================================
     REALIZAR CADASTRO
  ========================================= */

  async function realizarCadastro(event) {

    event.preventDefault();

    if (carregando) return;

    setErro('');


    /* VALIDAR NOME */

    if (!nome.trim()) {

      setErro('Informe seu nome completo.');

      return;

    }


    if (!setor.trim()) {
      setErro('Informe seu setor.');
      return;
    }

    /* VALIDAR SENHA */

    if (senha.length < 10) {

      setErro(
        'A senha deve possuir pelo menos 10 caracteres.'
      );

      return;

    }


    /* CONFIRMAR SENHA */

    if (senha !== confirmarSenha) {

      setErro('As senhas não coincidem.');

      return;

    }


    /* CADASTRAR NO SUPABASE */

    setCarregando(true);

    try {

      const { error } = await supabase.auth.signUp({

        email: email.trim(),

        password: senha,

        options: {

          data: {

            nome: nome.trim(),
            setor: setor.trim()

          },

          emailRedirectTo: window.location.origin

        }

      });

      if (error) throw error;

      setSenha('');

      setConfirmarSenha('');

      setSucesso(true);

    } catch (error) {

      if (
        error.code === 'over_email_send_rate_limit'
      ) {

        setErro(
          'Limite de envio de e-mails atingido. ' +
          'Tente novamente mais tarde.'
        );

      } else {

        setErro(
          'Não foi possível realizar o cadastro. ' +
          'Verifique os dados ou contate o administrador.'
        );

      }

    } finally {

      setCarregando(false);

    }

  }


  /* =========================================
     CONFIRMAÇÃO DE CADASTRO
  ========================================= */

  if (sucesso) {

    return (

      <div className="login-container cadastro">

        <div className="login-status">

          <CheckCircle2
            size={48}
            color="#24966c"
          />

          <h2>Cadastro realizado com sucesso!</h2>

          <p>
            Volte à tela de login e conecte-se à sua conta.
          </p>

          <button

            type="button"

            className="login-submit"

            onClick={onVoltar}

          >

            <ArrowLeft size={18} />

            Voltar ao login

          </button>

        </div>

      </div>

    );

  }


  /* =========================================
     INTERFACE DO CADASTRO
  ========================================= */

  return (

    <div className="login-container cadastro">

      <div className="login-card">

        {/* LOGO */}

        <div className="login-brand">

          <LogoAcesso />

          <span>Analytics</span>

        </div>


        {/* FORMULÁRIO */}

        <div className="login-content">

          <div className="login-heading">

            <h1>Criar conta</h1>

            <p>
              Preencha seus dados para solicitar
              acesso ao sistema.
            </p>

          </div>

          <form onSubmit={realizarCadastro}>

            {/* NOME */}

            <div className="login-group">

              <label htmlFor="cadastro-nome">
                Nome completo
              </label>

              <div className="login-input">

                <User size={19} />

                <input

                  id="cadastro-nome"

                  type="text"

                  placeholder="Digite seu nome"

                  value={nome}

                  onChange={event =>
                    setNome(event.target.value)
                  }

                  autoComplete="name"

                  maxLength={120}

                  disabled={carregando}

                  required

                />

              </div>

            </div>


            <div className="login-group">
              <label htmlFor="cadastro-setor">Setor</label>
              <div className="login-input">
                <Building2 size={19} />
                <input
                  id="cadastro-setor"
                  type="text"
                  placeholder="Digite seu setor"
                  value={setor}
                  onChange={event => setSetor(event.target.value)}
                  maxLength={80}
                  disabled={carregando}
                  required
                />
              </div>
            </div>

            {/* E-MAIL */}

            <div className="login-group">

              <label htmlFor="cadastro-email">
                E-mail
              </label>

              <div className="login-input">

                <Mail size={19} />

                <input

                  id="cadastro-email"

                  type="email"

                  placeholder="Digite seu e-mail corporativo"

                  value={email}

                  onChange={event =>
                    setEmail(event.target.value)
                  }

                  autoComplete="email"

                  disabled={carregando}

                  required

                />

              </div>

            </div>


            {/* SENHA */}

            <div className="login-group">

              <label htmlFor="cadastro-senha">
                Senha
              </label>

              <CampoSenha descricao="senha" id="cadastro-senha"

                  placeholder="Mínimo de 10 caracteres"

                  value={senha}

                  onChange={event =>
                    setSenha(event.target.value)
                  }

                  autoComplete="new-password"

                  minLength={10}

                  disabled={carregando}

                  required
              />

            </div>


            {/* CONFIRMAR SENHA */}

            <div className="login-group">

              <label htmlFor="cadastro-confirmacao">
                Confirmar senha
              </label>

              <CampoSenha descricao="confirmação de senha" id="cadastro-confirmacao"

                  placeholder="Repita sua senha"

                  value={confirmarSenha}

                  onChange={event =>
                    setConfirmarSenha(
                      event.target.value
                    )
                  }

                  autoComplete="new-password"

                  disabled={carregando}

                  required
              />

            </div>


            {/* ERRO */}

            {erro && (

              <div
                className="login-error"
                role="alert"
              >

                <AlertCircle size={18} />

                <span>{erro}</span>

              </div>

            )}


            {/* BOTÃO CADASTRAR */}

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

                  Cadastrando...

                </>

              ) : (

                <>

                  <UserPlus size={19} />

                  Criar conta

                </>

              )}

            </button>

          </form>


          {/* VOLTAR AO LOGIN */}

          <div className="login-switch">

            <span>Já possui uma conta?</span>

            <button

              type="button"

              disabled={carregando}

              onClick={onVoltar}

            >

              Entrar

            </button>

          </div>

          <div className="login-footer">

            O acesso será liberado pelo administrador.

          </div>

        </div>

      </div>

    </div>

  );

}

export default Cadastro;
