import '../styles/CardIndicador.css';

function CardIndicador({
  titulo,
  valor = '—',
  icone: Icone,
  cor = 'azul',
  descricao
}) {
  return (
    <article className={`card-indicador ${cor}`}>

      <div className="indicador-header">

        <span className="indicador-titulo">
          {titulo}
        </span>

        {Icone && (
          <div className="indicador-icone">
            <Icone size={22} />
          </div>
        )}

      </div>

      <div className="indicador-valor">
        {valor}
      </div>

      {descricao && (
        <p className="indicador-descricao">
          {descricao}
        </p>
      )}

    </article>
  );
}

export default CardIndicador;