import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { updateOrderStatus } from '../api/orders';
import ConfirmModal from '../components/modals/ConfirmModal';
import { STATUS_AFTER } from '../utils/nextStep';
import { extractErrorMessage } from '../utils/orderHelpers';

const CLOSES_ORDER = ['reject', 'cancel'];

/** Al terminar con horas sin aprobar hay que decirlo: después ya no se podrán pagar */
const messageKey = (action, order) =>
  (action === 'finish' && Number(order.pending_hours) > 0 ? 'messageWithPending' : 'message');

/**
 * Las acciones que cambian el estado de una orden (aceptar, pagar, cancelar...), con su pregunta antes.
 * @param {(order: Object) => void} onChange - Recibe la orden como quedó
 * @param {() => void} onError - Si el cambio falla, la otra persona pudo cambiarla antes: hay que releerla
 * @returns {{ask: (action: string, order: Object) => void, busy: {action: string, order: Object}|null,
 *   dialog: React.ReactNode}}
 */
export const useOrderAction = (onChange, onError) => {
  const { t } = useTranslation();
  const [asked, setAsked] = useState(null); // a la espera del sí
  const [busy, setBusy] = useState(null);

  const run = async () => {
    const { action, order } = asked;
    setBusy(asked);
    try {
      onChange(await updateOrderStatus(order.id, STATUS_AFTER[action]));
      toast.success(t(`orderActions.${action}.done`));
    } catch (error) {
      toast.error(extractErrorMessage(error, t(`orderActions.${action}.error`)));
      onError();
    } finally {
      setBusy(null);
    }
  };

  const dialog = asked && (
    <ConfirmModal
      isOpen
      onClose={() => setAsked(null)}
      onConfirm={run}
      title={t(`orderActions.${asked.action}.title`)}
      message={t(`orderActions.${asked.action}.${messageKey(asked.action, asked.order)}`, {
        hours: Number(asked.order.pending_hours),
      })}
      confirmText={t(`orderActions.${asked.action}.confirm`)}
      cancelText={t('orderActions.keep')}
      variant={CLOSES_ORDER.includes(asked.action) ? 'danger' : 'success'}
    />
  );

  return { ask: (action, order) => setAsked({ action, order }), busy, dialog };
};
