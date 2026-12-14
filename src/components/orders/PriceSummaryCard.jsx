import { useTranslation } from 'react-i18next';

const money = (value) => `$${parseFloat(value || 0).toLocaleString('es-CO')}`;

/**
 * Cuenta de la orden: lo que el cliente ya aprobó, lo que falta por aprobar y
 * el total aprobado, que el servidor calcula con las horas aprobadas.
 *
 * @param {Object} summary - Respuesta de /orders/:id/price-summary/
 * @param {boolean} loading
 */
const PriceSummaryCard = ({ summary, loading }) => {
  const { t } = useTranslation();

  // Al refrescar se queda la cifra anterior en pantalla en vez de parpadear
  if (!summary) {
    return loading ? (
      <div className="h-44 bg-surface rounded-xl border border-neutral-dark/10 animate-pulse" aria-hidden="true" />
    ) : null;
  }

  const rows = [
    { label: t('orders.approvedHours'), hours: summary.total_hours_approved, amount: summary.payment_approved },
    { label: t('orders.pendingHours'), hours: summary.total_hours_pending, amount: summary.payment_pending },
  ];

  return (
    <section className="bg-surface rounded-xl border border-neutral-dark/10 p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-3">
        <h2 className="text-xl font-bold text-neutral-dark">{t('orders.costSummary')}</h2>
        <p className="text-sm text-neutral-dark/65">
          {t('orders.hourlyRate')}: {money(summary.worker_hourly_rate)}
        </p>
      </div>

      <dl className="text-sm" aria-live="polite">
        {rows.map(({ label, hours, amount }) => (
          <div key={label} className="flex items-baseline justify-between gap-3 py-2.5 border-t border-neutral-dark/10">
            <dt className="text-neutral-dark/75">
              {label} <span className="text-neutral-dark/60">({parseFloat(hours || 0).toFixed(1)} h)</span>
            </dt>
            <dd className="font-semibold text-neutral-dark tabular-nums">{money(amount)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 pt-3 border-t-2 border-neutral-dark/15">
          <dt className="font-bold text-neutral-dark">{t('orders.totalApproved')}</dt>
          <dd className="text-2xl font-bold text-primary tabular-nums">{money(summary.agreed_price)}</dd>
        </div>
      </dl>
    </section>
  );
};

export default PriceSummaryCard;
