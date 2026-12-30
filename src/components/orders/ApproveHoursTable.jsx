import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { approveHours } from '../../api/workHours';
import HoursList from './HoursList';
import { ApprovalActions } from './HourRow';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { isOrderOpen } from '../../utils/orderHelpers';

/**
 * Horas de la orden vistas por el cliente, que las aprueba o las revoca.
 *
 * @param {number} orderId
 * @param {string} orderStatus
 * @param {Object[]} hours
 * @param {() => Promise} onHoursChanged - Vuelve a leer la orden: con las horas cambia su precio
 * @param {React.ReactNode} children - La cuenta, al pie de las horas
 */
const ApproveHoursTable = ({ orderId, orderStatus, hours, onHoursChanged, children }) => {
  const { t } = useTranslation();
  const [approvingId, setApprovingId] = useState(null);

  const canApproveHours = isOrderOpen(orderStatus);

  const handleApprove = async (logId, approved) => {
    setApprovingId(logId);
    try {
      await approveHours(orderId, logId, approved);
    } catch {
      toast.error(t('orders.errorApprovingHours'));
    }
    // También si falla: el trabajador pudo cambiarlas mientras tanto
    await onHoursChanged();
    setApprovingId(null);
  };

  return (
    <Card title={t('orders.registeredHours')} description={canApproveHours && t('orders.reviewAndApproveHours')}>
      {hours.length === 0 ? (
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

      {children}
    </Card>
  );
};

export default ApproveHoursTable;
