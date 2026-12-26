import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronRight, XCircle } from 'lucide-react';
import { formatMoment } from '../../../utils/aiGatewayHelpers';
import { codeText, formatDuration } from '../../../utils/aiTracesHelpers';

const COLUMNS = ['answer', 'source', 'when', 'duration', 'tokens'];
// En el teléfono, un dato debajo de otro y los dos números en la misma línea; en pantallas anchas, columnas
const ROW = 'grid gap-x-4 gap-y-1 pl-4 pr-10 sm:pl-6 grid-cols-[7rem_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_9rem_4rem_3.5rem]';
const WHOLE_LINE = 'col-span-full md:col-span-1';

/** Un dato con su nombre delante. En columnas, el nombre ya está arriba y solo lo dice el lector de pantalla. */
const Cell = ({ label, className = '', children }) => (
  <span className={`block text-sm text-neutral-dark ${className}`}>
    <span className="text-muted md:sr-only">{label}: </span>
    {children}
  </span>
);

const TraceRow = ({ trace, query, fmt, locale }) => {
  const { t } = useTranslation();
  const wentWrong = trace.outcome === 'error' || trace.outcome === 'stopped';
  const byRules = trace.source === 'rules';

  return (
    <li>
      <Link
        to={`/admin/ai-traces/${trace.id}${query}`}
        className={`${ROW} relative min-h-11 py-3 items-baseline hover:bg-page transition-colors -outline-offset-2`}
      >
        <span className={`${WHOLE_LINE} min-w-0`}>
          <span className={`flex items-start gap-2 font-semibold ${wentWrong ? 'text-red-900' : 'text-neutral-dark'}`}>
            {wentWrong && <XCircle size={18} className="shrink-0 mt-0.5 text-red-700" aria-hidden="true" />}
            <span className="min-w-0 break-words">{codeText('outcome', trace.outcome, t)}</span>
          </span>
          <span className="block text-sm text-muted break-words">{codeText('feature', trace.feature, t)}</span>
        </span>
        <Cell label={t('aiTraces.columns.source')} className={`${WHOLE_LINE} min-w-0 break-words`}>
          {byRules && <AlertTriangle size={16} className="inline mr-1.5 -mt-0.5 text-amber-700" aria-hidden="true" />}
          <span className={byRules ? 'font-semibold text-amber-900' : ''}>
            {trace.source ? codeText('source', trace.source, t) : t('aiTraces.nobody')}
          </span>
          {trace.reason && <span className="block text-muted">{codeText('reason', trace.reason, t)}</span>}
        </Cell>
        <Cell label={t('aiTraces.columns.when')} className={WHOLE_LINE}>
          {formatMoment(trace.started_at, locale, 'America/Bogota')}
        </Cell>
        <Cell label={t('aiTraces.columns.duration')} className="tabular-nums md:text-right">
          {formatDuration(trace.duration_ms, locale)}
        </Cell>
        <Cell label={t('aiTraces.columns.tokens')} className="tabular-nums md:text-right">
          {fmt.count(trace.input_tokens + trace.output_tokens)}
        </Cell>
        <ChevronRight size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      </Link>
    </li>
  );
};

/**
 * Las respuestas de una página, cada una con el enlace a sus pasos.
 * @param {string} query - Los filtros puestos: el detalle los lleva para poder volver a esta misma lista
 */
const TraceList = ({ traces, query, fmt, locale }) => {
  const { t } = useTranslation();

  return (
    <div className="bg-surface rounded-xl border border-line overflow-hidden">
      <div className={`${ROW} max-md:hidden py-2.5 border-b border-line text-sm text-muted`} aria-hidden="true">
        {COLUMNS.map((column) => (
          <span key={column} className={column === 'duration' || column === 'tokens' ? 'text-right' : ''}>
            {t(`aiTraces.columns.${column}`)}
          </span>
        ))}
      </div>
      <ul className="divide-y divide-line">
        {traces.map((trace) => <TraceRow key={trace.id} trace={trace} query={query} fmt={fmt} locale={locale} />)}
      </ul>
    </div>
  );
};

export default TraceList;
