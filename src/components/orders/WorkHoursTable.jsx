import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { createHours, deleteHours, updateHours } from '../../api/workHours';
import RegisterHoursModal from './RegisterHoursModal';
import HoursList from './HoursList';
import { WorkerActions } from './HourRow';
import ConfirmModal from '../modals/ConfirmModal';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { isOrderOpen } from '../../utils/orderHelpers';

/**
 * Horas de la orden vistas por el trabajador, que las registra y las corrige
 * mientras el cliente no las haya aprobado.
 *
 * @param {number} orderId
 * @param {number} workerRate - Tarifa por hora de la orden
 * @param {string} orderStatus
 * @param {Object[]} hours
 * @param {() => Promise} onHoursChanged - Vuelve a leer la orden: con las horas cambia su cuenta
 * @param {boolean} isRegistering - Ventana de registrar horas abierta: también se abre desde el paso que toca
 * @param {Function} onRegister - Abre esa ventana
 * @param {Function} onRegisterEnd - La cierra
 * @param {React.ReactNode} children - La cuenta, al pie de las horas
 */
const WorkHoursTable = ({
  orderId, workerRate, orderStatus, hours, onHoursChanged, isRegistering, onRegister, onRegisterEnd, children,
}) => {
  const { t } = useTranslation();
  const [editingHour, setEditingHour] = useState(null);
  const [hourToDelete, setHourToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const validWorkerRate = parseFloat(workerRate) || 0;
  const canRegisterHours = isOrderOpen(orderStatus);

  const handleDelete = async (logId) => {
    setDeletingId(logId);
    try {
      await deleteHours(orderId, logId);
      toast.success(t('orders.hoursDeleted'));
    } catch {
      toast.error(t('orders.errorDeletingHours'));
    }
    // También si falla: el cliente pudo aprobarlas mientras tanto
    await onHoursChanged();
    setDeletingId(null);
  };

  // Si falla, el motivo lo enseña la ventana
  const handleSubmit = async (data) => {
    if (editingHour) {
      await updateHours(orderId, editingHour.id, data);
    } else {
      await createHours(orderId, data);
    }
    toast.success(t(editingHour ? 'orders.hoursUpdated' : 'orders.hoursSaved'));
    await onHoursChanged();
  };

  const handleCloseModal = () => {
    setEditingHour(null);
    onRegisterEnd();
  };

  return (
    <Card
      title={t('orders.workHours')}
      description={canRegisterHours && t('orders.registerDailyHours')}
      action={canRegisterHours && (
        <Button variant="secondary" icon={Plus} onClick={onRegister}>{t('orders.registerHours')}</Button>
      )}
    >
      {hours.length === 0 ? (
        <EmptyState title={t('orders.noHoursRegistered')}>
          {canRegisterHours && t('orders.clickRegisterToStart')}
        </EmptyState>
      ) : (
        <HoursList
          hours={hours}
          renderActions={canRegisterHours ? (log) => (
            <WorkerActions
              hour={log}
              isDeletingThis={deletingId === log.id}
              onEdit={setEditingHour}
              onDelete={setHourToDelete}
            />
          ) : undefined}
        />
      )}

      {children}

      {(isRegistering || editingHour) && (
        <RegisterHoursModal
          orderId={orderId}
          workerRate={validWorkerRate}
          onClose={handleCloseModal}
          onSuccess={handleSubmit}
          editData={editingHour}
        />
      )}
      <ConfirmModal
        isOpen={hourToDelete !== null}
        onClose={() => setHourToDelete(null)}
        onConfirm={() => handleDelete(hourToDelete)}
        title={t('orders.deleteHoursTitle')}
        message={t('orders.confirmDeleteHours')}
        confirmText={t('common.delete')}
        variant="danger"
      />
    </Card>
  );
};

export default WorkHoursTable;
