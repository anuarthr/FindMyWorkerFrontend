import { createContext, useContext } from 'react';

/**
 * Contexto de chat flotante
 * Lo que comparte lo pone ChatProvider (ChatProvider.jsx). Van en ficheros distintos
 * porque Vite solo actualiza en caliente los que exportan únicamente componentes.
 * @module context/ChatContext
 */
export const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat debe usarse dentro de ChatProvider');
  }
  return context;
};
