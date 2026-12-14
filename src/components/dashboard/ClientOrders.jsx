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

/** Qué pregunta y qué estado deja cada acción del cliente */
const ACTIONS = {
  payment: { status: 'IN_ESCROW', texts: 'Payment', variant: 'success' },
  complete: { status: 'COMPLETED', texts: 'Complete', variant: 'success' },
  cancel: { status: 'CANCELLED', texts: 'Cancel', variant: 'danger' },
};

const ClientOrders = () => {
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
      toast.error(extractErrorMessage(error, t(`clientOrders.error${ACTIONS[action].texts}`)));
    } finally {
      setBusyId(null);
    }
  };

  const ask = (action, orderId) => () => setPending({ action, orderId });

  const renderOrder = (order) => {
    const busy = busyId === order.id;
    const canPay = order.status === 'ACCEPTED' && parseFloat(order.agreed_price) > 0;

    return (
      <OrderCard
        key={order.id}
        order={order}
        person={order.worker_name}
        note={
          (order.status === 'PENDING' && t('clientOrders.waitingWorker')) ||
          (order.status === 'ACCEPTED' && !canPay && t('clientOrders.waitingHours'))
        }
      >
        {['PENDING', 'ACCEPTED'].includes(order.status) && (
          <Button variant="secondary" onClick={ask('cancel', order.id)} disabled={busy}>{t('clientOrders.cancel')}</Button>
        )}
        <Button variant="secondary" to={`/orders/${order.id}`}>{t('orders.viewOrder')}</Button>
        {canPay && (
          <Button onClick={ask('payment', order.id)} loading={busy}>{t('clientOrders.simulatePayment')}</Button>
        )}
        {order.status === 'IN_ESCROW' && (
          <Button onClick={ask('complete', order.id)} loading={busy}>{t('clientOrders.markCompleted')}</Button>
        )}
      </OrderCard>
    );
  };

  const texts = pending && ACTIONS[pending.action].texts;

  return (
    <>
      <OrdersSection texts="clientOrders" list={list} renderOrder={renderOrder} />
      {pending && (
        <ConfirmModal
          isOpen
          onClose={() => setPending(null)}
          onConfirm={handleConfirm}
          title={t(`clientOrders.confirm${texts}Title`)}
          message={t(`clientOrders.confirm${texts}`)}
          confirmText={t(`clientOrders.confirm${texts}Button`)}
          cancelText={t('clientOrders.keepOrder')}
          variant={ACTIONS[pending.action].variant}
        />
      )}
    </>
  );
};

export default ClientOrders;
