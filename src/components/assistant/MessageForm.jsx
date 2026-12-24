import { useRef } from 'react';
import { Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MESSAGE_LENGTH } from '../../api/agent';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { controlClass } from '../ui/controlClass';

/**
 * El campo de escribir, fijo abajo. Mientras contesta se puede ir escribiendo el siguiente.
 * @param {string} value - Lo escrito
 * @param {Function} onChange - onChange(text)
 * @param {Function} onSend - onSend(text), con el texto sin espacios de más
 * @param {boolean} answering - Se está contestando otro
 * @param {string|null} error - Aviso del último intento
 */
const MessageForm = ({ value, onChange, onSend, answering, error }) => {
  const { t } = useTranslation();
  const fieldRef = useRef(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = value.trim();
    // El botón se bloquea mientras contesta: el foco vuelve al campo
    fieldRef.current.focus();
    if (text && !answering) onSend(text);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) handleSubmit(event);
  };

  return (
    <form onSubmit={handleSubmit} className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-line bg-page px-4 py-3">
      {error && <Alert className="mb-3">{error}</Alert>}
      <div className="flex items-end gap-2">
        <textarea
          ref={fieldRef}
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MESSAGE_LENGTH}
          aria-label={t('assistant.write')}
          placeholder={t('assistant.write')}
          className={controlClass(false, 'block max-h-40 py-2.5 leading-relaxed resize-none field-sizing-content')}
        />
        <Button type="submit" icon={Send} loading={answering} aria-label={t('assistant.send')} className="px-0 w-12 h-12 shrink-0" />
      </div>
    </form>
  );
};

export default MessageForm;
