/**
 * Tarjeta de recomendación de trabajador con información y keywords coincidentes
 * Muestra perfil, calificación, distancia, y palabras clave relevantes
 * 
 * @param {Object} worker - Datos del trabajador recomendado
 * @param {string|null} logId - log_id de la búsqueda que devolvió este resultado
 */

import { Star, MapPin, Lightbulb, ExternalLink, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';
import { PROFESSION_TRANSLATIONS } from '../../config/constants';
import { getAvatarUrl } from '../../utils/profileHelpers';
import { recordRecommendationClick } from '../../api/recommendations';

const WorkerRecommendationCard = ({ worker, logId = null }) => {
  const { t, i18n } = useTranslation();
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
  const profession = useMemo(() => {
    const currentLang = i18n.language.startsWith('es') ? 'es' : 'en';
    const professionKey = worker.profession || profile.service_category;
    return PROFESSION_TRANSLATIONS[currentLang]?.[professionKey] || 
           professionKey || 
           t('workerCard.defaultProfession');
  }, [i18n.language, worker.profession, profile.service_category, t]);
  
  const rating = parseFloat(worker.average_rating || profile.average_rating || 0).toFixed(1);
  const hourlyRate = parseInt(worker.hourly_rate || profile.hourly_rate || 0).toLocaleString();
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
      ? 'bg-green-100 text-green-800 border-green-300'
      : relevancePct >= 40
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-gray-100 text-gray-700 border-gray-300';

  return (
    <div className="bg-white border border-neutral-dark/10 rounded-xl overflow-hidden hover:shadow-xl hover:border-primary/30 transition-all duration-300 flex flex-col h-full relative">
      {relevancePct != null && (
        <div
          className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${relevanceClasses}`}
          title={explanation || t('recommendations.scoreTooltip', { pct: relevancePct })}
        >
          <Sparkles size={11} />
          {t('recommendations.relevanceBadge', { pct: relevancePct, defaultValue: '{{pct}}% relevante' })}
        </div>
      )}

      <div className="p-5 flex items-start space-x-4">
        <img
          src={avatarUrl}
          alt={fullName}
          className="w-16 h-16 rounded-full object-cover border-2 border-primary shadow-sm flex-shrink-0"
        />
        <div className="flex-1 min-w-0 pt-1 pr-20">
          <h3 className="font-bold text-neutral-dark truncate text-lg capitalize">
            {fullName}
          </h3>
          <p className="text-xs uppercase tracking-wider font-bold text-primary mb-1">
            {profession}
          </p>
          <div className="flex items-center text-gray-500 text-xs gap-3 flex-wrap">
            {distanceKm && (
              <div className="flex items-center">
                <MapPin size={12} className="mr-1" />
                <span>{distanceKm} km</span>
              </div>
            )}
            <div className="flex items-center bg-gray-100 px-2 py-0.5 rounded-md">
              <Star size={12} className="text-secondary fill-current mr-1" />
              <span className="font-bold text-neutral-dark">{rating}</span>
              <span className="text-gray-500 ml-1">({reviewCount})</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pb-3">
        <p className="text-sm text-gray-600 line-clamp-2">
          {bio}
        </p>
      </div>

      {explanation && (
        <div className="mx-5 mb-3 p-3 bg-neutral-light/60 border-l-4 border-primary rounded-r-md">
          <p className="text-xs text-neutral-dark leading-relaxed">
            <span className="font-bold">{t('recommendations.whyMatch', 'Por qué te lo recomendamos:')} </span>
            {explanation}
          </p>
        </div>
      )}

      {matchedKeywords.length > 0 && (
        <div className="px-5 pb-4">
          <p className="text-xs font-bold text-neutral-dark mb-2 flex items-center gap-1">
            <Lightbulb size={12} className="text-secondary" />
            {t('recommendations.matchedKeywords')}
          </p>
          <div className="flex flex-wrap gap-2">
            {matchedKeywords.slice(0, 5).map((keyword, i) => (
              <span
                key={i}
                className="px-2 py-1 bg-neutral-light text-neutral-dark text-xs rounded-md font-medium border border-primary/20"
                title={t('recommendations.keywordTooltip', { keyword })}
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 border-t border-neutral-dark/10 bg-gray-50 flex items-center justify-between gap-3 mt-auto">
        <div>
          <span className="text-xs text-gray-500 block">{t('workerCard.rateLabel')}</span>
          <span className="text-lg font-bold text-primary">
            ${hourlyRate}
          </span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={openProfile}
            className="px-3 py-2 border border-neutral-dark text-neutral-dark text-xs font-medium rounded-lg hover:bg-neutral-dark hover:text-white transition-colors flex items-center gap-1"
          >
            <ExternalLink size={14} />
            {t('workerCard.viewProfile')}
          </button>
          <button 
            onClick={openProfile}
            className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg hover:bg-primary-hover transition-colors"
          >
            {t('recommendations.hire')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default WorkerRecommendationCard;
