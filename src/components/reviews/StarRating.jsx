import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';
import { formatDecimal } from '../../utils/numberFormatters';

const SIZES = { sm: 'w-4 h-4', md: 'w-5 h-5' };

/**
 * Calificación en estrellas, solo para leer. Admite decimales.
 * @param {number|string} rating - De 0 a 5
 * @param {'sm'|'md'} [size='md']
 */
const StarRating = ({ rating = 0, size = 'md' }) => {
  const { t, i18n } = useTranslation();
  const value = Math.max(0, Math.min(5, parseFloat(rating) || 0));

  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={t('reviews.ratingAria', { rating: formatDecimal(value, i18n.language) })}>
      {[0, 1, 2, 3, 4].map((index) => {
        const filled = Math.max(0, Math.min(1, value - index));
        return (
          <span key={index} className="relative inline-block" aria-hidden="true">
            <Star className={`${SIZES[size]} text-line`} fill="currentColor" />
            {filled > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${filled * 100}%` }}>
                <Star className={`${SIZES[size]} text-primary`} fill="currentColor" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
};

StarRating.propTypes = {
  rating: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  size: PropTypes.oneOf(['sm', 'md']),
};

export default StarRating;
