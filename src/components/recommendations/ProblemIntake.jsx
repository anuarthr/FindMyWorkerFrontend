/**
 * «Cuéntame qué pasa» (IA-02): el cliente describe el problema con sus palabras,
 * el backend devuelve la solicitud (oficio, urgencia, resumen, palabras para
 * buscar y preguntas) y desde la tarjeta se lanza la búsqueda de trabajadores.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, MessageSquareText, Search, Sparkles } from 'lucide-react';
import { PROFESSION_CODES } from '../../config/constants';

const URGENCY_STYLES = {
  URGENT: 'bg-red-100 text-red-700',
  SOON: 'bg-amber-100 text-amber-800',
  FLEXIBLE: 'bg-green-100 text-green-700',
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
    return (
      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-md">
        <p className="font-bold text-amber-800 text-sm">{t('intake.outOfScopeTitle')}</p>
        <p className="text-amber-700 text-xs mt-1">{t('intake.outOfScopeText')}</p>
      </div>
    );
  }

  // Con las reglas el resumen repite el texto y no hay preguntas: solo se muestran oficio y urgencia.
  const fromModel = source !== 'rules';

  return (
    <div className="border border-neutral-dark/10 bg-neutral-light/40 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-bold text-neutral-dark text-sm">{t('intake.resultTitle')}</h3>
        {fromModel && (
          <span className="flex items-center gap-1 text-xs font-bold text-primary">
            <Sparkles size={12} />
            {t('intake.fromModel')}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="text-xs font-bold px-2 py-1 rounded-full bg-white border border-neutral-dark/10 text-neutral-dark">
          {t('intake.trade')}: {t(`professions.${request.profession}`)}
        </span>
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${URGENCY_STYLES[request.urgency] || ''}`}>
          {t('intake.urgency')}: {t(`intake.urgency_${request.urgency}`)}
        </span>
      </div>

      {fromModel && request.summary && (
        <p className="text-sm text-neutral-dark">
          <span className="font-bold">{t('intake.summary')}: </span>
          {request.summary}
        </p>
      )}

      {fromModel && request.questions?.length > 0 && (
        <div>
          <p className="text-xs font-bold text-neutral-dark">{t('intake.questions')}</p>
          <ul className="list-disc pl-5 mt-1 text-xs text-neutral-dark/80 space-y-0.5">
            {request.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      )}

      {!fromModel && <p className="text-xs text-gray-600">{t('intake.rulesNote')}</p>}

      <div className="pt-3 border-t border-neutral-dark/10 space-y-3">
        <div>
          <label htmlFor="problem-intake-trade" className="block text-xs font-bold text-neutral-dark mb-1">
            {t('intake.tradeFilter')}
          </label>
          <select
            id="problem-intake-trade"
            value={trade}
            onChange={(event) => setTrade(event.target.value)}
            className="w-full px-3 py-2 border border-neutral-dark/20 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">{t('intake.allTrades')}</option>
            {PROFESSION_CODES.map((code) => (
              <option key={code} value={code}>{t(`professions.${code}`)}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onSearch(request.search_query, trade)}
          disabled={searchDisabled || searching}
          className="w-full py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {searching ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
          {searching ? t('search.searching') : t('intake.searchButton')}
        </button>

        {searchDisabled && <p className="text-xs text-center text-gray-500">{t('search.waitingModel')}</p>}
        {!searchDisabled && !hasLocation && (
          <p className="text-xs text-center text-gray-500">{t('intake.locationHint')}</p>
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
  const [text, setText] = useState('');
  const { config, result, interpreting, errorCode, interpret, reset } = intake;

  const minChars = config?.minChars ?? 10;
  const maxChars = config?.maxChars ?? 1000;
  const trimmed = text.trim();
  const canSubmit = trimmed.length >= minChars && trimmed.length <= maxChars && !interpreting;

  const handleSubmit = () => {
    if (canSubmit) interpret(trimmed);
  };

  const handleChange = (event) => {
    setText(event.target.value);
    // La tarjeta (o el análisis en curso) deja de corresponder al texto en cuanto este cambia.
    if (result || errorCode || interpreting) reset();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const pickExample = (example) => {
    setText(example);
    interpret(example);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-dark/10 p-6 space-y-4">
      <div>
        <h2 className="font-bold text-neutral-dark flex items-center gap-2">
          <MessageSquareText size={18} className="text-primary" />
          {t('intake.title')}
        </h2>
        <p className="text-xs text-gray-500 mt-1">{t('intake.subtitle')}</p>
      </div>

      <div>
        <label htmlFor="problem-intake-text" className="block text-sm font-bold text-neutral-dark mb-2">
          {t('intake.label')}
        </label>
        <textarea
          id="problem-intake-text"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={t('intake.placeholder')}
          maxLength={maxChars}
          rows={3}
          className="w-full px-4 py-3 border border-neutral-dark/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
        />
        <div className="flex justify-between gap-3 text-xs text-gray-500 mt-1">
          <span>{t('intake.privacyNote')}</span>
          <span className="shrink-0">{text.length}/{maxChars}</span>
        </div>
      </div>

      {config?.examples?.length > 0 && (
        <div>
          <p className="text-xs font-bold text-neutral-dark mb-2">{t('intake.examples')}</p>
          <div className="flex flex-wrap gap-2">
            {config.examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => pickExample(example)}
                disabled={interpreting}
                className="text-xs text-left px-3 py-1.5 rounded-full bg-neutral-light text-neutral-dark enabled:hover:bg-primary enabled:hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="w-full py-3 bg-primary text-white font-bold rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {interpreting ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
        {interpreting ? t('intake.interpreting') : t('intake.submit')}
      </button>

      {!interpreting && trimmed.length > 0 && trimmed.length < minChars && (
        <p className="text-xs text-center text-gray-500">{t('intake.minChars', { min: minChars })}</p>
      )}

      {errorCode && (
        <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded-md" role="alert">
          <p className="text-red-700 text-xs">
            {t(ERROR_KEYS[errorCode] || ERROR_KEYS.failed, { min: minChars, max: maxChars })}
          </p>
        </div>
      )}

      {/* Se anuncia a los lectores de pantalla cuando aparece la tarjeta. */}
      <div aria-live="polite">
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
    </div>
  );
};

export default ProblemIntake;
