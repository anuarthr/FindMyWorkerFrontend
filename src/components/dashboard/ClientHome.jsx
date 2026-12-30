import { lazy, Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import FiltersSidebar from './FiltersSidebar';
import WorkerCard from './WorkerCard';
import { EMPTY_FILTERS, countFilters } from './workerFilters';
import { WorkerGridSkeleton } from '../common/Skeletons';
import OpenOrders from '../orders/OpenOrders';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { controlClass } from '../ui/controlClass';
import EmptyState from '../ui/EmptyState';
import Loading from '../ui/Loading';
import { getWorkers } from '../../api/workers';
import { useAgentOn } from '../../hooks/useAgentOn';
import { savedConversation } from '../../utils/agentConversation';
import { loadClientLocation } from '../../utils/clientLocation';

// El mapa trae Leaflet, que pesa más que el resto del inicio: se baja al pedirlo
const WorkerMap = lazy(() => import('./WorkerMap'));

/**
 * Ubicación por defecto (Santa Marta, Colombia)
 */
const DEFAULT_LOCATION = { lat: 11.24079, lng: -74.19904 };

const NO_WORKERS = { workers: [], count: 0, hasMore: false, page: 1 };

/** Lista o mapa, como dos mitades de un mismo control */
const ViewToggle = ({ viewMode, onViewModeChange, t }) => (
  <div className="flex shrink-0 rounded-lg border border-line-strong bg-surface p-0.5" role="group" aria-label={t('clientHome.viewLabel')}>
    {[['list', t('clientHome.viewList')], ['map', t('clientHome.viewMap')]].map(([mode, label]) => (
      <button
        key={mode}
        type="button"
        onClick={() => onViewModeChange(mode)}
        aria-pressed={viewMode === mode}
        className={`min-h-11 px-4 rounded-md text-sm font-semibold transition-colors ${
          viewMode === mode ? 'bg-neutral-dark text-white' : 'text-neutral-dark hover:bg-neutral-light/50'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
);

const ClientHome = ({ user }) => {
  const { t } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [refetchKey, setRefetchKey] = useState(0);

  // Las páginas cargadas hasta ahora, una detrás de otra
  const [{ workers, count, hasMore, page }, setList] = useState(NO_WORKERS);
  const [loadingMore, setLoadingMore] = useState(false);
  // Con qué se pidió la lista que se ve, para pedir igual la página siguiente
  const searched = useRef(null);
  const [userLocation, setUserLocation] = useState(null);
  const hasAssistant = useAgentOn();

  const handleRetry = useCallback(() => {
    setFetchError(false);
    setRefetchKey(k => k + 1);
  }, []);

  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
    search: '',
    sortBy: '-average_rating',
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
      searched.current = activeFilters;

      try {
        const first = await getWorkers(activeFilters);
        if (cancelled) return;
        setList({ ...first, page: 1 });
      } catch {
        if (cancelled) return;
        setFetchError(true);
        setList(NO_WORKERS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchWorkers();

    return () => { cancelled = true; };
  }, [filters, refetchKey, userLocation]);

  const handleLoadMore = async () => {
    const asked = searched.current;
    setLoadingMore(true);
    try {
      const next = await getWorkers(asked, page + 1);
      // Si entre tanto cambiaron los filtros, esta página ya no es de la lista que se ve
      if (searched.current === asked) {
        setList((prev) => {
          // Quien cambió de puesto entre una petición y otra puede volver a venir
          const shown = new Set(prev.workers.map((worker) => worker.id));
          return { ...next, workers: [...prev.workers, ...next.workers.filter((worker) => !shown.has(worker.id))], page: page + 1 };
        });
      }
    } catch {
      toast.error(t('clientHome.loadMoreError'));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSearchChange = useCallback((e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
  }, []);

  const handleOpenSidebar = useCallback(() => setIsSidebarOpen(true), []);
  const handleCloseSidebar = useCallback(() => setIsSidebarOpen(false), []);

  // Desde 1024 px los filtros son una columna fija: si la pantalla crece con la
  // ventana de filtros abierta (girar una tableta), se cierra.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e) => { if (e.matches) setIsSidebarOpen(false); };
    desktop.addEventListener('change', handleChange);
    return () => desktop.removeEventListener('change', handleChange);
  }, []);

  const userName = user?.first_name || t('clientHome.visitor');

  const activeFilters = countFilters(filters);

  return (
    <div className="space-y-10">
      {/* Saludo y camino principal: contar el problema con sus palabras */}
      <section>
        <h1 className="text-2xl sm:text-3xl font-bold text-neutral-dark">{t('clientHome.greeting', { name: userName })}</h1>
        <p className="mt-2 text-muted max-w-prose">{t('clientHome.intakeHint')}</p>
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <Button to="/search-workers">{t('clientHome.intakeCta')}</Button>
          {hasAssistant && (
            <Button variant="secondary" to="/assistant">
              {t(savedConversation(user?.id) ? 'clientHome.assistantResume' : 'clientHome.assistantCta')}
            </Button>
          )}
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
          {t('clientHome.helpHint')}
          <Link to="/help" className="inline-flex items-center min-h-11 font-semibold text-primary hover:underline underline-offset-4">
            {t('clientHome.helpLink')}
          </Link>
        </p>
      </section>

      <OpenOrders isClient />

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <FiltersSidebar
          filters={filters}
          setFilters={setFilters}
          isOpen={isSidebarOpen}
          onClose={handleCloseSidebar}
          resultCount={count}
        />

        <section className="flex-1 w-full min-w-0" aria-labelledby="workers-heading">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="workers-heading" className="text-xl font-bold text-neutral-dark">{t('clientHome.workersHeading')}</h2>
            <span className="text-sm text-muted whitespace-nowrap" aria-live="polite">
              {!loading && !fetchError && t('clientHome.resultsCount', { count })}
            </span>
          </div>

          {/* Buscador por nombre u oficio, filtros (por debajo de 1024 px) y vista */}
          <div className="mt-3 mb-4 flex flex-col sm:flex-row gap-3">
            <label className="relative flex-1 min-w-0">
              <span className="sr-only">{t('clientHome.searchPlaceholder')}</span>
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} aria-hidden="true" />
              <input
                type="search"
                placeholder={t('clientHome.searchPlaceholder')}
                value={filters.search}
                onChange={handleSearchChange}
                className={controlClass(false, 'pl-10')}
              />
            </label>
            <div className="flex justify-between gap-3">
              <Button variant="secondary" icon={SlidersHorizontal} onClick={handleOpenSidebar} className="lg:hidden px-4">
                {activeFilters > 0
                  ? t('clientHome.filtersCount', { count: activeFilters })
                  : t('filtersSidebar.title')}
              </Button>
              <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} t={t} />
            </div>
          </div>

          <div aria-busy={loading || undefined} className={loading && workers.length > 0 ? 'opacity-60 transition-opacity' : ''}>
            {fetchError ? (
              <Alert
                title={t('clientHome.loadErrorTitle')}
                action={<Button variant="secondary" className="px-4" onClick={handleRetry}>{t('common.retry')}</Button>}
              >
                {t('clientHome.loadErrorText')}
              </Alert>
            ) : viewMode === 'map' ? (
              <>
                <div className="h-[60vh] min-h-[22rem] rounded-xl overflow-hidden border border-line bg-neutral-light">
                  <Suspense fallback={<Loading className="h-full" />}>
                    <WorkerMap workers={workers} userLocation={userLocation} />
                  </Suspense>
                </div>
                <p className="mt-2 text-sm text-muted">{t('workerMap.areaNote')}</p>
              </>
            ) : loading && workers.length === 0 ? (
              <WorkerGridSkeleton />
            ) : workers.length === 0 ? (
              <EmptyState
                title={activeFilters > 0 || filters.search ? t('clientHome.noWorkers') : t('clientHome.noWorkersYet')}
                action={(activeFilters > 0 || filters.search) && (
                  <Button variant="secondary" onClick={() => setFilters((prev) => ({ ...prev, ...EMPTY_FILTERS, search: '' }))}>
                    {t('filtersSidebar.clear')}
                  </Button>
                )}
              />
            ) : (
              <ul className="grid md:grid-cols-2 gap-4">
                {workers.map((worker) => <WorkerCard key={worker.id} worker={worker} />)}
              </ul>
            )}
            {hasMore && !fetchError && (
              <div className="mt-5">
                <Button variant="secondary" onClick={handleLoadMore} loading={loadingMore} disabled={loading}>
                  {t('clientHome.loadMore')}
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ClientHome;
