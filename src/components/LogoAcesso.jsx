import { useId } from 'react';
import logoCampos from '../assets/logo-campos.webp';

export default function LogoAcesso() {
  const filtro = useId();
  return (
    <>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          {/* A diferença entre azul e vermelho separa o azul da marca do dourado. */}
          <filter id={filtro} colorInterpolationFilters="sRGB">
            <feColorMatrix values="
              3 0 -3 0 0.2
              0 0 0 0 0
              0 0 0 0 0
              0 0 0 1 0" />
            <feColorMatrix values="
              -0.219608 0 0 0 1
              -0.349020 0 0 0 1
              -0.580392 0 0 0 1
               0 0 0 1 0" />
          </filter>
        </defs>
      </svg>
      <img src={logoCampos} alt="Farmácia Campos" className="login-logo"
        style={{ filter: 'url(#' + filtro + ')' }} />
    </>
  );
}
