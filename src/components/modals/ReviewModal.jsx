/**
 * @fileoverview Formulario con el que el cliente evalúa al trabajador al completar una orden
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import useCreateReview from '../../hooks/useCreateReview';
import { useFormErrors } from '../../hooks/useFormErrors';
import { usePhotoFile } from '../../hooks/usePhotoFile';
import PhotoInput from '../forms/PhotoInput';
import StarRatingInput from '../reviews/StarRatingInput';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { TextArea } from '../ui/Field';
import Modal from '../ui/Modal';

const MIN_COMMENT = 10;

const ReviewForm = ({ onClose, orderId, workerName, onSuccess }) => {
  const { t } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const { submitReview, submitting, error } = useCreateReview(orderId);
  const photo = usePhotoFile(() => clearError('image'));
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const hasErrors = showErrors({
      rating: !rating && t('reviews.ratingRequired'),
      comment: comment.trim().length < MIN_COMMENT && t('reviews.commentRequired'),
    });
    if (hasErrors) return;

    const { review, fields } = await submitReview({ rating, comment, image: photo.file });
    if (!review) {
      setTimeout(() => showErrors(fields));
      return;
    }
    toast.success(t('reviews.successTitle'));
    onSuccess(review);
    onClose();
  };

  return (
    <Modal
      title={t('reviews.evaluateName', { name: workerName })}
      onClose={onClose}
      busy={submitting}
      onSubmit={handleSubmit}
      formRef={formRef}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>{t('reviews.cancel')}</Button>
          <Button type="submit" loading={submitting}>
            {submitting ? t('reviews.submitting') : t('reviews.submitReview')}
          </Button>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}
      <StarRatingInput
        value={rating}
        onChange={(value) => { setRating(value); clearError('rating'); }}
        disabled={submitting}
        error={errors.rating}
      />
      <TextArea
        name="comment"
        label={t('reviews.comment')}
        hint={t('reviews.commentPlaceholder')}
        error={errors.comment}
        rows={5}
        value={comment}
        onChange={(event) => { setComment(event.target.value); clearError('comment'); }}
        disabled={submitting}
      />
      <PhotoInput
        name="image"
        label={t('reviews.imageLabel')}
        optional
        error={errors.image}
        photo={photo}
        disabled={submitting}
      />
    </Modal>
  );
};

/**
 * ReviewModal - Diálogo modal para crear evaluaciones de trabajadores
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Visibilidad del modal
 * @param {Function} props.onClose - Callback de cierre
 * @param {number} props.orderId - ID de la orden a evaluar
 * @param {string} props.workerName - Nombre completo del trabajador
 * @param {Function} props.onSuccess - Callback de éxito con la evaluación creada
 */
const ReviewModal = ({ isOpen, ...props }) => (isOpen ? <ReviewForm {...props} /> : null);

ReviewModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  orderId: PropTypes.number.isRequired,
  workerName: PropTypes.string.isRequired,
  onSuccess: PropTypes.func.isRequired
};

export default ReviewModal;
