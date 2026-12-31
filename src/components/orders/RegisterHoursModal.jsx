import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { createPortfolioItem } from '../../api/portfolio';
import { useFormErrors } from '../../hooks/useFormErrors';
import { usePhotoFile } from '../../hooks/usePhotoFile';
import { readApiErrors } from '../../utils/formErrors';
import { formatNumber } from '../../utils/numberFormatters';
import { getTodayInColombia } from '../../utils/orderHelpers';
import { formatPesos } from '../../utils/profileHelpers';
import PhotoInput from '../forms/PhotoInput';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { TextArea, TextInput } from '../ui/Field';
import Modal from '../ui/Modal';

const RegisterHoursModal = ({ orderId, workerRate, onClose, onSuccess, editData }) => {
  const { t, i18n } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  // Foto opcional: se sube como item del portafolio unido a la orden después de
  // registrar las horas, y sale en la sección de fotos que ve el cliente.
  const photo = usePhotoFile();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isEditMode = Boolean(editData);

  // El backend rechaza días posteriores a hoy en Colombia
  const today = useMemo(() => getTodayInColombia(), []);
  const [formData, setFormData] = useState({
    date: editData?.date || today,
    // El backend manda «6.00»: se enseña «6»
    hours: editData ? String(parseFloat(editData.hours)) : '',
    description: editData?.description || ''
  });

  const hours = parseFloat(formData.hours) || 0;
  const rate = parseFloat(workerRate) || 0;

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const field = (name) => ({
    name,
    value: formData[name],
    error: errors[name],
    onChange: handleChange,
    disabled: loading,
  });

  /** Las horas ya quedaron guardadas: si la foto falla se avisa y no se repite el registro */
  const uploadPhoto = async () => {
    try {
      const data = new FormData();
      data.append('image', photo.file);
      data.append('title', t('orders.evidenceAutoTitle', { date: formData.date }));
      data.append('description', formData.description);
      data.append('order', String(orderId));
      data.append('is_external_work', 'false');
      await createPortfolioItem(data);
    } catch (err) {
      console.error('Error subiendo evidencia (las horas SÍ se guardaron):', err);
      toast.error(t('orders.evidenceUploadError'), { duration: 6000 });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const hasErrors = showErrors({
      date: (!formData.date || formData.date > today) && t('orders.dateInvalid'),
      hours: !(hours > 0 && hours <= 24) && t('orders.hoursInvalid'),
      description: !formData.description.trim() && t('orders.descriptionRequired'),
    });
    if (hasErrors) return;

    setLoading(true);
    try {
      await onSuccess({ date: formData.date, hours, description: formData.description });
      if (!isEditMode && photo.file) await uploadPhoto();
      onClose();
    } catch (err) {
      console.error('RegisterHoursModal - Error:', err);
      const { fields, general } = readApiErrors(
        err,
        ['date', 'hours', 'description'],
        t('orders.errorRegisteringHours'),
      );
      setError(general);
      setTimeout(() => showErrors(fields));
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEditMode ? t('orders.editHours') : t('orders.registerHours')}
      onClose={onClose}
      busy={loading}
      onSubmit={handleSubmit}
      formRef={formRef}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>{t('common.cancel')}</Button>
          <Button type="submit" loading={loading}>{loading ? t('common.saving') : t('orders.saveHours')}</Button>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}
      <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5">
        {/* El backend no deja mover un registro de día: al editar, la fecha solo se lee */}
        <TextInput
          type="date"
          max={today}
          label={t('orders.workDate')}
          hint={isEditMode ? t('orders.dateLocked') : t('orders.maxDateToday')}
          {...field('date')}
          disabled={isEditMode || loading}
        />
        <TextInput
          type="number"
          inputMode="decimal"
          min="0.1"
          max="24"
          step="0.1"
          label={t('orders.hoursWorked')}
          hint={t('orders.decimalsHint')}
          data-autofocus
          {...field('hours')}
        />
      </div>
      <TextArea
        rows={3}
        label={t('orders.workDescription')}
        hint={t('orders.workDescriptionPlaceholder')}
        {...field('description')}
      />
      {!isEditMode && (
        <PhotoInput
          label={t('orders.evidenceLabel')}
          optional
          hint={t('orders.evidenceHint')}
          photo={photo}
          disabled={loading}
        />
      )}
      {rate > 0 && (
        <div className="border-t border-line pt-4 flex items-baseline justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-dark">{t('orders.calculatedPayment')}</p>
            <p className="text-sm text-muted tabular-nums">
              {formatNumber(hours, i18n.language)} h × {formatPesos(rate)}
            </p>
          </div>
          <p className="text-xl font-bold text-neutral-dark tabular-nums">{formatPesos(hours * rate)}</p>
        </div>
      )}
    </Modal>
  );
};

export default RegisterHoursModal;
