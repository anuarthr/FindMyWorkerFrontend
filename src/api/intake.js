import api from './axios';

/**
 * «Cuéntame qué pasa» (IA-02): el backend convierte la descripción del cliente
 * en una solicitud (oficio, urgencia, resumen, palabras para buscar y preguntas).
 * Contrato: docs/FRONTEND_API_SPEC.md del backend, sección 5.5.
 */

/**
 * Ejemplos y límites del formulario.
 * @returns {Promise<{examples: string[], minChars: number, maxChars: number}|null>}
 *   null si el backend todavía no tiene el endpoint (404) o no responde: la
 *   página se queda con la búsqueda por palabras.
 */
export const getIntakeConfig = async () => {
  try {
    const { data } = await api.get('/intake/');
    return {
      examples: Array.isArray(data.examples) ? data.examples : [],
      minChars: data.min_chars ?? 10,
      maxChars: data.max_chars ?? 1000,
    };
  } catch (error) {
    if (error.response?.status !== 404) {
      console.warn('«Cuéntame qué pasa» no está disponible:', error.response?.status ?? error.message);
    }
    return null;
  }
};

/**
 * Interpreta la descripción del problema.
 * @param {string} text - Descripción del cliente, entre minChars y maxChars caracteres
 * @returns {Promise<{intake_id: string, source: 'model'|'cache'|'rules'|'guard', fallback_reason: string, request: Object}>}
 *   'guard': la descripción solo traía órdenes al asistente; sale fuera de alcance
 *   (request.in_scope false) sin llamar al modelo.
 * @throws {Error} con `code`: 'throttled' (429), 'invalid' (400) o 'failed' (lo demás)
 */
export const interpretProblem = async (text) => {
  try {
    const { data } = await api.post('/intake/', { text });
    return data;
  } catch (error) {
    const status = error.response?.status;
    const failure = new Error(error.message);
    failure.code = status === 429 ? 'throttled' : status === 400 ? 'invalid' : 'failed';
    throw failure;
  }
};
