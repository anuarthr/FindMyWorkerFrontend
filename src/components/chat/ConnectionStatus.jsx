import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Estado de la conexión del chat. Conectado es lo normal y no se anuncia con colores. */
const ConnectionStatus = ({ isConnected, isReconnecting }) => {
  const { t } = useTranslation();

  if (isConnected) return <span>{t('chat.connected')}</span>;
  if (isReconnecting) {
    return (
      <span className="inline-flex items-center gap-1.5 text-amber-800 font-medium">
        <Loader2 size={14} aria-hidden="true" className="animate-spin" />
        {t('chat.reconnecting')}
      </span>
    );
  }
  return <span className="text-red-700 font-medium">{t('chat.disconnected')}</span>;
};

export default ConnectionStatus;
