import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { ChevronRight, MapPin, MapPinOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import Loading from '../../components/ui/Loading';
import { Page, PageHeader } from '../../components/ui/Page';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';

/** Perfil a la espera de que un administrador lo apruebe */
const PendingWorker = ({ worker, onApprove, t }) => {
  const LocationIcon = worker.latitude ? MapPin : MapPinOff;

  return (
    <li className="py-5 flex flex-col md:flex-row md:items-center gap-4">
      <div className="flex items-start gap-4 flex-1 min-w-0">
        <img src={getAvatarUrl(worker.user)} alt="" className="w-12 h-12 rounded-full object-cover bg-neutral-light shrink-0" />
        <div className="min-w-0">
          <h3 className="font-bold text-neutral-dark break-words">
            {getFullName(worker.user, worker.user?.email || t('workerCard.defaultName'))}
          </h3>
          <p className="text-neutral-dark">{getProfessionLabel(t, worker.profession)}</p>
          <p className="text-sm text-muted mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{worker.hourly_rate > 0 ? t('admin.ratePerHour', { rate: formatHourlyRate(worker.hourly_rate) }) : t('admin.noRate')}</span>
            <span>{t('admin.yearsExperience', { count: worker.years_experience || 0 })}</span>
            <span className="inline-flex items-center gap-1">
              <LocationIcon size={14} aria-hidden="true" />
              {worker.latitude ? t('admin.statusDefined') : t('admin.statusPending')}
            </span>
          </p>
          <p className="text-sm text-neutral-dark mt-2 break-words">{worker.bio || t('workerCard.defaultBio')}</p>
        </div>
      </div>
      <Button variant="confirm" className="px-5 shrink-0" onClick={() => onApprove(worker.id)}>{t('admin.approveBtn')}</Button>
    </li>
  );
};

const PANELS = [
  { to: '/admin/dashboard', name: 'admin.metricsBtn', about: 'admin.metricsAbout' },
  { to: '/admin/ai-evaluations', name: 'admin.aiEvaluationsBtn', about: 'admin.aiEvaluationsAbout' },
  { to: '/admin/ai-quality', name: 'admin.aiQualityBtn', about: 'admin.aiQualityAbout' },
  { to: '/admin/ai-gateway', name: 'admin.aiGatewayBtn', about: 'admin.aiGatewayAbout' },
  { to: '/admin/ai-traces', name: 'admin.aiTracesBtn', about: 'admin.aiTracesAbout' },
];

/** Los paneles, cada uno con lo que se puede mirar en él */
const Panels = () => {
  const { t } = useTranslation();

  return (
    <Card title={t('admin.panelsTitle')}>
      <ul className="divide-y divide-line border-t border-line -mb-4 sm:-mb-6">
        {PANELS.map(({ to, name, about }) => (
          <li key={to}>
            <Link to={to} className="group py-4 flex items-center justify-between gap-4">
              <span className="min-w-0">
                <span className="block font-semibold text-neutral-dark group-hover:text-primary transition-colors">{t(name)}</span>
                <span className="block text-sm text-muted">{t(about)}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
};

/** Inicio de la administración: los trabajadores que esperan verificación y la entrada a cada panel */
const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Sube con «Reintentar» y vuelve a lanzar la carga
  const [attempt, setAttempt] = useState(0);

  // 1. Cargar lista de pendientes al montar
  useEffect(() => {
    const fetchPendingWorkers = async () => {
      try {
        const { data } = await api.get('/admin/workers/pending/');
        
        // Handle paginated response or direct array
        const workersArray = data?.results || data?.data || data;
        setWorkers(Array.isArray(workersArray) ? workersArray : []);
      } catch (err) {
        console.error("Error fetching admin data:", err);
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          navigate('/login'); 
        } else {
          setLoadFailed(true);
        }
        setWorkers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingWorkers();
  }, [navigate, attempt]);

  const retry = () => {
    setLoading(true);
    setLoadFailed(false);
    setAttempt((n) => n + 1);
  };

  // 2. Manejar la acción de Aprobar
  const handleApprove = async (workerId) => {
    const originalWorkers = [...workers];
    setWorkers(prev => prev.filter(w => w.id !== workerId));

    try {
      await api.post(`/admin/workers/${workerId}/approve/`);
      toast.success(t('admin.approveSuccess'));
    } catch (err) {
      console.error("Error aprobando:", err);
      setWorkers(originalWorkers);
      toast.error(t('admin.approveError'));
    }
  };

  return (
    <Page width="form">
      <PageHeader
        backTo={null}
        title={t('admin.dashboardTitle')}
      />

      <div className="space-y-6">
        {loading ? (
          <Loading className="py-16" />
        ) : loadFailed ? (
          <Alert action={<Button variant="secondary" className="px-4" onClick={retry}>{t('common.retry')}</Button>}>
            {t('admin.loadError')}
          </Alert>
        ) : workers.length === 0 ? (
          <EmptyState title={t('admin.emptyStateTitle')}>{t('admin.emptyStateBody')}</EmptyState>
        ) : (
          <Card title={t('admin.pendingRequests', { count: workers.length })} description={t('admin.verifyDescription')}>
            <ul className="divide-y divide-line border-t border-line -mb-4 sm:-mb-6">
              {workers.map((worker) => (
                <PendingWorker key={worker.id} worker={worker} onApprove={handleApprove} t={t} />
              ))}
            </ul>
          </Card>
        )}
        <Panels />
      </div>
    </Page>
  );
};

export default AdminDashboard;
