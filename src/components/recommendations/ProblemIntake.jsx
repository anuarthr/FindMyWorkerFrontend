/**
 * «Cuéntame qué pasa» (IA-02): el cliente describe el problema con sus palabras,
 * el backend devuelve la solicitud (oficio, urgencia, resumen, palabras para
 * buscar y preguntas) y desde la tarjeta se lanza la búsqueda de trabajadores.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PROFESSION_CODES } from '../../config/constants';
import { useFormErrors } from '../../hooks/useFormErrors';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { Select, TextArea } from '../ui/Field';

const URGENCY_STYLES = {
  URGENT: 'text-red-800',
  SOON: 'text-amber-900',
  FLEXIBLE: 'text-green-800',
};

const ERROR_KEYS = {
  throttled: 'intake.errorThrottled',
  invalid: 'intake.errorInvalid',
  failed: 'intake.errorFailed',
};

/**
 * Tarjeta con la solicitud entendida y la búsqueda.
 * El filtro de oficio empieza con lo que entendió el backend y el cliente puede
 * cambiarlo antes de buscar: sin modelo, las reglas fallan el oficio a menudo.
 * «Otro» empieza sin filtro porque es el cajón de lo que no encaja en un oficio.
 * @param {Object} result - Respuesta de POST /api/intake/
 * @param {Function} onSearch - onSearch(searchQuery, profession); profession '' busca en todos
 * @param {boolean} searchDisabled - El buscador todavía no está listo
 * @param {boolean} searching - Hay una búsqueda en curso
 * @param {boolean} hasLocation - El cliente eligió su ubicación en el buscador
 * @param {Function} t - Función de traducción
 */
const IntakeResult = ({ result, onSearch, searchDisabled, searching, hasLocation, t }) => {
  const { request, source } = result;
  const [trade, setTrade] = useState(request.profession === 'OTHER' ? '' : request.profession);

  if (!request.in_scope) {
    return <Alert tone="warning" title={t('intake.outOfScopeTitle')}>{t('intake.outOfScopeText')}</Alert>;
  }

  // Con las reglas el resumen repite el texto y no hay preguntas: solo se muestran oficio y urgencia.
  const fromModel = source !== 'rules';

  return (
    <div className="border-t border-line pt-5 space-y-4">
      <div>
        <h3 className="font-bold text-neutral-dark">{t('intake.resultTitle')}</h3>
        <p className="text-sm text-muted">{fromModel ? t('intake.fromModel') : t('intake.rulesNote')}</p>
      </div>

      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-muted">{t('intake.trade')}</dt>
          <dd className="font-semibold text-neutral-dark">{t(`professions.${request.profession}`)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{t('intake.urgency')}</dt>
          <dd className={`font-semibold ${URGENCY_STYLES[request.urgency] || ''}`}>{t(`intake.urgency_${request.urgency}`)}</dd>
        </div>
        {fromModel && request.summary && (
          <div className="col-span-2">
            <dt className="text-sm text-muted">{t('intake.summary')}</dt>
            <dd className="text-neutral-dark break-words">{request.summary}</dd>
          </div>
        )}
        {fromModel && request.questions?.length > 0 && (
          <div className="col-span-2">
            <dt className="text-sm text-muted">{t('intake.questions')}</dt>
            <dd>
              <ul className="list-disc pl-5 text-neutral-dark">
                {request.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>

      <Select label={t('intake.tradeFilter')} value={trade} onChange={(event) => setTrade(event.target.value)}>
        <option value="">{t('intake.allTrades')}</option>
        {PROFESSION_CODES.map((code) => (
          <option key={code} value={code}>{t(`professions.${code}`)}</option>
        ))}
      </Select>

      <div>
        <Button
          onClick={() => onSearch(request.search_query, trade)}
          disabled={searchDisabled}
          loading={searching}
          className="w-full sm:w-auto"
        >
          {searching ? t('search.searching') : t('intake.searchButton')}
        </Button>
        {(searchDisabled || !hasLocation) && (
          <p className="text-sm text-muted mt-2">{searchDisabled ? t('search.waitingModel') : t('intake.locationHint')}</p>
        )}
      </div>
    </div>
  );
};

/**
 * Formulario de «Cuéntame qué pasa»
 * @param {Object} intake - Estado de useProblemIntake()
 * @param {Function} onSearch - onSearch(searchQuery, profession) busca trabajadores
 * @param {boolean} searchDisabled - El buscador todavía no está listo
 * @param {boolean} searching - Hay una búsqueda en curso
 * @param {boolean} hasLocation - El cliente eligió su ubicación en el buscador
 */
const ProblemIntake = ({ intake, onSearch, searchDisabled, searching, hasLocation }) => {
  const { t } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const [text, setText] = useState('');
  const { config, result, interpreting, errorCode, interpret, reset } = intake;

  const minChars = config?.minChars ?? 10;
  const maxChars = config?.maxChars ?? 1000;
  const trimmed = text.trim();

  const handleSubmit = (event) => {
    event.preventDefault();
    if (interpreting) return;
    const hasErrors = showErrors({ problem: trimmed.length < minChars && t('intake.minChars', { min: minChars }) });
    if (!hasErrors) interpret(trimmed);
  };

  const handleChange = (event) => {
    setText(event.target.value);
    clearError('problem');
    // La tarjeta (o el análisis en curso) deja de corresponder al texto en cuanto este cambia.
    if (result || errorCode || interpreting) reset();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) handleSubmit(event);
  };

  const pickExample = (example) => {
    setText(example);
    clearError('problem');
    interpret(example);
  };

  return (
    <Card title={t('intake.title')} description={t('intake.subtitle')}>
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextArea
          name="problem"
          label={t('intake.label')}
          hint={t('intake.privacyNote')}
          error={errors.problem}
          placeholder={t('intake.placeholder')}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          maxLength={maxChars}
        />

        {config?.examples?.length > 0 && !result && (
          <div>
            <p className="text-sm text-muted">{t('intake.examples')}</p>
            <ul className="mt-1">
              {config.examples.map((example) => (
                <li key={example}>
                  <button
                    type="button"
                    onClick={() => pickExample(example)}
                    disabled={interpreting}
                    className="min-h-11 py-2 text-left text-neutral-dark underline decoration-line-strong underline-offset-4 enabled:hover:text-primary enabled:hover:decoration-primary transition-colors disabled:opacity-60"
                  >
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Con la respuesta a la vista, el botón principal pasa a ser el de buscar */}
        <Button type="submit" variant={result ? 'secondary' : 'primary'} loading={interpreting} className="w-full sm:w-auto">
          {interpreting ? t('intake.interpreting') : t('intake.submit')}
        </Button>

        {errorCode && (
          <Alert>{t(ERROR_KEYS[errorCode] || ERROR_KEYS.failed, { min: minChars, max: maxChars })}</Alert>
        )}
      </form>

      {/* Se anuncia a los lectores de pantalla cuando aparece la tarjeta. */}
      <div aria-live="polite" className={result ? 'mt-5' : ''}>
        {result && (
          <IntakeResult
            key={result.intake_id}
            result={result}
            onSearch={onSearch}
            searchDisabled={searchDisabled}
            searching={searching}
            hasLocation={hasLocation}
            t={t}
          />
        )}
      </div>
    </Card>
  );
};

export default ProblemIntake;
