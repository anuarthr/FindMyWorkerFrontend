/**
 * Página de búsqueda semántica de trabajadores con IA
 * Permite buscar trabajadores usando búsqueda semántica con modelo de recomendación
 * @module pages/SearchWorkers
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import ProblemIntake from '../components/recommendations/ProblemIntake';
import SearchBar from '../components/recommendations/SearchBar';
import WorkerRecommendationList from '../components/recommendations/WorkerRecommendationList';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Page, PageHeader } from '../components/ui/Page';
import { useProblemIntake } from '../hooks/useProblemIntake';
import { useRecommendationSearch } from '../hooks/useRecommendationSearch';

/**
 * Componente principal de búsqueda de trabajadores
 * Maneja búsqueda semántica, filtros, paginación y polling del estado del modelo
 */
const SearchWorkers = () => {
  const { t } = useTranslation();
  const {
    results,
    logId,
    loading,
    error,
    modelStatus,
    pagination,
    search,
    clearResults,
    checkModelHealth
  } = useRecommendationSearch();

  const [currentQuery, setCurrentQuery] = useState('');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [currentFilters, setCurrentFilters] = useState({});

  // «Cuéntame qué pasa» (IA-02); solo se muestra si el backend tiene el endpoint.
  const intake = useProblemIntake();
  // Ubicación y radio elegidos en el buscador: la búsqueda desde la tarjeta usa los mismos.
  const [searchContext, setSearchContext] = useState({ location: null, maxDistanceKm: 50 });
  const resultsRef = useRef(null);
  const scrollToResultsRef = useRef(false);

  // Constantes
  const POLLING_INTERVAL_MS = 30000;

  // Determinar si se debe hacer polling
  const shouldPoll = !modelStatus.trained && modelStatus.backend_ready !== false;

  // Polling para verificar si el modelo se entrena
  useEffect(() => {
    if (!shouldPoll) return;

    const interval = setInterval(checkModelHealth, POLLING_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [shouldPoll, checkModelHealth]);

  // Handlers
  const handleSearch = useCallback((query, location, filters) => {
    setCurrentQuery(query);
    setCurrentLocation(location);
    setCurrentFilters(filters);
    search(query, location, { ...filters, page: 1 });
  }, [search]);

  const handleIntakeSearch = useCallback((query, profession) => {
    scrollToResultsRef.current = true;
    handleSearch(query, searchContext.location, {
      serviceCategory: profession,
      maxDistanceKm: searchContext.maxDistanceKm,
    });
  }, [handleSearch, searchContext]);

  // Los resultados salen debajo del buscador, fuera de la vista desde la tarjeta: cuando esa
  // búsqueda empieza (o falla sin empezar) se baja hasta ellos. Antes no hay nada que mostrar.
  useEffect(() => {
    if (!scrollToResultsRef.current || !(loading || error)) return;
    scrollToResultsRef.current = false;
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [loading, error]);

  const handlePageChange = useCallback((newPage) => {
    if (!currentQuery) return;
    search(currentQuery, currentLocation, { ...currentFilters, page: newPage });
  }, [currentQuery, currentLocation, currentFilters, search]);

  const handleRetry = useCallback(() => {
    clearResults();
    if (currentQuery) {
      search(currentQuery, currentLocation, currentFilters);
    }
  }, [currentQuery, currentLocation, currentFilters, search, clearResults]);

  // Sistema de búsqueda caído (503): se ofrece el panel, que filtra sin él
  const isAIUnavailable = modelStatus.available === false;
  const hasIntake = intake.status === 'available';

  if (isAIUnavailable) {
    return (
      <Page>
        <PageHeader backTo={null} title={t('search.title')} />
        <EmptyState
          title={t('search.aiUnavailable')}
          action={<Button to="/dashboard">{t('search.backToDashboard')}</Button>}
        >
          {t('search.aiUnavailableDesc')}
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader backTo={null} title={t('search.title')} />

      <div className={hasIntake ? 'grid gap-4 lg:grid-cols-[3fr_2fr] items-start' : 'max-w-2xl'}>
        {/* «Cuéntame qué pasa»: el cliente describe el problema y la IA arma la búsqueda */}
        {hasIntake && (
          <ProblemIntake
            intake={intake}
            onSearch={handleIntakeSearch}
            searchDisabled={!modelStatus.trained}
            searching={loading}
            hasLocation={Boolean(searchContext.location)}
          />
        )}
        <SearchBar
          onSearch={handleSearch}
          loading={loading}
          modelStatus={modelStatus}
          onContextChange={setSearchContext}
          secondary={hasIntake}
        />
      </div>

      {/* Errores y resultados; la búsqueda desde «Cuéntame qué pasa» se desplaza hasta aquí */}
      <div ref={resultsRef} className="scroll-mt-20 pt-8">
        {error ? (
          <Alert action={<Button variant="secondary" className="px-4" onClick={handleRetry}>{t('common.retry')}</Button>}>
            {error}
          </Alert>
        ) : currentQuery && (
          <WorkerRecommendationList
            results={results}
            logId={logId}
            loading={loading}
            query={currentQuery}
            pagination={pagination}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </Page>
  );
};

export default SearchWorkers;
