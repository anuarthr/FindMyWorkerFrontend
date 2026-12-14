import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { CheckCircle, MapPin, MapPinOff, UserCheck, Loader2, BarChart2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AppNavbar from '../../components/common/AppNavbar';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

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
  }, [navigate]);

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

  // El header de página y el navbar siempre se renderizan; el spinner
  // sólo reemplaza al contenido. Antes el loading devolvía un layout
  // completamente distinto (sin navbar), por lo que al volver desde
  // /admin/dashboard el header desaparecía durante la carga inicial.

  return (
    <div className="min-h-screen bg-neutral-light">
      <AppNavbar />
      <div className="max-w-5xl mx-auto p-4 pb-24 md:p-8">
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-neutral-dark">{t('admin.dashboardTitle')}</h1>
            <p className="text-neutral-dark/70 mt-1">{t('admin.dashboardSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="self-start min-h-11 px-4 flex items-center gap-2 bg-surface border border-neutral-dark/20 hover:bg-neutral-light/50 text-neutral-dark rounded-lg text-sm font-semibold transition-colors cursor-pointer shrink-0"
          >
            <BarChart2 size={16} aria-hidden="true" />
            {t('admin.metricsBtn')}
          </button>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-primary" size={40} aria-hidden="true" />
          </div>
        ) : loadFailed ? (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg">
            {t('admin.loadError')}
          </div>
        ) : (
          <section className="bg-surface rounded-xl border border-neutral-dark/10">
            <h2 className="p-4 sm:px-6 font-bold text-lg text-neutral-dark border-b border-neutral-dark/10">
              {t('admin.pendingRequests')}
              <span className="ml-2 text-sm font-semibold text-neutral-dark/60">({workers.length})</span>
            </h2>

            {workers.length === 0 ? (
              <div className="p-10 text-center">
                <UserCheck size={40} className="mx-auto mb-3 text-neutral-dark/25" aria-hidden="true" />
                <p className="font-semibold text-neutral-dark">{t('admin.emptyStateTitle')}</p>
                <p className="text-sm text-neutral-dark/65 mt-1">{t('admin.emptyStateBody')}</p>
              </div>
            ) : (
              <ul className="divide-y divide-neutral-dark/10">
                {workers.map((worker) => {
                  const LocationIcon = worker.latitude ? MapPin : MapPinOff;
                  return (
                    <li key={worker.id} className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <img src={getAvatarUrl(worker.user)} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />
                        <div className="min-w-0">
                          <p className="font-bold text-neutral-dark break-words">
                            {getFullName(worker.user, worker.user?.email || t('workerCard.defaultName'))}
                          </p>
                          <p className="text-sm font-semibold text-primary">{getProfessionLabel(t, worker.profession)}</p>
                          <p className="text-sm text-neutral-dark/75 mt-1">{worker.bio || t('workerCard.defaultBio')}</p>
                          <p className="text-sm text-neutral-dark/65 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span>{worker.hourly_rate > 0 ? t('admin.ratePerHour', { rate: formatHourlyRate(worker.hourly_rate) }) : t('admin.noRate')}</span>
                            <span>{t('admin.yearsExperience', { count: worker.years_experience || 0 })}</span>
                            <span className="inline-flex items-center gap-1">
                              <LocationIcon size={14} aria-hidden="true" />
                              {worker.latitude ? t('admin.statusDefined') : t('admin.statusPending')}
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApprove(worker.id)}
                        className="w-full md:w-auto min-h-11 px-5 bg-green-700 hover:bg-green-800 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                      >
                        <CheckCircle size={16} aria-hidden="true" />
                        {t('admin.approveBtn')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
