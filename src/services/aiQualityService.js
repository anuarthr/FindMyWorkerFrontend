import api from '../api/axios';

/**
 * Cifras del panel de calidad de la IA (IA-11): cómo contestaron «Cuéntame qué pasa»
 * y el buscador en producción. Solo para administradores. Ver la sección 5.6 de
 * docs/FRONTEND_API_SPEC.md del backend.
 * @param {{dateFrom: string, dateTo: string, promptVersion?: string}} filters - Fechas AAAA-MM-DD (Colombia)
 * @returns {Promise<object>} { range, prompt_version, current_prompt_version, intake, prompt_versions, search }
 */
export const fetchAIQuality = async ({ dateFrom, dateTo, promptVersion }) => {
  const params = { date_from: dateFrom, date_to: dateTo };
  if (promptVersion) params.prompt_version = promptVersion;
  const { data } = await api.get('/admin/ai-quality/', { params });
  return data;
};
