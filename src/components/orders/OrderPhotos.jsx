import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { getWorkerPortfolio } from '../../api/portfolio';
import { usePortfolio } from '../../hooks/usePortfolio';
import ImageViewerModal from '../portfolio/ImageViewerModal';
import PortfolioGrid from '../portfolio/PortfolioGrid';
import PortfolioUploadModal from '../portfolio/PortfolioUploadModal';
import Button from '../ui/Button';
import Card from '../ui/Card';

/**
 * Fotos del trabajo unidas a la orden. El trabajador las sube mientras la orden está abierta,
 * para enseñar el avance, y también al terminar. A quien solo las mira no se le enseña vacío.
 * @param {boolean} canUpload - Quien mira es el trabajador y la orden admite fotos
 * @param {number} version - Cambia cuando pudo llegar una foto por otro lado, como al registrar horas
 */
const OrderPhotos = ({ orderId, workerId, canUpload, version }) => {
  const { t } = useTranslation();
  const [photos, setPhotos] = useState([]);
  const [viewed, setViewed] = useState(null); // posición de la foto abierta
  const [isUploading, setIsUploading] = useState(false);
  const { createItem, fieldErrors, error, uploadProgress } = usePortfolio();

  const load = useCallback(() => getWorkerPortfolio(workerId, { orderId }).then(
    setPhotos,
    (err) => console.error('Error cargando las fotos de la orden:', err),
  ), [workerId, orderId]);

  useEffect(() => {
    load();
  }, [load, version]);

  const handleSubmit = async (formData) => {
    formData.set('order', String(orderId));
    formData.set('is_external_work', 'false');
    const result = await createItem(formData);
    if (result?.success) {
      toast.success(t('orders.evidenceUploaded'));
      load();
    }
    // Si falla, la ventana sigue abierta y enseña el motivo
    return result;
  };

  if (!canUpload && photos.length === 0) return null;

  return (
    <Card
      title={t('orders.workEvidence')}
      description={canUpload ? t('orders.uploadEvidenceSubtitle') : t('orders.evidenceDescription')}
      action={canUpload && (
        <Button variant="secondary" onClick={() => setIsUploading(true)}>{t('orders.uploadEvidenceButton')}</Button>
      )}
    >
      {photos.length > 0 && (
        <PortfolioGrid className="sm:grid-cols-2" items={photos} onItemClick={(_photo, index) => setViewed(index)} />
      )}

      {isUploading && (
        <PortfolioUploadModal
          isOpen
          onClose={() => setIsUploading(false)}
          onSubmit={handleSubmit}
          lockedOrderId={orderId}
          fieldErrors={fieldErrors}
          submitError={error}
          uploadProgress={uploadProgress}
        />
      )}
      {viewed !== null && (
        <ImageViewerModal
          isOpen
          onClose={() => setViewed(null)}
          item={photos[viewed]}
          items={photos}
          currentIndex={viewed}
          onNavigate={setViewed}
        />
      )}
    </Card>
  );
};

export default OrderPhotos;
