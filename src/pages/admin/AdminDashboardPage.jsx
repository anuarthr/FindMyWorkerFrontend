import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { es, enUS } from 'date-fns/locale';
import { RefreshCw } from 'lucide-react';
import BarList from '../../components/admin/dashboard/BarList';
import OrdersByStatus from '../../components/admin/dashboard/OrdersByStatus';
import RevenueChart from '../../components/admin/dashboard/RevenueChart';
import ErrorBoundary from '../../components/admin/ErrorBoundary';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { Stat, StatStrip } from '../../components/ui/Stats';
import { useDashboardMetrics } from '../../hooks/useDashboardMetrics';
import { formatNumber } from '../../utils/dashboardHelpers';
import { formatPesos } from '../../utils/profileHelpers';

const ERROR_KEYS = {
  403: 'adminDashboard.errors.forbidden',
  429: 'adminDashboard.errors.tooManyRequests',
  network_error: 'adminDashboard.errors.networkError',
};

/** Cifras, usuarios por rol, oficios, ingresos por mes y órdenes por estado */
const Metrics = ({ data }) => {
  const { t } = useTranslation();
  const { user_statistics: users, profession_statistics: professions, transaction_statistics: transactions } = data;

  return (
    <div className="space-y-6">
      <StatStrip className="grid-cols-2 lg:grid-cols-4">
        <Stat
          label={t('adminDashboard.totalUsers')}
          value={formatNumber(users.total)}
          hint={t('adminDashboard.lastWeek', { count: users.growth.last_7_days ?? 0 })}
        />
        <Stat label={t('adminDashboard.newUsers')} value={formatNumber(users.growth.last_30_days)} hint={t('adminDashboard.last30Days')} />
        <Stat label={t('adminDashboard.totalOrders')} value={formatNumber(transactions.total_orders)} />
        <Stat
          label={t('adminDashboard.platformRevenue')}
          value={formatPesos(transactions.platform_commission_10pct)}
          hint={t('adminDashboard.platformRevenueHint')}
        />
      </StatStrip>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <Card title={t('adminDashboard.userDistribution')}>
          <BarList
            total={users.total}
            items={Object.entries(users.by_role).map(([role, count]) => ({
              key: role,
              label: t(`adminDashboard.roles.${role}`),
              value: count,
            }))}
          />
        </Card>
        <Card title={t('adminDashboard.topProfessions')}>
          {professions?.length ? (
            <BarList
              items={professions.map(({ profession, worker_count: count }) => ({
                key: profession,
                label: t(`professions.${profession}`, { defaultValue: profession }),
                value: count,
              }))}
            />
          ) : (
            <p className="text-muted">{t('adminDashboard.noWorkersYet')}</p>
          )}
        </Card>
        <RevenueChart revenueTrend={transactions.revenue_trend} />
        <OrdersByStatus byStatus={transactions.by_status} />
      </div>
    </div>
  );
};

const AdminDashboardPage = () => {
  const { data, loading, error, lastUpdated, refresh } = useDashboardMetrics();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isSessionOver = error === 401;

  useEffect(() => {
    if (!isSessionOver) return;
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    navigate('/login', { replace: true });
  }, [isSessionOver, navigate]);

  if (isSessionOver) return null;

  return (
    <Page>
      <PageHeader
        title={t('adminDashboard.title')}
        backTo="/admin"
        backLabel={t('adminDashboard.verifications')}
        subtitle={lastUpdated && t('adminDashboard.lastUpdate', {
          when: formatDistanceToNow(lastUpdated, { addSuffix: true, locale: i18n.language?.startsWith('en') ? enUS : es }),
        })}
        actions={!error && (
          <Button variant="secondary" icon={RefreshCw} onClick={refresh} loading={loading}>{t('adminDashboard.refresh')}</Button>
        )}
      />

      {error ? (
        <Alert
          action={error !== 403 && (
            <Button variant="secondary" className="px-4" onClick={refresh} loading={loading}>{t('common.retry')}</Button>
          )}
        >
          {t(ERROR_KEYS[error] || 'adminDashboard.errors.serverError')}
        </Alert>
      ) : !data ? (
        <Loading className="py-24" />
      ) : (
        <ErrorBoundary>
          <Metrics data={data} />
        </ErrorBoundary>
      )}
    </Page>
  );
};

export default AdminDashboardPage;
