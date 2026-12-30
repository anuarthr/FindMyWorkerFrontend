import { Check, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPesos } from '../../utils/profileHelpers';
import { RECORDING } from './assistantRecording';

const HOURS = 3;
const [HIRED, OTHER] = RECORDING.options;

/** Cómo se ve «Cuéntame qué pasa»: lo que contestó gpt-oss-20b a ese mismo texto */
const Told = () => {
  const { t } = useTranslation();
  return (
    <>
      <p className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-neutral-dark">{t('landing.step1Example')}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <p className="text-muted">{t('intake.trade')}<span className="block font-semibold text-neutral-dark">{t('professions.PLUMBER')}</span></p>
        <p className="text-muted">{t('intake.urgency')}<span className="block font-semibold text-amber-900">{t('intake.urgency_SOON')}</span></p>
      </div>
    </>
  );
};

/** Dos perfiles, con lo que se compara */
const Compared = () => {
  const { t } = useTranslation();
  return (
    <ul className="-my-2 divide-y divide-line">
      {[HIRED, OTHER].map(({ name, rating, hourlyRate }) => (
        <li key={name} className="py-2.5 flex items-center justify-between gap-3">
          <span>
            <span className="block font-semibold text-neutral-dark">{name}</span>
            <span className="inline-flex items-center gap-1 text-muted">
              <Star size={14} className="text-primary fill-current" />{rating.toFixed(1)}
            </span>
          </span>
          <span className="text-right text-muted">
            <span className="block font-bold text-neutral-dark tabular-nums">{formatPesos(hourlyRate)}</span>{t('workerCard.perHour')}
          </span>
        </li>
      ))}
    </ul>
  );
};

/** Una orden con el pago en garantía */
const Held = () => {
  const { t } = useTranslation();
  const stages = [
    { label: t('orderStatus.accepted'), done: true },
    { label: t('orderStatus.inEscrow'), current: true },
    { label: t('orderStatus.completed') },
  ];
  return (
    <>
      <p className="flex items-baseline justify-between gap-3 text-muted">
        {t('landing.held')}
        <span className="text-lg font-bold text-neutral-dark tabular-nums">{formatPesos(HIRED.hourlyRate * HOURS)}</span>
      </p>
      <p className="text-muted">{t('landing.heldFor', { hours: HOURS, rate: formatPesos(HIRED.hourlyRate) })}</p>
      <ol className="mt-4 grid grid-cols-3">
        {stages.map(({ label, done, current }, index) => (
          <li key={label} className="relative text-center text-xs">
            {index > 0 && <span className={`absolute top-2.5 right-1/2 w-full h-0.5 ${current ? 'bg-primary' : 'bg-line-strong/50'}`} />}
            <span className={`relative mx-auto flex h-5 w-5 items-center justify-center rounded-full border-2 ${done || current ? 'border-primary' : 'border-line-strong/50'} ${done ? 'bg-primary text-white' : 'bg-page'}`}>
              {done && <Check size={12} strokeWidth={3} />}
              {current && <span className="h-2 w-2 rounded-full bg-primary" />}
            </span>
            <span className={`mt-1 block ${current ? 'font-semibold text-neutral-dark' : 'text-muted'}`}>{label}</span>
          </li>
        ))}
      </ol>
    </>
  );
};

const STEPS = [Told, Compared, Held];

/** Los tres pasos de un trabajo, cada uno con un trozo de la pantalla donde ocurre */
const HowItWorks = () => {
  const { t } = useTranslation();

  return (
    <ol className="mt-8 grid gap-x-8 gap-y-12 md:grid-cols-3">
      {STEPS.map((Example, index) => {
        const n = index + 1;
        return (
          <li key={n} className="flex flex-col border-t-2 border-neutral-dark pt-4">
            <span className="text-sm font-semibold text-primary">{t('landing.stepLabel', { n })}</span>
            <h3 className="mt-1 text-lg font-bold text-neutral-dark">{t(`landing.step${n}Title`)}</h3>
            <p className="mt-2 mb-5 flex-1 text-sm text-muted leading-relaxed">{t(`landing.step${n}Desc`)}</p>
            {/* Ilustra lo que ya dice el texto */}
            <div aria-hidden="true" className="rounded-xl border border-line bg-page p-4 text-sm md:min-h-36">
              <Example />
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default HowItWorks;
