import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OrdersListSkeleton } from '../components/common/Skeletons';
import OrderCard from '../components/orders/OrderCard';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Page, PageHeader } from '../components/ui/Page';
import { useAuth } from '../context/AuthContext';
import { useMyOrders } from '../hooks/useMyOrders';
import { useOrderAction } from '../hooks/useOrderAction';
import { isClientOf } from '../utils/nextStep';

const ALL = 'ALL';
const STATUSES = ['PENDING', 'ACCEPTED', 'IN_ESCROW', 'COMPLETED', 'CANCELLED'];

/** Todas las órdenes de quien tiene la sesión: lo que pidió el cliente o los trabajos del trabajador */
const Orders = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isClient = user?.role === 'CLIENT';
  const texts = isClient ? 'clientOrders' : 'workerOrders';
  const { orders, loading, failed, reload, replace } = useMyOrders();
  const { ask, busy, dialog } = useOrderAction(replace, reload);
  const [chosen, setChosen] = useState(ALL);

  const inStatus = (status) => (status === ALL ? orders : orders.filter((order) => order.status === status));
  // Solo los filtros que tienen algo. Si el elegido se queda vacío al cambiar una orden, salen todas
  const filters = [ALL, ...STATUSES].filter((status) => inStatus(status).length > 0);
  const filter = filters.includes(chosen) ? chosen : ALL;
  const isFirstLoad = loading && orders.length === 0;

  return (
    <Page width="form">
      <PageHeader backTo={null} title={t(`${texts}.title`)} subtitle={t(`${texts}.subtitle`)} />

      {filters.length > 2 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {filters.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setChosen(status)}
              aria-pressed={filter === status}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
                filter === status
                  ? 'border-neutral-dark bg-neutral-dark text-white'
                  : 'border-line-strong bg-surface text-neutral-dark hover:border-neutral-dark'
              }`}
            >
              {t(`orders.filter.${status.toLowerCase()}`)}{' '}
              <span className="font-normal tabular-nums">{inStatus(status).length}</span>
            </button>
          ))}
        </div>
      )}

      <div aria-busy={loading || undefined}>
        {isFirstLoad && <OrdersListSkeleton />}
        {failed && (
          <Alert action={<Button variant="secondary" className="px-4" onClick={reload}>{t('common.retry')}</Button>}>
            {t('orders.loadError')}
          </Alert>
        )}
        {!loading && !failed && orders.length === 0 && (
          <EmptyState
            title={t(`${texts}.noOrders`)}
            action={isClient && <Button to="/search-workers">{t('clientHome.intakeCta')}</Button>}
          >
            {t(`${texts}.noOrdersHint`)}
          </EmptyState>
        )}
        <ul className="space-y-3">
          {inStatus(filter).map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              isClient={isClientOf(order, user)}
              onAct={(action) => ask(action, order)}
              busy={busy?.order.id === order.id ? busy.action : undefined}
            />
          ))}
        </ul>
      </div>

      {dialog}
    </Page>
  );
};

export default Orders;
