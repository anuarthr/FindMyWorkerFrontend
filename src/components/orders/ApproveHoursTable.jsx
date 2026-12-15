import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useWorkHours } from '../../hooks/useWorkHours';
import HoursList from './HoursList';
import { ApprovalActions } from './HourRow';
import Alert from '../ui/Alert';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import Loading from '../ui/Loading';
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
    <Card title={t('orders.registeredHours')} description={canApproveHours && t('orders.reviewAndApproveHours')}>
      {loading && hours.length === 0 ? (
        <Loading />
      ) : hours.length === 0 ? (
        <EmptyState title={t('orders.noHoursRegistered')}>
          {canApproveHours && t('orders.workerWillRegisterSoon')}
        </EmptyState>
      ) : (
        <HoursList
          hours={hours}
          renderActions={canApproveHours ? (log) => (
            <ApprovalActions hour={log} isApproving={approvingId === log.id} onApprove={handleApprove} />
          ) : undefined}
        />
      )}

      {canApproveHours && isPartlyApproved && (
        <Alert tone="warning" title={t('orders.pendingApprovalWarning')} className="mt-4">
          {t('orders.approvePendingHoursToPayment')}
        </Alert>
      )}
    </Card>
  );
};

export default ApproveHoursTable;
