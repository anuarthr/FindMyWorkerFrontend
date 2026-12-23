import { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Proposal from './Proposal';

/** Por qué contestó sin el modelo, si fue así. Solo lo dicen las respuestas recién llegadas. */
const RulesNote = ({ message }) => {
  const { t } = useTranslation();
  if (message.source !== 'rules') return null;
  return (
    <p className="mt-2 text-sm text-muted max-w-prose">
      {t(message.fallback_reason === 'person_limit' ? 'assistant.personLimit' : 'assistant.withoutModel')}
    </p>
  );
};

/**
 * Los mensajes, en la propia página. La vista va con el último de la persona, para que la
 * respuesta, que con tres propuestas no cabe en un teléfono, se lea desde el principio.
 * @param {Array} messages - De useAgent
 * @param {boolean} answering - Se está contestando el último
 * @param {Object} sent - Ver Proposal
 * @param {Function} onHire - Ver Proposal
 */
const Conversation = ({ messages, answering, sent, onHire }) => {
  const { t } = useTranslation();
  const lastOwnRef = useRef(null);
  const opened = useRef(false);
  const lastOwn = messages.findLastIndex((message) => message.role === 'client');

  useEffect(() => {
    const own = lastOwnRef.current;
    if (!own) return;
    // Quien subió a releer mientras esperaba se queda donde está
    const { top, bottom } = own.getBoundingClientRect();
    if (opened.current && !answering && (bottom < 0 || top > window.innerHeight)) return;
    own.scrollIntoView({ behavior: opened.current ? 'smooth' : 'auto', block: 'start' });
    opened.current = true;
  }, [messages, answering]);

  return (
    <div role="log" className="space-y-5">
      {messages.map((message, index) => (
        message.role === 'client' ? (
          <div key={index} ref={index === lastOwn ? lastOwnRef : null} className="scroll-mt-20 flex justify-end">
            <p className="max-w-[85%] px-3.5 py-2 rounded-xl rounded-br-sm bg-primary text-white whitespace-pre-wrap break-words">
              <span className="sr-only">{t('assistant.you')} </span>
              {message.text}
            </p>
          </div>
        ) : (
          <div key={index}>
            <span className="sr-only">{t('assistant.it')} </span>
            {message.kind === 'proposal' ? (
              <Proposal proposal={message.proposal} sent={sent} onHire={onHire} />
            ) : (
              <p lang="es" className="max-w-prose text-neutral-dark leading-relaxed whitespace-pre-line break-words">
                {message.text}
              </p>
            )}
            <RulesNote message={message} />
          </div>
        )
      ))}
      {answering && (
        <p className="flex items-center gap-2 text-muted">
          <Loader2 size={18} className="shrink-0 animate-spin text-primary" aria-hidden="true" />
          {t('assistant.answering')}
        </p>
      )}
    </div>
  );
};

export default Conversation;
