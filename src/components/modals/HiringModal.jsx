import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { createServiceOrder } from '../../api/orders';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { ModalBackdrop, ModalContent, ModalCloseButton, SuccessMessage, ErrorAlert, LoadingButton } from '../common/ModalComponents';

/**
 * Solicitud de trabajo a un trabajador.
 *
 * Solo se ofrece el pago por horas porque es el único que existe en el backend:
 * POST /orders/ ignora un precio fijo y el total sale de las horas aprobadas.
 */
const HiringModal = ({
  isOpen,
  onClose,
  workerProfileId,
  workerName,
  workerHourlyRate,
  initialDescription = '',
  recommendationLogId = null,
}) => {
  const { t } = useTranslation();
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const textareaRef = useRef(null);

  const { handleBackdropClick } = useModalBehavior(isOpen, onClose, !isLoading && status !== 'success');

  useEffect(() => {
    if (isOpen) {
      setDescription(initialDescription || '');
      setStatus('idle');
      setErrorMessage('');
      setIsLoading(false);

      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!description.trim() || description.trim().length < 10) {
      setErrorMessage(t('hiringModal.descriptionTooShort'));
      return;
    }

    setIsLoading(true);
    setStatus('idle');
    setErrorMessage('');

    try {
      const orderData = {
        worker: workerProfileId,
        description: description.trim()
      };
      
      // Si el cliente llegó desde una búsqueda, la orden cuenta como contratación de esa búsqueda.
      if (recommendationLogId) {
        orderData.recommendation_log_id = recommendationLogId;
      }
      
      const createdOrder = await createServiceOrder(orderData);
      setStatus('success');
      
      setTimeout(() => {
        onClose(createdOrder);
      }, 2000);
      
    } catch (error) {
      console.error('Failed to create order:', error);
      setErrorMessage(error.message || t('hiringModal.errorMessage'));
      setStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ModalBackdrop 
      onClick={handleBackdropClick}
      aria-labelledby="modal-title"
    >
      <ModalContent maxWidth="max-w-2xl" className="max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pl-4 sm:pl-6 pr-2 sm:pr-4 py-3 border-b border-neutral-dark/10">
          <h2 id="modal-title" className="text-xl font-bold text-neutral-dark">
            {t('hiringModal.title', { name: workerName })}
          </h2>
          {status !== 'success' && (
            <ModalCloseButton onClick={() => onClose()} disabled={isLoading} label={t('common.close')} />
          )}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6">
          {status === 'success' ? (
            <SuccessMessage 
              title={t('hiringModal.successMessage')}
              message={t('hiringModal.successSubtext')}
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Description */}
              <div>
                <label 
                  htmlFor="job-description" 
                  className="block text-sm font-medium text-neutral-dark mb-2"
                >
                  {t('hiringModal.descriptionLabel')}
                </label>
                <textarea
                  ref={textareaRef}
                  id="job-description"
                  rows="5"
                  className="w-full px-3 py-2 text-neutral-dark border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                  placeholder={t('hiringModal.descriptionPlaceholder')}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={isLoading}
                  required
                  minLength={10}
                  maxLength={1000}
                  aria-describedby="char-count"
                  aria-invalid={!!errorMessage}
                ></textarea>
                <p id="char-count" className="text-xs text-gray-500 mt-1">
                  {description.length}/1000 {t('hiringModal.characters')}
                </p>
              </div>

              {/* Cómo se paga */}
              <div className="rounded-lg border border-neutral-dark/10 bg-neutral-light/40 p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold text-neutral-dark">{t('hiringModal.hourly')}</h3>
                  {parseFloat(workerHourlyRate) > 0 && (
                    <p className="font-bold text-primary whitespace-nowrap">
                      ${parseFloat(workerHourlyRate).toLocaleString('es-CO')} {t('hiringModal.perHour')}
                    </p>
                  )}
                </div>
                <p className="text-sm text-neutral-dark/75 mt-1">{t('hiringModal.hourlyDesc')}</p>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <ErrorAlert message={errorMessage} />
              )}

              {/* Buttons */}
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => onClose()}
                  className="min-h-11 px-5 text-sm font-medium text-neutral-dark bg-gray-100 hover:bg-gray-200 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-neutral-dark focus:ring-offset-2 cursor-pointer"
                  disabled={isLoading}
                >
                  {t('hiringModal.cancelButton')}
                </button>
                <button
                  type="submit"
                  disabled={
                    isLoading || 
                    description.trim().length < 10
                  }
                  className={`min-h-11 px-5 text-sm font-medium text-white rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all ${
                    isLoading || 
                    description.trim().length < 10
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-primary hover:bg-primary-hover shadow-sm cursor-pointer'
                  }`}
                >
                  {isLoading ? (
                    <LoadingButton text={t('hiringModal.sending')} />
                  ) : (
                    t('hiringModal.submitButton')
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </ModalContent>
    </ModalBackdrop>
  );
};

export default HiringModal;