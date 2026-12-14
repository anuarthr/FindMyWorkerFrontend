import { CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../../utils/orderHelpers';
import Button from '../ui/Button';
import Photo from '../ui/Photo';

/** Foto de un trabajo con su título. «Verificado» quiere decir que sale de una orden de la aplicación. */
const PortfolioItemCard = ({ item, onEdit, onDelete, onClick }) => {
  const { t, i18n } = useTranslation();
  const photo = (
    <Photo src={item.image_url} alt={item.title} className="w-full aspect-4/3 object-cover rounded-lg" />
  );

  return (
    <li className="flex flex-col min-w-0">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-label={t('portfolio.viewPhoto', { title: item.title })}
          className="rounded-lg hover:opacity-90 transition-opacity"
        >
          {photo}
        </button>
      ) : photo}

      <h3 className="mt-3 font-semibold text-neutral-dark break-words">{item.title}</h3>
      <p className="text-sm text-muted flex flex-wrap items-center gap-x-2">
        {item.created_at && new Date(item.created_at).toLocaleDateString(getDateLocale(i18n.language), { dateStyle: 'long' })}
        {item.order_info && (
          <span className="inline-flex items-center gap-1 font-medium text-green-800">
            <CheckCircle size={14} aria-hidden="true" />
            {t('portfolio.verified')}
          </span>
        )}
      </p>
      {item.description && <p className="mt-1.5 text-sm text-neutral-dark line-clamp-3 break-words">{item.description}</p>}

      {(onEdit || onDelete) && (
        <div className="mt-auto pt-3 flex gap-2">
          {onEdit && (
            <Button variant="secondary" className="px-4 flex-1 text-sm" onClick={() => onEdit(item)}>{t('common.edit')}</Button>
          )}
          {onDelete && (
            <Button variant="secondary" className="px-4 flex-1 text-sm" onClick={() => onDelete(item)}>{t('common.delete')}</Button>
          )}
        </div>
      )}
    </li>
  );
};

export default PortfolioItemCard;
