/**
 * @fileoverview Selección de calificación con estrellas
 */

import { Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

/**
 * StarRatingInput - Calificación de 1 a 5. Son botones de radio de verdad:
 * el teclado los recorre con las flechas sin código propio.
 *
 * @param {Object} props
 * @param {number} props.value - Valor actual de calificación (1-5)
 * @param {Function} props.onChange - Callback cuando cambia la calificación
 * @param {boolean} [props.disabled=false] - Deshabilitar interacción
 * @param {string} [props.error] - Mensaje de error a mostrar
 */
const StarRatingInput = ({ value, onChange, disabled = false, error }) => {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState(0);
  const filledUpTo = hovered || value;

  return (
    <fieldset disabled={disabled} aria-describedby={error ? 'rating-error' : undefined}>
      <legend className="text-sm font-semibold text-neutral-dark">{t('reviews.selectRating')}</legend>
      <div className="flex items-center -ml-1.5 mt-0.5" onMouseLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((rating) => (
          <label
            key={rating}
            onMouseEnter={() => !disabled && setHovered(rating)}
            className="w-11 h-11 flex items-center justify-center rounded-lg cursor-pointer has-disabled:cursor-not-allowed has-focus-visible:outline-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name="rating"
              value={rating}
              checked={value === rating}
              onChange={() => onChange(rating)}
              aria-label={t('reviews.starAria', { count: rating })}
              className="sr-only"
            />
            <Star
              size={30}
              strokeWidth={1.75}
              fill={rating <= filledUpTo ? 'currentColor' : 'none'}
              className={rating <= filledUpTo ? 'text-primary' : 'text-line-strong'}
              aria-hidden="true"
            />
          </label>
        ))}
        {value > 0 && (
          <span className="ml-2 text-sm text-muted" aria-hidden="true">{t('reviews.starAria', { count: value })}</span>
        )}
      </div>
      {error && <p id="rating-error" className="text-sm font-medium text-red-700 mt-1">{error}</p>}
    </fieldset>
  );
};

StarRatingInput.propTypes = {
  value: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  error: PropTypes.string
};

export default StarRatingInput;
