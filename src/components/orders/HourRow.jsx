/**
 * Componentes compartidos para visualización de horas de trabajo
 */

import { Clock, CheckCircle, AlertCircle, Edit, Trash2, Loader2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDay } from '../../utils/orderHelpers';

/** Día de un registro de horas */
export const DateCell = ({ date }) => {
  const { i18n } = useTranslation();
  return <span className="text-sm font-semibold text-neutral-dark">{formatDay(date, i18n.language)}</span>;
};

/** Cantidad de horas */
export const HoursBadge = ({ hours }) => (
  <span className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-dark whitespace-nowrap">
    <Clock size={14} className="text-neutral-dark/50" aria-hidden="true" />
    {parseFloat(hours).toFixed(1)} h
  </span>
);

/** Si el cliente aprobó el registro */
export const ApprovalStatusBadge = ({ approved }) => {
  const { t } = useTranslation();

  return approved ? (
    <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap">
      <CheckCircle size={14} aria-hidden="true" />
      {t('orders.approved')}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap">
      <AlertCircle size={14} aria-hidden="true" />
      {t('orders.pending')}
    </span>
  );
};

/** Importe del registro */
export const PaymentAmount = ({ amount }) => (
  <span className="text-base font-bold text-neutral-dark tabular-nums whitespace-nowrap">
    ${parseFloat(amount).toLocaleString('es-CO')}
  </span>
);

/** Botón del cliente para aprobar un registro o revocar su aprobación */
export const ApprovalActions = ({ hour, isApproving, onApprove }) => {
  const { t } = useTranslation();
  const approved = hour.approved_by_client;
  const Icon = isApproving ? Loader2 : (approved ? XCircle : CheckCircle);

  return (
    <button
      type="button"
      onClick={() => onApprove(hour.id, !approved)}
      disabled={isApproving}
      className={`inline-flex items-center gap-2 min-h-11 px-4 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer ${
        approved
          ? 'bg-surface border border-neutral-dark/20 text-neutral-dark hover:bg-neutral-light/50'
          : 'bg-green-700 hover:bg-green-800 text-white'
      }`}
    >
      <Icon size={16} className={isApproving ? 'animate-spin' : ''} aria-hidden="true" />
      {approved ? t('orders.revoke') : t('orders.approve')}
    </button>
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
        className="w-11 h-11 flex items-center justify-center text-neutral-dark hover:bg-neutral-light/60 rounded-lg transition-colors cursor-pointer"
        aria-label={t('common.edit')}
        title={t('common.edit')}
      >
        <Edit size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onDelete(hour.id)}
        disabled={isDeletingThis}
        className="w-11 h-11 flex items-center justify-center text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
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

/** Orden sin horas registradas */
export const EmptyHoursState = ({ message, subtitle }) => (
  <div className="py-8 px-4 text-center border border-dashed border-neutral-dark/20 rounded-lg">
    <p className="font-semibold text-neutral-dark">{message}</p>
    {subtitle && <p className="text-sm text-neutral-dark/65 mt-1">{subtitle}</p>}
  </div>
);
