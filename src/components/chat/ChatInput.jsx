import { useState } from 'react';
import { Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import { controlClass } from '../ui/controlClass';

const ChatInput = ({ onSendMessage, isConnected }) => {
  const { t } = useTranslation();
  const [message, setMessage] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!message.trim() || !isConnected) return;
    if (onSendMessage(message)) setMessage('');
  };

  return (
    <form onSubmit={handleSubmit} className="shrink-0 border-t border-line p-3 short:py-1 flex items-center gap-2">
      <input
        type="text"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        disabled={!isConnected}
        aria-label={t('chat.typeMessage')}
        placeholder={isConnected ? t('chat.typeMessage') : t('chat.waitingConnection')}
        autoComplete="off"
        className={controlClass(false)}
      />
      <Button type="submit" icon={Send} disabled={!isConnected} aria-label={t('chat.send')} className="px-0 w-12 h-12 shrink-0" />
    </form>
  );
};

export default ChatInput;
