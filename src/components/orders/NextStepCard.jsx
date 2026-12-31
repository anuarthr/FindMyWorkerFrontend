import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useFocusAfter } from '../../hooks/useFocusAfter';
import { describeStep, orderActions } from '../../utils/nextStep';
import Button from '../ui/Button';
import OrderStages from './OrderStages';

/**
 * Lo primero que se ve de una orden: en qué etapa va, qué toca ahora y los botones para hacerlo.
 * @param {(action: string) => void} onAct - Acción de `orderActions` que se pulsó
 * @param {string} [busy] - Acción que se está guardando
 */
const NextStepCard = ({ order, isClient, onAct, busy }) => {
  const { t } = useTranslation();
  const { isMine, title, hint } = describeStep(order, isClient, t);
  const { main, other } = orderActions(order, isClient);
  const actions = [...main, ...other];
  const titleRef = useRef(null);
  useFocusAfter(Boolean(busy), titleRef);

  return (
    <section className="rounded-xl border border-line bg-surface" aria-labelledby="next-step">
      {order.status !== 'CANCELLED' && (
        <div className="border-b border-line px-2 py-4 sm:px-6">
          <OrderStages status={order.status} />
        </div>
      )}
      <div className="p-4 sm:p-6">
        {isMine && <p className="text-sm font-semibold text-primary">{t('nextStep.yourTurn')}</p>}
        <h2 id="next-step" ref={titleRef} tabIndex={-1} className="text-xl font-bold text-neutral-dark break-words focus:outline-none">
          {title}
        </h2>
        <p className="mt-1 max-w-prose text-muted">{hint}</p>
        {actions.length > 0 && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {actions.map((action) => (
              <Button
                key={action}
                variant={action === main[0] ? 'primary' : 'secondary'}
                onClick={() => onAct(action)}
                loading={busy === action}
                disabled={Boolean(busy)}
              >
                {t(`orderActions.${action}.button`)}
              </Button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default NextStepCard;
