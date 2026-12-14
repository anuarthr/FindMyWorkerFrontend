import { useTranslation } from 'react-i18next';
import { DateCell, HoursBadge, ApprovalStatusBadge, PaymentAmount } from './HourRow';

/**
 * Horas registradas de una orden: fichas en el teléfono y tabla desde 768 px,
 * para que el importe y los botones no queden fuera de la pantalla.
 *
 * @param {Object[]} hours - Registros de horas
 * @param {Function} [renderActions] - Botones de cada registro; sin él no hay columna de acciones
 */
const HoursList = ({ hours, renderActions }) => {
  const { t } = useTranslation();

  return (
    <>
      <ul className="md:hidden divide-y divide-neutral-dark/10 border-y border-neutral-dark/10">
        {hours.map((log) => (
          <li key={log.id} className="py-4">
            <div className="flex items-baseline justify-between gap-3">
              <DateCell date={log.date} />
              <PaymentAmount amount={log.calculated_payment} />
            </div>
            <p className="mt-1 text-sm text-neutral-dark/75 break-words">{log.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <HoursBadge hours={log.hours} />
                <ApprovalStatusBadge approved={log.approved_by_client} />
              </div>
              {renderActions?.(log)}
            </div>
          </li>
        ))}
      </ul>

      <table className="hidden md:table w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-dark/15 text-neutral-dark/70">
            <th scope="col" className="text-left py-3 pr-4 font-semibold">{t('orders.date')}</th>
            <th scope="col" className="text-left py-3 px-4 font-semibold">{t('orders.hours')}</th>
            <th scope="col" className="text-left py-3 px-4 font-semibold">{t('orders.description')}</th>
            <th scope="col" className="text-right py-3 px-4 font-semibold">{t('orders.payment')}</th>
            <th scope="col" className="text-left py-3 px-4 font-semibold">{t('orders.status')}</th>
            {renderActions && (
              <th scope="col" className="text-right py-3 pl-4 font-semibold">{t('common.actions')}</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-dark/10">
          {hours.map((log) => (
            <tr key={log.id}>
              <td className="py-4 pr-4 whitespace-nowrap"><DateCell date={log.date} /></td>
              <td className="py-4 px-4"><HoursBadge hours={log.hours} /></td>
              <td className="py-4 px-4 text-neutral-dark/75">{log.description}</td>
              <td className="py-4 px-4 text-right"><PaymentAmount amount={log.calculated_payment} /></td>
              <td className="py-4 px-4"><ApprovalStatusBadge approved={log.approved_by_client} /></td>
              {renderActions && (
                <td className="py-4 pl-4">
                  <div className="flex justify-end">{renderActions(log)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
};

export default HoursList;
