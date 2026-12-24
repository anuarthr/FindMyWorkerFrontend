/**
 * Qué conversación con el asistente se puede seguir. La guarda el backend; este navegador, solo su
 * id y por cuenta. No se le pide «la última» al backend porque la cuenta de cliente de la demo la
 * comparten todos los visitantes: cada uno vería, y podría borrar, la de otro.
 */
import { STORAGE_KEYS } from '../config/constants';

const keyOf = (userId) => `${STORAGE_KEYS.AGENT_CONVERSATION}:${userId}`;

/** @returns {string|null} Su id, o null si no hay ninguna en este navegador */
export const savedConversation = (userId) => localStorage.getItem(keyOf(userId));

export const saveConversation = (userId, id) => localStorage.setItem(keyOf(userId), id);

/** Olvida esa, y no la que otra pestaña haya empezado después */
export const forgetConversation = (userId, id) => {
  if (savedConversation(userId) === id) localStorage.removeItem(keyOf(userId));
};
