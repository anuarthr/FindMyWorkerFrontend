import { useTranslation } from 'react-i18next';
import Loading from '../ui/Loading';
import ServerWait from './ServerWait';

/** Una página que pide sesión, mientras se comprueba la que quedó guardada */
const OpeningSession = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-page px-4 flex items-center justify-center">
      <ServerWait className="w-full max-w-md" idle={<Loading label={t('serverWait.openingSession')} />}>
        {t('serverWait.thenSession')}
      </ServerWait>
    </div>
  );
};

export default OpeningSession;
