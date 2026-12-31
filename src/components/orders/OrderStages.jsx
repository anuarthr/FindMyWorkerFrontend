import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getStatusLabel } from '../../utils/orderHelpers';

const STAGES = ['PENDING', 'ACCEPTED', 'IN_ESCROW', 'COMPLETED'];

/** Las etapas de una orden, con las que ya pasaron y la actual marcadas */
const OrderStages = ({ status }) => {
  const { t } = useTranslation();
  const current = STAGES.indexOf(status);

  return (
    <ol className="grid grid-cols-4 text-center text-xs sm:text-sm">
      {STAGES.map((stage, index) => {
        const isCurrent = index === current;
        const isDone = index < current || status === 'COMPLETED';
        const isReached = isDone || isCurrent;

        return (
          <li key={stage} aria-current={isCurrent ? 'step' : undefined} className="relative">
            {index > 0 && (
              <span className={`absolute top-3 right-1/2 h-0.5 w-full ${isReached ? 'bg-primary' : 'bg-line'}`} aria-hidden="true" />
            )}
            <span
              className={`relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                isReached ? 'border-primary' : 'border-line-strong'
              } ${isDone ? 'bg-primary text-white' : 'bg-surface'}`}
              aria-hidden="true"
            >
              {isDone && <Check size={14} strokeWidth={3} />}
              {isCurrent && !isDone && <span className="h-2 w-2 rounded-full bg-primary" />}
            </span>
            <span className={`mt-1.5 block ${isCurrent ? 'font-semibold text-neutral-dark' : 'text-muted'}`}>
              {getStatusLabel(stage, t)}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

export default OrderStages;
