import { useTranslation } from 'react-i18next';
import { getStatusLabel } from '../../utils/orderHelpers';

const TONES = {
  PENDING: 'bg-amber-100 text-amber-900',
  ACCEPTED: 'bg-blue-100 text-blue-900',
  IN_ESCROW: 'bg-green-100 text-green-900',
  COMPLETED: 'bg-neutral-light text-neutral-dark',
  CANCELLED: 'bg-red-100 text-red-900',
};

/** Estado de una orden, siempre con el mismo color en toda la aplicación */
const StatusBadge = ({ status }) => {
  const { t } = useTranslation();

  return (
    <span className={`inline-block shrink-0 px-2.5 py-1 rounded-full text-sm leading-none font-semibold whitespace-nowrap ${TONES[status] || TONES.COMPLETED}`}>
      {getStatusLabel(status, t)}
    </span>
  );
};

export default StatusBadge;
