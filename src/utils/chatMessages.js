/**
 * Utilidades para listas de mensajes del chat.
 * @module utils/chatMessages
 */

/**
 * Une listas de mensajes sin duplicados y en orden cronológico.
 *
 * Los ids los asigna la base de datos y crecen con el tiempo, así que
 * ordenar por id deja la conversación de la más antigua a la más nueva.
 * Si un mismo id llega dos veces (historial y WebSocket), gana la última
 * versión recibida.
 *
 * @param {...Array<Object>} lists - Listas de mensajes con `id`
 * @returns {Array<Object>} Mensajes únicos ordenados por id
 */
export const mergeMessagesById = (...lists) => {
  const byId = new Map();
  lists.forEach((list) => {
    (list || []).forEach((message) => {
      if (message && message.id != null) {
        byId.set(message.id, { ...byId.get(message.id), ...message });
      }
    });
  });
  return [...byId.values()].sort((a, b) => a.id - b.id);
};
