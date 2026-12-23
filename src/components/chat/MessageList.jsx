import { useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { keepAtEnd } from '../../utils/keepAtEnd';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import MessageBubble from './MessageBubble';

const MessageList = ({
  messages,
  currentUserId,
  loading,
  hasMore = false,
  loadingOlder = false,
  onLoadOlder,
}) => {
  const { t } = useTranslation();
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);
  // Último mensaje visto: si cambia, llegó uno nuevo y se baja al final.
  const lastIdRef = useRef(null);
  // Altura antes de pedir anteriores: sirve para no mover lo que se está leyendo.
  const heightBeforeOlderRef = useRef(null);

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
    } else if (!loadingOlder && heightBeforeOlderRef.current !== null) {
      // Se añadieron mensajes arriba: compensar para mantener la vista.
      container.scrollTop += container.scrollHeight - heightBeforeOlderRef.current;
      heightBeforeOlderRef.current = null;
    }
  }, [messages, loading, loadingOlder, scrollToBottom]);

  const handleLoadOlder = useCallback(() => {
    if (containerRef.current) {
      heightBeforeOlderRef.current = containerRef.current.scrollHeight;
    }
    onLoadOlder?.();
  }, [onLoadOlder]);

  const hasMessages = useMemo(() => messages && messages.length > 0, [messages]);
  const showsList = !loading && hasMessages;

  useEffect(() => {
    if (!showsList) return undefined;
    return keepAtEnd(containerRef.current);
  }, [showsList]);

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
          <Button variant="quiet" className="px-3 text-sm" loading={loadingOlder} onClick={handleLoadOlder}>
            {t('chat.loadOlder')}
          </Button>
        </div>
      )}
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id}
          message={message}
          isOwn={message.sender === currentUserId}
          showSender={messages[index - 1]?.sender !== message.sender}
        />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
