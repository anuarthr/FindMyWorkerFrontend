import api from './axios';

/**
 * Servicio de trabajadores - maneja todas las operaciones relacionadas con trabajadores
 */

/**
 * Obtiene lista de trabajadores con filtros aplicados
 * @param {Object} filters - Filtros de búsqueda
 * @param {number} filters.minPrice - Precio mínimo
 * @param {number} filters.maxPrice - Precio máximo
 * @param {number} filters.minRating - Rating mínimo
 * @param {string} filters.search - Texto de búsqueda
 * @param {string} filters.category - Categoría/profesión
 * @param {Object} filters.userLocation - Ubicación del usuario
 * @param {number} filters.radius - Radio de búsqueda en km
 * @param {string} filters.sortBy - Campo para ordenar
 * @param {number} [page=1] - El backend los manda de diez en diez
 * @returns {Promise<{workers: Array, count: number, hasMore: boolean}>} Esa página, cuántos hay en total y si quedan más
 */
/**
 * Limpia objeto removiendo propiedades undefined
 * @param {Object} obj - Objeto a limpiar
 * @returns {Object} Objeto sin propiedades undefined
 */
const cleanParams = (obj) => {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined)
  );
};

export const getWorkers = async (filters, page = 1) => {
  const params = cleanParams({
    // Solo enviar min_price si es mayor a 0 para no filtrar trabajadores sin precio
    min_price: filters.minPrice > 0 ? filters.minPrice : undefined,
    max_price: filters.maxPrice || undefined,
    min_rating: filters.minRating > 0 ? filters.minRating : undefined,
    search: filters.search || undefined,
    profession: filters.category || undefined,
    lat: filters.userLocation?.lat,
    lng: filters.userLocation?.lng,
    // Solo enviar radio si hay ubicación disponible
    radius: filters.userLocation ? (filters.radius || 20) : undefined,
    ordering: filters.sortBy || undefined,
    // Toggle "Solo verificados" del sidebar — el backend acepta is_verified=true.
    is_verified: filters.verifiedOnly ? 'true' : undefined,
    page: page > 1 ? page : undefined,
  });

  // Propagar el error para que el componente pueda mostrarlo
  const { data } = await api.get('/workers/', { params });

  return { workers: data.results, count: data.count, hasMore: Boolean(data.next) };
};

/**
 * Obtiene los detalles completos de un trabajador específico
 * @param {number} id - ID del trabajador
 * @returns {Promise<Object|null>} Detalles del trabajador o null si hay error
 */
export const getWorkerById = async (id) => {
  try {
    const response = await api.get(`/workers/${id}/`);
    return response.data;
  } catch (error) {
    console.error(`Error al obtener trabajador ${id}:`, error);
    // Retornar null en caso de error para manejo en componentes
    return null;
  }
};
