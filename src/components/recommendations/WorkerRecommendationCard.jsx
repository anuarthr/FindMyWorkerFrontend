/**
 * Tarjeta de recomendación de trabajador con información y keywords coincidentes
 * Muestra perfil, calificación, distancia, y palabras clave relevantes
 * 
 * @param {Object} worker - Datos del trabajador recomendado
 * @param {string|null} logId - log_id de la búsqueda que devolvió este resultado
 */

import { Star, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';
import { getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';
import { recordRecommendationClick } from '../../api/recommendations';

const WorkerRecommendationCard = ({ worker, logId = null }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  // Datos del usuario y perfil
  const userData = useMemo(() => worker.user || worker, [worker]);
  const fullName = useMemo(() => {
    const firstName = userData.first_name || "";
    const lastName = userData.last_name || "";
    return `${firstName} ${lastName}`.trim() || t('workerCard.defaultName');
  }, [userData, t]);
  
  const avatarUrl = getAvatarUrl(userData);
  
  // Datos de recomendación devueltos por el motor IA (TF-IDF / hybrid).
  // Contrato del backend (unificado con /workers/?search=): entero 0–100,
  // o null cuando está por debajo del umbral interno.
  const scoreRaw = worker.recommendation_score;
  const scoreNum = scoreRaw != null ? Number(scoreRaw) : null;
  const relevancePct = scoreNum != null && Number.isFinite(scoreNum) && scoreNum > 0
    ? Math.max(0, Math.min(100, Math.round(scoreNum)))
    : null;
  const matchedKeywords = worker.matched_keywords || [];
  const explanation = worker.explanation || "";
  
  // Datos del perfil de trabajador
  const profile = worker.worker_profile || worker;
  const profession = getProfessionLabel(t, worker.profession || profile.service_category);

  const ratingNum = parseFloat(worker.average_rating || profile.average_rating || 0);
  const rating = ratingNum > 0 ? ratingNum.toFixed(1) : null;
  const hourlyRate = formatHourlyRate(worker.hourly_rate || profile.hourly_rate);
  // La respuesta de recomendaciones no trae el número de reseñas: solo se muestra si llega.
  const reviewCount = worker.review_count || profile.total_reviews || 0;
  const bio = worker.bio || profile.bio || t('workerCard.defaultBio');
  const distanceKm = worker.distance_km != null ? worker.distance_km.toFixed(1) : null;

  // Abrir el perfil desde un resultado cuenta como clic en la búsqueda, y el
  // perfil recibe el log_id para que la orden que salga de ahí cuente como
  // contratación de esa búsqueda.
  const openProfile = () => {
    recordRecommendationClick(logId, worker.id);
    navigate(`/worker/${worker.id}`, logId ? { state: { recommendationLogId: logId } } : undefined);
  };

  // Tint del badge según fuerza del match (verde fuerte ≥70, ámbar 40–70, gris bajo).
  const relevanceClasses = relevancePct == null
    ? ''
    : relevancePct >= 70
      ? 'bg-green-50 text-green-800 border-green-200'
      : relevancePct >= 40
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-neutral-light text-neutral-dark border-neutral-dark/15';

  return (
    <div className="bg-surface border border-neutral-dark/10 rounded-xl overflow-hidden hover:border-neutral-dark/25 transition-colors flex flex-col h-full">
      <div className="p-5 flex items-start gap-4">
        <img
          src={avatarUrl}
          alt={fullName}
          className="w-14 h-14 rounded-full object-cover bg-neutral-light shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-neutral-dark text-lg leading-snug capitalize break-words">
            {fullName}
          </h3>
          <p className="text-sm font-semibold text-primary">
            {profession}
          </p>
          <div className="mt-1.5 flex items-center text-neutral-dark/70 text-sm gap-x-3 gap-y-1 flex-wrap">
            {rating ? (
              <span className="inline-flex items-center gap-1">
                <Star size={14} className="text-secondary fill-current" aria-hidden="true" />
                <span className="font-semibold text-neutral-dark">{rating}</span>
                {reviewCount > 0 && <span>({reviewCount})</span>}
              </span>
            ) : (
              <span>{t('workerCard.noRating')}</span>
            )}
            {distanceKm && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} aria-hidden="true" />
                {distanceKm} km
              </span>
            )}
          </div>
          {relevancePct != null && (
            <span
              className={`mt-2 inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${relevanceClasses}`}
              title={t('recommendations.scoreTooltip', { pct: relevancePct })}
            >
              {t('recommendations.relevanceBadge', { pct: relevancePct })}
            </span>
          )}
        </div>
      </div>

      <div className="px-5 pb-3">
        <p className="text-sm text-neutral-dark/70 line-clamp-2">
          {bio}
        </p>
      </div>

      {explanation && (
        <div className="mx-5 mb-3 p-3 bg-neutral-light/60 rounded-md">
          <p className="text-sm text-neutral-dark leading-relaxed">
            <span className="font-semibold">{t('recommendations.whyMatch')} </span>
            {explanation}
          </p>
        </div>
      )}

      {matchedKeywords.length > 0 && (
        <div className="px-5 pb-4">
          <p className="text-xs font-semibold text-neutral-dark/70 mb-2">
            {t('recommendations.matchedKeywords')}
          </p>
          <div className="flex flex-wrap gap-2">
            {matchedKeywords.slice(0, 5).map((keyword, i) => (
              <span
                key={i}
                className="px-2 py-1 bg-neutral-light text-neutral-dark text-xs rounded-md font-medium"
                title={t('recommendations.keywordTooltip', { keyword })}
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="px-5 py-4 border-t border-neutral-dark/10 flex items-center justify-between gap-3 mt-auto">
        <div>
          <span className="text-xs text-neutral-dark/60 block">{t('workerCard.rateLabel')}</span>
          <span className={hourlyRate ? 'text-lg font-bold text-neutral-dark' : 'text-sm text-neutral-dark/70'}>
            {hourlyRate || t('workerCard.noRate')}
          </span>
        </div>
        {/* Contratar se hace desde el perfil: un solo botón que lleva allí */}
        <button
          type="button"
          onClick={openProfile}
          className="min-h-11 px-4 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-hover transition-colors cursor-pointer shrink-0"
        >
          {t('workerCard.viewProfile')}
        </button>
      </div>
    </div>
  );
};

export default WorkerRecommendationCard;
