/**
 * Componentes compartidos para visualización de horas de trabajo
 */

import { useRef } from 'react';
import { Pencil, Trash2, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFocusAfter } from '../../hooks/useFocusAfter';
import { formatNumber } from '../../utils/numberFormatters';
import { formatDay } from '../../utils/orderHelpers';
import { formatPesos } from '../../utils/profileHelpers';
import Button from '../ui/Button';

/** Día de un registro de horas */
export const DateCell = ({ date }) => {
  const { i18n } = useTranslation();
  return <span className="font-semibold text-neutral-dark whitespace-nowrap">{formatDay(date, i18n.language)}</span>;
};

/** Cantidad de horas */
export const HoursBadge = ({ hours }) => {
  const { i18n } = useTranslation();
  return <span className="text-neutral-dark tabular-nums whitespace-nowrap">{formatNumber(hours, i18n.language)} h</span>;
};

/** Si el cliente aprobó el registro */
export const ApprovalStatusBadge = ({ approved }) => {
  const { t } = useTranslation();

  return (
    <span
      className={`inline-block px-2.5 py-1 rounded-full text-sm leading-none font-semibold whitespace-nowrap ${
        approved ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'
      }`}
    >
      {approved ? t('orders.approved') : t('orders.pending')}
    </span>
  );
};

/** Importe del registro */
export const PaymentAmount = ({ amount }) => (
  <span className="font-semibold text-neutral-dark tabular-nums whitespace-nowrap">{formatPesos(amount)}</span>
);

/** Botón del cliente para aprobar un registro o revocar su aprobación */
export const ApprovalActions = ({ hour, isApproving, onApprove }) => {
  const { t } = useTranslation();
  const approved = hour.approved_by_client;
  const buttonRef = useRef(null);
  useFocusAfter(isApproving, buttonRef);

  return (
    <Button
      ref={buttonRef}
      variant={approved ? 'quiet' : 'confirm'}
      className="px-4 text-sm"
      loading={isApproving}
      onClick={() => onApprove(hour.id, !approved)}
    >
      {approved ? t('orders.revoke') : t('orders.approve')}
    </Button>
  );
};

/** Botones del trabajador: un registro aprobado ya no se edita ni se borra */
export const WorkerActions = ({ hour, isDeletingThis, onEdit, onDelete }) => {
  const { t } = useTranslation();

  if (hour.approved_by_client) return null;

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onEdit(hour)}
        className="w-11 h-11 flex items-center justify-center text-muted hover:text-neutral-dark hover:bg-neutral-light/60 rounded-lg transition-colors"
        aria-label={t('common.edit')}
        title={t('common.edit')}
      >
        <Pencil size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onDelete(hour.id)}
        disabled={isDeletingThis}
        className="w-11 h-11 flex items-center justify-center text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
        aria-label={t('common.delete')}
        title={t('common.delete')}
      >
        {isDeletingThis ? (
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
