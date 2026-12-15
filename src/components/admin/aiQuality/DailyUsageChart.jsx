import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Card from '../../ui/Card';

const TICK = { fill: 'var(--color-muted)', fontSize: 13 };

const DayTooltip = ({ active, payload, format }) => {
  if (!active || !payload?.length) return null;
  const [{ value, payload: day }] = payload;

  return (
    <div className="bg-surface border border-line rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="text-muted">{day.longLabel}</p>
      <p className="font-semibold text-neutral-dark tabular-nums">{format(value)}</p>
    </div>
  );
};

/** Una medida por día con su límite como línea: así se ve cuánto margen queda. */
const DailyBars = ({ title, caption, data, dataKey, limit, limitLabel, format, formatAxis }) => (
  <figure>
    <figcaption className="text-sm font-semibold text-neutral-dark">{title}</figcaption>
    <p className="text-sm text-muted">{caption}</p>
    <p className="flex items-center gap-2 text-sm text-neutral-dark mt-1 mb-2" aria-hidden="true">
      <span className="inline-block w-6 border-t-2 border-dashed border-neutral-dark" />
      {limitLabel}
    </p>
    <div aria-hidden="true">
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--color-line-strong)' }} minTickGap={16} />
          <YAxis width={56} tick={TICK} tickLine={false} axisLine={false} tickCount={4} allowDecimals={false} tickFormatter={formatAxis} />
          <Tooltip content={<DayTooltip format={format} />} cursor={{ fill: 'var(--color-page)' }} />
          <ReferenceLine
            y={limit}
            ifOverflow="extendDomain"
            stroke="var(--color-neutral-dark)"
            strokeDasharray="4 4"
          />
          <Bar dataKey={dataKey} fill="var(--color-primary)" radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </figure>
);

/**
 * Llamadas al modelo y tokens de cada día del rango, frente al tope propio
 * (LLM_DAILY_REQUEST_LIMIT) y a la cuota gratuita del proveedor.
 */
const DailyUsageChart = ({ daily, fmt }) => {
  const { t } = useTranslation();
  const { limits, days } = daily;
  const data = days.map((day) => ({ ...day, label: fmt.day(day.date), longLabel: fmt.longDay(day.date) }));

  return (
    <Card
      titleAs="h3"
      title={t('aiQuality.daily.title')}
      description={t('aiQuality.daily.description')}
    >
      <div className="space-y-6">
        <DailyBars
          title={t('aiQuality.daily.calls')}
          caption={t('aiQuality.daily.peak', {
            value: fmt.count(daily.peak_model_calls.value),
            day: fmt.longDay(daily.peak_model_calls.date),
            limit: fmt.count(limits.model_calls),
            count: daily.days_over_call_limit,
          })}
          data={data}
          dataKey="model_calls"
          limit={limits.model_calls}
          limitLabel={t('aiQuality.daily.limit', { value: fmt.count(limits.model_calls) })}
          format={(value) => t('aiQuality.daily.callsCount', { count: value, value: fmt.count(value) })}
          formatAxis={fmt.count}
        />
        <DailyBars
          title={t('aiQuality.daily.tokens')}
          caption={t('aiQuality.daily.peak', {
            value: fmt.count(daily.peak_tokens.value),
            day: fmt.longDay(daily.peak_tokens.date),
            limit: fmt.count(limits.tokens),
            count: daily.days_over_token_quota,
          })}
          data={data}
          dataKey="total_tokens"
          limit={limits.tokens}
          limitLabel={t('aiQuality.daily.quota', { value: fmt.compact(limits.tokens) })}
          format={(value) => t('aiQuality.daily.tokensCount', { value: fmt.count(value) })}
          formatAxis={fmt.compact}
        />
        {daily.days_with_turned_away > 0 && (
          <p className="text-sm text-neutral-dark">
            {t('aiQuality.daily.turnedAway', { count: daily.days_with_turned_away })}
          </p>
        )}
      </div>

      {/* Los mismos datos para quien no ve el gráfico */}
      <table className="sr-only">
        <caption>{t('aiQuality.daily.title')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('aiQuality.daily.day')}</th>
            <th scope="col">{t('aiQuality.daily.calls')}</th>
            <th scope="col">{t('aiQuality.daily.turnedAwayColumn')}</th>
            <th scope="col">{t('aiQuality.daily.tokens')}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((day) => (
            <tr key={day.date}>
              <th scope="row">{day.longLabel}</th>
              <td>{fmt.count(day.model_calls)}</td>
              <td>{fmt.count(day.turned_away)}</td>
              <td>{fmt.count(day.total_tokens)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
};

export default DailyUsageChart;
