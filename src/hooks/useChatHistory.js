/**
 * Hook personalizado para cargar el historial de mensajes de un chat
 * Obtiene de la API los mensajes más recientes de una orden y permite
 * cargar los anteriores por páginas.
 * @module hooks/useChatHistory
 *
 * @param {number} orderId - ID de la orden
 * @returns {Object} {messages, loading, error, hasMore, loadingOlder, loadOlder, loadUntil}
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import i18n from '../i18n';
import { STORAGE_KEYS } from '../config/constants';
import { mergeMessagesById } from '../utils/chatMessages';

// Lo más que da el backend de una vez
const MAX_PAGE = 200;

export const useChatHistory = (orderId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  // Cursor que devuelve el backend para pedir la página anterior
  const nextBeforeRef = useRef(null);
  // La petición de anteriores en curso: quien la pida mientras tanto espera a la misma
  const olderRequestRef = useRef(null);

  const loadHistory = useCallback(async () => {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

      if (!orderId || !token) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        // El backend devuelve los últimos mensajes (del más antiguo al más nuevo)
        const { data } = await api.get(`/orders/${orderId}/messages/`);

        const messagesArray = data?.messages || data?.results || data?.data || data;
        setMessages(Array.isArray(messagesArray) ? messagesArray : []);
        // Un backend anterior no envía has_more: entonces no hay botón de anteriores.
        setHasMore(Boolean(data?.has_more));
        nextBeforeRef.current = data?.next_before ?? null;
      } catch (err) {
        console.error('Error loading chat history:', err);
        setError('chat.errorLoadingHistory');
        setMessages([]);
        setHasMore(false);
      } finally {
        setLoading(false);
      }
  }, [orderId]);

  /**
   * Carga la página de mensajes anterior a la más antigua que ya se ve.
   * @param {number} [limit] - Cuántos, si no bastan los de una página
   * @returns {Promise<boolean>} Si llegaron
   */
  const loadOlder = useCallback(async (limit) => {
    const before = nextBeforeRef.current;
    if (!orderId || !before) return false;

    const request = async () => {
      setLoadingOlder(true);
      try {
        const { data } = await api.get(`/orders/${orderId}/messages/`, { params: { before, limit } });
        const older = Array.isArray(data?.messages) ? data.messages : [];
        setMessages((current) => mergeMessagesById(older, current));
        setHasMore(Boolean(data?.has_more));
        nextBeforeRef.current = data?.next_before ?? null;
        return true;
      } catch (err) {
        console.error('Error loading older chat messages:', err);
        toast.error(i18n.t('chat.errorLoadingOlder'));
        return false;
      } finally {
        olderRequestRef.current = null;
        setLoadingOlder(false);
      }
    };
    olderRequestRef.current ??= request();
    return olderRequestRef.current;
  }, [orderId]);

  /**
   * Carga los mensajes anteriores que falten hasta llegar a uno.
   * @param {number} messageId - Un mensaje de esta orden
   * @returns {Promise<boolean>} false si no se pudieron cargar: el aviso ya salió
   */
  const loadUntil = useCallback(async (messageId) => {
    // Los ids crecen con el tiempo, y mientras queden anteriores el cursor es el más antiguo que se ve
    while (nextBeforeRef.current > messageId) {
      if (!(await loadOlder(MAX_PAGE))) return false;
    }
    return true;
  }, [loadOlder]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return { messages, loading, error, hasMore, loadingOlder, loadOlder, loadUntil };
};
