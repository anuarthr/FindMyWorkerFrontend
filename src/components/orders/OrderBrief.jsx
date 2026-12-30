import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../../context/ChatContext';
import { otherPerson } from '../../utils/nextStep';
import { formatPesos } from '../../utils/profileHelpers';
import { canChatInStatus } from '../../utils/websocket';
import Button from '../ui/Button';
import Card from '../ui/Card';

/** Con quién es la orden, a qué tarifa y qué trabajo se pidió */
const OrderBrief = ({ order, isClient }) => {
  const { t } = useTranslation();
  const { openChat } = useChat();

  return (
    <Card className="divide-y divide-line *:py-4 *:first:pt-0 *:last:pb-0">
      <div>
        <p className="text-sm text-muted">{isClient ? t('orders.worker') : t('orders.client')}</p>
        <h2 className="text-lg font-bold text-neutral-dark break-words">{otherPerson(order, isClient)}</h2>
        {parseFloat(order.worker_hourly_rate) > 0 && (
          <p className="text-sm text-muted">
            <span className="font-semibold text-neutral-dark tabular-nums">{formatPesos(order.worker_hourly_rate)}</span>{' '}
            {t('workerCard.perHour')}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2 *:whitespace-nowrap *:px-4 empty:hidden">
          {canChatInStatus(order.status) && (
            <Button variant="secondary" icon={MessageSquare} onClick={() => openChat(order.id, order.status)}>
              {t('chat.title')}
            </Button>
          )}
          {isClient && <Button variant="secondary" to={`/worker/${order.worker}`}>{t('workerCard.viewProfile')}</Button>}
        </div>
      </div>

      <div>
        <h3 className="text-sm text-muted">{t('orders.workDescription')}</h3>
        <p className="max-w-prose text-neutral-dark break-words whitespace-pre-line">{order.description}</p>
      </div>

      <p className="text-sm text-muted">
        {t('orders.helpTitle')}{' '}
        <Link to="/help" className="font-semibold text-primary hover:underline underline-offset-4">{t('orders.helpButton')}</Link>
      </p>
    </Card>
  );
};

export default OrderBrief;
