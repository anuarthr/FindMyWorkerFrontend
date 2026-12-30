import { useTranslation } from 'react-i18next';
import { againstBaseline, barShare, betweenOthers, valueKind } from '../../../utils/aiEvaluationsHelpers';
import { modelName } from '../../../utils/aiGatewayHelpers';
import { resultName } from './resultName';

const useValueText = (metric, fmt) => {
  const { t } = useTranslation();
  return (result) => {
    const kind = valueKind(result, metric);
    if (kind === 'outOf') return t('aiEvaluations.outOf', { value: fmt.count(result.count), total: fmt.count(result.of) });
    return { count: fmt.count, score: fmt.score, percent: fmt.percent }[kind](result.value);
  };
};

const Result = ({ evaluationKey, result, measured, valueText, showPrompt }) => {
  const { t } = useTranslation();
  const { metric, results } = measured;
  const verdict = againstBaseline(result, measured);
  const model = result.model && modelName(result.model);
  const details = [
    model && model !== result.name && model,
    showPrompt && result.prompt_version && t('aiEvaluations.promptVersion', { version: result.prompt_version }),
    result.baseline && t('aiEvaluations.baseline'),
    verdict && t(`aiEvaluations.verdict.${verdict}`),
  ].filter(Boolean);

  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <p className={`flex flex-wrap items-center gap-x-2 text-neutral-dark ${result.in_use ? 'font-semibold' : ''}`}>
          {resultName(t, evaluationKey, result.name)}
          {result.in_use && (
            <span className="px-2 rounded-full bg-neutral-light text-xs leading-5 font-medium">{t('aiEvaluations.inUse')}</span>
          )}
        </p>
        <span className="shrink-0 tabular-nums font-semibold text-neutral-dark">{valueText(result)}</span>
      </div>
      <div className="mt-1 h-2 rounded-r bg-neutral-light" aria-hidden="true">
        <div
          className={`h-full rounded-r ${result.in_use ? 'bg-primary' : 'bg-line-strong'}`}
          style={{ width: `${barShare(result.value, metric, results) * 100}%` }}
        />
      </div>
      {details.length > 0 && <p className="mt-1 text-sm text-muted">{details.join(' · ')}</p>}
    </li>
  );
};

/**
 * Una medida: qué se contó, sobre cuántos casos, lo que sacó cada uno y si la diferencia puede ser azar.
 * @param {boolean} showPrompt - Decir con qué versión de las instrucciones contestó cada modelo
 * @param {string[]} [notes] - Avisos que solo valen para esta medida: claves de `aiEvaluations.caveats`
 */
const Measurement = ({ evaluationKey, measured, fmt, showPrompt, notes = [] }) => {
  const { t } = useTranslation();
  const { metric, cases, unit, held_out: heldOut } = measured;
  const valueText = useValueText(metric, fmt);
  const comparisons = betweenOthers(measured);
  const about = [
    t(`aiEvaluations.units.${unit}`, { count: cases, value: fmt.count(cases), defaultValue: `${fmt.count(cases)} ${unit}` }),
    heldOut !== null && t(heldOut ? 'aiEvaluations.heldOut' : 'aiEvaluations.notHeldOut'),
    !metric.higher_is_better && t('aiEvaluations.lessIsBetter'),
  ].filter(Boolean);

  return (
    <div>
      <h3 className="font-semibold text-neutral-dark">
        {t(`aiEvaluations.metrics.${metric.key}`, { defaultValue: metric.key })}
      </h3>
      <p className="text-sm text-muted">{about.join(' · ')}</p>
      <ul className="mt-3 space-y-3">
        {measured.results.map((result) => (
          <Result
            key={result.name}
            evaluationKey={evaluationKey}
            result={result}
            measured={measured}
            valueText={valueText}
            showPrompt={showPrompt}
          />
        ))}
      </ul>
      {comparisons.length > 0 && (
        <div className="mt-4 text-sm">
          <h4 className="font-semibold text-neutral-dark">{t('aiEvaluations.comparisonsTitle')}</h4>
          <ul className="mt-1.5 space-y-1.5 text-muted">
            {comparisons.map(({ name, against, verdict }) => (
              <li key={`${name}|${against}`}>
                {t('aiEvaluations.compared', {
                  name: resultName(t, evaluationKey, name),
                  against: resultName(t, evaluationKey, against),
                  verdict: t(`aiEvaluations.verdict.${verdict}`),
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
      {notes.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-sm text-muted">
          {notes.map((note) => <li key={note}>{t(`aiEvaluations.caveats.${note}`)}</li>)}
        </ul>
      )}
    </div>
  );
};

export default Measurement;
