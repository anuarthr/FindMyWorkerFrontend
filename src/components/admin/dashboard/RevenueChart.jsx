import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber } from '../../../utils/dashboardHelpers';
import { getDateLocale } from '../../../utils/orderHelpers';
import { formatPesos } from '../../../utils/profileHelpers';
import Card from '../../ui/Card';

const TICK = { fill: 'var(--color-muted)', fontSize: 13 };

const ChartTooltip = ({ active, payload, format }) => {
  if (!active || !payload?.length) return null;
  const [{ value, payload: month }] = payload;

  return (
    <div className="bg-surface border border-line rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="text-muted first-letter:uppercase">{month.longLabel}</p>
      <p className="font-semibold text-neutral-dark tabular-nums">{format(value)}</p>
    </div>
  );
};

/** Una medida por mes. Cada una con su propio eje: pesos y órdenes no se comparan entre sí. */
const MonthlyBars = ({ title, data, dataKey, height, format, formatAxis }) => (
  <figure>
    <figcaption className="text-sm font-semibold text-neutral-dark mb-2">{title}</figcaption>
    <div aria-hidden="true">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--color-line-strong)' }} />
          <YAxis width={60} tick={TICK} tickLine={false} axisLine={false} tickCount={4} allowDecimals={false} tickFormatter={formatAxis} />
          <Tooltip content={<ChartTooltip format={format} />} cursor={{ fill: 'var(--color-page)' }} />
          <Bar dataKey={dataKey} fill="var(--color-primary)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </figure>
);

/**
 * Ingresos y órdenes de los últimos meses. El backend manda los ingresos como
 * texto decimal y el mes como AAAA-MM.
 */
const RevenueChart = ({ revenueTrend }) => {
  const { t, i18n } = useTranslation();

  if (!revenueTrend?.length) {
    return (
      <Card title={t('adminDashboard.revenueTrend')}>
        <p className="text-muted">{t('adminDashboard.noTrendData')} {t('adminDashboard.noTrendSuggestion')}</p>
      </Card>
    );
  }

  const locale = getDateLocale(i18n.language);
  // «800 mil», «1,2 M»: lo que cabe junto al eje
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  const data = revenueTrend.map((item) => {
    // En hora local: `new Date('2026-07-01')` es UTC y en Colombia todavía es junio
    const [year, month] = item.month.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return {
      month: item.month,
      orders: item.orders,
      revenue: parseFloat(item.revenue) || 0,
      label: date.toLocaleDateString(locale, { month: 'short' }),
      longLabel: date.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    };
  });

  return (
    <Card title={t('adminDashboard.revenueTrend')}>
      <div className="space-y-6">
        <MonthlyBars title={t('adminDashboard.revenue')} data={data} dataKey="revenue" height={200} format={formatPesos} formatAxis={(value) => compact.format(value)} />
        <MonthlyBars
          title={t('adminDashboard.orders')}
          data={data}
          dataKey="orders"
          height={130}
          format={(count) => t('adminDashboard.ordersCount', { count })}
          formatAxis={formatNumber}
        />
      </div>

      {/* Los mismos datos para quien no ve el gráfico */}
      <table className="sr-only">
        <caption>{t('adminDashboard.revenueTrend')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('adminDashboard.month')}</th>
            <th scope="col">{t('adminDashboard.revenue')}</th>
            <th scope="col">{t('adminDashboard.orders')}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.month}>
              <th scope="row">{item.longLabel}</th>
              <td>{formatPesos(item.revenue)}</td>
              <td>{formatNumber(item.orders)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
};

export default RevenueChart;
