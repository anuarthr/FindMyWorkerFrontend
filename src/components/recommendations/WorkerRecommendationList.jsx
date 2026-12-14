/**
 * Resultados de una búsqueda de trabajadores, con sus páginas
 *
 * @param {Array} results - Trabajadores encontrados
 * @param {string|null} logId - log_id de la búsqueda (para registrar clics y contrataciones)
 * @param {boolean} loading - Hay una búsqueda en curso
 * @param {string} query - Texto buscado
 * @param {Object} pagination - {count, next, previous, currentPage}
 * @param {Function} onPageChange - onPageChange(page)
 */

import { useTranslation } from 'react-i18next';
import WorkerCard from '../dashboard/WorkerCard';
import { WorkerGridSkeleton } from '../common/Skeletons';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';

const PAGE_SIZE = 10;
const GRID = 'md:grid-cols-2 lg:grid-cols-3';

const WorkerRecommendationList = ({ results, logId, loading, query, pagination, onPageChange }) => {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div role="status">
        <p className="text-xl font-bold text-neutral-dark mb-4">{t('search.searching')}</p>
        <WorkerGridSkeleton count={3} className={GRID} />
      </div>
    );
  }

  if (!results?.length) {
    return <EmptyState title={t('recommendations.noResultsFor', { query })}>{t('recommendations.noResultsGeneric')}</EmptyState>;
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-neutral-dark mb-4 break-words">
        {t('recommendations.foundResults', { count: pagination.count, query })}
      </h2>

      <ul className={`grid gap-4 ${GRID}`}>
        {results.map((worker) => (
          <WorkerCard key={worker.id} worker={worker} logId={logId} />
        ))}
      </ul>

      {(pagination.next || pagination.previous) && (
        <nav className="flex items-center justify-center gap-4 pt-6" aria-label={t('recommendations.pages')}>
          <Button variant="secondary" className="px-4" disabled={!pagination.previous} onClick={() => onPageChange(pagination.currentPage - 1)}>
            {t('recommendations.previous')}
          </Button>
          <span className="text-sm text-muted">
            {t('recommendations.pageOf', {
              current: pagination.currentPage,
              total: Math.ceil(pagination.count / PAGE_SIZE),
            })}
          </span>
          <Button variant="secondary" className="px-4" disabled={!pagination.next} onClick={() => onPageChange(pagination.currentPage + 1)}>
            {t('recommendations.next')}
          </Button>
        </nav>
      )}
    </div>
  );
};

export default WorkerRecommendationList;
