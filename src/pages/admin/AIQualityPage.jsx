import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { es, enUS } from 'date-fns/locale';
import { RefreshCw } from 'lucide-react';
import BarList from '../../components/admin/dashboard/BarList';
import DailyUsageChart from '../../components/admin/aiQuality/DailyUsageChart';
import ErrorBoundary from '../../components/admin/ErrorBoundary';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { Select, TextInput } from '../../components/ui/Field';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { Stat, StatStrip } from '../../components/ui/Stats';
import { useAuth } from '../../context/AuthContext';
import { useAIQuality } from '../../hooks/useAIQuality';
import { DEFAULT_DAYS, makeFormatters, shiftDay } from '../../utils/aiQualityHelpers';
import { getTodayInColombia } from '../../utils/orderHelpers';

const SOURCES = ['model', 'cache', 'rules', 'guard'];
const STRATEGIES = ['tfidf', 'hybrid', 'fallback'];
// El backend acepta 366 días como mucho, los dos extremos incluidos
const MAX_SPAN_DAYS = 365;
const ERROR_KEYS = {
  400: 'aiQuality.errors.badRange',
  403: 'adminDashboard.errors.forbidden',
  429: 'adminDashboard.errors.tooManyRequests',
  network_error: 'adminDashboard.errors.networkError',
};

const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / 86400000;

/** Sin uso no hay cifras de producción, pero sí las de los casos de prueba */
const NoUsage = ({ children }) => {
  const { t } = useTranslation();
  return (
    <Card>
      <p className="text-muted">{children}</p>
      <Link to="/admin/ai-evaluations" className="inline-flex items-center min-h-11 font-semibold text-primary hover:underline">
        {t('aiQuality.seeEvaluations')}
      </Link>
    </Card>
  );
};

/** Fechas y versión del prompt. Se aplican al pulsar, no a cada tecla. */
const Filters = ({ applied, versions, currentVersion, loading, onApply }) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(applied);
  const [errors, setErrors] = useState({});
  const today = getTodayInColombia();
  // La versión elegida sigue en la lista aunque no tenga llamadas en las fechas nuevas
  const options = versions.some((item) => item.version === applied.promptVersion) || !applied.promptVersion
    ? versions
    : [...versions, { version: applied.promptVersion, calls: 0 }];

  const set = (field) => (event) => setDraft((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    const found = {};
    if (!draft.dateFrom) found.dateFrom = t('aiQuality.filters.required');
    if (!draft.dateTo) found.dateTo = t('aiQuality.filters.required');
    if (!found.dateFrom && !found.dateTo) {
      if (draft.dateFrom > draft.dateTo) found.dateFrom = t('aiQuality.filters.order');
      else if (daysBetween(draft.dateFrom, draft.dateTo) > MAX_SPAN_DAYS) found.dateFrom = t('aiQuality.filters.tooLong');
    }
    setErrors(found);
    if (Object.keys(found).length === 0) onApply(draft);
  };

  return (
    <Card title={t('aiQuality.filters.title')} description={t('aiQuality.filters.description')}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-start">
        <TextInput type="date" label={t('aiQuality.filters.from')} value={draft.dateFrom} max={today} onChange={set('dateFrom')} error={errors.dateFrom} />
        <TextInput type="date" label={t('aiQuality.filters.to')} value={draft.dateTo} max={today} onChange={set('dateTo')} error={errors.dateTo} />
        <Select label={t('aiQuality.filters.version')} value={draft.promptVersion} onChange={set('promptVersion')}>
          <option value="">{t('aiQuality.filters.allVersions')}</option>
          {options.map(({ version, calls }) => (
            <option key={version} value={version}>
              {t(version === currentVersion ? 'aiQuality.filters.currentOption' : 'aiQuality.filters.option', { version, count: calls })}
            </option>
          ))}
        </Select>
        <Button type="submit" loading={loading} className="sm:col-span-2 lg:col-span-1 lg:mt-7">{t('aiQuality.filters.apply')}</Button>
      </form>
    </Card>
  );
};

/** Una cifra pequeña dentro de una tarjeta */
const Figure = ({ label, value, hint }) => (
  <div>
    <dt className="text-sm text-muted">{label}</dt>
    <dd className="text-lg font-semibold text-neutral-dark tabular-nums">{value}</dd>
    {hint && <dd className="text-sm text-muted">{hint}</dd>}
  </div>
);

/** Título de un bloque del panel, con lo que mide debajo */
const SectionHeading = ({ id, title, description }) => (
  <div>
    <h2 id={id} className="text-xl font-bold text-neutral-dark">{title}</h2>
    <p className="text-muted mt-1 max-w-prose">{description}</p>
  </div>
);

const answeredByModel = (bySource, calls) =>
  calls ? (bySource.model.count + bySource.cache.count) / calls : null;

/** «Cuéntame qué pasa» (IA-02), desde IntakeLog */
const IntakeSection = ({ data, fmt }) => {
  const { t } = useTranslation();
  const { intake, prompt_versions: versions, current_prompt_version: currentVersion } = data;
  const { calls, by_source: bySource, latency_ms: latency, privacy, usage } = intake;
  const sourceLabel = (source) => t(`aiQuality.sources.${source}`, { defaultValue: source });

  return (
    <section aria-labelledby="ai-intake" className="space-y-6">
      <SectionHeading id="ai-intake" title={t('aiQuality.intake.title')} description={t('aiQuality.intake.description')} />

      {calls === 0 ? (
        <NoUsage>{t('aiQuality.intake.empty')}</NoUsage>
      ) : (
        <>
          <StatStrip className="grid-cols-2 lg:grid-cols-4">
            <Stat
              label={t('aiQuality.intake.calls')}
              value={fmt.count(calls)}
              hint={t('aiQuality.intake.modelCalls', { count: usage.model_calls, value: fmt.count(usage.model_calls) })}
            />
            <Stat
              label={t('aiQuality.intake.answeredByModel')}
              value={fmt.percent(answeredByModel(bySource, calls))}
              hint={t('aiQuality.intake.fromCache', { value: fmt.count(bySource.cache.count) })}
            />
            <Stat
              label={t('aiQuality.intake.p95')}
              value={fmt.duration(latency.all?.p95)}
              hint={t('aiQuality.intake.mean', { value: fmt.duration(latency.all?.mean) })}
            />
            <Stat
              label={t('aiQuality.intake.tokensPerAnswer')}
              value={fmt.whole(usage.per_answer?.total)}
              hint={usage.per_answer
                ? t('aiQuality.intake.tokensSplit', { prompt: fmt.whole(usage.per_answer.prompt), completion: fmt.whole(usage.per_answer.completion) })
                : t('aiQuality.intake.noAnswers')}
            />
          </StatStrip>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card titleAs="h3" title={t('aiQuality.sources.title')} description={t('aiQuality.sources.description')}>
              <BarList
                total={calls}
                items={SOURCES.map((source) => ({ key: source, label: sourceLabel(source), value: bySource[source]?.count ?? 0 }))}
              />
            </Card>

            <Card titleAs="h3" title={t('aiQuality.reasons.title')} description={t('aiQuality.reasons.description')}>
              {intake.fallback_reasons.length ? (
                <BarList
                  total={calls}
                  items={intake.fallback_reasons.map(({ reason, count }) => ({
                    key: reason,
                    label: t(`aiQuality.reasons.${reason}`, { defaultValue: reason }),
                    value: count,
                  }))}
                />
              ) : (
                <p className="text-muted">{t('aiQuality.reasons.none')}</p>
              )}
            </Card>

            <Card titleAs="h3" title={t('aiQuality.latency.title')} description={t('aiQuality.latency.description')}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line text-sm text-muted">
                    <th scope="col" className="py-2 text-left font-medium">{t('aiQuality.latency.source')}</th>
                    <th scope="col" className="py-2 pl-3 text-right font-medium">{t('aiQuality.latency.calls')}</th>
                    <th scope="col" className="py-2 pl-3 text-right font-medium">{t('aiQuality.latency.mean')}</th>
                    <th scope="col" className="py-2 pl-3 text-right font-medium">{t('aiQuality.latency.p95')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line tabular-nums text-neutral-dark">
                  {['all', ...SOURCES].filter((source) => latency[source]).map((source) => (
                    <tr key={source} className={source === 'all' ? 'font-semibold' : ''}>
                      <th scope="row" className="py-3 pr-2 text-left font-normal">{sourceLabel(source)}</th>
                      <td className="py-3 pl-3 text-right">{fmt.count(latency[source].calls)}</td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">{fmt.duration(latency[source].mean)}</td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">{fmt.duration(latency[source].p95)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card titleAs="h3" title={t('aiQuality.privacy.title')} description={t('aiQuality.privacy.description')}>
              <dl className="grid gap-4">
                <Figure
                  label={t('aiQuality.privacy.redactions')}
                  value={fmt.count(privacy.redactions)}
                  hint={t('aiQuality.privacy.inCalls', {
                    count: privacy.calls_with_redactions,
                    value: fmt.count(privacy.calls_with_redactions),
                    share: fmt.percent(privacy.calls_with_redactions_share),
                  })}
                />
                <Figure
                  label={t('aiQuality.privacy.blocked')}
                  value={fmt.count(privacy.blocked_sentences)}
                  hint={t('aiQuality.privacy.inCalls', {
                    count: privacy.calls_with_blocked_sentences,
                    value: fmt.count(privacy.calls_with_blocked_sentences),
                    share: fmt.percent(privacy.calls_with_blocked_sentences_share),
                  })}
                />
                <Figure label={t('aiQuality.privacy.guard')} value={fmt.count(bySource.guard?.count)} hint={t('aiQuality.privacy.guardHint')} />
              </dl>
            </Card>
          </div>

          <DailyUsageChart daily={intake.daily} fmt={fmt} />
        </>
      )}

      {versions.length > 0 && (
        <Card titleAs="h3" title={t('aiQuality.versions.title')} description={t('aiQuality.versions.description')}>
          <ul className="divide-y divide-line border-t border-line -mb-4 sm:-mb-6">
            {versions.map((item) => (
              <li key={item.version} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold text-neutral-dark">
                    {item.version}
                    {item.version === currentVersion && (
                      <span className="ml-2 text-sm font-normal text-muted">{t('aiQuality.versions.current')}</span>
                    )}
                  </p>
                  <p className="text-sm text-muted">
                    {t('aiQuality.versions.span', { from: fmt.longDay(item.first_at.slice(0, 10)), to: fmt.longDay(item.last_at.slice(0, 10)) })}
                  </p>
                </div>
                <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3">
                  <Figure label={t('aiQuality.intake.calls')} value={fmt.count(item.calls)} />
                  <Figure label={t('aiQuality.intake.answeredByModel')} value={fmt.percent(answeredByModel(item.by_source, item.calls))} />
                  <Figure label={t('aiQuality.versions.modelP95')} value={fmt.duration(item.model_latency_ms?.p95)} />
                  <Figure label={t('aiQuality.intake.tokensPerAnswer')} value={fmt.whole(item.tokens_per_answer?.total)} />
                </dl>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
};

/** Búsqueda (IA-01), desde RecommendationLog */
const SearchSection = ({ search, fmt }) => {
  const { t } = useTranslation();
  const strategies = STRATEGIES.filter((strategy) => search.by_strategy?.[strategy]);

  return (
    <section aria-labelledby="ai-search" className="space-y-6">
      <SectionHeading id="ai-search" title={t('aiQuality.search.title')} description={t('aiQuality.search.description')} />

      {search.total_queries === 0 ? (
        <NoUsage>{t('aiQuality.search.empty')}</NoUsage>
      ) : (
        <>
          <StatStrip className="grid-cols-2 lg:grid-cols-4">
            <Stat label={t('aiQuality.search.ctr')} value={fmt.percent(search.avg_ctr)} hint={t('aiQuality.search.ctrHint')} />
            <Stat label={t('aiQuality.search.conversion')} value={fmt.percent(search.avg_conversion_rate)} hint={t('aiQuality.search.conversionHint')} />
            <Stat label={t('aiQuality.search.mrr')} value={fmt.decimal(search.avg_mrr)} hint={t('aiQuality.search.mrrHint')} />
            <Stat
              label={t('aiQuality.search.queries')}
              value={fmt.count(search.total_queries)}
              hint={t('aiQuality.search.queriesHint', { value: fmt.duration(search.avg_response_time_ms) })}
            />
          </StatStrip>

          <Card titleAs="h3" title={t('aiQuality.strategies.title')}>
            <ul className="divide-y divide-line border-t border-line -mb-4 sm:-mb-6">
              {strategies.map((strategy) => {
                const row = search.by_strategy[strategy];
                return (
                  <li key={strategy} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="font-semibold text-neutral-dark">{t(`aiQuality.strategies.${strategy}`)}</p>
                      <p className="text-sm text-muted">{t('aiQuality.strategies.queriesCount', { count: row.queries, value: fmt.count(row.queries) })}</p>
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-x-6 gap-y-3">
                      <Figure label={t('aiQuality.strategies.ctr')} value={fmt.percent(row.avg_ctr)} />
                      <Figure label={t('aiQuality.strategies.conversion')} value={fmt.percent(row.avg_conversion_rate)} />
                      <Figure label={t('aiQuality.strategies.time')} value={fmt.duration(row.avg_response_time_ms)} />
                    </dl>
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      )}
    </section>
  );
};

/** Panel de calidad de la IA (IA-11): lo que dicen los registros de producción, sin llamar a ningún modelo */
const AIQualityPage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [filters, setFilters] = useState(() => {
    const today = getTodayInColombia();
    return { dateFrom: shiftDay(today, -(DEFAULT_DAYS - 1)), dateTo: today, promptVersion: '' };
  });
  const { data, loading, error, lastUpdated, refresh } = useAIQuality(filters);
  const fmt = makeFormatters(i18n.language, t('aiQuality.missing'));
  const isSessionOver = error === 401;

  useEffect(() => {
    if (!isSessionOver) return;
    logout();
    navigate('/login', { replace: true });
  }, [isSessionOver, logout, navigate]);

  if (isSessionOver) return null;

  return (
    <Page>
      <PageHeader
        title={t('aiQuality.title')}
        backTo="/admin"
        backLabel={t('adminDashboard.verifications')}
        subtitle={lastUpdated
          ? t('aiQuality.subtitleUpdated', {
            when: formatDistanceToNow(lastUpdated, { addSuffix: true, locale: i18n.language?.startsWith('en') ? enUS : es }),
          })
          : t('aiQuality.subtitle')}
        actions={!error && (
          <Button variant="secondary" icon={RefreshCw} onClick={refresh} loading={loading}>{t('adminDashboard.refresh')}</Button>
        )}
      />

      <div className="space-y-10">
        {error !== 403 && (
          <Filters
            applied={filters}
            versions={data?.prompt_versions ?? []}
            currentVersion={data?.current_prompt_version}
            loading={loading}
            onApply={setFilters}
          />
        )}

        {error ? (
          <Alert
            action={error !== 403 && error !== 400 && (
              <Button variant="secondary" className="px-4" onClick={refresh} loading={loading}>{t('common.retry')}</Button>
            )}
          >
            {t(ERROR_KEYS[error] || 'aiQuality.errors.serverError')}
          </Alert>
        ) : !data ? (
          <Loading className="py-24" />
        ) : (
          <ErrorBoundary>
            <IntakeSection data={data} fmt={fmt} />
            <div className="mt-10">
              <SearchSection search={data.search} fmt={fmt} />
            </div>
          </ErrorBoundary>
        )}
      </div>
    </Page>
  );
};

export default AIQualityPage;
