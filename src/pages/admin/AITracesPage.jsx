import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import KeptNote from '../../components/admin/aiTraces/KeptNote';
import LoadError from '../../components/admin/aiTraces/LoadError';
import TraceList from '../../components/admin/aiTraces/TraceList';
import ErrorBoundary from '../../components/admin/ErrorBoundary';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Select } from '../../components/ui/Field';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { useAITraces } from '../../hooks/useAITraces';
import { makeFormatters } from '../../utils/aiQualityHelpers';
import { FEATURES, PAGE_SIZE, SOURCES, codeText, readFilters, writeFilters } from '../../utils/aiTracesHelpers';
import { getDateLocale } from '../../utils/orderHelpers';

const listUrl = (filters) => `/admin/ai-traces${writeFilters(filters)}`;

/** Un valor de la dirección que esta versión de la web no conoce sale también como opción */
const Filter = ({ label, all, kind, codes, value, onChange }) => {
  const { t } = useTranslation();
  const options = value && !codes.includes(value) ? [...codes, value] : codes;

  return (
    <Select label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{all}</option>
      {options.map((code) => <option key={code} value={code}>{codeText(kind, code, t)}</option>)}
    </Select>
  );
};

/** Un enlace, para que el botón de atrás vuelva a la página anterior. Sin `to` no hay más páginas a ese lado. */
const PageLink = ({ to, children }) => (
  <Button variant="secondary" className="px-3 sm:px-4" to={to} disabled={!to} onClick={() => window.scrollTo(0, 0)}>{children}</Button>
);

const Pages = ({ filters, count }) => {
  const { t } = useTranslation();
  const { page } = filters;
  const total = Math.ceil(count / PAGE_SIZE);
  if (total < 2) return null;

  return (
    <nav className="flex items-center justify-center gap-2 sm:gap-4" aria-label={t('recommendations.pages')}>
      <PageLink to={page > 1 && listUrl({ ...filters, page: page - 1 })}>{t('recommendations.previous')}</PageLink>
      <span className="text-sm text-muted text-center">{t('recommendations.pageOf', { current: page, total })}</span>
      <PageLink to={page < total && listUrl({ ...filters, page: page + 1 })}>{t('recommendations.next')}</PageLink>
    </nav>
  );
};

/** Trazas de la IA (IA-15): las últimas respuestas, con quién contestó cada una y cómo salió */
const AITracesPage = () => {
  const { t, i18n } = useTranslation();
  const { search } = useLocation();
  const navigate = useNavigate();
  const filters = readFilters(search);
  const { data, loading, error, refresh } = useAITraces(writeFilters(filters));
  const fmt = makeFormatters(i18n.language, t('aiGateway.missing'));
  const isFiltered = Boolean(filters.feature || filters.source);
  // El servidor contesta 404 si no tiene esta parte todavía, y también si no hay tantas páginas
  const isPageGone = error === 404 && filters.page > 1;
  const isClosed = error === 403 || (error === 404 && !isPageGone);
  const filterBy = (change) => navigate(listUrl({ ...filters, ...change, page: 1 }));

  return (
    <Page>
      <PageHeader
        title={t('aiTraces.title')}
        backTo="/admin"
        backLabel={t('adminDashboard.verifications')}
        subtitle={t('aiTraces.subtitle')}
        actions={!error && (
          <Button variant="secondary" icon={RefreshCw} onClick={refresh} loading={loading}>{t('adminDashboard.refresh')}</Button>
        )}
      />

      <div className="space-y-6">
        {!isClosed && (
          <div className="grid sm:grid-cols-2 gap-4 max-w-2xl">
            <Filter
              label={t('aiTraces.filters.feature')}
              all={t('aiTraces.filters.allFeatures')}
              kind="feature"
              codes={FEATURES}
              value={filters.feature}
              onChange={(feature) => filterBy({ feature })}
            />
            <Filter
              label={t('aiQuality.sources.title')}
              all={t('aiTraces.filters.anySource')}
              kind="source"
              codes={SOURCES}
              value={filters.source}
              onChange={(source) => filterBy({ source })}
            />
          </div>
        )}

        {isPageGone ? (
          <EmptyState
            title={t('aiTraces.pageGone.title')}
            action={<Button variant="secondary" to={listUrl({ ...filters, page: 1 })}>{t('aiTraces.pageGone.action')}</Button>}
          >
            {t('aiTraces.pageGone.text')}
          </EmptyState>
        ) : error ? (
          <LoadError error={error} loading={loading} onRetry={refresh} />
        ) : !data || (loading && data.count === 0) ? (
          <Loading className="py-24" />
        ) : data.results.length === 0 ? (
          <EmptyState
            title={t(isFiltered ? 'aiTraces.noMatches.title' : 'aiTraces.empty.title')}
            action={isFiltered
              ? <Button variant="secondary" to="/admin/ai-traces">{t('aiTraces.filters.clear')}</Button>
              : <Button variant="secondary" to="/admin/ai-evaluations">{t('aiTraces.empty.action')}</Button>}
          >
            {t(isFiltered ? 'aiTraces.noMatches.text' : 'aiTraces.empty.text')}
          </EmptyState>
        ) : (
          <ErrorBoundary>
            <div className={`space-y-3 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
              <p className="text-sm text-muted" role="status">
                {t('aiTraces.found', { count: data.count, value: fmt.count(data.count) })}
              </p>
              <TraceList traces={data.results} query={writeFilters(filters)} fmt={fmt} locale={getDateLocale(i18n.language)} />
            </div>
            <Pages filters={filters} count={data.count} />
          </ErrorBoundary>
        )}

        <KeptNote />
      </div>
    </Page>
  );
};

export default AITracesPage;
