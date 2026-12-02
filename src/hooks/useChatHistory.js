/**
 * Hook personalizado para cargar el historial de mensajes de un chat
 * Obtiene de la API los mensajes más recientes de una orden y permite
 * cargar los anteriores por páginas.
 * @module hooks/useChatHistory
 *
 * @param {number} orderId - ID de la orden
 * @returns {Object} {messages, loading, error, hasMore, loadingOlder, loadOlder}
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import i18n from '../i18n';
import { STORAGE_KEYS } from '../config/constants';
import { mergeMessagesById } from '../utils/chatMessages';

export const useChatHistory = (orderId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  // Cursor que devuelve el backend para pedir la página anterior
  const nextBeforeRef = useRef(null);
  const loadingOlderRef = useRef(false);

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
   */
  const loadOlder = useCallback(async () => {
    const before = nextBeforeRef.current;
    if (!orderId || !before || loadingOlderRef.current) return;

    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      const { data } = await api.get(`/orders/${orderId}/messages/`, { params: { before } });
      const older = Array.isArray(data?.messages) ? data.messages : [];
      setMessages((current) => mergeMessagesById(older, current));
      setHasMore(Boolean(data?.has_more));
      nextBeforeRef.current = data?.next_before ?? null;
    } catch (err) {
      console.error('Error loading older chat messages:', err);
      toast.error(i18n.t('chat.errorLoadingOlder'));
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return { messages, loading, error, hasMore, loadingOlder, loadOlder };
};
