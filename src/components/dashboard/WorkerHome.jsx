import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Clock, AlertTriangle, CheckCircle, Edit2, Briefcase, MapPin, Loader2, TrendingUp, DollarSign, Image, HardHat } from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import WorkerOrders from './WorkerOrders';
import { useWorkerStats } from '../../hooks/useWorkerStats';
import { formatCurrency as formatCurrencyUtil, getProfessionLabel } from '../../utils/profileHelpers';
import { usePortfolio } from '../../hooks/usePortfolio';
import PortfolioViewModal from '../portfolio/PortfolioViewModal';

/**
 * Alerta de advertencia de perfil incompleto
 */
const IncompleteProfileAlert = ({ t }) => (
  <div className="bg-amber-50 border border-amber-200 p-6 rounded-xl flex flex-col md:flex-row items-start gap-4 animate-in fade-in">
    <div className="bg-white p-2 rounded-full text-amber-600 shrink-0 shadow-sm">
      <AlertTriangle size={24} />
    </div>
    <div className="flex-1">
      <h3 className="font-heading font-bold text-lg text-neutral-dark">
        {t('workerHome.completeProfileTitle')}
      </h3>
      <p className="text-sm opacity-80 mb-4 leading-relaxed text-amber-800">
        <Trans i18nKey="workerHome.completeProfileBody">
           Los clientes no pueden encontrarte. Necesitamos saber tu <span className="font-bold">profesión</span> y <span className="font-bold">ubicación</span>.
        </Trans>
      </p>
      <Link 
        to="/profile/edit" 
        className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-all shadow-md cursor-pointer"
      >
        {t('workerHome.completeProfileBtn')} <span className="text-lg">→</span>
      </Link>
    </div>
  </div>
);

/**
 * Alerta de verificación pendiente
 */
const PendingVerificationAlert = ({ t }) => (
  <div className="bg-blue-50 border border-blue-200 p-6 rounded-xl flex flex-col md:flex-row items-start gap-4 animate-in fade-in">
    <div className="bg-white p-2 rounded-full text-blue-600 shrink-0 shadow-sm">
      <Clock size={24} />
    </div>
    <div className="flex-1">
      <h3 className="font-heading font-bold text-lg text-blue-900">
        {t('workerHome.verificationTitle')}
      </h3>
      <p className="text-sm text-blue-800/80 mb-2 max-w-xl leading-relaxed">
        {t('workerHome.verificationBody')}
      </p>
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded-full mt-2">
        {t('workerHome.statusPending')}
      </span>
    </div>
    <Link 
      to="/profile/edit" 
      className="self-center md:self-start px-4 py-2 text-blue-700 font-bold hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
    >
      {t('workerHome.editData')}
    </Link>
  </div>
);

/**
 * Tarjeta de perfil verificado
 */
const VerifiedProfileCard = ({ profile, t, onOpenPortfolio }) => (
  <div className="bg-white border border-neutral-dark/10 rounded-xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
    <div className="flex items-center gap-4">
       <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center text-2xl border border-green-100">
         <HardHat size={22} aria-hidden="true" />
       </div>
       <div>
         <h3 className="font-bold text-lg text-neutral-dark flex items-center gap-2">
           {getProfessionLabel(t, profile.profession)}
           <span className="bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold flex items-center gap-1">
             <CheckCircle size={10} /> {t('workerHome.verified')}
           </span>
         </h3>
         <div className="flex items-center gap-3 text-xs text-neutral-dark/60 mt-1">
           <span className="flex items-center gap-1"><Briefcase size={12}/> {t('workerHome.yearsExp', { years: profile.years_experience })}</span>
           <span className="flex items-center gap-1"><MapPin size={12}/> {t('workerHome.visibleInMap')}</span>
         </div>
       </div>
    </div>
    
    <div className="flex gap-2 self-start md:self-auto">
      <button
        type="button"
        onClick={onOpenPortfolio}
        className="flex justify-center items-center gap-2 bg-primary/10 hover:bg-primary/20 text-primary px-4 py-2 rounded-lg font-bold text-sm transition-colors cursor-pointer"
      >
        <Image size={16} />
        {t('workerHome.myPortfolio')}
      </button>
      <Link 
        to="/profile/edit" 
        className="flex justify-center items-center gap-2 border border-neutral-dark/20 hover:border-primary text-neutral-dark hover:text-primary px-4 py-2 rounded-lg font-bold text-sm transition-colors cursor-pointer"
      >
        <Edit2 size={16} />
        {t('workerHome.edit')}
      </Link>
    </div>
  </div>
);

/**
 * Componente de tarjeta de estadísticas
 */
const StatsCard = ({ title, icon: Icon, iconColor, value, hint, loading }) => (
  <div className="bg-surface p-6 rounded-xl shadow-sm border border-neutral-dark/5">
    <div className="flex items-center justify-between mb-2">
      <p className="text-sm text-neutral-dark/60 font-bold uppercase">{title}</p>
      <div className={`${iconColor} p-2 rounded-lg`}>
        <Icon size={20} />
      </div>
    </div>
    {loading ? (
      <div className="h-9 w-32 bg-gray-200 animate-pulse rounded"></div>
    ) : (
      value
    )}
    <p className="text-xs text-neutral-dark/40 mt-2">{hint}</p>
  </div>
);

/**
 * Componente de visualización de calificación con estrellas
 */
const StarRating = ({ rating }) => (
  <div className="flex">
    {[1, 2, 3, 4, 5].map((star) => (
      <svg
        key={star}
        className={`w-5 h-5 ${
          star <= Math.round(rating)
            ? 'text-amber-500'
            : 'text-gray-300'
        }`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ))}
  </div>
);

const WorkerHome = ({ user }) => {
  const { t, i18n } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMonthlyEarnings, setShowMonthlyEarnings] = useState(false);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const { stats, loading: statsLoading, error: statsError } = useWorkerStats();
  const { items: portfolioItems, loading: portfolioLoading, loadMyPortfolio } = usePortfolio();
  const hasData = Boolean(profile?.profession) && Boolean(profile?.latitude) && Boolean(profile?.longitude);
  const isVerified = Boolean(profile?.is_verified);

  const formatCurrency = (value) => {
    return formatCurrencyUtil(value, i18n.language === 'es' ? 'es-CO' : 'en-US', 'COP');
  };

  useEffect(() => {
    const fetchFreshProfile = async () => {
      try {
        const { data } = await api.get('workers/me/');
        setProfile(data);
      } catch (error) {
        console.error("Error refrescando perfil worker:", error);
        setProfile(user.worker_profile);
      } finally {
        setLoading(false);
      }
    };

    fetchFreshProfile();
  }, [user]);

  const handleOpenPortfolio = () => {
    setIsPortfolioModalOpen(true);
    loadMyPortfolio();
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-8">
      
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold text-neutral-dark">
            {t('workerHome.hello', { name: user.first_name })}
          </h1>
          <p className="text-neutral-dark/60 mt-1">{t('workerHome.subtitle')}</p>
        </div>       
      </div>

      {!hasData ? (
        <IncompleteProfileAlert t={t} />
      ) : !isVerified ? (
        <PendingVerificationAlert t={t} />
      ) : (
        <VerifiedProfileCard profile={profile} t={t} onOpenPortfolio={handleOpenPortfolio} />
      )}

      {/* Stats Cards */}
      {statsError && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-red-700 text-sm">
          <p>{statsError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Earnings Card with Toggle */}
        <div className="bg-surface p-6 rounded-xl shadow-sm border border-neutral-dark/5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-neutral-dark/60 font-bold uppercase">
              {showMonthlyEarnings ? t('workerHome.monthEarnings') : t('workerHome.totalEarnings')}
            </p>
            <div className="bg-primary/10 text-primary p-2 rounded-lg">
              <DollarSign size={20} />
            </div>
          </div>
          {statsLoading ? (
            <div className="h-9 w-32 bg-gray-200 animate-pulse rounded"></div>
          ) : (
            <p className="text-3xl font-heading font-bold text-primary">
              {formatCurrency(showMonthlyEarnings ? stats.monthly_earnings : stats.total_earnings)}
            </p>
          )}
          <p className="text-xs text-neutral-dark/40 mt-2">
            {showMonthlyEarnings ? t('workerHome.monthlyEarningsHint') : t('workerHome.totalEarningsHint')}
          </p>
          <button
            onClick={() => setShowMonthlyEarnings(!showMonthlyEarnings)}
            className="mt-3 text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1 transition-colors"
          >
            {showMonthlyEarnings ? t('workerHome.viewTotal') : t('workerHome.viewMonthly')}
            <span className="text-base">⇄</span>
          </button>
        </div>

        {/* Active Jobs */}
        <StatsCard 
          title={t('workerHome.activeJobs')}
          icon={Briefcase}
          iconColor="bg-blue-50 text-blue-600"
          loading={statsLoading}
          value={<p className="text-3xl font-heading font-bold text-neutral-dark">{stats.active_jobs}</p>}
          hint={t('workerHome.activeJobsHint')}
        />

        {/* Rating */}
        <StatsCard 
          title={t('workerHome.rating')}
          icon={TrendingUp}
          iconColor="bg-amber-50 text-amber-600"
          loading={statsLoading}
          value={
            <div className="flex items-center gap-2">
              <p className="text-3xl font-heading font-bold text-neutral-dark">
                {Number(stats.average_rating || 0).toFixed(1)}
              </p>
              <StarRating rating={stats.average_rating} />
            </div>
          }
          hint={t('workerHome.completedJobsCount', { count: stats.completed_jobs })}
        />
      </div>

      {isVerified && hasData && (
        <WorkerOrders />
      )}

      <PortfolioViewModal
        isOpen={isPortfolioModalOpen}
        onClose={() => setIsPortfolioModalOpen(false)}
        items={portfolioItems}
        loading={portfolioLoading}
        isOwnPortfolio={true}
      />

    </div>
  );
};

export default WorkerHome;
