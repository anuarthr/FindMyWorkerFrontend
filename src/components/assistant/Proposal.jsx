import { Link } from 'react-router-dom';
import { Check, MapPin, Star, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDecimal } from '../../utils/numberFormatters';
import { formatHourlyRate, getProfessionLabel } from '../../utils/profileHelpers';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

// Lo que se enfoca con el teclado no se queda detrás del campo de escribir, fijo abajo
const ABOVE_FORM = 'scroll-mb-32';

/**
 * Qué dicen las reseñas de lo que se pidió, con la reseña delante: la lee un modelo, que se puede
 * equivocar, y quien elige la juzga.
 */
const Evidence = ({ quality, meets, review }) => {
  const { t } = useTranslation();
  const asked = t(`assistant.quality_${quality}`);
  if (meets === null) return <p className="mt-2 text-sm text-muted">{t('assistant.noReview', { quality: asked })}</p>;

  const Icon = meets ? Check : X;
  return (
    <div className="mt-2 max-w-prose flex items-start gap-1.5 text-neutral-dark">
      <Icon size={18} className={`shrink-0 mt-0.5 ${meets ? 'text-green-700' : 'text-red-700'}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{t(meets ? 'assistant.goodReview' : 'assistant.badReview', { quality: asked })}</p>
        <blockquote lang="es" className="break-words">«{review}»</blockquote>
      </div>
    </div>
  );
};

/**
 * Los trabajadores que propone el asistente y el borrador de la solicitud. No se ha enviado nada:
 * «Contratar» abre el mismo formulario de siempre, ya escrito.
 * @param {Object} proposal - {description, notice, quality, options: [{worker, reason, reason_kept,
 *   available, meets, review}]}. quality: lo que se pidió y solo cuentan las reseñas; meets: si lo cumple,
 *   o null si no lo dicen. Un backend anterior no manda notice, quality, meets, review ni worker.is_demo.
 * @param {Object} sent - Órdenes ya enviadas desde aquí: id del trabajador -> id de la orden
 * @param {Function} onHire - onHire(worker, description)
 */
const Proposal = ({ proposal, sent, onHire }) => {
  const { t, i18n } = useTranslation();
  const { description, notice, quality, options } = proposal;
  // Si no lo dicen las reseñas de nadie, ya lo cuenta el aviso
  const reviewsTell = options.some(({ meets }) => meets != null);

  if (options.length === 0) return <p className="text-neutral-dark">{t('assistant.nobodyLeft')}</p>;

  return (
    <>
      {notice && <Alert tone="warning" className="mb-3 max-w-prose"><span lang="es">{notice}</span></Alert>}
      <p className="text-neutral-dark">{t('assistant.proposal', { count: options.length })}</p>
      <ol className="mt-3 bg-surface rounded-xl border border-line px-4 sm:px-6 divide-y divide-line">
        {options.map(({ worker, reason, reason_kept: hasReason, available, meets, review }) => (
          <li key={worker.id} className="py-4 sm:py-5">
            <h2 className="text-lg font-bold text-neutral-dark leading-snug capitalize break-words">{worker.name}</h2>
            <p className="text-neutral-dark">{getProfessionLabel(t, worker.profession)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {worker.average_rating ? (
                <span className="inline-flex items-center gap-1">
                  <Star size={14} className="text-primary fill-current" aria-hidden="true" />
                  <span className="font-semibold text-neutral-dark">{formatDecimal(worker.average_rating, i18n.language)}</span>
                  <span className="sr-only">{t('workerCard.outOfFive')}</span>
                </span>
              ) : (
                <span>{t('workerCard.noRating')}</span>
              )}
              {worker.years_experience && <span>{t('assistant.years', { count: worker.years_experience })}</span>}
              {worker.distance_km != null && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} aria-hidden="true" />
                  {formatDecimal(worker.distance_km, i18n.language)} km
                </span>
              )}
              {worker.is_demo && <span className="font-medium text-neutral-dark">{t('workerCard.sample')}</span>}
            </div>

            {/* Sin razón propia, el backend manda una línea con los datos de arriba */}
            {hasReason && <p lang="es" className="mt-2 text-neutral-dark break-words max-w-prose">{reason}</p>}
            {reviewsTell && <Evidence quality={quality} meets={meets} review={review} />}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p>
                <span className="text-lg font-bold text-neutral-dark tabular-nums">
                  {formatHourlyRate(worker.hourly_rate) || t('workerCard.noRate')}
                </span>{' '}
                {worker.hourly_rate > 0 && <span className="text-sm text-muted">{t('workerCard.perHour')}</span>}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link
                  to={`/worker/${worker.id}`}
                  aria-label={t('assistant.viewProfileOf', { name: worker.name })}
                  className={`inline-flex items-center min-h-11 font-semibold text-primary hover:underline underline-offset-4 ${ABOVE_FORM}`}
                >
                  {t('workerCard.viewProfile')}
                </Link>
                {sent[worker.id] ? (
                  <Button variant="secondary" className={ABOVE_FORM} to={`/orders/${sent[worker.id]}`}>
                    {t('assistant.viewOrder')}
                  </Button>
                ) : available ? (
                  <Button
                    className={ABOVE_FORM}
                    onClick={() => onHire(worker, description)}
                    aria-label={t('hiringModal.title', { name: worker.name })}
                  >
                    {t('workerPublicProfile.hireNow')}
                  </Button>
                ) : (
                  <span className="text-sm text-muted">{t('assistant.notAvailable')}</span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {options.some(({ worker }) => worker.is_demo) && (
        <p className="mt-3 max-w-prose text-sm text-neutral-dark">{t('assistant.sampleNote')}</p>
      )}
      <div className="mt-3 max-w-prose text-sm">
        <p className="text-muted">{t('assistant.draft')}</p>
        <p lang="es" className="mt-1 text-neutral-dark break-words">{description}</p>
      </div>
    </>
  );
};

export default Proposal;
