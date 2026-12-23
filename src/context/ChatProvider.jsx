import { useState, useCallback, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { getChatUnread, markChatRead } from '../api/orders';
import { useAuth } from './AuthContext';
import { ChatContext } from './ChatContext';

const POLL_INTERVAL_MS = 30_000;

/** Quita una orden del map y descuenta su contribución al total. */
const clampOrderFromUnread = (data, orderId) => {
  if (!orderId) return data;
  const key = String(orderId);
  const removed = data.byOrder?.[key];
  if (!removed) return data;
  const next = { ...data.byOrder };
  delete next[key];
  return { total: Math.max(0, data.total - removed), byOrder: next };
};

/**
 * Provider del chat flotante
 * - activeChat: orden actualmente abierta en el FloatingChat. Es de la cuenta que
 *   la abrió: se cierra al salir o al entrar con otra.
 * - unread: { total, byOrder }, conteo global y por orden, refrescado
 *   con polling cada 30s mientras hay sesión, y bajo demanda al abrir
 *   conversación / al detectar mensaje nuevo del WS.
 *
 * Invariante: mientras `activeChat?.orderId === N`, el contador de esa
 * orden se mantiene en 0 incluso si el polling devuelve otro valor.
 * Esto evita el "rebote" del badge en la ventana entre el abrir el
 * chat y que el backend persista el read-receipt.
 * @module context/ChatProvider
 */
export const ChatProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [activeChat, setActiveChat] = useState(null);
  const [chatOwner, setChatOwner] = useState(user?.id); // Cuenta que abrió activeChat
  const [unread, setUnread] = useState({ total: 0, byOrder: {} });
  const pollRef = useRef(null);
  // Ref para que refreshUnread (memoizado) vea siempre el activeChat actual
  // sin re-crearse y reiniciar el polling.
  const activeChatRef = useRef(null);
  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  // Se compara la cuenta y no `isAuthenticated`: volviendo a /login se puede entrar
  // con otra sin cerrar sesión, y entonces no cambia.
  if (user?.id !== chatOwner) {
    setChatOwner(user?.id);
    setActiveChat(null);
  }

  const refreshUnread = useCallback(() => {
    if (!isAuthenticated) return Promise.resolve();
    return getChatUnread().then((data) => {
      const activeId = activeChatRef.current?.orderId;
      setUnread(clampOrderFromUnread(data, activeId));
    });
  }, [isAuthenticated]);

  // Polling mientras hay sesión. Se pausa cuando el tab está oculto
  // para no quemar requests.
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    refreshUnread();

    const start = () => {
      if (pollRef.current) return;
      pollRef.current = setInterval(refreshUnread, POLL_INTERVAL_MS);
    };
    const stop = () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        refreshUnread();
        start();
      }
    };

    start();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      // Al cerrar la sesión no queda el conteo de esa cuenta
      setUnread({ total: 0, byOrder: {} });
    };
  }, [isAuthenticated, refreshUnread]);

  const openChat = useCallback((orderId, orderStatus) => {
    setActiveChat({ orderId, orderStatus });
    // Decremento optimista para feedback instantáneo.
    setUnread(prev => clampOrderFromUnread(prev, orderId));
    // Notifica al backend para que persista el read-receipt; si el
    // endpoint no existe (404), el catch en markChatRead lo absorbe.
    markChatRead(orderId);
  }, []);

  const closeChat = useCallback(() => {
    setActiveChat(null);
    // Pequeño delay para que el backend procese eventos pendientes
    // del WS antes de re-consultar el conteo.
    setTimeout(refreshUnread, 500);
  }, [refreshUnread]);

  return (
    <ChatContext.Provider value={{
      activeChat,
      openChat,
      closeChat,
      unread,
      refreshUnread,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

ChatProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
