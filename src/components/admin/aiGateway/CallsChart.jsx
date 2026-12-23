import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Card from '../../ui/Card';
import { chartData } from '../../../utils/aiGatewayHelpers';

const TICK = { fill: 'var(--color-muted)', fontSize: 13 };
// Un color por modelo, en el orden de la ruta (paleta comprobada para daltonismo)
const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'];
const colorOf = (index) => COLORS[index % COLORS.length];

const Swatch = ({ index }) => (
  <span className="inline-block size-3 rounded-sm shrink-0" style={{ backgroundColor: colorOf(index) }} aria-hidden="true" />
);

const DayTooltip = ({ active, payload, series, fmt }) => {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;

  return (
    <div className="bg-surface border border-line rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="text-muted">{fmt.longDay(day.date)}</p>
      {series.map(({ key, name }, index) => (
        <p key={key} className="flex items-center gap-2 text-neutral-dark">
          <Swatch index={index} />
          {name}
          <span className="ml-auto pl-3 font-semibold tabular-nums">{fmt.count(day[key])}</span>
        </p>
      ))}
    </div>
  );
};

/** Llamadas de cada día, apiladas por modelo */
const CallsChart = ({ days, deployments, fmt }) => {
  const { t } = useTranslation();
  const { series, rows, hasCalls } = chartData(days, deployments);
  const data = rows.map((row) => ({ ...row, label: fmt.day(row.date) }));
  // Con muchos días las barras miden pocos píxeles y un borde las borraría
  const dense = data.length > 31;

  return (
    <Card title={t('aiGateway.chart.title')} description={t('aiGateway.chart.description')}>
      {!hasCalls ? (
        <p className="text-muted">{t('aiGateway.chart.empty')}</p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 mb-3 text-sm text-neutral-dark">
            {series.map(({ key, name }, index) => (
              <li key={key} className="flex items-center gap-2"><Swatch index={index} />{name}</li>
            ))}
          </ul>
          <div aria-hidden="true">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={dense ? '10%' : '20%'}>
                <CartesianGrid stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--color-line-strong)' }} minTickGap={16} />
                <YAxis width={40} tick={TICK} tickLine={false} axisLine={false} tickCount={4} allowDecimals={false} tickFormatter={fmt.compact} />
                <Tooltip content={<DayTooltip series={series} fmt={fmt} />} cursor={{ fill: 'var(--color-page)' }} />
                {series.map(({ key }, index) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    stackId="calls"
                    fill={colorOf(index)}
                    stroke="var(--color-surface)"
                    strokeWidth={dense ? 0 : 1}
                    maxBarSize={32}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Los mismos datos para quien no ve el gráfico. La caja va fuera: una tabla no se encoge a 1 px */}
          <div className="sr-only">
            <table>
              <caption>{t('aiGateway.chart.title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('aiGateway.chart.day')}</th>
                  <th scope="col">{t('aiGateway.chart.requests')}</th>
                  <th scope="col">{t('aiGateway.chart.answered')}</th>
                  <th scope="col">{t('aiGateway.chart.turnedAway')}</th>
                  {series.map(({ key, name }) => <th key={key} scope="col">{t('aiGateway.chart.callsOf', { name })}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.date}>
                    <th scope="row">{fmt.longDay(row.date)}</th>
                    <td>{fmt.count(row.total)}</td>
                    <td>{fmt.count(row.answered)}</td>
                    <td>{fmt.count(row.turnedAway)}</td>
                    {series.map(({ key }) => <td key={key}>{fmt.count(row[key])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
};

export default CallsChart;
