import { useTranslation } from 'react-i18next';
import { formatMessageTime } from '../../utils/websocket';

/** Un mensaje. El nombre solo sale cuando cambia quien escribe. */
const MessageBubble = ({ message, isOwn, showSender }) => {
  const { i18n } = useTranslation();

  return (
    <div className={`flex flex-col max-w-[85%] ${isOwn ? 'items-end ml-auto' : 'items-start mr-auto'} ${showSender ? 'pt-3' : 'pt-1'}`}>
      {!isOwn && showSender && (
        <span className="text-sm font-semibold text-neutral-dark mb-1">{message.sender_name}</span>
      )}
      <p
        className={`px-3.5 py-2 rounded-xl whitespace-pre-wrap break-words max-w-full ${
          isOwn ? 'bg-primary text-white rounded-br-sm' : 'bg-neutral-light text-neutral-dark rounded-bl-sm'
        }`}
      >
        {message.content}
      </p>
      <span className="text-xs text-muted mt-1">
        {formatMessageTime(message.timestamp, i18n.language.startsWith('es') ? 'es' : 'en')}
      </span>
    </div>
  );
};

export default MessageBubble;
