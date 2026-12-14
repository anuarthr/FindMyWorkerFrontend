import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, List, Map as MapIcon, SlidersHorizontal, MessageSquareText, AlertCircle, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkerMap from './WorkerMap';
import FiltersSidebar from './FiltersSidebar';
import WorkerCard from './WorkerCard';
import ClientOrders from './ClientOrders';
import { WorkerGridSkeleton } from '../common/Skeletons';
import { getWorkers } from '../../api/workers';
import { loadClientLocation } from '../../utils/clientLocation';

/**
 * Ubicación por defecto (Santa Marta, Colombia)
 */
const DEFAULT_LOCATION = { lat: 11.24079, lng: -74.19904 };

/**
 * Saludo y camino principal: contar el problema con sus palabras.
 */
const IntakeEntry = ({ userName, t }) => (
  <section className="bg-surface border border-neutral-dark/10 rounded-xl p-5 sm:p-8">
    <h1 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-dark">
      {t('clientHome.greeting', { name: userName })}
    </h1>
    <p className="mt-2 text-neutral-dark/75 max-w-2xl leading-relaxed">
      {t('clientHome.intakeHint')}
    </p>
    <Link
      to="/search-workers"
      className="mt-5 inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-11 bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-3 rounded-lg transition-colors"
    >
      <MessageSquareText size={18} aria-hidden="true" />
      {t('clientHome.intakeCta')}
    </Link>
  </section>
);

/**
 * Selector de vista: lista o mapa
 */
const ViewToggle = ({ viewMode, onViewModeChange, t }) => {
  const button = (mode, Icon, label) => (
    <button
      type="button"
      onClick={() => onViewModeChange(mode)}
      aria-pressed={viewMode === mode}
      aria-label={label}
      title={label}
      className={`w-11 h-11 flex items-center justify-center rounded-md cursor-pointer transition-colors ${
        viewMode === mode ? 'bg-surface text-primary shadow-sm' : 'text-neutral-dark/50 hover:text-neutral-dark'
      }`}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );

  return (
    <div className="flex bg-neutral-light p-0.5 rounded-lg shrink-0">
      {button('list', List, t('clientHome.viewList'))}
      {button('map', MapIcon, t('clientHome.viewMap'))}
    </div>
  );
};

const ClientHome = ({ user }) => {
  const { t } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [refetchKey, setRefetchKey] = useState(0);

  const [workers, setWorkers] = useState([]);
  const [userLocation, setUserLocation] = useState(null);

  const handleRetry = useCallback(() => {
    setFetchError(false);
    setRefetchKey(k => k + 1);
  }, []);

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    minPrice: 0,
    maxPrice: 200000,
    minRating: 0,
    sortBy: '-average_rating',
    verifiedOnly: false,
  });

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        () => {
          setUserLocation(DEFAULT_LOCATION);
        }
      );
    } else {
      setUserLocation(DEFAULT_LOCATION);
    }
  }, []);

  useEffect(() => {
    // Flag para ignorar el resultado si el efecto se re-ejecutó antes de que respondiera
    let cancelled = false;

    const fetchWorkers = async () => {
      setLoading(true);
      setFetchError(false);

      // Prioridad de ubicación: la guardada por el cliente en su perfil
      // (UserProfile → LocationPicker → localStorage). Si no hay, usa la
      // del GPS detectada al abrir el dashboard. El backend ordena por
      // distancia cuando recibe lat/lng + radius.
      const saved = loadClientLocation();
      const locationForSearch = saved
        ? { lat: saved.lat, lng: saved.lng }
        : userLocation;
      const radiusForSearch = saved?.radiusKm
        ?? (userLocation ? 50 : undefined);

      const activeFilters = {
        ...filters,
        userLocation: locationForSearch,
        radius: radiusForSearch,
      };

      try {
        const data = await getWorkers(activeFilters);
        if (cancelled) return;
        setWorkers(Array.isArray(data) ? data : []);
      } catch {
        if (cancelled) return;
        setFetchError(true);
        setWorkers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchWorkers();

    return () => { cancelled = true; };
  }, [filters, refetchKey, userLocation]);

  const handleSearchChange = useCallback((e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
  }, []);

  const handleOpenSidebar = useCallback(() => setIsSidebarOpen(true), []);
  const handleCloseSidebar = useCallback(() => setIsSidebarOpen(false), []);

  // Desde 1024 px los filtros son una columna fija: si la ventana crece con el
  // panel abierto (girar una tableta), se cierra para no quedar abierto sin botón.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e) => { if (e.matches) setIsSidebarOpen(false); };
    desktop.addEventListener('change', handleChange);
    return () => desktop.removeEventListener('change', handleChange);
  }, []);

  const userName = user?.first_name || t('clientHome.visitor');

  return (
    <div className="space-y-6 pb-10">

      <IntakeEntry userName={userName} t={t} />

      {/* ÁREA PRINCIPAL */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* Filtros: columna en escritorio, panel lateral en el teléfono */}
        <FiltersSidebar
          filters={filters}
          setFilters={setFilters}
          isOpen={isSidebarOpen}
          onClose={handleCloseSidebar}
          resultCount={workers.length}
        />

        {/* Lista */}
        <section className="flex-1 w-full min-w-0" aria-labelledby="workers-heading">
          <h2 id="workers-heading" className="sr-only">{t('clientHome.workersHeading')}</h2>

          {/* Barra: filtro por nombre u oficio, número de resultados y vista */}
          <div className="mb-4 bg-surface border border-neutral-dark/10 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <button
                type="button"
                onClick={handleOpenSidebar}
                aria-expanded={isSidebarOpen}
                className="lg:hidden w-11 h-11 shrink-0 flex items-center justify-center rounded-lg border border-neutral-dark/15 text-neutral-dark cursor-pointer"
                aria-label={t('filtersSidebar.title')}
              >
                <SlidersHorizontal size={18} aria-hidden="true" />
              </button>
              <label className="relative flex-1 min-w-0">
                <span className="sr-only">{t('clientHome.searchPlaceholder')}</span>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-dark/45" size={18} aria-hidden="true" />
                <input
                  type="search"
                  placeholder={t('clientHome.searchPlaceholder')}
                  value={filters.search}
                  onChange={handleSearchChange}
                  className="w-full h-11 pl-10 pr-3 rounded-lg border border-neutral-dark/15 bg-surface text-neutral-dark placeholder:text-neutral-dark/45 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-neutral-dark whitespace-nowrap" aria-live="polite">
                {t('clientHome.resultsCount', { count: workers.length })}
              </span>
              <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} t={t} />
            </div>
          </div>

          {/* Vistas */}
          <div className="min-h-[300px] relative">
            {/* Spinner overlay solo durante refetch; el primer fetch usa skeleton */}
            {loading && workers.length > 0 && (
               <div className="absolute inset-0 bg-surface/60 z-20 flex items-center justify-center">
                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
               </div>
            )}

            {viewMode === 'map' ? (
              <div className="h-[60vh] min-h-[360px] rounded-xl overflow-hidden border border-neutral-dark/10 bg-neutral-light">
                 <WorkerMap workers={workers} userLocation={userLocation} />
              </div>
            ) : loading && workers.length === 0 ? (
              <WorkerGridSkeleton count={6} />
            ) : fetchError ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <AlertCircle size={40} className="text-primary/50 mb-3" aria-hidden="true" />
                <p className="text-neutral-dark font-semibold mb-1">{t('clientHome.loadErrorTitle')}</p>
                <p className="text-neutral-dark/65 text-sm mb-4 max-w-sm">{t('clientHome.loadErrorText')}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="min-h-11 bg-primary hover:bg-primary-hover text-white font-semibold rounded-lg px-5 text-sm transition-colors cursor-pointer"
                >
                  {t('common.retry')}
                </button>
              </div>
            ) : !loading && workers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users size={40} className="text-neutral-dark/25 mb-3" aria-hidden="true" />
                <p className="text-neutral-dark font-semibold">{t('clientHome.noWorkers')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {workers.map(worker => (
                  <WorkerCard key={worker.id} worker={worker} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Solicitudes del cliente */}
      <div className="mt-12">
        <ClientOrders />
      </div>
    </div>
  );
};

export default ClientHome;
