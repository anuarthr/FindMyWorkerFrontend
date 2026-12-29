import api from './axios';
import { minutesToWait, withFailureCode } from '../utils/requestFailure';

/**
 * «¿Qué acordamos?» (IA-05): lo que dice el chat de una orden sobre el precio, el día, la hora y los
 * materiales. Contrato: docs/FRONTEND_API_SPEC.md del backend, sección 8.3.
 * @throws {Error} con `code` ('throttled', 'forbidden' o 'failed') y, en un 429, `minutes`: ver minutesToWait
 */
const request = async (method, orderId) => {
  try {
    const { data } = await api[method](`/orders/${orderId}/agreements/`);
    return data;
  } catch (error) {
    throw Object.assign(withFailureCode(error, { 403: 'forbidden' }), { minutes: minutesToWait(error) });
  }
};

/**
 * Quién leerá el chat. Preguntarlo no gasta cuota, y falla si el backend aún no tiene la ruta.
 * @param {number} orderId
 * @returns {Promise<'model'|'rules'>} Con 'model' el texto sale hacia un servicio de inteligencia
 *   artificial: se avisa antes de pedir la lectura
 */
export const getReader = async (orderId) => {
  const { uses_model: usesModel } = await request('get', orderId);
  // Solo un «no» claro ahorra el aviso
  return usesModel === false ? 'rules' : 'model';
};

/**
 * Lee el chat. Puede gastar cuota y tiene un límite de 5 por minuto: se llama solo cuando la persona lo pide.
 * @param {number} orderId
 * @returns {Promise<{anything_agreed: boolean, message: string, source: 'model'|'rules',
 *   items: Array<{topic: string, status: 'agreed'|'proposed', value: Object, proposed_by: 'client'|'worker', messages: number[]}>,
 *   pending: string[], unclear: Array<{topic: string, messages: number[]}>,
 *   messages_read: number, messages_total: number, notice: string}>}
 *   messages son ids de mensajes del chat, en su orden. En unclear puede no haber ninguno.
 */
export const readAgreements = (orderId) => request('post', orderId);
