import { useState, useEffect, useCallback } from 'react';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useDropdown } from '../../hooks/useDropdown';
import { listMyOrders } from '../../api/orders';
import { canChatInStatus, formatMessageTime } from '../../utils/websocket';
import { getAvatarUrl } from '../../utils/profileHelpers';
import { getStatusLabel } from '../../utils/orderHelpers';
import Loading from '../ui/Loading';

const Counter = ({ count, className = '' }) => (
  <span
    className={`min-w-5 h-5 px-1 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center tabular-nums ${className}`}
    aria-hidden="true"
  >
    {count > 99 ? '99+' : count}
  </span>
);

/** Con quién se habla en una orden. El listado puede no traer todos los campos. */
const getCounterpart = (order, isClient) => {
  const name = (isClient ? order.worker_name || order.worker_email : order.client_name || order.client_email) || '';
  const [first_name, ...rest] = name.split(' ');
  return {
    name: name || `#${order.id}`,
    avatar: getAvatarUrl({
      avatar: isClient ? order.worker_avatar : order.client_avatar,
      first_name,
      last_name: rest.join(' '),
    }),
  };
};

const Conversation = ({ order, isClient, isCurrent, unreadCount, onOpen }) => {
  const { t, i18n } = useTranslation();
  const { name, avatar } = getCounterpart(order, isClient);
  const lastActivity = order.last_message_at || order.updated_at || order.created_at;

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(order)}
        aria-current={isCurrent || undefined}
        className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors ${
          isCurrent ? 'bg-neutral-light/60' : 'hover:bg-neutral-light/40'
        }`}
      >
        <img src={avatar} alt="" className="w-10 h-10 rounded-full object-cover bg-neutral-light shrink-0" />
        <span className="flex-1 min-w-0 text-sm">
          <span className="flex items-baseline justify-between gap-2">
            <span className={`truncate text-neutral-dark ${unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>{name}</span>
            {lastActivity && (
              <span className="text-xs text-muted shrink-0">
                {formatMessageTime(lastActivity, i18n.language.startsWith('es') ? 'es' : 'en')}
              </span>
            )}
          </span>
          {order.description && <span className="block text-muted truncate">{order.description}</span>}
          <span className="block text-muted">
            {t('chat.orderNumber', { number: order.id })} · {getStatusLabel(order.status, t)}
          </span>
        </span>
        {unreadCount > 0 && (
          <>
            <Counter count={unreadCount} className="self-center shrink-0" />
            <span className="sr-only">{t('chat.unreadCount', { count: unreadCount })}</span>
          </>
        )}
      </button>
    </li>
  );
};

/** Lista de conversaciones: se monta al abrir el panel, así siempre pide los datos al día */
const ConversationList = ({ onOpen }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeChat, unread } = useChat();
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listMyOrders()
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.results || data?.data || [];
        if (!cancelled) setOrders(list.filter((order) => canChatInStatus(order.status)));
      })
      .catch((err) => {
        console.error('Error cargando los mensajes:', err);
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, []);

  if (failed) return <p className="p-4 text-sm text-red-700" role="alert">{t('chat.inboxError')}</p>;
  if (!orders) return <Loading className="py-8 text-sm" />;
  if (orders.length === 0) return <p className="p-4 text-sm text-muted">{t('chat.inboxEmpty')}</p>;

  return (
    <ul className="divide-y divide-line">
      {orders.map((order) => (
        <Conversation
          key={order.id}
          order={order}
          isClient={user?.role === 'CLIENT'}
          isCurrent={activeChat?.orderId === order.id}
          unreadCount={unread.byOrder[String(order.id)] || 0}
          onOpen={onOpen}
        />
      ))}
    </ul>
  );
};

/**
 * Mensajes en la barra superior: cuántos hay sin leer y las conversaciones de las
 * órdenes abiertas. Los administradores no tienen órdenes, así que no lo ven.
 */
const ChatInbox = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { openChat, unread } = useChat();
  const { isOpen, toggle, close, containerRef, buttonRef } = useDropdown();

  const handleOpen = useCallback((order) => {
    openChat(order.id, order.status);
    close();
  }, [openChat, close]);

  if (!['CLIENT', 'WORKER'].includes(user?.role)) return null;

  return (
    <div className="sm:relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={unread.total > 0
          ? `${t('chat.inboxTitle')}, ${t('chat.unreadCount', { count: unread.total })}`
          : t('chat.inboxTitle')}
        className="relative flex items-center justify-center gap-2 min-h-11 min-w-11 md:px-3 rounded-lg text-sm font-semibold text-neutral-dark hover:bg-neutral-light/50 transition-colors"
      >
        <MessageSquare size={20} aria-hidden="true" />
        <span className="hidden md:inline">{t('chat.inboxTitle')}</span>
        {unread.total > 0 && <Counter count={unread.total} className="absolute top-0.5 right-0 md:static" />}
      </button>

      {isOpen && (
        <div className="absolute inset-x-3 top-full mt-1 sm:inset-x-auto sm:right-0 sm:mt-2 sm:w-96 max-h-[min(70dvh,32rem)] flex flex-col bg-surface rounded-xl shadow-lg border border-line overflow-hidden z-50">
          <h2 className="shrink-0 px-4 py-3 border-b border-line text-sm font-bold text-neutral-dark">{t('chat.inboxTitle')}</h2>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
            <ConversationList onOpen={handleOpen} />
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatInbox;
