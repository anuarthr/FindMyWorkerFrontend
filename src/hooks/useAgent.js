import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteConversation, isAgentOn, readConversation, sendMessage, startConversation } from '../api/agent';
import { forgetConversation, saveConversation, savedConversation } from '../utils/agentConversation';

const POLL_MS = 3000;
const pause = () => new Promise((resolve) => { setTimeout(resolve, POLL_MS); });

/** La conversación, o null si ya no existe */
const readIfExists = async (id) => {
  try {
    return await readConversation(id);
  } catch (error) {
    if (error.code === 'missing') return null;
    throw error;
  }
};

/** La conversación cuando ya no se está contestando ningún mensaje */
const whenAnswered = async (id, isCurrent) => {
  let conversation = await readConversation(id);
  while (conversation.busy && isCurrent()) {
    await pause();
    conversation = await readConversation(id);
  }
  return conversation;
};

/** Al abrir la página: si el backend tiene el asistente encendido, y la conversación que se seguía */
const openPage = async (userId) => {
  const id = savedConversation(userId);
  const conversation = id && await readIfExists(id);
  if (conversation) return { isOn: true, conversation };
  const isOn = await isAgentOn();
  if (isOn) forgetConversation(userId, id);
  return { isOn, conversation: null };
};

/** Si el último mensaje guardado de la persona es ese. El backend junta los espacios. */
const endsWith = (conversation, text) => (
  conversation.messages.findLast((message) => message.role === 'client')?.text === text.replace(/\s+/g, ' ')
);

/**
 * La conversación con el asistente para contratar. En el mismo navegador sigue donde quedó, también
 * si se cerró la página mientras contestaba.
 * @module hooks/useAgent
 *
 * @param {number} userId - La cuenta que conversa
 * @returns {Object}
 * @returns {'loading'|'ready'|'unavailable'|'failed'} status - 'unavailable' si el backend no lo tiene encendido
 * @returns {Array} messages - Los de readConversation y, al final, los que se acaban de cruzar
 * @returns {boolean} answering - Se está contestando un mensaje
 * @returns {boolean} canDiscard - Hay una conversación que borrar
 * @returns {string|null} errorCode - 'throttled', 'invalid', 'busy', 'missing', 'failed' o 'notDeleted'
 * @returns {Function} send - send(text); promete false si el mensaje no llegó y hay que devolverlo
 * @returns {Function} discard - Borra la conversación
 * @returns {Function} reload - Vuelve a pedirlo todo
 */
export const useAgent = (userId) => {
  const [status, setStatus] = useState('loading');
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [answering, setAnswering] = useState(false);
  const [errorCode, setErrorCode] = useState(null);
  // Cuántos mensajes tiene guardados el backend: así se sabe si llegó uno que se cortó por el camino
  const stored = useRef(0);
  // El mensaje que se cortó sin poder preguntarle al backend si llegó, por ejemplo sin internet
  const unsure = useRef(null);
  // Solo cuenta lo último que se hizo: la respuesta en una conversación ya borrada no vuelve a salir
  const latestCall = useRef(0);

  const begin = useCallback(() => {
    const call = ++latestCall.current;
    return () => call === latestCall.current;
  }, []);

  const show = useCallback((conversation) => {
    stored.current = conversation?.messages.length ?? 0;
    unsure.current = null;
    setConversationId(conversation?.id ?? null);
    setMessages(conversation?.messages ?? []);
  }, []);

  const load = useCallback(() => {
    const isCurrent = begin();
    return openPage(userId).then(async ({ isOn, conversation }) => {
      if (!isCurrent()) return;
      if (isOn) show(conversation);
      setStatus(isOn ? 'ready' : 'unavailable');
      setAnswering(Boolean(conversation?.busy));
      if (!conversation?.busy) return;
      const answered = await whenAnswered(conversation.id, isCurrent);
      if (!isCurrent()) return;
      show(answered);
      setAnswering(false);
    }).catch(() => {
      if (isCurrent()) setStatus('failed');
    });
  }, [begin, show, userId]);

  useEffect(() => {
    load();
    return () => {
      latestCall.current += 1;
    };
  }, [load]);

  const reload = useCallback(() => {
    setStatus('loading');
    setErrorCode(null);
    return load();
  }, [load]);

  const send = useCallback(async (text) => {
    const isCurrent = begin();
    const mine = { role: 'client', kind: 'message', text };
    setErrorCode(null);
    setAnswering(true);
    setMessages((list) => [...list, mine]);
    let id = conversationId;
    let sent = false;
    try {
      if (!id) {
        ({ id } = await startConversation());
        saveConversation(userId, id);
        if (isCurrent()) setConversationId(id);
      }
      if (unsure.current !== null) {
        // Repetirlo gastaría otra respuesta de la IA: primero se mira si había llegado
        const [cut, before] = [unsure.current, stored.current];
        const conversation = await whenAnswered(id, isCurrent);
        if (!isCurrent()) return true;
        show(conversation);
        if (cut === text && stored.current > before) {
          setAnswering(false);
          return true;
        }
        setMessages((list) => [...list, mine]);
      }
      sent = true;
      const answer = await sendMessage(id, text);
      if (!isCurrent()) return true;
      // Lo que contesta «guard» no se guarda
      if (answer.source !== 'guard') stored.current += 2;
      setMessages((list) => [...list, { ...answer, role: 'agent' }]);
      setAnswering(false);
      return true;
    } catch ({ code }) {
      if (!isCurrent()) return true;
      if (code === 'missing') {
        // Se borró en otro sitio, caducó o apagaron el asistente
        await reload();
        setErrorCode(code);
        return false;
      }
      // Tras un corte no se sabe si llegó. Y «ocupada» puede ser por el mismo mensaje: cuando se cae
      // una conexión, el navegador repite solo algunos envíos. Lo sabe el backend, al terminar.
      const before = stored.current;
      const askBackend = sent && (code === 'failed' || code === 'busy');
      const conversation = askBackend ? await whenAnswered(id, isCurrent).catch(() => null) : null;
      if (!isCurrent()) return true;
      if (conversation) {
        show(conversation);
      } else {
        setMessages((list) => list.slice(0, -1));
        if (sent && code === 'failed') unsure.current = text;
      }
      setAnswering(false);
      if (conversation && (code === 'busy' ? endsWith(conversation, text) : stored.current > before)) return true;
      setErrorCode(code);
      return false;
    }
  }, [begin, conversationId, reload, show, userId]);

  const discard = useCallback(async () => {
    const isCurrent = begin();
    setErrorCode(null);
    try {
      await deleteConversation(conversationId);
    } catch (error) {
      if (error.code !== 'missing') {
        await reload();
        setErrorCode('notDeleted');
        return;
      }
    }
    forgetConversation(userId, conversationId);
    if (!isCurrent()) return;
    show(null);
    setAnswering(false);
  }, [begin, conversationId, reload, show, userId]);

  return { status, messages, answering, canDiscard: conversationId !== null, errorCode, send, discard, reload };
};
