import { useTranslation } from 'react-i18next';
import { formatPesos } from '../../utils/profileHelpers';
import Card from '../ui/Card';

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
      <div className="h-44 bg-surface rounded-xl border border-line animate-pulse" aria-hidden="true" />
    ) : null;
  }

  const rows = [
    { label: t('orders.approvedHours'), hours: summary.total_hours_approved, amount: summary.payment_approved },
    { label: t('orders.pendingHours'), hours: summary.total_hours_pending, amount: summary.payment_pending },
  ];

  return (
    <Card
      title={t('orders.costSummary')}
      description={`${t('orders.hourlyRate')}: ${formatPesos(summary.worker_hourly_rate)}`}
    >
      <dl aria-live="polite">
        {rows.map(({ label, hours, amount }) => (
          <div key={label} className="flex items-baseline justify-between gap-3 py-2.5 border-t border-line">
            <dt className="text-neutral-dark">
              {label} <span className="text-muted">({(parseFloat(hours) || 0).toLocaleString('es-CO')} h)</span>
            </dt>
            <dd className="font-semibold text-neutral-dark tabular-nums">{formatPesos(amount)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 pt-3 border-t border-line-strong">
          <dt className="font-bold text-neutral-dark">{t('orders.totalApproved')}</dt>
          <dd className="text-2xl font-bold text-neutral-dark tabular-nums">{formatPesos(summary.agreed_price)}</dd>
        </div>
      </dl>
    </Card>
  );
};

export default PriceSummaryCard;
