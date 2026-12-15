import { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import api from '../../api/axios';
import { useWorkerStats } from '../../hooks/useWorkerStats';
import { formatPesos, getProfessionLabel } from '../../utils/profileHelpers';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import { PageHeader } from '../ui/Page';
import { Stat, StatStrip } from '../ui/Stats';
import WorkerOrders from './WorkerOrders';

/** Panel del trabajador: estado de su perfil, sus cifras y sus órdenes */
const WorkerHome = ({ user }) => {
  const { t } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const { stats, loading: statsLoading, error: statsError } = useWorkerStats();
  const hasData = Boolean(profile?.profession) && Boolean(profile?.latitude) && Boolean(profile?.longitude);
  const isVerified = Boolean(profile?.is_verified);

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

  if (loading) return <Loading className="py-24" />;

  return (
    <div className="space-y-8">
      <div>
        <PageHeader
          backTo={null}
          title={t('workerHome.hello', { name: user.first_name })}
          subtitle={
            hasData && isVerified ? (
              <span className="flex flex-wrap items-center gap-x-3">
                {getProfessionLabel(t, profile.profession)}, {t('workerHome.yearsExp', { count: profile.years_experience })}
                <span className="inline-flex items-center gap-1 text-green-800 font-medium">
                  <ShieldCheck size={16} aria-hidden="true" />
                  {t('workerHome.verified')}
                </span>
              </span>
            ) : t('workerHome.subtitle')
          }
          actions={(
            <>
              <Button variant="secondary" to="/profile/edit">{t('workerHome.edit')}</Button>
              <Button variant="secondary" to="/worker/portfolio">{t('workerHome.myPortfolio')}</Button>
            </>
          )}
        />

        {!hasData && (
          <Alert
            tone="warning"
            title={t('workerHome.completeProfileTitle')}
            action={<Button to="/profile/edit" className="hidden sm:inline-flex px-4">{t('workerHome.completeProfileBtn')}</Button>}
          >
            <Trans i18nKey="workerHome.completeProfileBody" components={{ 1: <strong /> }} />
            <Button to="/profile/edit" className="sm:hidden px-4 mt-3">{t('workerHome.completeProfileBtn')}</Button>
          </Alert>
        )}
        {hasData && !isVerified && (
          <Alert tone="info" title={t('workerHome.verificationTitle')}>{t('workerHome.verificationBody')}</Alert>
        )}
      </div>

      {statsError ? (
        <Alert>{statsError}</Alert>
      ) : (
        <StatStrip>
          <Stat
            label={t('workerHome.totalEarnings')}
            value={formatPesos(stats.total_earnings)}
            hint={t('workerHome.monthEarnings', { amount: formatPesos(stats.monthly_earnings) })}
            loading={statsLoading}
          />
          <Stat
            label={t('workerHome.activeJobs')}
            value={stats.active_jobs}
            hint={t('workerHome.activeJobsHint')}
            loading={statsLoading}
          />
          <Stat
            label={t('workerHome.rating')}
            value={Number(stats.average_rating) > 0 ? Number(stats.average_rating).toFixed(1) : t('workerCard.noRating')}
            hint={t('workerHome.completedJobsCount', { count: stats.completed_jobs })}
            loading={statsLoading}
          />
        </StatStrip>
      )}

      {isVerified && hasData && <WorkerOrders />}
    </div>
  );
};

export default WorkerHome;
