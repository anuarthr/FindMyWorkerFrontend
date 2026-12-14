import { X, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../hooks/useDialog';
import { getDateLocale } from '../../utils/orderHelpers';
import Photo from '../ui/Photo';

const ICON_BUTTON = 'w-12 h-12 flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors focus-visible:outline-white';

/** Foto a pantalla completa. Con varias, se pasan con las flechas de la pantalla o del teclado. */
const ImageViewer = ({ onClose, item, items = [], currentIndex = 0, onNavigate }) => {
  const { t, i18n } = useTranslation();
  const dialogRef = useDialog();
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex < items.length - 1;

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft' && hasPrevious) onNavigate?.(currentIndex - 1);
    if (event.key === 'ArrowRight' && hasNext) onNavigate?.(currentIndex + 1);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="image-viewer-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={handleKeyDown}
      className="m-0 w-full h-dvh max-w-full max-h-full p-0 bg-neutral-950 text-white"
    >
      <div className="h-full flex flex-col">
        <div className="relative flex-1 min-h-0">
          <Photo src={item.image_url} alt={item.title} className="w-full h-full object-contain bg-transparent" />
          <button type="button" onClick={onClose} aria-label={t('common.close')} className={`${ICON_BUTTON} absolute top-3 right-3`}>
            <X size={24} aria-hidden="true" />
          </button>
          {hasPrevious && (
            <button type="button" onClick={() => onNavigate?.(currentIndex - 1)} aria-label={t('common.previous')} className={`${ICON_BUTTON} absolute left-3 top-1/2 -translate-y-1/2`}>
              <ChevronLeft size={28} aria-hidden="true" />
            </button>
          )}
          {hasNext && (
            <button type="button" onClick={() => onNavigate?.(currentIndex + 1)} aria-label={t('common.next')} className={`${ICON_BUTTON} absolute right-3 top-1/2 -translate-y-1/2`}>
              <ChevronRight size={28} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="shrink-0 max-h-[35dvh] overflow-y-auto px-4 sm:px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="image-viewer-title" tabIndex={-1} className="text-lg font-bold break-words focus:outline-none">{item.title}</h2>
              {items.length > 1 && (
                <span className="text-sm text-white/75 tabular-nums whitespace-nowrap">{currentIndex + 1} / {items.length}</span>
              )}
            </div>
            <p className="text-sm text-white/75 flex flex-wrap items-center gap-x-2">
              {item.created_at && new Date(item.created_at).toLocaleDateString(getDateLocale(i18n.language), { dateStyle: 'long' })}
              {item.order_info && (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle size={14} aria-hidden="true" />
                  {t('portfolio.verified')}, {t('orders.orderNumber', { number: item.order_info.id }).toLowerCase()}
                </span>
              )}
            </p>
            {item.description && <p className="mt-2 text-white/90 break-words">{item.description}</p>}
          </div>
        </div>
      </div>
    </dialog>
  );
};

const ImageViewerModal = ({ isOpen, ...props }) => (isOpen && props.item ? <ImageViewer {...props} /> : null);

export default ImageViewerModal;
