/**
 * Ayuda con fuentes (IA-13): se pregunta con palabras corrientes y salen los textos que lo
 * contestan, de la ayuda de FindMyWorker o de la ley, con el enlace para comprobarlos. Si el
 * backend tiene un modelo, redacta la respuesta con ellos y los cita.
 * @module pages/Help
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { QUESTION_LENGTH } from '../api/knowledge';
import Passage from '../components/help/Passage';
import WrittenAnswer from '../components/help/WrittenAnswer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { TextArea } from '../components/ui/Field';
import { Page, PageHeader } from '../components/ui/Page';
import { useAuth } from '../context/AuthContext';
import { useFormErrors } from '../hooks/useFormErrors';
import { useKnowledge } from '../hooks/useKnowledge';

/**
 * Preguntas de ejemplo por rol. Van en español en los dos idiomas porque las fuentes están en
 * español. Antes de cambiar una, comprueba que el backend la contesta.
 */
const EXAMPLES = {
  CLIENT: [
    '¿Cuántos meses dura la garantía de una reparación?',
    '¿Me cobran si cancelo una orden?',
    '¿Qué significa que un trabajador esté verificado?',
  ],
  WORKER: [
    '¿Cómo se calcula el precio de una orden?',
    '¿Puedo corregir las horas que ya registré?',
    '¿Quién puede dejarme una reseña?',
  ],
};

const ERROR_KEYS = {
  throttled: 'help.errorThrottled',
  invalid: 'help.errorInvalid',
  failed: 'help.errorFailed',
};

/** La respuesta y los textos encontrados, o qué hacer si no hay ninguno */
const Results = ({ result }) => {
  const { t } = useTranslation();
  const titleRef = useRef(null);
  const { question, passages, answer } = result;
  const cited = new Set(answer?.sentences?.flatMap((sentence) => sentence.passages));

  // Salen debajo del formulario, en el teléfono fuera de la vista. El foco va con el título
  // para que el lector de pantalla siga desde aquí.
  useEffect(() => {
    titleRef.current.focus({ preventScroll: true });
    titleRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <section className="pt-8">
      <h2 ref={titleRef} tabIndex={-1} className="scroll-mt-20 outline-none text-xl font-bold text-neutral-dark">
        {passages.length ? t('help.resultsTitle') : t('help.notFoundTitle')}
      </h2>
      <p className="mt-1 text-muted break-words">{t('help.yourQuestion', { question })}</p>

      {passages.length ? (
        <>
          {answer && <WrittenAnswer answer={answer} passages={passages} />}
          <ol className="mt-4 bg-surface rounded-xl border border-line px-4 sm:px-6 divide-y divide-line">
            {passages.map((passage, position) => (
              <Passage
                key={passage.key}
                passage={passage}
                number={position + 1}
                unfolded={position === 0 || cited.has(passage.key)}
              />
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted max-w-prose">{t('help.notice')}</p>
        </>
      ) : (
        <p className="mt-4 text-neutral-dark max-w-prose">{t('help.notFoundText')}</p>
      )}
    </section>
  );
};

const Help = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const { writes, result, searching, errorCode, ask } = useKnowledge();
  const [question, setQuestion] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (searching) return;
    const trimmed = question.trim();
    const tooShort = trimmed.length < QUESTION_LENGTH.min && t('help.minChars', QUESTION_LENGTH);
    if (!showErrors({ question: tooShort })) ask(trimmed);
  };

  const handleChange = (event) => {
    setQuestion(event.target.value);
    clearError('question');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) handleSubmit(event);
  };

  const pickExample = (example) => {
    setQuestion(example);
    clearError('question');
    ask(example);
  };

  return (
    <Page width="form">
      <PageHeader title={t('help.title')} subtitle={t('help.subtitle')} />

      <Card>
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextArea
            name="question"
            label={t('help.label')}
            hint={t(writes ? 'help.privacyNoteWithModel' : 'help.privacyNote')}
            error={errors.question}
            placeholder={t('help.placeholder')}
            value={question}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            maxLength={QUESTION_LENGTH.max}
            rows={2}
          />

          <div>
            <p className="text-sm text-muted">{t('help.examples')}</p>
            <ul className="mt-1" lang="es">
              {(EXAMPLES[user?.role] || EXAMPLES.CLIENT).map((example) => (
                <li key={example}>
                  <button
                    type="button"
                    onClick={() => pickExample(example)}
                    disabled={searching}
                    className="min-h-11 py-2 text-left text-neutral-dark underline decoration-line-strong underline-offset-4 enabled:hover:text-primary enabled:hover:decoration-primary transition-colors disabled:opacity-60"
                  >
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <Button type="submit" loading={searching} className="w-full sm:w-auto">
            {searching ? t('help.searching') : t('help.submit')}
          </Button>

          {errorCode && <Alert>{t(ERROR_KEYS[errorCode], QUESTION_LENGTH)}</Alert>}
        </form>
      </Card>

      {result && <Results result={result} />}
    </Page>
  );
};

export default Help;
