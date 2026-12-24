import api from '../api/axios';

/**
 * Las últimas respuestas de la IA (IA-15), de diez en diez. Solo para administradores.
 * Ver docs/AI_TRACES.md del backend.
 * @param {string} query - La de `writeFilters`: vacía o `?feature=agent&source=rules&page=2`
 * @returns {Promise<object>} { count, next, previous, results }
 */
export const fetchAITraces = async (query) => {
  const { data } = await api.get(`/admin/ai-traces/${query}`);
  return data;
};

/**
 * Una respuesta paso a paso.
 * @param {string} id
 * @returns {Promise<object>} Lo mismo que en la lista, más { findings, spans }
 */
export const fetchAITrace = async (id) => {
  const { data } = await api.get(`/admin/ai-traces/${encodeURIComponent(id)}/`);
  return data;
};
