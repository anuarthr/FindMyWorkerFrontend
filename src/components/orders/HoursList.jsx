import { DateCell, HoursBadge, ApprovalStatusBadge, PaymentAmount } from './HourRow';

/**
 * Horas registradas de una orden, un día debajo de otro.
 *
 * @param {Object[]} hours - Registros de horas
 * @param {Function} [renderActions] - Botones de cada registro
 */
const HoursList = ({ hours, renderActions }) => (
  <ul className="divide-y divide-line border-t border-line">
    {hours.map((log) => (
      <li key={log.id} className="py-4 last:pb-0">
        <div className="flex items-baseline justify-between gap-3">
          <DateCell date={log.date} />
          <PaymentAmount amount={log.calculated_payment} />
        </div>
        <p className="mt-1 text-sm text-muted break-words">{log.description}</p>
        <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <HoursBadge hours={log.hours} />
            <ApprovalStatusBadge approved={log.approved_by_client} />
          </div>
          {renderActions?.(log)}
        </div>
      </li>
    ))}
  </ul>
);

export default HoursList;
