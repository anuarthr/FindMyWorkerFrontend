import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatHourlyRate } from '../../utils/profileHelpers';
import Evidence from '../assistant/Evidence';
import { RECORDING } from './assistantRecording';

/** El asistente contestando: una conversación grabada, con lo que acertó y lo que no */
const AssistantExample = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.language.startsWith('en') ? 'en' : 'es';
  const { model, says, quality, options } = RECORDING;

  return (
    <figure>
      <div className="bg-surface rounded-xl border border-line overflow-hidden">
        <p className="px-4 sm:px-5 py-3 border-b border-line font-bold text-neutral-dark">{t('assistant.title')}</p>
        <div className="px-4 sm:px-5 pt-4">
          <p className="ml-auto w-fit max-w-[88%] px-3.5 py-2 rounded-xl rounded-br-sm bg-primary text-white">
            <span className="sr-only">{t('assistant.you')} </span>
            {says[language]}
          </p>
          <p className="mt-4 text-neutral-dark">
            <span className="sr-only">{t('assistant.it')} </span>
            {t('assistant.proposal', { count: options.length })}
          </p>
          <ol className="mt-1 divide-y divide-line">
            {options.map(({ name, rating, years, hourlyRate, meets, review }) => (
              <li key={name} className="py-3.5 text-[0.9375rem]">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-bold text-neutral-dark">{name}</p>
                  <p className="shrink-0">
                    <span className="font-bold text-neutral-dark tabular-nums">{formatHourlyRate(hourlyRate)}</span>{' '}
                    <span className="text-sm text-muted">{t('workerCard.perHour')}</span>
                  </p>
                </div>
                <p className="flex items-center gap-x-3 text-sm text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Star size={14} className="text-primary fill-current" aria-hidden="true" />
                    <span className="font-semibold text-neutral-dark">{rating.toFixed(1)}</span>
                    <span className="sr-only">{t('workerCard.outOfFive')}</span>
                  </span>
                  <span>{t('assistant.years', { count: years })}</span>
                </p>
                <Evidence quality={quality} meets={meets} review={review?.[language]} language={language} />
              </li>
            ))}
          </ol>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-muted leading-relaxed">{t('landing.recordingNote', { model })}</figcaption>
    </figure>
  );
};

export default AssistantExample;
