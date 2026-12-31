import { ChevronDown, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { caveats, docUrl, mixesPrompts, ownCaveats } from '../../../utils/aiEvaluationsHelpers';
import Card from '../../ui/Card';
import Measurement from './Measurement';

/** Una función de IA: lo que sacó, lo que esa cifra no demuestra y, plegado, el resto de sus medidas */
const EvaluationCard = ({ evaluation, fmt }) => {
  const { t } = useTranslation();
  const { key, also_measured: others, measured_on: measuredOn, docs } = evaluation;
  const shared = { evaluationKey: key, fmt, showPrompt: mixesPrompts(evaluation) };

  return (
    <Card
      title={t(`aiEvaluations.${key}.name`, { defaultValue: key })}
      description={t(`aiEvaluations.${key}.what`, { defaultValue: '' })}
    >
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Measurement {...shared} measured={evaluation} />

        <div className="text-sm">
          <h3 className="font-semibold text-neutral-dark">{t('aiEvaluations.caveatsTitle')}</h3>
          <ul className="mt-2 space-y-2 text-muted leading-relaxed">
            {caveats(evaluation).map((note) => <li key={note}>{t(`aiEvaluations.caveats.${note}`)}</li>)}
          </ul>
          <p className="mt-3 text-muted">
            {measuredOn ? t('aiEvaluations.measuredOn', { date: fmt.longDay(measuredOn) }) : t('aiEvaluations.noDate')}
          </p>
          <a
            href={docUrl(docs)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 min-h-11 font-semibold text-primary hover:underline"
          >
            {t('aiEvaluations.readDocs')}
            <ExternalLink size={14} aria-hidden="true" />
            <span className="sr-only">{t('aiEvaluations.newTab')}</span>
          </a>
        </div>
      </div>

      {others.length > 0 && (
        <details className="group mt-4 -mb-4 sm:-mb-6 border-t border-line">
          <summary className="flex items-center gap-1.5 min-h-12 cursor-pointer list-none font-semibold text-neutral-dark [&::-webkit-details-marker]:hidden">
            <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            {t('aiEvaluations.more')}
          </summary>
          <div className="pt-2 pb-6 grid gap-x-10 gap-y-8 lg:grid-cols-2">
            {others.map((measured) => (
              <Measurement
                key={`${measured.metric.key}|${measured.cases}`}
                {...shared}
                measured={measured}
                notes={ownCaveats(measured, evaluation)}
              />
            ))}
          </div>
        </details>
      )}
    </Card>
  );
};

export default EvaluationCard;
