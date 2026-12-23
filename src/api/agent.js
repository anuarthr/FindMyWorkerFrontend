import api from './axios';
import { withFailureCode } from '../utils/requestFailure';

/**
 * El asistente para contratar (IA-04): conversa, busca entre los trabajadores, lee sus reseñas y
 * propone hasta tres. No crea nada: la orden la envía la persona, en /orders/. La conversación
 * vive en el backend y no hay una lista de ellas: quien empieza una guarda su id
 * (utils/agentConversation.js). Contrato: docs/AGENT_API.md del backend.
 */

// Los topes del backend: caracteres de un mensaje, y mensajes de la persona en una conversación
export const MESSAGE_LENGTH = 1000;
export const CONVERSATION_LENGTH = 50;

const CONVERSATIONS = '/agent/conversations/';

/** Lo que contesta el backend, o el fallo con su motivo: los de withFailureCode, 'missing' (404) y 'busy' (409) */
const answerOf = async (request) => {
  try {
    const { data } = await request;
    return data;
  } catch (error) {
    throw withFailureCode(error, { 404: 'missing', 409: 'busy' });
  }
};

/** @returns {Promise<boolean>} Si el asistente está encendido. Un backend sin esa ruta tampoco lo tiene. */
export const isAgentOn = async () => {
  try {
    return (await answerOf(api.get('/agent/'))).available;
  } catch (error) {
    if (error.code === 'missing') return false;
    throw error;
  }
};

/** @returns {Promise<Object>} La conversación nueva, como la de readConversation y sin mensajes */
export const startConversation = () => answerOf(api.post(CONVERSATIONS));

/**
 * Falla con code 'missing' si caducó, se borró o es de otra cuenta, y si el asistente está apagado.
 * @returns {Promise<{id: string, busy: boolean, messages: Array}>} busy: se está contestando un mensaje,
 *   que aún no sale en messages. Cada uno es {role: 'client'|'agent', kind: 'message'|'proposal', text, proposal}
 */
export const readConversation = (id) => answerOf(api.get(`${CONVERSATIONS}${id}/`));

export const deleteConversation = (id) => answerOf(api.delete(`${CONVERSATIONS}${id}/`));

/**
 * Manda un mensaje y espera la respuesta, que puede tardar un minuto.
 * @param {string} text - Hasta MESSAGE_LENGTH caracteres
 * @returns {Promise<{kind: string, text: string, proposal: Object|null, source: 'model'|'rules'|'guard', fallback_reason: string}>}
 *   guard: el mensaje solo traía órdenes al asistente, o la conversación llegó a su tope. No se guarda ni él ni la respuesta.
 */
export const sendMessage = (id, text) => answerOf(api.post(`${CONVERSATIONS}${id}/messages/`, { text }));
