import { Star, ShieldCheck, ShieldOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';

const WorkerCard = ({ worker }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const userData = worker.user || worker;

  const fullName = getFullName(userData, t('workerCard.defaultName'));
  const avatarUrl = getAvatarUrl(userData);

  const profession = getProfessionLabel(t, worker.profession);
  const ratingNum = parseFloat(worker.average_rating || 0);
  const rating = ratingNum > 0 ? ratingNum.toFixed(1) : null;
  const hourlyRate = formatHourlyRate(worker.hourly_rate);
  const isVerified = Boolean(worker.is_verified);

  // Score TF-IDF cuando la lista viene de /api/users/workers/?search=.
  // Contrato del backend: entero 0–100, o null si está por debajo del
  // umbral interno. Sin ?search= viene siempre null y el badge se oculta.
  const scoreRaw = worker.recommendation_score;
  const scoreNum = scoreRaw != null ? Number(scoreRaw) : null;
  const matchPct = scoreNum != null && Number.isFinite(scoreNum) && scoreNum > 0
    ? Math.max(0, Math.min(100, Math.round(scoreNum)))
    : null;
  const matchTone = matchPct == null
    ? ''
    : matchPct >= 70
      ? 'bg-green-50 text-green-800 border-green-200'
      : matchPct >= 40
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-neutral-light text-neutral-dark border-neutral-dark/15';

  // Atenuar visualmente la card si el worker aún no está verificado.
  // El backend ya los manda al final del listado (-is_verified), aquí sólo
  // los marcamos para que el cliente vea la diferencia.
  const cardClasses = isVerified
    ? "bg-surface border border-neutral-dark/10 rounded-xl overflow-hidden hover:border-neutral-dark/25 transition-colors flex flex-col h-full"
    : "bg-surface/70 border border-neutral-dark/10 rounded-xl overflow-hidden hover:border-neutral-dark/25 transition-colors flex flex-col h-full";

  return (
    <div className={cardClasses}>

      {/* Header */}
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
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {rating ? (
              <span className="inline-flex items-center gap-1 text-neutral-dark">
                <Star size={14} className="text-secondary fill-current" aria-hidden="true" />
                <span className="font-semibold">{rating}</span>
                <span className="sr-only">{t('workerCard.outOfFive')}</span>
              </span>
            ) : (
              <span className="text-neutral-dark/60">{t('workerCard.noRating')}</span>
            )}
            {isVerified ? (
              <span
                className="inline-flex items-center gap-1 text-green-700 font-medium"
                title={t('workerCard.verifiedTooltip')}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                {t('workerCard.verified')}
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-neutral-dark/60"
                title={t('workerCard.unverifiedTooltip')}
              >
                <ShieldOff size={14} aria-hidden="true" />
                {t('workerCard.unverified')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Presentación */}
      <div className="px-5 pb-4 flex-grow">
        <p className="text-sm text-neutral-dark/70 line-clamp-2">
          {worker.bio || t('workerCard.defaultBio')}
        </p>
      </div>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-neutral-dark/10 flex items-center justify-between mt-auto gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-neutral-dark/60 block">{t('workerCard.rateLabel')}</span>
          <span className={hourlyRate ? 'text-lg font-bold text-neutral-dark' : 'text-sm text-neutral-dark/70'}>
            {hourlyRate || t('workerCard.noRate')}
          </span>
          {matchPct != null && (
            <span
              className={`inline-flex items-center px-2 py-0.5 mt-1 text-xs font-medium rounded-full border w-fit ${matchTone}`}
              title={t('workerCard.matchTooltip')}
            >
              {t('workerCard.matchBadge', { pct: matchPct })}
            </span>
          )}
        </div>
        <button type="button" className="min-h-11 px-4 bg-neutral-dark text-white text-sm font-semibold rounded-lg hover:bg-[#2A211C] transition-colors cursor-pointer shrink-0"
            onClick={() => navigate(`/worker/${worker.id}`)}>
          {t('workerCard.viewProfile')}
        </button>
      </div>
    </div>
  );
};

export default WorkerCard;
