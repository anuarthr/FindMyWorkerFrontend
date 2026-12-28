/**
 * @fileoverview Hook personalizado para crear evaluaciones
 * Maneja envío, validación y estados de error
 */

import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { createReview } from '../api/reviews';
import { readApiErrors } from '../utils/formErrors';
import { validateReviewData } from '../utils/reviewHelpers';

/**
 * useCreateReview - Hook para crear evaluaciones de trabajadores
 * 
 * @param {number} orderId - ID de la orden a evaluar
 * @returns {Object} Estado de envío y métodos
 * 
 * @example
 * const { submitReview, submitting, error, success } = useCreateReview(38);
 * const { review, fields } = await submitReview({ rating: 5, comment: "Excelente trabajo!" });
 */
export const useCreateReview = (orderId) => {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [createdReview, setCreatedReview] = useState(null);

  /**
   * Enviar evaluación a la API
   * 
   * @param {Object} reviewData
   * @param {number} reviewData.rating - Calificación (1-5)
   * @param {string} reviewData.comment - Comentario de la evaluación
   * @param {File} [reviewData.image] - Foto del trabajo
   * @returns {Promise<{review: (Object|null), fields: Object}>} Evaluación creada o, si no se
   *   pudo, null y los avisos de cada campo
   */
  const submitReview = useCallback(async (reviewData) => {
    setError(null);
    setSuccess(false);
    setCreatedReview(null);

    // Validación del lado del cliente
    const validationErrors = validateReviewData(
      reviewData.rating,
      reviewData.comment
    );

    if (Object.keys(validationErrors).length > 0) {
      return { review: null, fields: validationErrors };
    }

    try {
      setSubmitting(true);

      const review = await createReview(orderId, {
        rating: reviewData.rating,
        comment: reviewData.comment.trim(),
        image: reviewData.image,
      });

      setSuccess(true);
      setCreatedReview(review);
      return { review, fields: {} };

    } catch (err) {
      console.error('Error creating review:', err);

      // Solo trae `response` el 400 que explica campo por campo; en lo demás, createReview ya pone el texto
      const { fields, general } = readApiErrors(
        err,
        ['rating', 'comment', 'image'],
        err.response ? t('reviews.errors.generic') : err.message,
      );
      setError(general);
      return { review: null, fields };

    } finally {
      setSubmitting(false);
    }
  }, [orderId, t]);

  const reset = useCallback(() => {
    setSubmitting(false);
    setError(null);
    setSuccess(false);
    setCreatedReview(null);
  }, []);

  return {
    submitReview,
    submitting,
    error,
    success,
    createdReview,
    reset
  };
};

export default useCreateReview;
