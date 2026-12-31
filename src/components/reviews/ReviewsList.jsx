import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';
import ReviewCard from './ReviewCard';
import StarRating from './StarRating';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import useWorkerReviews from '../../hooks/useWorkerReviews';
import { formatDecimal } from '../../utils/numberFormatters';

/**
 * Reseñas de un trabajador, con su promedio arriba.
 * @param {string|number} workerId
 * @param {number} [pageSize=10] - Reseñas por página
 */
const ReviewsList = ({ workerId, pageSize = 10 }) => {
  const { t, i18n } = useTranslation();
  const { reviews, worker, loading, loadingMore, error, hasMore, loadMore } = useWorkerReviews(workerId, pageSize);

  if (loading) return <Loading />;
  if (error) return <Alert title={t('reviews.errors.loadFailed')}>{error}</Alert>;
  if (reviews.length === 0) return <p className="text-muted">{t('reviews.noReviews')}</p>;

  const average = parseFloat(worker?.average_rating) || 0;

  return (
    <>
      {average > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-5">
          <span className="text-3xl font-bold text-neutral-dark tabular-nums">{formatDecimal(average, i18n.language)}</span>
          <StarRating rating={average} />
          <span className="text-muted">{t('reviews.reviewsCount', { count: worker.total_reviews || reviews.length })}</span>
        </div>
      )}
      <ul className="divide-y divide-line border-t border-line">
        {reviews.map((review) => (
          <li key={review.id} className="py-5 last:pb-0"><ReviewCard review={review} /></li>
        ))}
      </ul>
      {hasMore && (
        <div className="pt-5">
          <Button variant="secondary" onClick={loadMore} loading={loadingMore}>{t('reviews.loadMore')}</Button>
        </div>
      )}
    </>
  );
};

ReviewsList.propTypes = {
  workerId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  pageSize: PropTypes.number,
};

export default ReviewsList;
