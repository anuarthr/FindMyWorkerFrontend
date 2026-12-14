import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { es, enUS } from 'date-fns/locale';
import { getCompletedOrdersWithoutPortfolio } from '../../api/orders';
import { useFormErrors } from '../../hooks/useFormErrors';
import { usePhotoFile } from '../../hooks/usePhotoFile';
import PhotoInput from '../forms/PhotoInput';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { Select, TextArea, TextInput } from '../ui/Field';
import Modal from '../ui/Modal';

/** Órdenes completadas sin foto todavía, para unir la que se sube a una de ellas */
const OrderSelect = ({ value, onChange, disabled }) => {
  const { t, i18n } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCompletedOrdersWithoutPortfolio()
      .then(setOrders)
      .catch((error) => console.error('Error loading completed orders:', error))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (date) =>
    date ? format(new Date(date), 'PPP', { locale: i18n.language.startsWith('es') ? es : enUS }) : '';

  return (
    <Select
      label={t('portfolio.fields.relatedOrder')}
      optional
      hint={t('portfolio.fields.orderHint')}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled || loading}
    >
      <option value="">{loading ? t('common.loading') : t('portfolio.fields.noOrder')}</option>
      <option value="external">{t('portfolio.fields.externalWork')}</option>
      {orders.map((order) => (
        <option key={order.id} value={order.id}>
          {t('portfolio.fields.orderOption', {
            id: order.id,
            client: order.client_name,
            date: formatDate(order.updated_at),
          })}
        </option>
      ))}
    </Select>
  );
};

const PortfolioForm = ({
  onClose,
  onSubmit,
  initialItem,
  fieldErrors = {},
  uploadProgress = 0,
  lockedOrderId,
  submitError,
}) => {
  const { t } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const photo = usePhotoFile();
  const [title, setTitle] = useState(initialItem?.title || '');
  const [description, setDescription] = useState(initialItem?.description || '');
  // Si la orden viene forzada (subida desde OrderDetail) no se elige
  const [order, setOrder] = useState(lockedOrderId ?? '');
  const [submitting, setSubmitting] = useState(false);
  const isEditMode = Boolean(initialItem);

  /** Con foto va en multipart; al editar sin cambiarla, en JSON */
  const buildPayload = () => {
    if (!photo.file) return { title: title.trim(), description: description.trim() };

    const data = new FormData();
    data.append('title', title.trim());
    if (description.trim()) data.append('description', description.trim());
    data.append('image', photo.file);

    const linkedOrder = isEditMode ? initialItem.order : order;
    if (linkedOrder === 'external') {
      if (!isEditMode) data.append('is_external_work', 'true');
    } else if (linkedOrder) {
      data.append('order', linkedOrder);
      if (!isEditMode) data.append('is_external_work', 'false');
    }
    return data;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const hasErrors = showErrors({
      title: !title.trim() && t('portfolio.errors.emptyTitle'),
      image: !isEditMode && !photo.file && t('portfolio.errors.imageRequired'),
    });
    if (hasErrors) return;

    setSubmitting(true);
    const result = await onSubmit(buildPayload(), Boolean(photo.file));
    setSubmitting(false);
    if (result?.success) onClose();
  };

  return (
    <Modal
      title={isEditMode ? t('portfolio.editModalTitle') : t('portfolio.createModalTitle')}
      description={lockedOrderId ? t('portfolio.lockedOrder', { id: lockedOrderId }) : undefined}
      onClose={onClose}
      busy={submitting}
      onSubmit={handleSubmit}
      formRef={formRef}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>{t('common.cancel')}</Button>
          <Button type="submit" loading={submitting}>
            {submitting
              ? (uploadProgress > 0 ? `${uploadProgress} %` : t('common.saving'))
              : (isEditMode ? t('common.save') : t('portfolio.uploadButton'))}
          </Button>
        </>
      }
    >
      {submitError && (
        // El hook devuelve a veces una clave de traducción y a veces el texto del backend
        <Alert>{/^errors\.\w+$/.test(submitError) ? t(submitError) : submitError}</Alert>
      )}
      <PhotoInput
        name="image"
        label={isEditMode ? t('portfolio.fields.currentImage') : t('portfolio.fields.image')}
        error={(!photo.file && errors.image) || fieldErrors.image}
        photo={photo}
        currentUrl={initialItem?.image_url}
        disabled={submitting}
      />
      <TextInput
        name="title"
        label={t('portfolio.fields.title')}
        hint={t('portfolio.fields.titleHint')}
        error={errors.title || fieldErrors.title}
        value={title}
        onChange={(event) => { setTitle(event.target.value); clearError('title'); }}
        disabled={submitting}
      />
      <TextArea
        name="description"
        label={t('portfolio.fields.description')}
        optional
        error={fieldErrors.description}
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        disabled={submitting}
      />
      {!isEditMode && !lockedOrderId && (
        <OrderSelect value={order} onChange={setOrder} disabled={submitting} />
      )}
    </Modal>
  );
};

/** Se monta en cada apertura: el formulario empieza con los datos de esa foto */
const PortfolioUploadModal = ({ isOpen, ...props }) => (isOpen ? <PortfolioForm {...props} /> : null);

export default PortfolioUploadModal;
