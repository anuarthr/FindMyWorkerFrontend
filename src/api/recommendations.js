import api from './axios';

/**
 * Busca trabajadores con la estrategia híbrida del backend, que suma el parecido
 * del texto, el oficio, la calificación y, si se conoce la ubicación, la cercanía.
 * @param {Object} params - Parámetros de búsqueda
 * @param {string} params.searchQuery - Texto de búsqueda en lenguaje natural
 * @param {number} [params.lat] - Latitud del usuario
 * @param {number} [params.lon] - Longitud del usuario
 * @param {string} [params.language] - Idioma de búsqueda: 'es' (solo español soportado)
 * @param {string} [params.serviceCategory] - Categoría de servicio/profesión
 * @param {number} [params.maxDistanceKm] - Radio máximo en km
 * @param {number} [params.page] - Número de página
 * @param {number} [params.pageSize] - Tamaño de página
 * @returns {Promise<Object>} Resultados con workers y metadata
 */
export const searchWorkers = async ({
  searchQuery,
  lat,
  lon,
  serviceCategory,
  maxDistanceKm = 50,
  page = 1,
  pageSize = 10
}) => {
  try {
    // El backend sólo soporta language="es" — "en" devuelve 400. Forzamos 'es'
    // por defensa: el parámetro `language` ya no se acepta desde el caller
    // para evitar errores silenciosos.
    const hasLocation = lat != null && lon != null;

    const body = {
      query: searchQuery,
      language: 'es',
      // También sin ubicación: la cercanía suma 0, pero el oficio y la calificación
      // ordenan mejor que el texto solo (medido en users/search_eval/README.md del backend).
      strategy: 'hybrid',
      top_n: Math.min(pageSize, 20),
      ...(serviceCategory && { profession: serviceCategory }),
      ...(hasLocation && {
        latitude: lat,
        longitude: lon,
        max_distance_km: maxDistanceKm
      })
    };

    const response = await api.post('/users/workers/recommend/', body);
    
    return {
      count: response.data.total_results || 0,
      next: page * pageSize < (response.data.total_results || 0) ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      results: response.data.recommendations || [],
      processed_query: response.data.processed_query,
      strategy_used: response.data.strategy_used,
      performance_ms: response.data.performance_ms,
      // Identifica la búsqueda: lo usan el clic en un resultado y la orden que salga de ella.
      log_id: response.data.log_id || null
    };
  } catch (error) {
    const status = error.response?.status;
    
    // 503 = Sistema de IA no disponible → Fallback a búsqueda básica
    if (status === 503) {
      console.warn('🔄 IA no disponible, fallback a búsqueda básica');
      return {
        count: 0,
        next: null,
        previous: null,
        results: [],
        fallback_mode: true,
        ai_unavailable: true,
        message: 'Sistema de recomendaciones IA temporalmente no disponible'
      };
    }
    
    console.error('Error en búsqueda de recomendaciones:', error);
    
    if (status === 400) {
      const data = error.response.data;
      const errorMsg = data.language?.[0] || 
                       data.query?.[0] ||
                       data.error || 
                       'Parámetros de búsqueda inválidos';
      throw new Error(errorMsg);
    }
    
    throw error;
  }
};

/**
 * Registra que el cliente abrió un trabajador desde los resultados de una búsqueda.
 * Con estos clics el backend calcula el CTR y el MRR del uso real.
 * No se espera ni lanza errores: un clic que no llega solo resta una medición
 * y no debe frenar la navegación al perfil.
 * @param {string|null} logId - log_id de la búsqueda (viene en su respuesta)
 * @param {number} workerId - id del trabajador en los resultados
 */
export const recordRecommendationClick = (logId, workerId) => {
  if (!logId || workerId == null) return;

  api
    .post(`/users/workers/recommend/${logId}/click/`, { worker_id: workerId })
    .catch((error) => {
      console.warn('No se pudo registrar el clic en el resultado:', error.response?.status ?? error.message);
    });
};

/**
 * Verifica el estado de salud del modelo de recomendaciones
 * @returns {Promise<Object>} Estado del modelo (trained, corpus_size, etc.)
 */
export const getRecommendationHealth = async () => {
  try {
    const response = await api.get('/users/workers/recommendation-health/');
    const data = response.data;
    
    return {
      ...data,
      trained: data.status === 'ready',
      backend_ready: true,
      available: true
    };
  } catch (error) {
    const status = error.response?.status;
    
    // 503 = Sistema temporalmente no disponible (NO es un error crítico)
    if (status === 503) {
      const data = error.response?.data || {};
      console.warn('🔄 Sistema de IA temporalmente no disponible:', data.recommendations?.join('; '));
      
      return {
        status: data.status || 'not_trained',
        model_trained: false,
        trained: false,
        corpus_size: data.corpus_size || 0,
        vocabulary_size: 0,
        backend_ready: true,
        available: false,
        reason: data.recommendations?.[0] || 'Modelo no entrenado'
      };
    }
    
    // Otros errores (404, network, etc.)
    if (status !== 404) {
      console.error('Error al verificar salud del modelo:', error);
    }
    
    return {
      status: status === 404 ? 'endpoint_not_ready' : 'unknown',
      model_trained: false,
      trained: false,
      corpus_size: 0,
      vocabulary_size: 0,
      backend_ready: status !== 404,
      available: false
    };
  }
};

/**
 * Obtiene métricas de uso del sistema de recomendaciones (solo admin)
 * @param {number} [days=30] - Días hacia atrás para analizar
 * @returns {Promise<Object>} Métricas y queries más buscadas (incluye breakdown por idioma)
 */
export const getRecommendationAnalytics = async (days = 30) => {
  try {
    const response = await api.get('/users/recommendation-analytics/', {
      params: { days }
    });
    return response.data;
  } catch (error) {
    console.error('Error al obtener analytics de recomendaciones:', error);
    throw error;
  }
};
