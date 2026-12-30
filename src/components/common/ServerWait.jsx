import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useServerWait } from '../../hooks/useServerWait';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * Explica la espera cuando el servidor gratuito se está despertando, con el tiempo que lleva.
 * @param {React.ReactNode} [idle] - Qué enseñar si no hay nada que explicar: contesta o acaba de empezar
 * @param {React.ReactNode} [children] - Qué pasará cuando conteste, en una frase
 */
const ServerWait = ({ idle = null, className = '', children }) => {
  const { t } = useTranslation();
  const { status, seconds } = useServerWait();

  if (status === 'down') {
    return (
      <Alert
        title={t('serverWait.downTitle')}
        className={className}
        action={<Button variant="secondary" className="px-4" onClick={() => window.location.reload()}>{t('common.retry')}</Button>}
      >
        {t('serverWait.downText')}
      </Alert>
    );
  }

  if (status !== 'waking') return idle;

  return (
    <div className={`rounded-lg border border-line bg-surface px-4 py-3 flex items-start gap-3 text-sm ${className}`}>
      {/* Un lector de pantalla lo dice entero una vez; el reloj se ve correr, pero no lo canta cada segundo */}
      <p className="sr-only" role="status">{t('serverWait.title')}. {t('serverWait.text')} {children}</p>
      <Loader2 size={18} className="shrink-0 mt-0.5 animate-spin text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1" aria-hidden="true">
        <p className="flex justify-between gap-3 font-semibold text-neutral-dark">
          <span>{t('serverWait.title')}</span>
          <span className="tabular-nums">{clock(seconds)}</span>
        </p>
        <p className="mt-0.5 text-muted">{t('serverWait.text')} {children}</p>
      </div>
    </div>
  );
};

export default ServerWait;
