/**
 * Cuentas y textos de las trazas de la IA (IA-15), sin React. Los códigos y los nombres son los de
 * docs/AI_TRACES.md del backend; uno que esta versión de la web no conoce se enseña tal cual.
 * El import lleva la extensión porque las pruebas lo cargan en Node sin Vite.
 */
import { modelName } from './aiGatewayHelpers.js';

/** Las respuestas que manda el servidor en cada página */
export const PAGE_SIZE = 10;
export const FEATURES = ['agent', 'intake', 'knowledge', 'agreements'];
export const SOURCES = ['model', 'cache', 'rules', 'guard', 'search'];

/** Filtros y página de la dirección: `?feature=agent&source=rules&page=2` */
export const readFilters = (search) => {
  const params = new URLSearchParams(search);
  const page = Number(params.get('page'));
  return {
    feature: params.get('feature') ?? '',
    source: params.get('source') ?? '',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
};

/** Lo contrario de readFilters. La misma consulta sirve para la dirección y para la API. */
export const writeFilters = ({ feature, source, page }) => {
  const params = new URLSearchParams();
  if (feature) params.set('feature', feature);
  if (source) params.set('source', source);
  if (page > 1) params.set('page', page);
  const query = params.toString();
  return query && `?${query}`;
};

// Un espacio que no se parte: el número y su unidad no quedan en dos líneas
const NBSP = String.fromCharCode(160);

/** «0,2 ms», «502 ms» o «4,0 s». Los segundos van siempre con un decimal, para comparar las filas de un vistazo. */
export const formatDuration = (ms, locale) => {
  if (Math.round(ms) >= 1000) {
    return `${(ms / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${NBSP}s`;
  }
  return `${ms.toLocaleString(locale, { maximumFractionDigits: ms < 1 ? 1 : 0 })}${NBSP}ms`;
};

/**
 * Los pasos como un árbol: cada uno con su profundidad y con los que tiene dentro, en el orden en que
 * empezaron. El servidor guarda como mucho 100 por respuesta, así que un padre puede faltar: esos
 * pasos cuelgan de la respuesta entera, que es siempre el primero.
 */
export const stepTree = (spans) => {
  const [whole, ...steps] = spans;
  if (!whole) return null;
  const ids = new Set(spans.map(({ id }) => id));
  const inside = (parent, depth) => steps
    .filter((step) => (ids.has(step.parent) ? step.parent : whole.id) === parent)
    .map((step) => ({ ...step, depth, children: inside(step.id, depth + 1) }));
  return { ...whole, depth: 0, children: inside(whole.id, 1) };
};

/** Dónde empieza la barra de un paso y cuánto mide, en tantos por ciento de lo que duró la respuesta */
export const barPosition = ({ start_ms: start, duration_ms: duration }, total) => {
  // El servidor mide en décimas de milisegundo: una respuesta más corta llega con duración 0
  if (!total) return { left: 0, width: 100 };
  const left = Math.min((start / total) * 100, 100);
  return { left, width: Math.min((duration / total) * 100, 100 - left) };
};

/** Marcas redondas (1, 2 o 5, y ceros) para el eje del tiempo: el 0 y cinco más como mucho */
export const axisTicks = (total) => {
  if (!total) return [0];
  const power = Math.max(10 ** Math.floor(Math.log10(total / 5)), 0.1);
  const size = [1, 2, 5, 10].map((times) => times * power).find((candidate) => total / candidate <= 5);
  return Array.from({ length: Math.floor(total / size) + 1 }, (_, index) => index * size);
};

/** Dónde está el texto de cada clase de código. Los que ya tenían los otros paneles se toman de ellos. */
const CODE_KEYS = {
  feature: (code) => `aiGateway.routes.${code}.title`,
  source: (code) => [`aiTraces.sources.${code}`, `aiQuality.sources.${code}`],
  outcome: (code) => `aiTraces.outcomes.${code}`,
  reason: (code) => [`aiTraces.reasons.${code}`, `aiQuality.reasons.${code}`],
  state: (code) => `aiGateway.states.${code}.title`,
  trade: (code) => `professions.${code}`,
  urgency: (code) => `intake.urgency_${code}`,
  zone: (code) => `aiTraces.zones.${code}`,
  quality: (code) => `aiTraces.qualities.${code}`,
  meets: (code) => `aiTraces.meets.${code}`,
  toolOutcome: (code) => `aiTraces.toolOutcomes.${code}`,
  finishReason: (code) => `aiTraces.finishReasons.${code}`,
  mode: (code) => `aiTraces.modes.${code}`,
  verdict: (code) => `aiTraces.verdicts.${code}`,
  topic: (code) => `agreements.topics.${code}`,
};

export const codeText = (kind, code, t) => t(CODE_KEYS[kind](code), { defaultValue: code });

/** El mismo texto dentro de una frase, con minúscula. Un código sin texto (`RuntimeError`) queda como viene. */
const inSentence = (kind, code, t) => {
  const text = codeText(kind, code, t);
  return text === code ? code : text.charAt(0).toLowerCase() + text.slice(1);
};

/** «groq:gpt-oss-20b=minute_limit» es «gpt-oss-20b (sin cuota este minuto)» */
const stateText = (value, t) => {
  const [, model, state] = /^(?:[^:]*:)?(.+)=(.+)$/.exec(value) ?? [];
  return model ? `${modelName(model)} (${inSentence('state', state, t)})` : value;
};

/** Un paso se conoce por su primera palabra y, si es una herramienta, por cuál: «execute_tool buscar_trabajadores» */
const stepKey = (name) => {
  const [operation, target] = name.split(' ');
  if (operation === 'invoke_agent' || operation === 'invoke_workflow') return 'whole';
  return operation === 'execute_tool' ? target : operation;
};

export const stepName = (name, t) => t(`aiTraces.steps.${stepKey(name)}.name`, {
  defaultValue: name,
  model: modelName(name.split(' ')[1] ?? ''),
});

export const stepAbout = (name, t) => t(`aiTraces.steps.${stepKey(name)}.about`, { defaultValue: '' });

/** En qué se va el tiempo de un paso: el modelo, nuestro código o una espera. `group` solo reúne a otros. */
const STEP_KINDS = { whole: 'group', gateway: 'group', review: 'group', wait_for_room: 'wait', chat: 'model' };

export const stepKind = (name) => STEP_KINDS[stepKey(name)] ?? 'code';

/**
 * Lo que hay que mirar en un paso: falló (`failed`), el código no lo aceptó (`rejected`) o se lo
 * devolvió al modelo (`questioned`), o una búsqueda no encontró nada (`empty`). Una revisión que paró
 * la respuesta de la ayuda también es `rejected`, con su texto. `null` si no hay nada.
 */
export const stepProblem = (attributes, t) => {
  if (attributes['findmyworker.knowledge.verdicts']?.some((verdict) => verdict !== 'yes')) {
    return { kind: 'rejected', text: t('aiTraces.problems.review') };
  }
  const error = attributes['error.type'];
  const outcome = attributes['findmyworker.tool.outcome'];
  // El agente busca trabajadores; la ayuda, textos
  const found = attributes['findmyworker.workers'] ?? attributes['findmyworker.knowledge.passages'];
  let kind = null;
  if (outcome === 'rejected' || outcome === 'questioned') kind = outcome;
  else if (error) kind = 'failed';
  else if (found?.length === 0) kind = 'empty';
  return kind && { kind, text: t(`aiTraces.problems.${kind}`, { reason: error && inSentence('reason', error, t) }) };
};

/** «El agente propuso a 3 personas en 4,0 s. Decidió el modelo.» */
export const summaryText = ({ feature, outcome, source, duration_ms: duration, spans }, t, locale) => {
  const time = formatDuration(duration, locale);
  const what = t(`aiTraces.summary.${feature}.${outcome}`, {
    time,
    count: spans[0]?.attributes['findmyworker.workers']?.length,
    defaultValue: t('aiTraces.summary.other', { outcome: codeText('outcome', outcome, t), time }),
  });
  const who = t(`aiTraces.decided.${source || 'nobody'}`, { defaultValue: t('aiTraces.decided.other', { source }) });
  return `${what} ${who}`;
};

/** Una frase por cada código de `findings`. Con `tool`, la que hable de esa herramienta o de ese paso si la hay. */
export const findingText = ({ code, tool, reason, states, model, ms, count, step }, t, locale) => {
  const why = reason && inSentence('reason', reason, t);
  return t(`aiTraces.findings.${code}`, {
    defaultValue: code,
    context: tool,
    tool,
    count,
    reason: why,
    states: states?.length ? new Intl.ListFormat(locale).format(states.map((state) => stateText(state, t))) : why,
    model: model && modelName(model),
    time: ms && formatDuration(ms, locale),
    step: step && stepName(step, t),
  });
};

/** Qué clase de código trae cada dato. Los demás se enseñan como vienen: un modelo, una versión, un número. */
const ATTRIBUTE_CODES = {
  'error.type': 'reason',
  'gen_ai.response.finish_reasons': 'finishReason',
  'findmyworker.feature': 'feature',
  'findmyworker.gateway.route': 'feature',
  'findmyworker.source': 'source',
  'findmyworker.outcome': 'outcome',
  'findmyworker.reason': 'reason',
  'findmyworker.trade': 'trade',
  'findmyworker.zone': 'zone',
  'findmyworker.intake.urgency': 'urgency',
  'findmyworker.agent.quality': 'quality',
  'findmyworker.agent.stopped': 'reason',
  'findmyworker.tool.outcome': 'toolOutcome',
  'findmyworker.proposal.trades': 'trade',
  'findmyworker.proposal.meets': 'meets',
  'findmyworker.knowledge.mode': 'mode',
  'findmyworker.knowledge.verdicts': 'verdict',
  'findmyworker.agreements.agreed': 'topic',
  'findmyworker.agreements.proposed': 'topic',
  'findmyworker.agreements.left_out': 'reason',
};

const valueText = (name, value, t, locale) => {
  if (typeof value === 'boolean') return t(`aiTraces.values.${value ? 'yes' : 'no'}`);
  if (name === 'findmyworker.workers') return t('aiTraces.values.worker', { number: value });
  if (name === 'findmyworker.gateway.states') return stateText(value, t);
  if (typeof value === 'number') return value.toLocaleString(locale);
  return ATTRIBUTE_CODES[name] ? codeText(ATTRIBUTE_CODES[name], value, t) : String(value);
};

/** Los datos de un paso para enseñarlos: el nombre técnico, su etiqueta en llano y el valor */
export const stepData = (attributes, t, locale) => Object.entries(attributes).map(([name, value]) => ({
  name,
  label: t(`aiTraces.attributes.${name}`, { defaultValue: name }),
  value: Array.isArray(value)
    ? value.map((item) => valueText(name, item, t, locale)).join(', ') || t('aiTraces.values.none')
    : valueText(name, value, t, locale),
}));
