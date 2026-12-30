import api from '../api/axios';

/**
 * Lo que se midió de cada función de IA, con su línea base. Solo para administradores; no mide
 * nada al pedirlo. Ver la sección 5.8 de docs/FRONTEND_API_SPEC.md del backend.
 * @returns {Promise<object[]>}
 */
export const fetchAIEvaluations = async () => {
  const { data } = await api.get('/admin/metrics/ai-evaluations/');
  return data.evaluations;
};
