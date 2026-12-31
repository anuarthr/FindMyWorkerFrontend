import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Qué dicen las reseñas de lo que se pidió, con la reseña delante: la lee un modelo, que se puede
 * equivocar, y quien elige la juzga.
 * @param {string} quality - Lo que se pidió: punctuality, cleanliness, manners u honesty
 * @param {boolean|null} meets - Si lo cumple; null si no lo dice ninguna reseña
 * @param {string} review - La reseña en la que se basa
 * @param {string} [language] - En qué idioma está la reseña
 */
const Evidence = ({ quality, meets, review, language = 'es' }) => {
  const { t } = useTranslation();
  const asked = t(`assistant.quality_${quality}`);
  if (meets === null) return <p className="mt-2 text-sm text-muted">{t('assistant.noReview', { quality: asked })}</p>;

  const Icon = meets ? Check : X;
  return (
    <div className="mt-2 max-w-prose flex items-start gap-1.5 text-neutral-dark">
      <Icon size={18} className={`shrink-0 mt-0.5 ${meets ? 'text-green-700' : 'text-red-700'}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{t(meets ? 'assistant.goodReview' : 'assistant.badReview', { quality: asked })}</p>
        <blockquote lang={language} className="break-words">«{review}»</blockquote>
      </div>
    </div>
  );
};

export default Evidence;
