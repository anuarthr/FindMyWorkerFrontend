import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { updateOrderStatus } from '../../api/orders';
import { useMyOrders } from '../../hooks/useMyOrders';
import { extractErrorMessage } from '../../utils/orderHelpers';
import ConfirmModal from '../modals/ConfirmModal';
import OrderCard from '../orders/OrderCard';
import OrdersSection from '../orders/OrdersSection';
import Button from '../ui/Button';

/** Qué estado deja cada respuesta del trabajador a una solicitud */
const ACTIONS = {
  accept: { status: 'ACCEPTED', texts: 'Accept', error: 'errorAccepting', variant: 'success' },
  reject: { status: 'CANCELLED', texts: 'Reject', error: 'errorRejecting', variant: 'danger' },
};

const WorkerOrders = () => {
  const { t } = useTranslation();
  const list = useMyOrders();
  const [pending, setPending] = useState(null); // { action, orderId } a la espera del sí
  const [busyId, setBusyId] = useState(null);

  const handleConfirm = async () => {
    const { action, orderId } = pending;
    setBusyId(orderId);
    try {
      await updateOrderStatus(orderId, ACTIONS[action].status);
      list.reload();
    } catch (error) {
      toast.error(extractErrorMessage(error, t(`workerOrders.${ACTIONS[action].error}`)));
    } finally {
      setBusyId(null);
    }
  };

  const ask = (action, orderId) => () => setPending({ action, orderId });

  const renderOrder = (order) => {
    const busy = busyId === order.id;

    return (
      <OrderCard
        key={order.id}
        order={order}
        person={order.client_email}
        note={order.status === 'ACCEPTED' && t('workerOrders.waitingPayment')}
      >
        {order.status === 'PENDING' && (
          <Button variant="secondary" onClick={ask('reject', order.id)} disabled={busy}>{t('workerOrders.reject')}</Button>
        )}
        {order.status === 'ACCEPTED' ? (
          <Button to={`/orders/${order.id}`}>{t('workerOrders.registerHoursBtn')}</Button>
        ) : (
          <Button variant="secondary" to={`/orders/${order.id}`}>{t('orders.viewOrder')}</Button>
        )}
        {order.status === 'PENDING' && (
          <Button onClick={ask('accept', order.id)} loading={busy}>{t('workerOrders.accept')}</Button>
        )}
      </OrderCard>
    );
  };

  const texts = pending && ACTIONS[pending.action].texts;

  return (
    <>
      <OrdersSection texts="workerOrders" list={list} renderOrder={renderOrder} />
      {pending && (
        <ConfirmModal
          isOpen
          onClose={() => setPending(null)}
          onConfirm={handleConfirm}
          title={t(`workerOrders.confirm${texts}Title`)}
          message={t(`workerOrders.confirm${texts}`)}
          confirmText={t(`workerOrders.${pending.action}`)}
          variant={ACTIONS[pending.action].variant}
        />
      )}
    </>
  );
};

export default WorkerOrders;
