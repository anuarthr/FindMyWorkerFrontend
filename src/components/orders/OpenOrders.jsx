import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useMyOrders } from '../../hooks/useMyOrders';
import { describeStep, isClientOf, openOrders, otherPerson } from '../../utils/nextStep';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';

const SHOWN = 3;

const OpenOrder = ({ order, isClient }) => {
  const { t } = useTranslation();
  const { isMine, title } = describeStep(order, isClient, t);

  return (
    <li>
      <Link
        to={`/orders/${order.id}`}
        className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-neutral-light/40 sm:px-5"
      >
        <span className="min-w-0 flex-1">
          {isMine && <span className="block text-sm font-semibold text-primary">{t('nextStep.yourTurn')}</span>}
          <span className="block font-semibold text-neutral-dark break-words">{title}</span>
          <span className="block truncate text-sm text-muted">{otherPerson(order, isClient)} · {order.description}</span>
        </span>
        <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden="true" />
      </Link>
    </li>
  );
};

/** En el inicio, las órdenes que siguen abiertas: primero las que esperan algo de quien mira */
const OpenOrders = ({ isClient }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const texts = isClient ? 'clientOrders' : 'workerOrders';
  const { orders, loading, failed, reload } = useMyOrders();
  const open = openOrders(orders, user).slice(0, SHOWN);

  // Al cliente sin nada abierto no se le enseña vacío: lo suyo es buscar
  if (isClient && !loading && !failed && open.length === 0) return null;

  return (
    <section aria-labelledby="open-orders" aria-busy={loading || undefined}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="open-orders" className="text-xl font-bold text-neutral-dark">{t(`${texts}.title`)}</h2>
        {orders.length > 0 && (
          <Link to="/orders" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
            {t('orders.viewAll', { count: orders.length })}
          </Link>
        )}
      </div>

      <div className="mt-2">
        {loading ? (
          <div className="h-20 animate-pulse rounded-xl border border-line bg-surface" aria-hidden="true" />
        ) : failed ? (
          <Alert action={<Button variant="secondary" className="px-4" onClick={reload}>{t('common.retry')}</Button>}>
            {t('orders.loadError')}
          </Alert>
        ) : open.length === 0 ? (
          <EmptyState title={t('workerOrders.noneOpen')}>{t('workerOrders.noOrdersHint')}</EmptyState>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {open.map((order) => <OpenOrder key={order.id} order={order} isClient={isClientOf(order, user)} />)}
          </ul>
        )}
      </div>
    </section>
  );
};

export default OpenOrders;
