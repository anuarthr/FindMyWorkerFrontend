import { useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useWorkHours } from '../../hooks/useWorkHours';
import RegisterHoursModal from './RegisterHoursModal';
import HoursList from './HoursList';
import { WorkerActions } from './HourRow';
import ConfirmModal from '../modals/ConfirmModal';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import Loading from '../ui/Loading';
import { isOrderOpen } from '../../utils/orderHelpers';

/**
 * Horas de la orden vistas por el trabajador, que las registra y las corrige
 * mientras el cliente no las haya aprobado.
 *
 * @param {string} orderId
 * @param {number} workerRate - Tarifa por hora de la orden
 * @param {string} orderStatus
 * @param {Function} onHoursChanged - Se llama tras registrar, editar o borrar horas
 */
const WorkHoursTable = ({ orderId, workerRate, orderStatus, onHoursChanged }) => {
  const { t } = useTranslation();
  const { hours, loading, registerHours, updateHours, deleteHours } = useWorkHours(orderId);
  const [showModal, setShowModal] = useState(false);
  const [editingHour, setEditingHour] = useState(null);
  const [hourToDelete, setHourToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const validWorkerRate = parseFloat(workerRate) || 0;
  const canRegisterHours = isOrderOpen(orderStatus);

  const handleEdit = useCallback((hour) => {
    setEditingHour(hour);
    setShowModal(true);
  }, []);

  const handleDelete = useCallback(async (hourId) => {
    try {
      setDeletingId(hourId);
      await deleteHours(hourId);
      toast.success(t('orders.hoursDeleted'));
      await onHoursChanged?.();
    } catch {
      toast.error(t('orders.errorDeletingHours'));
    } finally {
      setDeletingId(null);
    }
  }, [deleteHours, onHoursChanged, t]);

  const handleSubmit = useCallback(async (data) => {
    if (editingHour) {
      await updateHours(editingHour.id, data);
    } else {
      await registerHours(data);
    }
    toast.success(t(editingHour ? 'orders.hoursUpdated' : 'orders.hoursSaved'));
    await onHoursChanged?.();
  }, [t, editingHour, updateHours, registerHours, onHoursChanged]);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingHour(null);
  }, []);

  return (
    <Card
      title={t('orders.workHours')}
      description={canRegisterHours && t('orders.registerDailyHours')}
      action={canRegisterHours && (
        <Button icon={Plus} onClick={() => setShowModal(true)}>{t('orders.registerHours')}</Button>
      )}
    >
      {loading && hours.length === 0 ? (
        <Loading />
      ) : hours.length === 0 ? (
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
              onEdit={handleEdit}
              onDelete={setHourToDelete}
            />
          ) : undefined}
        />
      )}

      {showModal && (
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
