import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, Handshake, MessageSquare, Minus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAgreements } from '../../hooks/useAgreements';
import { useWebSocketChat } from '../../hooks/useWebSocketChat';
import { canChatInStatus } from '../../utils/websocket';
import { useChatHistory } from '../../hooks/useChatHistory';
import { useChat } from '../../context/ChatContext';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Agreements from './Agreements';
import ConnectionStatus from './ConnectionStatus';
import MessageList from './MessageList';
import ChatInput from './ChatInput';

const ICON_BUTTON = 'w-11 h-11 flex items-center justify-center rounded-lg text-muted hover:text-neutral-dark hover:bg-neutral-light/60 transition-colors';

const FloatingChat = ({ orderId, orderStatus, currentUser, onClose }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { refreshUnread } = useChat();
  const [isMinimized, setIsMinimized] = useState(false);
  const [isAgreementsOpen, setIsAgreementsOpen] = useState(false);
  // El dato de «¿qué acordamos?» que se está comprobando, y en cuál de sus mensajes: {item, index}
  const [cited, setCited] = useState(null);
  // El último dato pulsado, mientras se cargan sus mensajes
  const wantedRef = useRef(null);
  const isChatEnabled = useMemo(() => canChatInStatus(orderStatus), [orderStatus]);

  const {
    messages: historyMessages,
    loading: historyLoading,
    hasMore,
    loadingOlder,
    loadOlder,
    loadUntil,
  } = useChatHistory(orderId);

  const token = localStorage.getItem('access_token');

  const {
    messages,
    isConnected,
    isReconnecting,
    error: wsError,
    sendMessage,
  } = useWebSocketChat(orderId, token, isChatEnabled, historyMessages);

  const agreements = useAgreements(orderId, messages.at(-1)?.id);
  const hasReading = agreements.status === 'done';

  // Cuando el chat se MINIMIZA o se cierra el badge debe volver a la realidad
  // del backend en otras conversaciones. refreshUnread del context lo hace.
  useEffect(() => {
    if (isMinimized) refreshUnread();
  }, [isMinimized, refreshUnread]);

  const toggleMinimize = useCallback(() => {
    setIsMinimized(prev => !prev);
    setCited(null);
  }, []);

  const openAgreements = () => {
    setIsAgreementsOpen(true);
    // Una lectura hecha, o en camino, no se vuelve a pedir
    if (['idle', 'failed'].includes(agreements.status)) agreements.start();
  };

  const closeAgreements = () => {
    setIsAgreementsOpen(false);
    wantedRef.current = null;
  };

  const showMessages = async (item) => {
    wantedRef.current = item;
    const loaded = await loadUntil(item.messages[0]);
    // Mientras se cargaban se pudo pulsar otro dato, o volver a los mensajes
    if (!loaded || wantedRef.current !== item) return;
    setCited({ item, index: 0 });
    closeAgreements();
  };

  const showNextMessage = () => setCited(({ item, index }) => ({ item, index: (index + 1) % item.messages.length }));

  if (isMinimized) {
    // El perfil de un trabajador tiene su propia barra abajo en el teléfono
    const aboveBar = pathname.startsWith('/worker/') && pathname !== '/worker/portfolio';
    return (
      <Button
        icon={MessageSquare}
        onClick={toggleMinimize}
        className={`fixed right-3 md:bottom-6 md:right-6 z-40 min-h-12 px-5 shadow-lg ${aboveBar ? 'bottom-20' : 'bottom-3'}`}
      >
        {t('chat.title')}
      </Button>
    );
  }

  const alertMessage = !isChatEnabled
    ? (orderStatus === 'PENDING' ? t('chat.waitForAcceptance') : t('chat.orderClosed'))
    : wsError && t(wsError);

  return (
    <section
      aria-label={t('chat.title')}
      className="fixed inset-x-3 bottom-3 md:inset-x-auto md:bottom-6 md:right-6 z-50 md:w-[26rem] max-h-[calc(100dvh-1.5rem)] flex flex-col bg-surface rounded-xl shadow-2xl border border-line overflow-hidden"
    >
      <div className="shrink-0 border-b border-line pl-4 pr-1 py-1 short:py-0 flex items-center justify-between">
        <div className="min-w-0 py-1.5 short:py-0">
          <h2 className="font-bold text-neutral-dark">{t('chat.title')}</h2>
          <p className="text-sm text-muted">
            {t('chat.orderNumber', { number: orderId })} · <ConnectionStatus isConnected={isConnected} isReconnecting={isReconnecting} />
          </p>
        </div>
        <div className="flex items-center shrink-0">
          <button type="button" onClick={toggleMinimize} className={ICON_BUTTON} aria-label={t('chat.minimize')}>
            <Minus size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={onClose} className={ICON_BUTTON} aria-label={t('common.close')}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {agreements.available && messages.length > 0 && (
        <div className="shrink-0 border-b border-line px-1 flex items-center justify-between">
          <Button
            variant="quiet"
            className="px-3 text-sm"
            icon={isAgreementsOpen || hasReading ? ArrowLeft : Handshake}
            onClick={isAgreementsOpen ? closeAgreements : openAgreements}
          >
            {isAgreementsOpen ? t('agreements.backToMessages') : t(hasReading ? 'agreements.backToReading' : 'agreements.title')}
          </Button>
          {!isAgreementsOpen && cited?.item.messages.length > 1 && (
            <Button variant="quiet" className="px-3 text-sm" onClick={showNextMessage}>{t('common.next')}</Button>
          )}
        </div>
      )}

      <div className="relative flex-1 min-h-0 flex flex-col">
        {/* Debajo de «¿qué acordamos?» la conversación sigue montada: no se pierden ni el sitio ni lo que se escribía */}
        <div className={`flex-1 min-h-0 flex flex-col ${isAgreementsOpen ? 'invisible' : ''}`}>
          {alertMessage && (
            <Alert tone={isChatEnabled ? 'error' : 'warning'} className="m-3 mb-0">{alertMessage}</Alert>
          )}

          {/* El ::before reserva 18rem para la conversación. Si no caben, el hueco encoge y la lista con él.
              clip y no hidden: hidden también se desplaza al bajar al último mensaje, y luego no hay cómo volver. */}
          <div className="flex-1 min-h-0 overflow-clip flex before:h-72">
            <MessageList
              messages={messages}
              currentUserId={currentUser?.id}
              loading={historyLoading}
              hasMore={hasMore}
              loadingOlder={loadingOlder}
              onLoadOlder={loadOlder}
              cited={cited}
            />
          </div>

          {isChatEnabled && <ChatInput onSendMessage={sendMessage} isConnected={isConnected} />}
        </div>

        {agreements.status !== 'idle' && (
          <Agreements isOpen={isAgreementsOpen} agreements={agreements} onShow={showMessages} />
        )}
      </div>
    </section>
  );
};

export default FloatingChat;
