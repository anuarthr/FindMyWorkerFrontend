import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import Card from '../../ui/Card';
import BarList from '../dashboard/BarList';
import { formatMoment, modelName, quotaShare, sortedOutcomes, stateInfo } from '../../../utils/aiGatewayHelpers';
import { getDateLocale } from '../../../utils/orderHelpers';

const QUOTAS = ['requests_per_day', 'tokens_per_day', 'requests_per_minute', 'tokens_per_minute'];
const PROVIDERS = { groq: 'Groq' };
const TONES = {
  good: { icon: CheckCircle, box: 'bg-green-50 border-green-200 text-green-900', mark: 'text-green-700' },
  warning: { icon: AlertTriangle, box: 'bg-amber-50 border-amber-200 text-amber-900', mark: 'text-amber-700' },
  bad: { icon: XCircle, box: 'bg-red-50 border-red-200 text-red-900', mark: 'text-red-700' },
};

/** Lo gastado de una cuota: la cifra siempre, la barra solo si hay límite */
const Quota = ({ label, quota, fmt }) => {
  const { t } = useTranslation();
  const filled = quotaShare(quota);

  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-sm text-muted">{label}</span>
        <span className="text-sm font-semibold text-neutral-dark tabular-nums">
          {filled === null
            ? t('aiGateway.quota.noLimit', { used: fmt.count(quota.used) })
            : t('aiGateway.quota.used', { used: fmt.count(quota.used), limit: fmt.count(quota.limit) })}
          {filled === 1 && ` (${t('aiGateway.quota.full')})`}
        </span>
      </div>
      {filled !== null && (
        <div className="mt-1 h-2 rounded-r bg-neutral-light" aria-hidden="true">
          <div className={`h-full rounded-r ${filled === 1 ? 'bg-amber-600' : 'bg-primary'}`} style={{ width: `${filled * 100}%` }} />
        </div>
      )}
    </li>
  );
};

const Figure = ({ label, value, hint }) => (
  <div>
    <dt className="text-sm text-muted">{label}</dt>
    <dd className="text-lg font-semibold text-neutral-dark tabular-nums">{value}</dd>
    {hint && <dd className="text-sm text-muted">{hint}</dd>}
  </div>
);

/** Un modelo: cómo está ahora, cuánta cuota le queda y cómo le fue en el rango */
const DeploymentCard = ({ deployment, timeZone, fmt }) => {
  const { t, i18n } = useTranslation();
  const locale = getDateLocale(i18n.language);
  const { state, quota, provider_count: providerCount, latency_ms: latency, list_price_usd: price } = deployment;
  const info = stateInfo(state);
  const { icon: Icon, box, mark } = TONES[info.tone];
  const moment = (iso) => formatMoment(iso, locale, timeZone);
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 4 });
  const inRoutes = (role, titles) => titles.length > 0 && t(`aiGateway.roles.${role}`, {
    routes: new Intl.ListFormat(locale).format(titles.map((title) => t('aiGateway.roles.quoted', { title }))),
  });
  const roles = [inRoutes('primary', deployment.primaryIn), inRoutes('backup', deployment.backupIn)].filter(Boolean);

  return (
    <Card
      titleAs="h3"
      title={modelName(deployment.model)}
      description={t('aiGateway.roles.from', {
        provider: PROVIDERS[deployment.provider] ?? deployment.provider,
        roles: roles.join('; ') || t('aiGateway.roles.outside'),
      })}
      className="min-w-0"
    >
      <div className="space-y-5">
        <div className={`rounded-lg border px-4 py-3 text-sm flex items-start gap-3 ${box}`}>
          <Icon size={18} className={`shrink-0 mt-0.5 ${mark}`} aria-hidden="true" />
          <div className="min-w-0 break-words">
            <p className="font-semibold">{info.known ? t(`aiGateway.states.${state}.title`) : state}</p>
            {info.known && <p>{t(`aiGateway.states.${state}.description`)}</p>}
            {info.stopped && deployment.available_at && (
              <p className="font-semibold">{t('aiGateway.states.backAt', { when: moment(deployment.available_at) })}</p>
            )}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-neutral-dark mb-2">{t('aiGateway.quota.title')}</h4>
          <ul className="space-y-3">
            {QUOTAS.map((key) => <Quota key={key} label={t(`aiGateway.quota.${key}`)} quota={quota[key]} fmt={fmt} />)}
          </ul>
          {providerCount && (
            <p className="text-sm text-muted mt-3">
              {t('aiGateway.quota.provider', {
                count: providerCount.remaining_requests,
                value: fmt.count(providerCount.remaining_requests),
                when: moment(providerCount.at),
              })}
            </p>
          )}
        </div>

        <div className="border-t border-line pt-4">
          <h4 className="text-sm font-semibold text-neutral-dark mb-2">{t('aiGateway.period.title')}</h4>
          {deployment.calls === 0 ? (
            <p className="text-sm text-muted">{t('aiGateway.period.empty')}</p>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 mb-5">
                <Figure label={t('aiGateway.period.calls')} value={fmt.count(deployment.calls)} />
                <Figure label={t('aiGateway.period.success')} value={fmt.percent(deployment.success_rate)} />
                <Figure label={t('aiGateway.period.p50')} value={fmt.duration(latency?.p50)} hint={t('aiGateway.period.p50Hint')} />
                <Figure label={t('aiGateway.period.p95')} value={fmt.duration(latency?.p95)} hint={t('aiGateway.period.p95Hint')} />
                <Figure
                  label={t('aiGateway.period.tokens')}
                  value={fmt.count(deployment.input_tokens + deployment.output_tokens)}
                  hint={t('aiGateway.period.tokensSplit', {
                    input: fmt.count(deployment.input_tokens),
                    output: fmt.count(deployment.output_tokens),
                  })}
                />
                <Figure
                  label={t('aiGateway.period.price')}
                  value={price === null || price === undefined ? fmt.count(null) : money.format(price)}
                  hint={t('aiGateway.period.priceHint')}
                />
              </dl>
              <h5 className="text-sm text-muted mb-2">{t('aiGateway.period.outcomes')}</h5>
              <BarList
                total={deployment.calls}
                items={sortedOutcomes(deployment.outcomes).map(({ key, count, known }) => ({
                  key,
                  label: known ? t(`aiGateway.outcomes.${key}`) : key,
                  value: count,
                }))}
              />
            </>
          )}
        </div>
      </div>
    </Card>
  );
};

export default DeploymentCard;
