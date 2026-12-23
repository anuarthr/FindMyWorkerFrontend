import { Link } from 'react-router-dom';
import { MapPin, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatHourlyRate, getProfessionLabel } from '../../utils/profileHelpers';
import Button from '../ui/Button';

// Lo que se enfoca con el teclado no se queda detrás del campo de escribir, fijo abajo
const ABOVE_FORM = 'scroll-mb-32';

/**
 * Los trabajadores que propone el asistente y el borrador de la solicitud. No se ha enviado nada:
 * «Contratar» abre el mismo formulario de siempre, ya escrito.
 * @param {Object} proposal - {description, options: [{worker, reason, reason_kept, available}]}
 * @param {Object} sent - Órdenes ya enviadas desde aquí: id del trabajador -> id de la orden
 * @param {Function} onHire - onHire(worker, description)
 */
const Proposal = ({ proposal, sent, onHire }) => {
  const { t } = useTranslation();
  const { description, options } = proposal;

  if (options.length === 0) return <p className="text-neutral-dark">{t('assistant.nobodyLeft')}</p>;

  return (
    <>
      <p className="text-neutral-dark">{t('assistant.proposal', { count: options.length })}</p>
      <ol className="mt-3 bg-surface rounded-xl border border-line px-4 sm:px-6 divide-y divide-line">
        {options.map(({ worker, reason, reason_kept: hasReason, available }) => (
          <li key={worker.id} className="py-4 sm:py-5">
            <h2 className="text-lg font-bold text-neutral-dark leading-snug capitalize break-words">{worker.name}</h2>
            <p className="text-neutral-dark">{getProfessionLabel(t, worker.profession)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {worker.average_rating ? (
                <span className="inline-flex items-center gap-1">
                  <Star size={14} className="text-primary fill-current" aria-hidden="true" />
                  <span className="font-semibold text-neutral-dark">{worker.average_rating.toFixed(1)}</span>
                  <span className="sr-only">{t('workerCard.outOfFive')}</span>
                </span>
              ) : (
                <span>{t('workerCard.noRating')}</span>
              )}
              {worker.years_experience && <span>{t('assistant.years', { count: worker.years_experience })}</span>}
              {worker.distance_km != null && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} aria-hidden="true" />
                  {worker.distance_km.toFixed(1)} km
                </span>
              )}
            </div>

            {/* Sin razón propia, el backend manda una línea con los datos de arriba */}
            {hasReason && <p lang="es" className="mt-2 text-neutral-dark break-words max-w-prose">{reason}</p>}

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
      <div className="mt-3 max-w-prose text-sm">
        <p className="text-muted">{t('assistant.draft')}</p>
        <p lang="es" className="mt-1 text-neutral-dark break-words">{description}</p>
      </div>
    </>
  );
};

export default Proposal;
