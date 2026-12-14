import { useState, useCallback } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useWorkHours } from '../../hooks/useWorkHours';
import HoursList from './HoursList';
import { ApprovalActions, EmptyHoursState } from './HourRow';
import { isOrderOpen } from '../../utils/orderHelpers';

/**
 * Horas de la orden vistas por el cliente, que las aprueba o las revoca.
 *
 * @param {string} orderId
 * @param {string} orderStatus
 * @param {Function} onHoursChanged - Se llama tras aprobar o revocar: el precio de la orden cambia
 */
const ApproveHoursTable = ({ orderId, orderStatus, onHoursChanged }) => {
  const { t } = useTranslation();
  const { hours, loading, approveHours } = useWorkHours(orderId);
  const [approvingId, setApprovingId] = useState(null);

  const canApproveHours = isOrderOpen(orderStatus);
  // Con todo por aprobar ya avisa «Siguiente paso»; aquí solo cuando hay una parte aprobada
  const isPartlyApproved = hours.some((log) => log.approved_by_client) && hours.some((log) => !log.approved_by_client);

  const handleApprove = useCallback(async (hourId, approved) => {
    try {
      setApprovingId(hourId);
      await approveHours(hourId, approved);
      await onHoursChanged?.();
    } catch {
      toast.error(t('orders.errorApprovingHours'));
    } finally {
      setApprovingId(null);
    }
  }, [approveHours, onHoursChanged, t]);

  return (
    <section className="bg-surface rounded-xl border border-neutral-dark/10 p-4 sm:p-6">
      <h2 className="text-xl font-bold text-neutral-dark">{t('orders.registeredHours')}</h2>
      <p className="text-sm text-neutral-dark/65 mt-1 mb-4">
        {canApproveHours ? t('orders.reviewAndApproveHours') : null}
      </p>

      {loading && hours.length === 0 ? (
        <div className="py-8 text-center">
          <Loader2 className="animate-spin text-primary mx-auto mb-3" size={32} aria-hidden="true" />
          <p className="text-sm text-neutral-dark/65">{t('common.loading')}</p>
        </div>
      ) : hours.length === 0 ? (
        <EmptyHoursState
          message={t('orders.noHoursRegistered')}
          subtitle={canApproveHours ? t('orders.workerWillRegisterSoon') : null}
        />
      ) : (
        <HoursList
          hours={hours}
          renderActions={canApproveHours ? (log) => (
            <ApprovalActions hour={log} isApproving={approvingId === log.id} onApprove={handleApprove} />
          ) : undefined}
        />
      )}

      {canApproveHours && isPartlyApproved && (
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="text-yellow-700 shrink-0 mt-0.5" size={18} aria-hidden="true" />
          <div className="text-sm text-yellow-900">
            <p className="font-semibold">{t('orders.pendingApprovalWarning')}</p>
            <p className="mt-0.5">{t('orders.approvePendingHoursToPayment')}</p>
          </div>
        </div>
      )}
    </section>
  );
};

export default ApproveHoursTable;
