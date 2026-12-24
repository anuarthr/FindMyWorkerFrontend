import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';

/** Qué se guarda de cada respuesta y qué no */
const KeptNote = () => {
  const { t } = useTranslation();

  return (
    <div className="flex items-start gap-3 text-sm text-muted">
      <ShieldCheck size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div className="max-w-prose">
        <h2 className="font-semibold text-neutral-dark">{t('aiTraces.kept.title')}</h2>
        <p>{t('aiTraces.kept.text')}</p>
      </div>
    </div>
  );
};

export default KeptNote;
