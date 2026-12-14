/**
 * Página de búsqueda semántica de trabajadores con IA
 * Permite buscar trabajadores usando búsqueda semántica con modelo de recomendación
 * @module pages/SearchWorkers
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import ProblemIntake from '../components/recommendations/ProblemIntake';
import SearchBar from '../components/recommendations/SearchBar';
import WorkerRecommendationList from '../components/recommendations/WorkerRecommendationList';
import { useProblemIntake } from '../hooks/useProblemIntake';
import { useRecommendationSearch } from '../hooks/useRecommendationSearch';

/**
 * Estado del buscador, solo cuando todavía se está preparando: si está listo no
 * hay nada que avisar, y si no está disponible ya lo explica el aviso de la página.
 * @param {Object} modelStatus - Estado del modelo {trained, corpus_size, vocabulary_size, available}
 * @param {Function} t - Función de traducción
 */
const ModelStatusBadge = ({ modelStatus, t }) => {
  if (modelStatus.trained || modelStatus.available === false) return null;

  return (
    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
      {t('search.training')}
    </span>
  );
};

/**
 * Header de la página con navegación y estado del modelo
 * @param {Function} onBack - Callback para volver al dashboard
 * @param {Function} t - Función de traducción
 * @param {Object} modelStatus - Estado del modelo de recomendación
 */
const PageHeader = ({ onBack, t, modelStatus }) => (
  <div className="bg-surface border-b border-neutral-dark/10 sticky top-0 z-40">
    <div className="max-w-6xl mx-auto px-2 sm:px-4 h-16 flex items-center justify-between gap-3">
      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 shrink-0 flex items-center justify-center text-neutral-dark hover:text-primary hover:bg-neutral-light rounded-full transition-colors"
          title={t('common.backToDashboard')}
          aria-label={t('common.backToDashboard')}
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <h1 className="font-heading font-bold text-lg sm:text-xl text-neutral-dark truncate">
          {t('search.title')}
        </h1>
      </div>
      <ModelStatusBadge modelStatus={modelStatus} t={t} />
    </div>
  </div>
);

/**
 * Alerta de error con botón de reintentar
 * @param {string} error - Mensaje de error
 * @param {Function} onRetry - Callback para reintentar la búsqueda
 * @param {Function} t - Función de traducción
 */
const ErrorAlert = ({ error, onRetry, t }) => (
  <div className="bg-red-50 border border-red-200 p-4 rounded-lg flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="font-semibold text-red-800 text-sm mb-1">
        {t('common.error')}
      </p>
      <p className="text-red-700 text-sm">{error}</p>
    </div>
    <button
      type="button"
      onClick={onRetry}
      className="min-h-11 px-3 shrink-0 flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:text-red-900 transition-colors"
    >
      <RefreshCw size={16} aria-hidden="true" />
      {t('recommendations.retry')}
    </button>
  </div>
);

/**
 * Banner informativo cuando el sistema de IA no está disponible
 * @param {Function} onBackToDashboard - Callback para volver al dashboard
 * @param {Function} t - Función de traducción
 */
const AIUnavailableBanner = ({ onBackToDashboard, t }) => (
  <div className="bg-surface border border-neutral-dark/10 p-5 sm:p-6 rounded-xl">
    <div className="flex items-start gap-4">
      <Wrench size={28} className="text-secondary shrink-0" aria-hidden="true" />
      <div className="flex-1">
        <h2 className="font-bold text-neutral-dark text-lg mb-2">
          {t('search.systemPreparingTitle')}
        </h2>
        <p className="text-neutral-dark text-sm mb-3">
          {t('search.systemPreparingMessage')}
        </p>
        <p className="text-neutral-dark/75 text-sm mb-4">
          {t('search.systemPreparingAction')}
        </p>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="min-h-11 px-4 bg-primary text-white hover:bg-primary-hover rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t('search.backToDashboard')}
        </button>
      </div>
    </div>
  </div>
);

/**
 * Componente principal de búsqueda de trabajadores
 * Maneja búsqueda semántica, filtros, paginación y polling del estado del modelo
 */
const SearchWorkers = () => {
  const { t } = useTranslation();  
  const navigate = useNavigate();
  const { user } = useAuth();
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

  // Redirigir si no es cliente
  useEffect(() => {
    if (user && user.role !== 'CLIENT') {
      navigate('/dashboard');
    }
  }, [user, navigate]);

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
    if (!currentQuery || !currentLocation) return;
    search(currentQuery, currentLocation, { ...currentFilters, page: newPage });
  }, [currentQuery, currentLocation, currentFilters, search]);

  const handleRetry = useCallback(() => {
    clearResults();
    if (currentQuery && currentLocation) {
      search(currentQuery, currentLocation, currentFilters);
    }
  }, [currentQuery, currentLocation, currentFilters, search, clearResults]);

  const handleBackToDashboard = () => navigate('/dashboard');

  // Verificar si hay resultados o está cargando
  const hasResults = useMemo(() => 
    results.length > 0 || loading,
    [results.length, loading]
  );

  // Verificar si el sistema de IA está no disponible
  const isAIUnavailable = modelStatus.available === false;

  return (
    <div className="min-h-screen bg-neutral-light">
      <PageHeader 
        onBack={handleBackToDashboard} 
        t={t} 
        modelStatus={modelStatus} 
      />

      {/* pb-20 en el teléfono: espacio para el botón de la bandeja de chats */}
      <main className="max-w-6xl mx-auto px-4 pt-6 pb-20 sm:pt-8 md:pb-8 space-y-6 sm:space-y-8">
        {/* Mostrar banner informativo si el sistema no está disponible */}
        {isAIUnavailable && (
          <AIUnavailableBanner 
            onBackToDashboard={handleBackToDashboard} 
            t={t} 
          />
        )}

        {/* «Cuéntame qué pasa»: el cliente describe el problema y la IA arma la búsqueda */}
        {!isAIUnavailable && intake.status === 'available' && (
          <ProblemIntake
            intake={intake}
            onSearch={handleIntakeSearch}
            searchDisabled={!modelStatus.trained}
            searching={loading}
            hasLocation={Boolean(searchContext.location)}
          />
        )}

        {/* Mostrar barra de búsqueda solo si el sistema está disponible */}
        {!isAIUnavailable && (
          <SearchBar
            onSearch={handleSearch}
            loading={loading}
            modelStatus={modelStatus}
            onContextChange={setSearchContext}
          />
        )}

        {/* Errores y resultados; la búsqueda desde «Cuéntame qué pasa» se desplaza hasta aquí */}
        <div ref={resultsRef} className="scroll-mt-20 space-y-8">
          {/* Mostrar errores (solo si no es el banner de no disponible) */}
          {!isAIUnavailable && error && (
            <ErrorAlert error={error} onRetry={handleRetry} t={t} />
          )}

          {/* Mostrar resultados */}
          {!isAIUnavailable && hasResults && (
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
      </main>
    </div>
  );
};

export default SearchWorkers;
