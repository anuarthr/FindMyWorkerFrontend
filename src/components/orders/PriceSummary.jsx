import { useTranslation } from 'react-i18next';
import { formatNumber } from '../../utils/numberFormatters';
import { formatPesos } from '../../utils/profileHelpers';

const Hours = ({ hours }) => {
  const { i18n } = useTranslation();
  return hours > 0 && <span className="font-normal text-muted">({formatNumber(hours, i18n.language)} h)</span>;
};

/**
 * La cuenta de la orden, al pie de sus horas. La calcula el servidor con las aprobadas.
 * @param {Object} summary - Respuesta de /orders/:id/price-summary/
 */
const PriceSummary = ({ summary }) => {
  const { t } = useTranslation();
  if (!(summary.agreed_price > 0 || summary.total_hours_pending > 0)) return null;

  return (
    <dl className="mt-4 space-y-1 border-t border-line-strong pt-4" aria-live="polite">
      {summary.total_hours_pending > 0 && (
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-neutral-dark">{t('orders.pendingHours')} <Hours hours={summary.total_hours_pending} /></dt>
          <dd className="text-neutral-dark tabular-nums">{formatPesos(summary.payment_pending)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <dt className="font-bold text-neutral-dark">{t('orders.totalApproved')} <Hours hours={summary.total_hours_approved} /></dt>
        <dd className="text-2xl font-bold text-neutral-dark tabular-nums">{formatPesos(summary.agreed_price)}</dd>
      </div>
    </dl>
  );
};

export default PriceSummary;
