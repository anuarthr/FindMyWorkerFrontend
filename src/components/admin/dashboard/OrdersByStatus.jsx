import { useTranslation } from 'react-i18next';
import { formatNumber } from '../../../utils/dashboardHelpers';
import { formatPesos } from '../../../utils/profileHelpers';
import StatusBadge from '../../orders/StatusBadge';
import Card from '../../ui/Card';

const STATUS_ORDER = ['PENDING', 'ACCEPTED', 'IN_ESCROW', 'COMPLETED', 'CANCELLED'];

/** Cuántas órdenes hay en cada estado y cuánto suman */
const OrdersByStatus = ({ byStatus }) => {
  const { t } = useTranslation();
  const rows = STATUS_ORDER.filter((status) => byStatus[status]);

  return (
    <Card title={t('adminDashboard.ordersByStatus')}>
      {rows.length === 0 ? (
        <p className="text-muted">{t('adminDashboard.noDataYet')}</p>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th scope="col" className="py-2 text-left font-medium">{t('adminDashboard.status')}</th>
              <th scope="col" className="py-2 text-right font-medium">{t('adminDashboard.orders')}</th>
              <th scope="col" className="py-2 text-right font-medium">{t('adminDashboard.value')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums text-neutral-dark">
            {rows.map((status) => (
              <tr key={status}>
                <th scope="row" className="py-3 text-left"><StatusBadge status={status} /></th>
                <td className="py-3 text-right">{formatNumber(byStatus[status].count)}</td>
                <td className="py-3 text-right font-semibold">{formatPesos(byStatus[status].revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
};

export default OrdersByStatus;
