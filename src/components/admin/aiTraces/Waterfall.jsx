import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronDown, Info, XCircle } from 'lucide-react';
import Card from '../../ui/Card';
import {
  axisTicks, barPosition, formatDuration, stepAbout, stepData, stepKind, stepName, stepProblem, stepTree,
} from '../../../utils/aiTracesHelpers';

// Un color para cada quién (paleta comprobada para daltonismo)
const COLORS = {
  model: 'bg-[#257de0]',
  code: 'bg-[#0d9488]',
  wait: 'bg-line-strong',
  group: 'bg-neutral-dark',
};
const PROBLEMS = {
  failed: { icon: XCircle, text: 'text-red-900', mark: 'text-red-700', bar: 'bg-red-700' },
  rejected: { icon: AlertTriangle, text: 'text-amber-900', mark: 'text-amber-700', bar: 'bg-amber-600' },
  questioned: { icon: AlertTriangle, text: 'text-amber-900', mark: 'text-amber-700', bar: 'bg-amber-600' },
  empty: { icon: Info, text: 'text-muted', mark: 'text-muted' },
};
// Un paso que solo reúne a otros va fino: su barra repite el tiempo de los que tiene dentro
const thickness = (kind) => (kind === 'group' ? 'h-1.5' : 'h-3');

// En el teléfono la barra va debajo del nombre; en pantallas anchas, en su propia columna
const ROW = 'grid gap-x-2 md:gap-x-3 grid-cols-[minmax(0,1fr)_auto_1.25rem] md:grid-cols-[17rem_minmax(0,1fr)_4.5rem_1.25rem] lg:grid-cols-[21rem_minmax(0,1fr)_4.5rem_1.25rem]';
// Ocupa también la fila de abajo, la del aviso si lo hay, para que las líneas del tiempo no se corten
const TRACK = 'relative order-last col-span-full md:order-none md:col-span-1 md:row-span-2';

const Bar = ({ step, total, ticks, problem }) => {
  const kind = stepKind(step.name);
  const { left, width } = barPosition(step, total);

  return (
    <span className={`${TRACK} h-4 mb-2.5 md:h-auto md:mb-0`} aria-hidden="true">
      {ticks.map((tick) => (
        <span key={tick} className="absolute inset-y-0 w-px bg-line" style={{ left: `${barPosition({ start_ms: tick }, total).left}%` }} />
      ))}
      {/* Con los 6 px se ve también un paso de menos de un milisegundo, esté donde esté */}
      <span
        className={`absolute top-1/2 md:top-5.5 -translate-y-1/2 rounded-sm ${thickness(kind)} ${PROBLEMS[problem?.kind]?.bar ?? COLORS[kind]}`}
        style={{ left: `min(${left}%, 100% - 6px)`, width: `max(${width}%, 6px)` }}
      />
    </span>
  );
};

/** Lo que guarda la traza de un paso: qué es, cuándo fue y cada dato con su nombre técnico */
const StepDetails = ({ step, locale }) => {
  const { t } = useTranslation();

  return (
    <div className="pb-5 pt-1 md:pl-(--indent) space-y-3 text-sm">
      <p className="text-neutral-dark max-w-prose">
        {stepAbout(step.name, t)}{' '}
        {t('aiTraces.waterfall.times', {
          start: formatDuration(step.start_ms, locale),
          duration: formatDuration(step.duration_ms, locale),
        })}
      </p>
      <p className="font-mono text-xs text-muted break-words">{step.name} ({step.kind})</p>
      <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
        {stepData(step.attributes, t, locale).map(({ name, label, value }) => (
          <div key={name} className="min-w-0 break-words">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold text-neutral-dark">{value}</dd>
            <dd className="font-mono text-xs text-muted">{name}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

const Step = ({ step, total, ticks, locale }) => {
  const { t } = useTranslation();
  const problem = stepProblem(step.attributes, t);
  const { icon: ProblemIcon, text, mark } = PROBLEMS[problem?.kind] ?? {};

  return (
    <li>
      <details className="group border-t border-line" style={{ '--indent': `${step.depth}rem` }}>
        <summary className={`${ROW} min-h-11 hover:bg-page list-none [&::-webkit-details-marker]:hidden`}>
          <span className={`min-w-0 py-2.5 pl-(--indent) break-words ${step.depth === 0 ? 'font-semibold' : ''}`}>
            {stepName(step.name, t)}
          </span>
          <Bar step={step} total={total} ticks={ticks} problem={problem} />
          <span className="py-2.5 text-right tabular-nums whitespace-nowrap">
            <span className="sr-only">{t('aiTraces.columns.duration')} </span>
            {formatDuration(step.duration_ms, locale)}
          </span>
          <ChevronDown size={18} className="mt-3.5 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
          {problem && (
            <span className={`col-span-full md:col-span-1 flex items-start gap-1.5 pl-(--indent) -mt-2 pb-2.5 text-sm ${text}`}>
              <ProblemIcon size={16} className={`shrink-0 mt-0.5 ${mark}`} aria-hidden="true" />
              <span className="min-w-0 break-words">{problem.text}</span>
            </span>
          )}
        </summary>
        <StepDetails step={step} locale={locale} />
      </details>
      {step.children.length > 0 && (
        <ol>
          {step.children.map((child) => <Step key={child.id} step={child} total={total} ticks={ticks} locale={locale} />)}
        </ol>
      )}
    </li>
  );
};

/** Los pasos de una respuesta: cada barra, donde empezó y tan larga como lo que duró */
const Waterfall = ({ trace, locale }) => {
  const { t } = useTranslation();
  const total = trace.duration_ms;
  const ticks = axisTicks(total);
  const whole = stepTree(trace.spans);

  return (
    <Card title={t('aiTraces.waterfall.title')} description={t('aiTraces.waterfall.description')}>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 mb-4 text-sm text-neutral-dark">
        {Object.entries(COLORS).map(([kind, color]) => (
          <li key={kind} className="flex items-center gap-2">
            <span className={`w-4 rounded-sm shrink-0 ${thickness(kind)} ${color}`} aria-hidden="true" />
            {t(`aiTraces.waterfall.${kind}`)}
          </li>
        ))}
      </ul>
      <div className={`${ROW} text-xs text-muted tabular-nums`} aria-hidden="true">
        <span className="hidden md:block" />
        <span className={`${TRACK} h-5`}>
          {ticks.map((tick) => {
            const { left } = barPosition({ start_ms: tick }, total);
            // El 0 empieza en su marca y la última acaba en la suya: ninguna se sale por los lados
            return (
              <span key={tick} className="absolute" style={{ left: `${left}%`, transform: `translateX(-${left}%)` }}>
                {tick ? formatDuration(tick, locale) : 0}
              </span>
            );
          })}
        </span>
      </div>
      <ol className="border-b border-line">
        {whole && <Step step={whole} total={total} ticks={ticks} locale={locale} />}
      </ol>
    </Card>
  );
};

export default Waterfall;
