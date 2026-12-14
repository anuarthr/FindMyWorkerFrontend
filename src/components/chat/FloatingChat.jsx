import { useState, useMemo, useCallback, useEffect } from 'react';
import { MessageSquare, Minimize2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useWebSocketChat } from '../../hooks/useWebSocketChat';
import { canChatInStatus } from '../../utils/websocket';
import { useChatHistory } from '../../hooks/useChatHistory';
import { useChat } from '../../context/ChatContext';
import ConnectionStatus from './ConnectionStatus';
import MessageList from './MessageList';
import ChatInput from './ChatInput';

const FloatingChat = ({ orderId, orderStatus, currentUser, onClose }) => {
  const { t } = useTranslation();
  const { refreshUnread } = useChat();
  const [isMinimized, setIsMinimized] = useState(false);
  const isChatEnabled = useMemo(() => canChatInStatus(orderStatus), [orderStatus]);

  const {
    messages: historyMessages,
    loading: historyLoading,
    hasMore,
    loadingOlder,
    loadOlder,
  } = useChatHistory(orderId);

  const token = localStorage.getItem('access_token');

  const {
    messages,
    isConnected,
    isReconnecting,
    error: wsError,
    sendMessage,
  } = useWebSocketChat(orderId, token, isChatEnabled, historyMessages);

  // Cuando el chat se MINIMIZA o se cierra el badge debe volver a la realidad
  // del backend en otras conversaciones. refreshUnread del context lo hace.
  useEffect(() => {
    if (isMinimized) refreshUnread();
  }, [isMinimized, refreshUnread]);

  const toggleMinimize = useCallback(() => setIsMinimized(prev => !prev), []);

  if (isMinimized) {
    return (
      <div className="fixed bottom-3 right-3 md:bottom-6 md:right-6 z-50">
        <button
          type="button"
          onClick={toggleMinimize}
          className="min-h-12 bg-primary hover:bg-primary-hover text-white px-5 rounded-full shadow-lg flex items-center gap-3 transition-colors"
        >
          <MessageSquare size={24} />
          <span className="font-bold">{t('chat.title')}</span>
          {messages.length > 0 && (
            <span className="bg-white text-primary w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
              {messages.length}
            </span>
          )}
        </button>
      </div>
    );
  }

  const alertMessage = !isChatEnabled
    ? (orderStatus === 'PENDING' ? t('chat.waitForAcceptance') : t('chat.orderClosed'))
    : wsError;

  return (
    <div className="fixed inset-x-3 bottom-3 md:inset-x-auto md:bottom-6 md:right-6 z-50 md:w-[420px] max-h-[calc(100dvh-1.5rem)] md:max-h-[600px] flex flex-col bg-surface rounded-2xl shadow-2xl border border-neutral-dark/10 animate-in slide-in-from-bottom-5">
      <div className="bg-neutral-dark text-white pl-4 pr-1 py-1 rounded-t-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare size={20} />
          <div>
            <h3 className="font-bold text-sm">{t('chat.title')}</h3>
            <p className="text-xs text-white/80">
              {t('chat.orderNumber', { number: orderId })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <ConnectionStatus
            isConnected={isConnected}
            isReconnecting={isReconnecting}
          />
          
          <button
            type="button"
            onClick={toggleMinimize}
            className="w-11 h-11 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors"
            aria-label={t('chat.minimize')}
          >
            <Minimize2 size={18} aria-hidden="true" />
          </button>
          
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors"
            aria-label={t('common.close')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {alertMessage && (
        <div className={`border-b px-4 py-2 text-xs ${
          !isChatEnabled 
            ? 'bg-amber-50 border-amber-200 text-amber-800' 
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {t(alertMessage) || alertMessage}
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        <MessageList
          messages={messages}
          currentUserId={currentUser?.id}
          currentUserRole={currentUser?.role}
          loading={historyLoading}
          hasMore={hasMore}
          loadingOlder={loadingOlder}
          onLoadOlder={loadOlder}
        />
      </div>

      <ChatInput
        onSendMessage={sendMessage}
        disabled={!isChatEnabled}
        isConnected={isConnected}
        placeholder={t('chat.typeMessage')}
      />
    </div>
  );
};

export default FloatingChat;
