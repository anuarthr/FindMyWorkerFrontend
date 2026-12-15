import { useTranslation } from 'react-i18next';
import { OrdersListSkeleton } from '../common/Skeletons';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';

const FILTERS = ['ALL', 'PENDING', 'ACCEPTED', 'IN_ESCROW', 'COMPLETED'];

/**
 * Lista de órdenes del panel con su filtro por estado. El filtro se queda en su
 * sitio mientras carga, para que el foco no se pierda al cambiarlo.
 *
 * @param {'clientOrders'|'workerOrders'} texts - Sección de textos
 * @param {Object} list - Lo que devuelve useMyOrders()
 * @param {Function} renderOrder - Pinta cada orden
 */
const OrdersSection = ({ texts, list, renderOrder }) => {
  const { t } = useTranslation();
  const { orders, loading, failed, filter, setFilter, reload } = list;
  const isEmpty = !loading && !failed && orders.length === 0;

  return (
    <section>
      <h2 className="text-xl font-bold text-neutral-dark">{t(`${texts}.title`)}</h2>
      <p className="text-muted mt-1">{t(`${texts}.subtitle`)}</p>

      {!(isEmpty && filter === 'ALL') && (
        <div className="flex flex-wrap gap-2 mt-4">
          {FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              aria-pressed={filter === status}
              className={`min-h-11 px-4 rounded-full border text-sm font-semibold transition-colors ${
                filter === status
                  ? 'bg-neutral-dark border-neutral-dark text-white'
                  : 'bg-surface border-line-strong text-neutral-dark hover:border-neutral-dark'
              }`}
            >
              {t(`${texts}.filter.${status.toLowerCase()}`)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4" aria-busy={loading || undefined}>
        {loading && <OrdersListSkeleton count={2} />}
        {failed && (
          <Alert action={<Button variant="secondary" className="px-4" onClick={reload}>{t('common.retry')}</Button>}>
            {t('orders.loadError')}
          </Alert>
        )}
        {isEmpty && (
          <EmptyState title={filter === 'ALL' ? t(`${texts}.noOrders`) : t('orders.noneInStatus')}>
            {filter === 'ALL' && t(`${texts}.noOrdersHint`)}
          </EmptyState>
        )}
        {!loading && !failed && orders.length > 0 && <ul className="space-y-3">{orders.map(renderOrder)}</ul>}
      </div>
    </section>
  );
};

export default OrdersSection;
