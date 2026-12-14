import { useState, useCallback } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useWorkHours } from '../../hooks/useWorkHours';
import RegisterHoursModal from './RegisterHoursModal';
import HoursList from './HoursList';
import { WorkerActions, EmptyHoursState } from './HourRow';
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
  const [deletingId, setDeletingId] = useState(null);
  const validWorkerRate = parseFloat(workerRate) || 0;
  const canRegisterHours = isOrderOpen(orderStatus);

  const handleEdit = useCallback((hour) => {
    setEditingHour(hour);
    setShowModal(true);
  }, []);

  const handleDelete = useCallback(async (hourId) => {
    if (!confirm(t('orders.confirmDeleteHours'))) return;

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
    await onHoursChanged?.();
  }, [editingHour, updateHours, registerHours, onHoursChanged]);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingHour(null);
  }, []);

  return (
    <section className="bg-surface rounded-xl border border-neutral-dark/10 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-bold text-neutral-dark">{t('orders.workHours')}</h2>
          {canRegisterHours && (
            <p className="text-sm text-neutral-dark/65 mt-1">{t('orders.registerDailyHours')}</p>
          )}
        </div>

        {canRegisterHours && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="min-h-11 px-5 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus size={18} aria-hidden="true" />
            {t('orders.registerHours')}
          </button>
        )}
      </div>

      {loading && hours.length === 0 ? (
        <div className="py-8 text-center">
          <Loader2 className="animate-spin text-primary mx-auto mb-3" size={32} aria-hidden="true" />
          <p className="text-sm text-neutral-dark/65">{t('common.loading')}</p>
        </div>
      ) : hours.length === 0 ? (
        <EmptyHoursState
          message={t('orders.noHoursRegistered')}
          subtitle={canRegisterHours ? t('orders.clickRegisterToStart') : null}
        />
      ) : (
        <HoursList
          hours={hours}
          renderActions={canRegisterHours ? (log) => (
            <WorkerActions
              hour={log}
              isDeletingThis={deletingId === log.id}
              onEdit={handleEdit}
              onDelete={handleDelete}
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
    </section>
  );
};

export default WorkHoursTable;
