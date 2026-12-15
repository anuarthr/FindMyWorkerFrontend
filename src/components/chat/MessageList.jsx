import { useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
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
    const lastId = messages?.length ? messages[messages.length - 1].id : null;
    const container = containerRef.current;

    if (lastId !== lastIdRef.current) {
      scrollToBottom();
    } else if (container && heightBeforeOlderRef.current !== null) {
      // Se añadieron mensajes arriba: compensar para mantener la vista.
      container.scrollTop += container.scrollHeight - heightBeforeOlderRef.current;
    }
    heightBeforeOlderRef.current = null;
    lastIdRef.current = lastId;
  }, [messages, scrollToBottom]);

  const handleLoadOlder = useCallback(() => {
    if (containerRef.current) {
      heightBeforeOlderRef.current = containerRef.current.scrollHeight;
    }
    onLoadOlder?.();
  }, [onLoadOlder]);

  const hasMessages = useMemo(() => messages && messages.length > 0, [messages]);

  if (loading) return <Loading label={t('chat.loadingMessages')} className="h-72" />;

  if (!hasMessages) {
    return (
      <div className="h-72 px-6 flex flex-col items-center justify-center text-center">
        <p className="font-semibold text-neutral-dark">{t('chat.noMessages')}</p>
        <p className="text-sm text-muted mt-1">{t('chat.startConversation')}</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full min-h-72 max-h-[25rem] overflow-y-auto overscroll-contain px-4 pb-4" role="log">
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
