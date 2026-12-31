import { useTranslation } from 'react-i18next';
import { MEASURED } from './measurements';

/** Un resultado: quién contestó, cuánto acertó y su barra, que empieza en cero */
const Result = ({ name, value, total, percent, share, main }) => {
  const { t, i18n } = useTranslation();
  const number = (n) => n.toLocaleString(i18n.language);
  const text = percent ? t('landing.ai.percent', { value: percent })
    : total ? t('landing.ai.outOf', { value, total }) : number(value);

  return (
    <li>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-neutral-dark">
          {t(`landing.ai.by.${name}`, { defaultValue: name })}
          {main && <span className="sr-only"> {t('landing.ai.chosen')}</span>}
        </span>
        <span className={`shrink-0 tabular-nums ${main ? 'font-bold text-neutral-dark' : 'text-muted'}`}>{text}</span>
      </p>
      <div className="mt-1 h-2 bg-neutral-light" aria-hidden="true">
        <div className={`h-full ${main ? 'bg-primary' : 'bg-line-strong'}`} style={{ width: `${share * 100}%` }} />
      </div>
    </li>
  );
};

/** Qué hace cada función de IA, lo que se midió y lo que esa medida no demuestra */
const MeasuredFeatures = () => {
  const { t } = useTranslation();

  return (
    <ul className="divide-y divide-line border-y border-line">
      {MEASURED.map(({ key, results }) => (
        <li key={key} className="py-6 grid gap-x-10 gap-y-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h3 className="text-lg font-bold text-neutral-dark">{t(`landing.ai.${key}.name`)}</h3>
            <p className="mt-1 text-muted leading-relaxed">{t(`landing.ai.${key}.what`)}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-neutral-dark">{t(`landing.ai.${key}.metric`)}</p>
            <ul className="mt-2 space-y-2.5">
              {results.map((result) => <Result key={result.name} {...result} />)}
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-neutral-dark">{t('landing.ai.limitTitle')}</p>
            <p className="mt-1 text-muted leading-relaxed">{t(`landing.ai.${key}.limit`)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default MeasuredFeatures;
