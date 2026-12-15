import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Espera de una parte de la página, con su texto para quien no ve el giro */
const Loading = ({ label, className = 'py-10' }) => {
  const { t } = useTranslation();

  return (
    <div className={`flex items-center justify-center gap-3 text-muted ${className}`} role="status">
      <Loader2 size={22} className="animate-spin text-primary" aria-hidden="true" />
      {label || t('common.loading')}
    </div>
  );
};

export default Loading;
