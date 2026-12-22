
import {
  ResponsiveContainer,
  LineChart,
  Line,
  LabelList,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

import {
  ChartNoAxesCombined,
  PieChart as PieChartIcon
} from 'lucide-react';

const CORES = [
  '#365f8e',
  '#24966c',
  '#ae945b',
  '#c45c5c',
  '#94a3b8',
  '#8b85b7',
  '#4f9da6',
  '#d98f52'
];

function GraficosDashboard({
  impressao = false,
  contatosPorDia = [],
  motivos = []
}) {

  const dadosMotivos = motivos
    .filter(item => item.quantidade > 0)
    .map((item, index) => ({
      ...item,
      cor: item.cor || CORES[index % CORES.length]
    }));

  const totalAtendimentos = dadosMotivos.reduce(
    (total, item) => total + item.quantidade,
    0
  );

  return (
    <section className="dashboard-graficos">

      {/* GRÁFICO DE CONTATOS POR DIA */}

      <article className="grafico-card">

        <div className="grafico-header">

          <h2>Contatos patrocinados por dia</h2>

          <p>
            Evolução dos registros de Click to WhatsApp
          </p>

        </div>

        {contatosPorDia.length > 0 ? (

          <div className="grafico-area">

            <ResponsiveContainer width="100%" height="100%">

              <LineChart
                data={contatosPorDia}
                margin={{
                  top: impressao ? 28 : 15,
                  right: 20,
                  left: 0,
                  bottom: 10
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="dia"
                  tick={{ fontSize: 12 }}
                  stroke="#94a3b8"
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                  stroke="#94a3b8"
                />

                <Tooltip />

                <Line
                  isAnimationActive={impressao ? false : undefined}
                  type="monotone"
                  dataKey="quantidade"
                  name="Contatos"
                  stroke="#365f8e"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                >
                  {impressao && (
                    <LabelList
                      dataKey="quantidade"
                      position="top"
                      offset={9}
                      fill="#365f8e"
                      fontSize={12}
                      fontWeight={600}
                    />
                  )}
                </Line>

              </LineChart>

            </ResponsiveContainer>

          </div>

        ) : (

          <div className="grafico-vazio">

            <ChartNoAxesCombined size={42} />

            <strong>Nenhum dado disponível</strong>

            <p>
              Importe o relatório diário.
            </p>

          </div>

        )}

      </article>

      {/* GRÁFICO DE DISTRIBUIÇÃO */}

      <article className="grafico-card">

        <div className="grafico-header">

          <h2>Distribuição dos atendimentos</h2>

          <p>
            Motivos de encerramento e atendimentos em aberto
          </p>

        </div>

        {dadosMotivos.length > 0 ? (

          <>

            <div className="grafico-rosca">

              <ResponsiveContainer width="100%" height="100%">

                <PieChart>

                  <Pie
                  isAnimationActive={impressao ? false : undefined}
                    data={dadosMotivos}
                    dataKey="quantidade"
                    nameKey="motivo"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={2}
                  >

                    {dadosMotivos.map((item, index) => (

                      <Cell
                        key={`${item.motivo}-${index}`}
                        fill={item.cor}
                      />

                    ))}

                  </Pie>

                  <Tooltip />

                </PieChart>

              </ResponsiveContainer>

              <div className="rosca-total">

                <strong>{totalAtendimentos}</strong>
                <span>Atendimentos</span>

              </div>

            </div>

            <div className="grafico-legenda">

              {dadosMotivos.map((item, index) => (

                <div
                  className="legenda-item"
                  key={`${item.motivo}-${index}`}
                >

                  <span
                    className="legenda-cor"
                    style={{ backgroundColor: item.cor }}
                  />

                  <span className="legenda-nome">
                    {item.motivo}
                  </span>

                  <strong>{item.quantidade}</strong>

                  <span className="legenda-percentual">
                    {(
                      item.quantidade /
                      totalAtendimentos * 100
                    ).toLocaleString('pt-BR', {
                      maximumFractionDigits: 1
                    })}%
                  </span>

                </div>

              ))}

            </div>

          </>

        ) : (

          <div className="grafico-vazio">

            <PieChartIcon size={42} />

            <strong>Nenhum dado disponível</strong>

            <p>
              Importe o relatório de atendimentos.
            </p>

          </div>

        )}

      </article>

    </section>
  );
}

export default GraficosDashboard;
