import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, Info, XCircle } from 'lucide-react';
import KeptNote from '../../components/admin/aiTraces/KeptNote';
import LoadError from '../../components/admin/aiTraces/LoadError';
import Waterfall from '../../components/admin/aiTraces/Waterfall';
import ErrorBoundary from '../../components/admin/ErrorBoundary';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { Stat, StatStrip } from '../../components/ui/Stats';
import { useAITrace } from '../../hooks/useAITraces';
import { formatMoment } from '../../utils/aiGatewayHelpers';
import { makeFormatters } from '../../utils/aiQualityHelpers';
import { codeText, findingText, formatDuration, summaryText } from '../../utils/aiTracesHelpers';
import { getDateLocale } from '../../utils/orderHelpers';

const TONES = {
  good: { icon: CheckCircle, mark: 'text-green-700' },
  note: { icon: Info, mark: 'text-muted' },
  warning: { icon: AlertTriangle, mark: 'text-amber-700' },
  bad: { icon: XCircle, mark: 'text-red-700' },
};
// Lo demás que destaca es un aviso: algo no salió a la primera, pero la persona tuvo su respuesta
const FINDING_TONES = { waited: 'note', nothing_found: 'note', stopped: 'bad', broke: 'bad' };

const Highlight = ({ tone, children }) => {
  const { icon: Icon, mark } = TONES[tone];

  return (
    <li className="flex items-start gap-3">
      <Icon size={18} className={`shrink-0 mt-0.75 ${mark}`} aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
};

const Trace = ({ trace, fmt, locale }) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <StatStrip className="grid-cols-2 lg:grid-cols-4">
        <Stat label={t('aiTraces.figures.duration')} value={formatDuration(trace.duration_ms, locale)} />
        <Stat label={t('aiTraces.figures.calls')} value={fmt.count(trace.model_calls)} />
        <Stat label={t('aiTraces.figures.read')} value={fmt.count(trace.input_tokens)} hint={t('aiTraces.figures.readHint')} />
        <Stat label={t('aiTraces.figures.written')} value={fmt.count(trace.output_tokens)} hint={t('aiTraces.figures.writtenHint')} />
      </StatStrip>

      <Card title={t('aiTraces.highlights.title')}>
        <ul className="space-y-2">
          {trace.findings.length === 0 && <Highlight tone="good">{t('aiTraces.highlights.none')}</Highlight>}
          {trace.findings.map((finding, index) => (
            // El mismo aviso puede salir dos veces: solo su sitio en la lista lo distingue
            <Highlight key={index} tone={FINDING_TONES[finding.code] ?? 'warning'}>{findingText(finding, t, locale)}</Highlight>
          ))}
        </ul>
      </Card>

      <Waterfall trace={trace} locale={locale} />
      <KeptNote />
    </div>
  );
};

/** Una respuesta de la IA paso a paso (IA-15): qué salió, qué destaca y en qué se fue el tiempo */
const AITracePage = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  // Los filtros de la lista de la que se viene
  const { search } = useLocation();
  const { data: trace, error, loading, refresh } = useAITrace(id);
  const locale = getDateLocale(i18n.language);
  const fmt = makeFormatters(i18n.language, t('aiGateway.missing'));

  return (
    <Page>
      <PageHeader
        title={trace ? summaryText(trace, t, locale) : t('aiTraces.detail.title')}
        backTo={`/admin/ai-traces${search}`}
        backLabel={t('aiTraces.title')}
        subtitle={trace && t('aiTraces.detail.when', {
          feature: codeText('feature', trace.feature, t),
          when: formatMoment(trace.started_at, locale, 'America/Bogota'),
        })}
      />

      {error === 404 ? (
        <EmptyState
          title={t('aiTraces.detail.goneTitle')}
          action={<Button variant="secondary" to={`/admin/ai-traces${search}`}>{t('aiTraces.detail.backToList')}</Button>}
        >
          {t('aiTraces.detail.goneText')}
        </EmptyState>
      ) : error ? (
        <LoadError error={error} loading={loading} onRetry={refresh} />
      ) : !trace ? (
        <Loading className="py-24" />
      ) : (
        <ErrorBoundary>
          <Trace trace={trace} fmt={fmt} locale={locale} />
        </ErrorBoundary>
      )}
    </Page>
  );
};

export default AITracePage;
