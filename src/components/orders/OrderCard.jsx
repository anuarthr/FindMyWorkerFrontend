import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../../context/ChatContext';
import { getDateLocale } from '../../utils/orderHelpers';
import { formatPesos } from '../../utils/profileHelpers';
import { canChatInStatus } from '../../utils/websocket';
import Button from '../ui/Button';
import StatusBadge from './StatusBadge';

/**
 * Una orden en la lista del panel, igual para cliente y trabajador.
 * @param {string} person - La otra parte: nombre del trabajador o correo del cliente
 * @param {string} [note] - A quién se espera, si no depende de quien mira
 * @param {React.ReactNode} children - Botones propios del estado; el principal, el último
 */
const OrderCard = ({ order, person, note, children }) => {
  const { t, i18n } = useTranslation();
  const { openChat } = useChat();
  const total = parseFloat(order.agreed_price) || 0;

  return (
    <li className="bg-surface rounded-xl border border-line p-4 sm:p-5">
      <div className="flex flex-col-reverse sm:flex-row items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 max-w-full">
          <h3 className="font-bold text-neutral-dark break-words">
            <Link to={`/orders/${order.id}`} className="hover:text-primary transition-colors">{person}</Link>
          </h3>
          <p className="text-sm text-muted">
            {t('orders.orderNumber', { number: order.id })} · {new Date(order.created_at).toLocaleDateString(getDateLocale(i18n.language), { dateStyle: 'long' })}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <p className="mt-3 text-neutral-dark line-clamp-2 break-words max-w-prose">{order.description}</p>

      <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-x-6 gap-y-3">
        <div className="text-sm text-muted">
          {total > 0 && (
            <p>
              {t('orders.totalApproved')}: <span className="font-semibold text-neutral-dark tabular-nums">{formatPesos(total)}</span>
            </p>
          )}
          {note && <p>{note}</p>}
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end *:flex-1 md:*:flex-none *:whitespace-nowrap *:px-4">
          {canChatInStatus(order.status) && (
            <Button variant="secondary" icon={MessageSquare} onClick={() => openChat(order.id, order.status)}>
              {t('chat.title')}
            </Button>
          )}
          {children}
        </div>
      </div>
    </li>
  );
};

export default OrderCard;
