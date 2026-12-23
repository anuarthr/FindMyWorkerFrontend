import api from '../api/axios';

/**
 * Estado de la pasarela de modelos (IA-12): cada modelo ahora y las peticiones de
 * los últimos días. Solo para administradores; no llama a ningún modelo. Ver
 * «El panel» en docs/AI_GATEWAY.md del backend.
 * @param {number} days - De 1 a 90, hoy incluido
 * @returns {Promise<object>} { generated_at, range, routes, deployments, days }
 */
export const fetchAIGateway = async (days) => {
  const { data } = await api.get('/admin/ai-gateway/', { params: { days } });
  return data;
};
