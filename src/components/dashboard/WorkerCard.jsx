import { Link } from 'react-router-dom';
import { Star, MapPin, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { recordRecommendationClick } from '../../api/recommendations';
import { formatDecimal } from '../../utils/numberFormatters';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';
import Button from '../ui/Button';

/** Porcentaje de coincidencia (entero 0–100), o null si el backend no lo manda */
const getMatch = (score) => {
  const value = Number(score);
  return score != null && Number.isFinite(value) && value > 0 ? Math.min(100, Math.round(value)) : null;
};

/**
 * Ficha de un trabajador, igual en el panel del cliente y en los resultados de una búsqueda.
 * @param {Object} worker - Como llega de /workers/ o de /users/workers/recommend/
 * @param {string|null} [logId] - log_id de la búsqueda que devolvió este resultado
 */
const WorkerCard = ({ worker, logId = null }) => {
  const { t, i18n } = useTranslation();
  const userData = worker.user || worker;
  const profile = worker.worker_profile || worker;

  const name = getFullName(userData, t('workerCard.defaultName'));
  const rating = parseFloat(worker.average_rating || profile.average_rating || 0);
  const hourlyRate = formatHourlyRate(worker.hourly_rate || profile.hourly_rate);
  const match = getMatch(worker.recommendation_score);
  const keywords = worker.matched_keywords?.slice(0, 5) || [];

  // Abrir el perfil desde un resultado cuenta como clic en la búsqueda, y el
  // perfil recibe el log_id para que la orden que salga de ahí cuente como
  // contratación de esa búsqueda.
  const profileLink = {
    to: `/worker/${worker.id}`,
    ...(logId && {
      state: { recommendationLogId: logId },
      onClick: () => recordRecommendationClick(logId, worker.id),
    }),
  };

  return (
    <li className="bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col">
      <div className="flex items-start gap-4">
        <img src={getAvatarUrl(userData)} alt="" className="w-14 h-14 rounded-full object-cover bg-neutral-light shrink-0" />
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-neutral-dark leading-snug capitalize break-words">
            <Link {...profileLink} className="hover:text-primary transition-colors">{name}</Link>
          </h3>
          <p className="text-neutral-dark">{getProfessionLabel(t, worker.profession || profile.service_category)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {rating > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Star size={14} className="text-primary fill-current" aria-hidden="true" />
                <span className="font-semibold text-neutral-dark">{formatDecimal(rating, i18n.language)}</span>
                <span className="sr-only">{t('workerCard.outOfFive')}</span>
              </span>
            ) : (
              <span>{t('workerCard.noRating')}</span>
            )}
            {worker.distance_km != null && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} aria-hidden="true" />
                {formatDecimal(worker.distance_km, i18n.language)} km
              </span>
            )}
            {/* Las recomendaciones solo traen trabajadores verificados y no mandan el campo */}
            {worker.is_verified === true && (
              <span className="inline-flex items-center gap-1 text-green-800" title={t('workerCard.verifiedTooltip')}>
                <ShieldCheck size={14} aria-hidden="true" />
                {t('workerCard.verified')}
              </span>
            )}
            {worker.is_verified === false && (
              <span title={t('workerCard.unverifiedTooltip')}>{t('workerCard.unverified')}</span>
            )}
            {userData.is_demo && (
              <span className="font-medium text-neutral-dark" title={t('workerCard.sampleTooltip')}>{t('workerCard.sample')}</span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm text-neutral-dark line-clamp-2 break-words">
        {worker.bio || profile.bio || <span className="text-muted">{t('workerCard.defaultBio')}</span>}
      </p>

      {/* La explicación ya viene redactada («Coincide con: plomero. A 0.4 km...») */}
      {worker.explanation && <p className="mt-3 text-sm text-muted break-words">{worker.explanation}</p>}
      {!worker.explanation && keywords.length > 0 && (
        <p className="mt-3 text-sm text-muted break-words">
          <span className="font-semibold text-neutral-dark">{t('recommendations.matchedKeywords')}</span> {keywords.join(', ')}
        </p>
      )}

      <div className="mt-auto pt-4 flex items-end justify-between gap-3">
        <div>
          {match != null && (
            <p className="text-sm text-muted" title={t('workerCard.matchTooltip')}>{t('workerCard.matchBadge', { pct: match })}</p>
          )}
          <p>
            {hourlyRate ? (
              <>
                <span className="text-lg font-bold text-neutral-dark tabular-nums">{hourlyRate}</span>{' '}
                <span className="text-sm text-muted">{t('workerCard.perHour')}</span>
              </>
            ) : (
              <span className="text-sm text-muted">{t('workerCard.noRate')}</span>
            )}
          </p>
        </div>
        <Button variant="secondary" className="px-4 shrink-0" {...profileLink}>{t('workerCard.viewProfile')}</Button>
      </div>
    </li>
  );
};

export default WorkerCard;
