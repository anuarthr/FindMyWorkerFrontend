import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createServiceOrder } from '../../api/orders';
import { useFormErrors } from '../../hooks/useFormErrors';
import { formatPesos } from '../../utils/profileHelpers';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { TextArea } from '../ui/Field';
import Modal from '../ui/Modal';

const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 1000;

/**
 * Solicitud de trabajo a un trabajador.
 *
 * Solo se ofrece el pago por horas porque es el único que existe en el backend:
 * POST /orders/ ignora un precio fijo y el total sale de las horas aprobadas.
 */
const HiringForm = ({
  onClose,
  workerProfileId,
  workerName,
  workerHourlyRate,
  initialDescription = '',
  recommendationLogId = null,
}) => {
  const { t } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const [description, setDescription] = useState(initialDescription || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const rate = parseFloat(workerHourlyRate);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = description.trim();
    const hasErrors = showErrors({
      description: text.length < MIN_DESCRIPTION && t('hiringModal.descriptionTooShort'),
    });
    if (hasErrors) return;

    setLoading(true);
    setError('');
    try {
      const orderData = { worker: workerProfileId, description: text };
      // Si el cliente llegó desde una búsqueda, la orden cuenta como contratación de esa búsqueda.
      if (recommendationLogId) orderData.recommendation_log_id = recommendationLogId;
      onClose(await createServiceOrder(orderData));
    } catch (err) {
      console.error('Failed to create order:', err);
      // Con `response` el servidor contestó sin explicar qué pasó; en lo demás, el mensaje ya es para leerlo
      setError(err.response ? t('hiringModal.errorMessage') : err.message);
      setLoading(false);
    }
  };

  return (
    <Modal
      title={t('hiringModal.title', { name: workerName })}
      onClose={() => onClose()}
      busy={loading}
      onSubmit={handleSubmit}
      formRef={formRef}
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose()} disabled={loading}>
            {t('hiringModal.cancelButton')}
          </Button>
          <Button type="submit" loading={loading}>
            {loading ? t('hiringModal.sending') : t('hiringModal.submitButton')}
          </Button>
        </>
      }
    >
      <TextArea
        name="description"
        label={t('hiringModal.descriptionLabel')}
        hint={t('hiringModal.descriptionPlaceholder')}
        error={errors.description}
        rows={5}
        maxLength={MAX_DESCRIPTION}
        value={description}
        onChange={(event) => { setDescription(event.target.value); clearError('description'); }}
        disabled={loading}
        data-autofocus
      />
      <div className="border-t border-line pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-neutral-dark">{t('hiringModal.hourly')}</h3>
          {rate > 0 && (
            <p className="font-bold text-neutral-dark whitespace-nowrap">
              {formatPesos(rate)} <span className="font-normal text-muted">{t('hiringModal.perHour')}</span>
            </p>
          )}
        </div>
        <p className="text-sm text-muted mt-1">{t('hiringModal.hourlyDesc')}</p>
      </div>
      {error && <Alert>{error}</Alert>}
    </Modal>
  );
};

/** Se monta en cada apertura: el formulario empieza siempre limpio */
const HiringModal = ({ isOpen, ...props }) => (isOpen ? <HiringForm {...props} /> : null);

export default HiringModal;
