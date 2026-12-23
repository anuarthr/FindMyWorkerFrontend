import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import CallsChart from '../../components/admin/aiGateway/CallsChart';
import DeploymentCard from '../../components/admin/aiGateway/DeploymentCard';
import ErrorBoundary from '../../components/admin/ErrorBoundary';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { Stat, StatStrip } from '../../components/ui/Stats';
import { useAuth } from '../../context/AuthContext';
import { useAIGateway } from '../../hooks/useAIGateway';
import { RANGES, STRATEGIES, formatMoment, modelName, orderDeployments, share } from '../../utils/aiGatewayHelpers';
import { makeFormatters } from '../../utils/aiQualityHelpers';
import { getDateLocale } from '../../utils/orderHelpers';

const ERROR_KEYS = {
  400: 'aiGateway.errors.badRange',
  403: 'adminDashboard.errors.forbidden',
  404: 'aiGateway.errors.notAvailable',
  429: 'adminDashboard.errors.tooManyRequests',
  network_error: 'adminDashboard.errors.networkError',
};
const TIMES = ['patience_seconds', 'attempt_timeout_seconds', 'deadline_seconds'];

/** Cuántos días se miran, como mitades de un mismo control */
const RangeToggle = ({ days, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="inline-flex rounded-lg border border-line-strong bg-surface p-0.5" role="group" aria-label={t('aiGateway.range.label')}>
      {RANGES.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          aria-pressed={days === value}
          className={`min-h-11 px-4 rounded-md text-sm font-semibold transition-colors ${
            days === value ? 'bg-neutral-dark text-white' : 'text-neutral-dark hover:bg-neutral-light/50'
          }`}
        >
          {t('aiGateway.range.days', { count: value })}
        </button>
      ))}
    </div>
  );
};

/** Cada ruta con los textos de su función. Una que esta versión de la web no conoce sale con su nombre técnico. */
const withTexts = (routes, t) => routes.map((route) => {
  const text = (key, defaultValue = '') => t(`aiGateway.routes.${route.name}.${key}`, { defaultValue });
  return { ...route, title: text('title', route.name), unit: text('unit'), otherwise: text('otherwise') };
});

/** Qué pasó con las peticiones de una función */
const RouteRequests = ({ route: { title, unit, otherwise, requests }, fmt }) => {
  const { t } = useTranslation();
  const percentOfTotal = (value) => fmt.percent(share(value, requests.total));
  // Sin un modelo que conteste, qué recibe la persona
  const unanswered = (value) => [percentOfTotal(value), otherwise].filter(Boolean).join('. ');

  if (requests.total === 0) {
    return <Card titleAs="h3" title={title}><p className="text-muted">{t('aiGateway.requests.empty')}</p></Card>;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-lg font-bold text-neutral-dark">{title}</h3>
      <StatStrip className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label={t('aiGateway.requests.total')} value={fmt.count(requests.total)} hint={unit} />
        <Stat
          label={t('aiGateway.requests.answered')}
          value={fmt.count(requests.answered)}
          hint={t('aiGateway.requests.answeredHint', { share: fmt.percent(requests.answered_share) })}
        />
        <Stat
          label={t('aiGateway.requests.byFallback')}
          value={fmt.count(requests.by_fallback)}
          hint={t('aiGateway.requests.byFallbackHint', { share: percentOfTotal(requests.by_fallback) })}
        />
        <Stat
          label={t('aiGateway.requests.failed')}
          value={fmt.count(requests.failed)}
          hint={unanswered(requests.failed)}
        />
        <Stat
          label={t('aiGateway.requests.turnedAway')}
          value={fmt.count(requests.turned_away)}
          hint={unanswered(requests.turned_away)}
        />
      </StatStrip>
    </div>
  );
};

/** Estrategia, modelos y tiempos de una ruta */
const RouteRules = ({ route, deployments, fmt }) => {
  const { t } = useTranslation();
  const known = STRATEGIES.includes(route.strategy);
  const names = route.deployments.map((id) => {
    const found = deployments.find((deployment) => deployment.id === id);
    return found ? modelName(found.model) : id;
  });

  return (
    <Card titleAs="h3" title={route.title}>
      <dl className="grid gap-x-6 gap-y-4 grid-cols-2">
        <div className="col-span-2">
          <dt className="text-sm text-muted">{t('aiGateway.rules.strategy')}</dt>
          <dd className="text-lg font-semibold text-neutral-dark">
            {known ? t(`aiGateway.strategies.${route.strategy}.name`) : route.strategy}
          </dd>
          {known && <dd className="text-sm text-muted">{t(`aiGateway.strategies.${route.strategy}.description`)}</dd>}
        </div>
        <div className="col-span-2">
          <dt className="text-sm text-muted">{t('aiGateway.rules.order')}</dt>
          <dd className="text-lg font-semibold text-neutral-dark break-words">
            {names.length ? names.join(', ') : t('aiGateway.rules.noModels')}
          </dd>
        </div>
        {TIMES.map((key) => (
          <div key={key}>
            <dt className="text-sm text-muted">{t(`aiGateway.rules.${key}`)}</dt>
            <dd className="text-lg font-semibold text-neutral-dark tabular-nums">
              {t('aiGateway.rules.seconds', { value: fmt.decimal(route[key]) })}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};

const Panel = ({ data, fmt }) => {
  const { t } = useTranslation();
  const routes = withTexts(data.routes, t);
  const deployments = orderDeployments(data.deployments, routes);

  return (
    <div className="space-y-8">
      <section aria-labelledby="gateway-requests" className="space-y-4">
        <h2 id="gateway-requests" className="text-xl font-bold text-neutral-dark">{t('aiGateway.requests.title')}</h2>
        {routes.map((route) => <RouteRequests key={route.name} route={route} fmt={fmt} />)}
      </section>

      <section aria-labelledby="gateway-models" className="space-y-3">
        <h2 id="gateway-models" className="text-xl font-bold text-neutral-dark">{t('aiGateway.models.title')}</h2>
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {deployments.map((deployment) => (
            <DeploymentCard key={deployment.id} deployment={deployment} timeZone={data.range.timezone} fmt={fmt} />
          ))}
        </div>
      </section>

      <CallsChart days={data.days} deployments={deployments} fmt={fmt} />

      <section aria-labelledby="gateway-rules" className="space-y-3">
        <h2 id="gateway-rules" className="text-xl font-bold text-neutral-dark">{t('aiGateway.rules.title')}</h2>
        <p className="text-sm text-muted max-w-prose">{t('aiGateway.rules.description')}</p>
        <div className="grid lg:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] gap-6 items-start">
          {routes.map((route) => <RouteRules key={route.name} route={route} deployments={deployments} fmt={fmt} />)}
        </div>
      </section>
    </div>
  );
};

/** Panel de la pasarela de modelos (IA-12): cómo está cada modelo y quién contestó */
const AIGatewayPage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [days, setDays] = useState(RANGES[0]);
  const { data, loading, error, refresh } = useAIGateway(days);
  const fmt = makeFormatters(i18n.language, t('aiGateway.missing'));
  const isSessionOver = error === 401;
  // Sin permiso o sin endpoint no hay nada que elegir
  const isClosed = error === 403 || error === 404;

  useEffect(() => {
    if (!isSessionOver) return;
    logout();
    navigate('/login', { replace: true });
  }, [isSessionOver, logout, navigate]);

  if (isSessionOver) return null;

  return (
    <Page>
      <PageHeader
        title={t('aiGateway.title')}
        backTo="/admin"
        backLabel={t('adminDashboard.verifications')}
        subtitle={t('aiGateway.subtitle')}
        actions={!error && (
          <Button variant="secondary" icon={RefreshCw} onClick={refresh} loading={loading}>{t('adminDashboard.refresh')}</Button>
        )}
      />

      <div className="space-y-6">
        {!isClosed && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <RangeToggle days={days} onChange={setDays} />
            {data && (
              <p className="text-sm text-muted" role="status">
                {t('aiGateway.generated', {
                  when: formatMoment(data.generated_at, getDateLocale(i18n.language), data.range.timezone),
                })}
              </p>
            )}
          </div>
        )}

        {error ? (
          <Alert
            tone={error === 404 ? 'info' : 'error'}
            action={error !== 403 && error !== 400 && (
              <Button variant="secondary" className="px-4" onClick={refresh} loading={loading}>{t('common.retry')}</Button>
            )}
          >
            {t(ERROR_KEYS[error] || 'aiGateway.errors.serverError')}
          </Alert>
        ) : !data ? (
          <Loading className="py-24" />
        ) : (
          <ErrorBoundary>
            <Panel data={data} fmt={fmt} />
          </ErrorBoundary>
        )}
      </div>
    </Page>
  );
};

export default AIGatewayPage;
