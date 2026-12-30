import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../../context/ChatContext';
import { useFocusAfter } from '../../hooks/useFocusAfter';
import { describeStep, orderActions, otherPerson, STATUS_AFTER } from '../../utils/nextStep';
import { getDateLocale } from '../../utils/orderHelpers';
import { formatPesos } from '../../utils/profileHelpers';
import { canChatInStatus } from '../../utils/websocket';
import Button from '../ui/Button';
import StatusBadge from './StatusBadge';

// De una orden cerrada ya lo dice todo su estado
const CLOSED = ['done', 'cancelled'];

/**
 * Una orden en la lista, igual para cliente y trabajador: con quién es, qué toca y los botones para hacerlo.
 * @param {(action: string) => void} onAct - Acción de `orderActions` que se pulsó
 * @param {string} [busy] - Acción que se está guardando
 */
const OrderCard = ({ order, isClient, onAct, busy }) => {
  const { t, i18n } = useTranslation();
  const { openChat } = useChat();
  const { step, isMine, title } = describeStep(order, isClient, t);
  const { main } = orderActions(order, isClient);
  // Las horas y la reseña se hacen dentro de la orden: aquí solo va lo que cambia su estado
  const actions = main.filter((action) => STATUS_AFTER[action]);
  const continuesInside = main.length > actions.length;
  const total = formatPesos(order.agreed_price);
  const linkRef = useRef(null);
  useFocusAfter(Boolean(busy), linkRef);

  return (
    <li className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-col-reverse items-start justify-between gap-x-3 gap-y-2 sm:flex-row">
        <div className="min-w-0 max-w-full">
          <h2 className="font-bold text-neutral-dark break-words">
            <Link ref={linkRef} to={`/orders/${order.id}`} className="transition-colors hover:text-primary">
              {otherPerson(order, isClient)}
            </Link>
          </h2>
          <p className="text-sm text-muted">
            {t('orders.orderNumber', { number: order.id })} · {new Date(order.created_at).toLocaleDateString(getDateLocale(i18n.language), { dateStyle: 'long' })}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <p className="mt-3 max-w-prose text-neutral-dark line-clamp-2 break-words">{order.description}</p>

      <div className="mt-4 flex flex-col justify-between gap-x-6 gap-y-3 md:flex-row md:items-center">
        <div className="text-sm text-muted">
          {!CLOSED.includes(step) && (
            <p>
              {isMine && <span className="font-semibold text-primary">{t('nextStep.yourTurn')} · </span>}
              {title}
            </p>
          )}
          {Number(order.agreed_price) > 0 && !title.includes(total) && (
            <p>
              {t('orders.totalApproved')}: <span className="font-semibold text-neutral-dark tabular-nums">{total}</span>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 md:shrink-0 md:justify-end *:flex-1 md:*:flex-none *:whitespace-nowrap *:px-4">
          {canChatInStatus(order.status) && (
            <Button variant="secondary" icon={MessageSquare} onClick={() => openChat(order.id, order.status)}>
              {t('chat.title')}
            </Button>
          )}
          <Button variant={continuesInside ? 'primary' : 'secondary'} to={`/orders/${order.id}`}>{t('orders.viewOrder')}</Button>
          {/* La principal, la última: es la que queda en la esquina */}
          {[...actions].reverse().map((action) => (
            <Button
              key={action}
              variant={action === actions[0] ? 'primary' : 'secondary'}
              onClick={() => onAct(action)}
              loading={busy === action}
              disabled={Boolean(busy)}
            >
              {t(`orderActions.${action}.button`)}
            </Button>
          ))}
        </div>
      </div>
    </li>
  );
};

export default OrderCard;
