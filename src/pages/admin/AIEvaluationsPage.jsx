import { useTranslation } from 'react-i18next';
import EvaluationCard from '../../components/admin/aiEvaluations/EvaluationCard';
import LoadError from '../../components/admin/aiTraces/LoadError';
import ErrorBoundary from '../../components/admin/ErrorBoundary';
import EmptyState from '../../components/ui/EmptyState';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { useAIEvaluations } from '../../hooks/useAIEvaluations';
import { makeFormatters } from '../../utils/aiQualityHelpers';

/** Mediciones de la IA: lo que acertó cada función con casos guardados. No depende de que haya uso. */
const AIEvaluationsPage = () => {
  const { t, i18n } = useTranslation();
  const { evaluations, error, loading, refresh } = useAIEvaluations();
  const fmt = makeFormatters(i18n.language, t('aiQuality.missing'));

  return (
    <Page>
      <PageHeader
        title={t('aiEvaluations.title')}
        backTo="/admin"
        backLabel={t('adminDashboard.verifications')}
        subtitle={t('aiEvaluations.subtitle')}
      />

      {error ? (
        <LoadError error={error} loading={loading} onRetry={refresh} fallback={t('aiEvaluations.loadError')} />
      ) : loading ? (
        <Loading className="py-24" />
      ) : !evaluations?.length ? (
        <EmptyState title={t('aiEvaluations.empty')} />
      ) : (
        <ErrorBoundary>
          <div className="space-y-6">
            {evaluations.map((evaluation) => <EvaluationCard key={evaluation.key} evaluation={evaluation} fmt={fmt} />)}
          </div>
        </ErrorBoundary>
      )}
    </Page>
  );
};

export default AIEvaluationsPage;
