import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import FloatingChat from './FloatingChat';

/**
 * Gestor de chat flotante que muestra el chat cuando hay una conversación activa
 * Este componente debe estar montado a nivel global en la aplicación
 */
const FloatingChatManager = () => {
  const { activeChat, closeChat } = useChat();
  const { user } = useAuth();

  if (!activeChat || !user) {
    return null;
  }

  // key: una instancia por orden, para que al cambiar de conversación no se
  // mezclen los mensajes de la anterior con los de la nueva.
  return (
    <FloatingChat
      key={activeChat.orderId}
      orderId={activeChat.orderId}
      orderStatus={activeChat.orderStatus}
      currentUser={user}
      onClose={closeChat}
    />
  );
};

export default FloatingChatManager;
