import { Pin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMessageTime } from '../../utils/websocket';

/**
 * Un mensaje. El nombre solo sale cuando cambia quien escribe.
 * @param {string} [mark] - Lo señala con este texto: el dato de «¿qué acordamos?» que sale de él
 */
const MessageBubble = ({ ref, message, isOwn, showSender, mark }) => {
  const { i18n } = useTranslation();

  return (
    <div
      ref={ref}
      className={`flex flex-col max-w-[85%] outline-none ${isOwn ? 'items-end ml-auto' : 'items-start mr-auto'} ${showSender ? 'pt-3' : 'pt-1'}`}
      {...(mark && { role: 'group', tabIndex: -1, 'aria-label': `${mark}: ${message.content}` })}
    >
      {!isOwn && showSender && (
        <span className="text-sm font-semibold text-neutral-dark mb-1">{message.sender_name}</span>
      )}
      {mark && (
        <span aria-hidden="true" className="mb-1.5 flex items-center gap-1 text-sm font-bold text-neutral-dark">
          <Pin size={14} className="shrink-0" />
          {mark}
        </span>
      )}
      <p
        className={`px-3.5 py-2 rounded-xl whitespace-pre-wrap break-words max-w-full ${
          isOwn ? 'bg-primary text-white rounded-br-sm' : 'bg-neutral-light text-neutral-dark rounded-bl-sm'
        } ${mark ? 'ring-2 ring-neutral-dark ring-offset-2' : ''}`}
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
