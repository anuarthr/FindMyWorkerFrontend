import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import { buttonClass } from '../ui/buttonClass';

/**
 * Una pantalla que falló al abrirse. Con la pestaña abierta desde antes de publicar otra
 * versión, los ficheros que pide ya no existen: por eso el remedio es recargar.
 */
const PageFailed = () => {
  const { t } = useTranslation();

  return (
    <main className="min-h-screen bg-page px-4 flex flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-bold text-neutral-dark">{t('errors.pageFailed')}</h1>
      <p className="mt-2 max-w-md text-muted">{t('errors.pageFailedText')}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.location.reload()}>{t('errors.reload')}</Button>
        <a href="/" className={buttonClass('secondary')}>{t('errors.goHome')}</a>
      </div>
    </main>
  );
};

export default PageFailed;
