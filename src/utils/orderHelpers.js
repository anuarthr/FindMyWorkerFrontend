/**
 * Funciones auxiliares para gestión de órdenes de servicio
 * Proporciona utilidades para formateo de estado, fechas y manejo de errores
 * @module utils/orderHelpers
 */

/**
 * Obtiene etiqueta de estado localizada para una orden
 * @param {string} status - Estado de la orden (PENDING, ACCEPTED, IN_ESCROW, COMPLETED, CANCELLED)
 * @param {Function} t - Función de traducción i18next
 * @returns {string} Etiqueta de estado localizada
 * @example getStatusLabel('PENDING', t) // "Pendiente" o "Pending"
 */
export const getStatusLabel = (status, t) => {
  const statusMap = {
    'PENDING': t('orderStatus.pending'),
    'ACCEPTED': t('orderStatus.accepted'),
    'IN_ESCROW': t('orderStatus.inEscrow'),
    'COMPLETED': t('orderStatus.completed'),
    'CANCELLED': t('orderStatus.cancelled')
  };
  return statusMap[status] || status;
};

/**
 * Indica si en la orden todavía se pueden registrar, corregir y aprobar horas
 * (los mismos estados que acepta el backend)
 * @param {string} status - Estado de la orden
 * @returns {boolean}
 */
export const isOrderOpen = (status) => ['ACCEPTED', 'IN_ESCROW'].includes(status);

/**
 * Locale para fechas según el idioma de la interfaz
 * @param {string} language - Idioma de i18next
 * @returns {string}
 */
export const getDateLocale = (language) => (language?.startsWith('en') ? 'en-US' : 'es-CO');

/**
 * Formatea un día sin hora (AAAA-MM-DD). `new Date('2026-12-12')` es medianoche
 * en UTC, que en Colombia todavía es el día 11: por eso se construye en hora local.
 * @param {string} day - Día en formato AAAA-MM-DD
 * @param {string} language - Idioma de i18next
 * @returns {string}
 * @example formatDay('2026-12-12', 'es') // "12 de dic de 2026"
 */
export const formatDay = (day, language) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(getDateLocale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

/**
 * Día de hoy en Colombia (AAAA-MM-DD), el mismo que usa el backend para
 * rechazar horas futuras
 * @returns {string}
 */
export const getTodayInColombia = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

/**
 * Extrae mensaje de error legible de respuesta de API
 * Maneja diferentes estructuras de error del backend
 * @param {Object} error - Objeto de error de Axios con respuesta
 * @param {string} fallbackMessage - Mensaje por defecto si falla la extracción
 * @returns {string} Mensaje de error extraído o fallback
 * @example extractErrorMessage(axiosError, 'Error desconocido') // "No tienes permisos"
 */
export const extractErrorMessage = (error, fallbackMessage) => {
  if (error.response?.data) {
    if (error.response.data.detail) {
      return error.response.data.detail;
    } else if (error.response.data.error) {
      return error.response.data.error;
    } else if (typeof error.response.data === 'string') {
      return error.response.data;
    }
  }
  return fallbackMessage;
};
