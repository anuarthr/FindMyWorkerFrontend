import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';
import StarRating from './StarRating';
import Photo from '../ui/Photo';
import { formatRelativeDate } from '../../utils/dateFormatters';
import { getAvatarUrl, getFullName } from '../../utils/profileHelpers';

/**
 * Una reseña. Va dentro de una tarjeta o de una lista, así que no trae borde propio.
 * @param {Object} review - Datos de la reseña
 */
const ReviewCard = ({ review }) => {
  const { t, i18n } = useTranslation();

  return (
    <article>
      <div className="flex items-center gap-3">
        <img src={getAvatarUrl(review.reviewer)} alt="" className="w-10 h-10 rounded-full object-cover bg-neutral-light shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold text-neutral-dark break-words">{getFullName(review.reviewer, t('workerCard.defaultName'))}</p>
          <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <StarRating rating={review.rating} size="sm" />
            <time dateTime={review.created_at}>{formatRelativeDate(review.created_at, i18n.language)}</time>
          </div>
        </div>
      </div>

      <p className="mt-3 text-neutral-dark leading-relaxed break-words max-w-prose">{review.comment}</p>

      {review.image_url && (
        <a
          href={review.image_url}
          target="_blank"
          rel="noopener noreferrer"
          title={t('reviews.openImage')}
          className="inline-block mt-3 rounded-lg hover:opacity-90 transition-opacity"
        >
          <Photo src={review.image_url} alt={t('reviews.imageAlt')} className="w-48 h-36 object-cover rounded-lg" />
        </a>
      )}
    </article>
  );
};

ReviewCard.propTypes = {
  review: PropTypes.shape({
    id: PropTypes.number.isRequired,
    reviewer: PropTypes.shape({
      first_name: PropTypes.string.isRequired,
      last_name: PropTypes.string.isRequired
    }).isRequired,
    rating: PropTypes.number.isRequired,
    comment: PropTypes.string.isRequired,
    created_at: PropTypes.string.isRequired,
    service_order_id: PropTypes.number
  }).isRequired
};

export default ReviewCard;
