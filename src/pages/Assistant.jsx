/**
 * Asistente para contratar (IA-04): la persona cuenta qué necesita, el asistente pregunta, busca y
 * propone hasta tres trabajadores, y ella elige a quién enviar la solicitud. Solo se llega si el
 * backend lo tiene encendido.
 * @module pages/Assistant
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import Conversation from '../components/assistant/Conversation';
import MessageForm from '../components/assistant/MessageForm';
import ConfirmModal from '../components/modals/ConfirmModal';
import HiringModal from '../components/modals/HiringModal';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Page, PageHeader, PageLoading } from '../components/ui/Page';
import { CONVERSATION_LENGTH, MESSAGE_LENGTH } from '../api/agent';
import { useAuth } from '../context/AuthContext';
import { useAgent } from '../hooks/useAgent';

// En español en los dos idiomas: es el que entiende
const EXAMPLES = [
  'Se me tapó el sanitario y necesito a alguien hoy',
  'Quiero pintar la sala con alguien puntual y de buenas reseñas',
  'Busco un electricista cerca de El Rodadero para cambiar unos tacos',
];

const ERROR_KEYS = {
  throttled: 'assistant.errorThrottled',
  invalid: 'assistant.errorInvalid',
  busy: 'assistant.errorBusy',
  missing: 'assistant.errorMissing',
  failed: 'assistant.errorFailed',
  notDeleted: 'assistant.errorNotDeleted',
};

const Assistant = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { status, messages, answering, canDiscard, errorCode, send, discard, reload } = useAgent(user.id);
  const [text, setText] = useState('');
  const [discarding, setDiscarding] = useState(false);
  const [hiring, setHiring] = useState(null);
  const [sent, setSent] = useState({});

  const handleSend = async (message) => {
    setText('');
    const arrived = await send(message);
    // El que no llegó vuelve al campo, delante de lo que se haya escrito mientras
    if (!arrived) setText((written) => (written ? `${message}\n${written}` : message));
  };

  const handleHiringClose = (order) => {
    if (order) {
      setSent((orders) => ({ ...orders, [hiring.worker.id]: order.id }));
      toast.success(t('hiringModal.sent'));
    }
    setHiring(null);
  };

  if (status === 'loading') return <PageLoading />;

  if (status !== 'ready') {
    return (
      <Page>
        <PageHeader backTo={null} title={t('assistant.title')} />
        {status === 'failed' ? (
          <Alert action={<Button variant="secondary" className="px-4" onClick={reload}>{t('common.retry')}</Button>}>
            {t('assistant.loadError')}
          </Alert>
        ) : (
          <EmptyState title={t('assistant.unavailable')} action={<Button to="/search-workers">{t('search.title')}</Button>}>
            {t('assistant.unavailableText')}
          </EmptyState>
        )}
      </Page>
    );
  }

  // Llegó al tope: el backend ya no guarda más mensajes y pide empezar otra
  const isFull = messages.at(-1)?.source === 'guard'
    && messages.filter((message) => message.role === 'client').length > CONVERSATION_LENGTH;

  return (
    <Page width="form" className="pb-0!">
      <PageHeader
        backTo={null}
        title={t('assistant.title')}
        subtitle={t('assistant.subtitle')}
        actions={canDiscard && messages.length > 0 && (
          <Button variant="secondary" onClick={() => setDiscarding(true)}>{t('assistant.startOver')}</Button>
        )}
      />
      <p className="-mt-2 mb-6 text-sm text-muted max-w-prose">{t('assistant.privacyNote')}</p>

      {messages.length > 0 || answering ? (
        <Conversation
          messages={messages}
          answering={answering}
          sent={sent}
          onHire={(worker, description) => setHiring({ worker, description })}
        />
      ) : (
        <div>
          <p className="text-sm text-muted">{t('assistant.examples')}</p>
          <ul className="mt-1" lang="es">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => handleSend(example)}
                  className="min-h-11 py-2 text-left text-neutral-dark underline decoration-line-strong underline-offset-4 hover:text-primary hover:decoration-primary transition-colors"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isFull && (
        <Button variant="secondary" className="mt-4 scroll-mb-32" onClick={() => setDiscarding(true)}>{t('assistant.startOver')}</Button>
      )}

      <MessageForm
        value={text}
        onChange={setText}
        onSend={handleSend}
        answering={answering}
        error={errorCode && t(ERROR_KEYS[errorCode], { max: MESSAGE_LENGTH })}
      />

      <ConfirmModal
        isOpen={discarding}
        onClose={() => setDiscarding(false)}
        onConfirm={discard}
        title={t('assistant.discardTitle')}
        message={t('assistant.discardText')}
        confirmText={t('assistant.discardConfirm')}
        variant="danger"
      />
      <HiringModal
        isOpen={hiring !== null}
        onClose={handleHiringClose}
        workerProfileId={hiring?.worker.id}
        workerName={hiring?.worker.name}
        workerHourlyRate={hiring?.worker.hourly_rate}
        initialDescription={hiring?.description}
      />
    </Page>
  );
};

export default Assistant;
