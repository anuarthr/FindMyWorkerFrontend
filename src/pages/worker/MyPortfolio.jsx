import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { usePortfolio } from '../../hooks/usePortfolio';
import PortfolioGrid from '../../components/portfolio/PortfolioGrid';
import PortfolioUploadModal from '../../components/portfolio/PortfolioUploadModal';
import ConfirmModal from '../../components/modals/ConfirmModal';
import ImageViewerModal from '../../components/portfolio/ImageViewerModal';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';

/** Fotos de trabajos del trabajador con sesión (la ruta ya comprueba el rol) */
const MyPortfolio = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const {
    items,
    loading,
    error,
    fieldErrors,
    uploadProgress,
    loadMyPortfolio,
    createItem,
    updateItem,
    deleteItem,
  } = usePortfolio();

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [viewerIndex, setViewerIndex] = useState(null);

  useEffect(() => {
    if (user?.role === 'WORKER') loadMyPortfolio();
  }, [user, loadMyPortfolio]);

  const openUpload = (item = null) => {
    setEditingItem(item);
    setIsUploadOpen(true);
  };

  const handleSubmit = async (payload, isMultipart) => {
    const result = editingItem
      ? await updateItem(editingItem.id, payload, isMultipart)
      : await createItem(payload, isMultipart);
    if (result.success) toast.success(editingItem ? t('portfolio.updated') : t('portfolio.uploaded'));
    return result;
  };

  const handleDelete = async () => {
    const result = await deleteItem(itemToDelete.id);
    if (result.success) toast.success(t('portfolio.deleted'));
  };

  const hasItems = items.length > 0;

  return (
    <Page>
      <PageHeader
        backTo={null}
        title={t('portfolio.myPortfolioTitle')}
        subtitle={t('portfolio.subtitle')}
        actions={hasItems && <Button icon={Plus} onClick={() => openUpload()}>{t('portfolio.addProject')}</Button>}
      />

      {/* Con el formulario abierto, el error sale dentro de él */}
      {error && !isUploadOpen && (
        <Alert className="mb-6">{/^errors\.\w+$/.test(error) ? t(error) : error}</Alert>
      )}

      {loading ? (
        <Loading className="py-16" />
      ) : hasItems ? (
        <PortfolioGrid items={items} onEdit={openUpload} onDelete={setItemToDelete} onItemClick={(_item, index) => setViewerIndex(index)} />
      ) : !error && (
        <EmptyState
          title={t('portfolio.noProjectsYet')}
          action={<Button icon={Plus} onClick={() => openUpload()}>{t('portfolio.uploadFirstProject')}</Button>}
        >
          {t('portfolio.emptyStateDescription')}
        </EmptyState>
      )}

      <PortfolioUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSubmit={handleSubmit}
        initialItem={editingItem}
        fieldErrors={fieldErrors}
        submitError={error}
        uploadProgress={uploadProgress}
      />

      <ConfirmModal
        isOpen={itemToDelete !== null}
        title={t('portfolio.deleteConfirmTitle')}
        message={t('portfolio.deleteConfirmMessage', { title: itemToDelete?.title })}
        confirmText={t('common.delete')}
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setItemToDelete(null)}
      />

      <ImageViewerModal
        isOpen={viewerIndex !== null}
        onClose={() => setViewerIndex(null)}
        item={items[viewerIndex]}
        items={items}
        currentIndex={viewerIndex ?? 0}
        onNavigate={setViewerIndex}
      />
    </Page>
  );
};

export default MyPortfolio;
