import { useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { Loader2, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import MessageBubble from './MessageBubble';

const MessageList = ({
  messages,
  currentUserId,
  currentUserRole,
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

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <Loader2 className="animate-spin text-primary" size={32} />
        <span className="ml-3 text-neutral-dark/60">{t('chat.loadingMessages')}</span>
      </div>
    );
  }

  if (!hasMessages) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="text-center">
          <div className="w-16 h-16 bg-neutral-light rounded-full flex items-center justify-center mx-auto mb-3">
            <MessageSquare size={28} className="text-neutral-dark/40" aria-hidden="true" />
          </div>
          <p className="text-neutral-dark/60 text-sm">
            {t('chat.noMessages')}
          </p>
          <p className="text-neutral-dark/40 text-xs mt-1">
            {t('chat.startConversation')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-4 py-6 space-y-2"
      style={{ maxHeight: '400px', minHeight: '300px' }}
    >
      {hasMore && onLoadOlder && (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={handleLoadOlder}
            disabled={loadingOlder}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-60 disabled:no-underline"
          >
            {loadingOlder && <Loader2 className="animate-spin" size={14} />}
            {t('chat.loadOlder')}
          </button>
        </div>
      )}
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          isOwn={message.sender === currentUserId}
          currentUserRole={currentUserRole}
        />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
