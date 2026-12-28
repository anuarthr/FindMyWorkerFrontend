import { useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { topicText } from '../../utils/agreementTexts';
import { keepAtEnd } from '../../utils/keepAtEnd';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import MessageBubble from './MessageBubble';

/**
 * @param {{item: Object, index: number}|null} [cited] - Un dato de «¿qué acordamos?». Se señalan sus
 *   mensajes y la lista va al que toca, con el foco
 */
const MessageList = ({
  messages,
  currentUserId,
  loading,
  hasMore = false,
  loadingOlder = false,
  onLoadOlder,
  cited = null,
}) => {
  const { t } = useTranslation();
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);
  // Último mensaje visto: si cambia, llegó uno nuevo y se baja al final.
  const lastIdRef = useRef(null);
  // Altura antes de pedir anteriores: sirve para no mover lo que se está leyendo.
  const heightBeforeOlderRef = useRef(null);
  const citedRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;
    // Mientras carga el historial no hay lista que bajar: el mensaje que llegue sigue sin verse.
    if (!container) return;

    const lastId = messages[messages.length - 1].id;
    if (lastId !== lastIdRef.current) {
      // Con anteriores en camino baja de golpe: al llegar cortarían la animación a medias.
      if (loadingOlder) container.scrollTop = container.scrollHeight;
      else scrollToBottom();
      heightBeforeOlderRef.current = loadingOlder ? container.scrollHeight : null;
      lastIdRef.current = lastId;
    } else if (loadingOlder) {
      heightBeforeOlderRef.current ??= container.scrollHeight;
    } else if (heightBeforeOlderRef.current !== null) {
      // Se añadieron mensajes arriba: compensar para mantener la vista.
      container.scrollTop += container.scrollHeight - heightBeforeOlderRef.current;
      heightBeforeOlderRef.current = null;
    }
  }, [messages, loading, loadingOlder, scrollToBottom]);

  const hasMessages = useMemo(() => messages && messages.length > 0, [messages]);
  const showsList = !loading && hasMessages;

  // Antes de pintar, y no con useEffect: si al ir a un mensaje la lista encoge, la llevaría al final.
  useLayoutEffect(() => {
    if (!showsList) return undefined;
    return keepAtEnd(containerRef.current, !cited);
  }, [showsList, cited]);

  // Va después de compensar: si para llegar al mensaje se añadieron anteriores, su sitio ya es el definitivo.
  useLayoutEffect(() => {
    const message = citedRef.current;
    if (!cited || !message) return;

    const container = containerRef.current;
    // Arriba, dejando ver el final del anterior si hay sitio. Con scrollIntoView podría moverse también la ventana.
    const above = Math.min(32, container.clientHeight / 8);
    container.scrollTop += message.getBoundingClientRect().top - container.getBoundingClientRect().top - above;
    message.focus({ preventScroll: true });
  }, [cited]);

  const markOf = (id) => {
    const position = cited ? cited.item.messages.indexOf(id) : -1;
    if (position < 0) return undefined;
    return t('agreements.mark', {
      topic: topicText(cited.item.topic, t),
      number: position + 1,
      count: cited.item.messages.length,
    });
  };

  // Las tres vistas ocupan el hueco que les da FloatingChat, mida lo que mida.
  if (loading) return <Loading label={t('chat.loadingMessages')} className="flex-1" />;

  if (!hasMessages) {
    return (
      <div className="flex-1 px-6 flex flex-col items-center justify-center text-center">
        <p className="font-semibold text-neutral-dark">{t('chat.noMessages')}</p>
        <p className="text-sm text-muted mt-1">{t('chat.startConversation')}</p>
      </div>
    );
  }

  // overflow-anchor: el navegador también compensa lo que se añade arriba, y con los dos la lista saltaba.
  return (
    <div
      ref={containerRef}
      className="flex-1 max-h-[25rem] overflow-y-auto overscroll-contain [overflow-anchor:none] px-4 pb-4"
      role="log"
    >
      {hasMore && onLoadOlder && (
        <div className="flex justify-center pt-2">
          <Button variant="quiet" className="px-3 text-sm" loading={loadingOlder} onClick={() => onLoadOlder()}>
            {t('chat.loadOlder')}
          </Button>
        </div>
      )}
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id}
          ref={message.id === cited?.item.messages[cited.index] ? citedRef : undefined}
          message={message}
          isOwn={message.sender === currentUserId}
          showSender={messages[index - 1]?.sender !== message.sender}
          mark={markOf(message.id)}
        />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
