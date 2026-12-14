import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ConnectionStatus = ({ isConnected, isReconnecting, onReconnect }) => {
  const { t } = useTranslation();

  if (isConnected) {
    return (
      <div className="flex items-center gap-1.5 text-green-300 text-xs">
        <Wifi size={14} aria-hidden="true" />
        <span className="font-medium">{t('chat.connected')}</span>
      </div>
    );
  }

  if (isReconnecting) {
    return (
      <div className="flex items-center gap-1.5 text-amber-200 text-xs">
        <RefreshCw size={14} aria-hidden="true" className="animate-spin" />
        <span className="font-medium">{t('chat.reconnecting')}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 text-red-200 text-xs">
      <WifiOff size={14} aria-hidden="true" />
      <span className="font-medium">{t('chat.disconnected')}</span>
      {onReconnect && (
        <button
          onClick={onReconnect}
          className="ml-2 text-xs underline hover:text-white"
        >
          {t('chat.retry')}
        </button>
      )}
    </div>
  );
};

export default ConnectionStatus;
