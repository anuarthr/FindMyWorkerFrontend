// Pruebas de las cuentas y los textos de las trazas con el corredor de Node (npm test).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import i18next from 'i18next';
import {
  FEATURES, axisTicks, barPosition, codeText, findingText, formatDuration, readFilters, stepAbout, stepData, stepKind, stepName,
  stepProblem, stepTree, summaryText, writeFilters,
} from './aiTracesHelpers.js';

// Con los textos de verdad: un código sin el suyo se vería tal cual en la página
const read = (language) => JSON.parse(readFileSync(new URL(`../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
const texts = { es: read('es'), en: read('en') };
const i18n = i18next.createInstance();
await i18n.init({
  lng: 'es',
  resources: { es: { translation: texts.es }, en: { translation: texts.en } },
  interpolation: { escapeValue: false },
});
const t = i18n.getFixedT('es');
const inEnglish = i18n.getFixedT('en');
// La duración lleva un espacio que no se parte
const plain = (text) => text.replace(/\s/g, ' ');

const span = (id, parent, start, duration, name = 'gateway agent', attributes = {}) => (
  { id, parent, name, kind: 'internal', start_ms: start, duration_ms: duration, attributes }
);
/** El árbol en una línea por paso, con su sangría */
const outline = (step) => [`${'-'.repeat(step.depth)}${step.id}`, ...step.children.flatMap(outline)];

test('los filtros van a la dirección y vuelven', () => {
  const filters = { feature: 'agent', source: 'rules', page: 2 };
  assert.equal(writeFilters(filters), '?feature=agent&source=rules&page=2');
  assert.deepEqual(readFilters('?feature=agent&source=rules&page=2'), filters);
  assert.equal(writeFilters({ feature: '', source: 'cache', page: 1 }), '?source=cache');
  assert.equal(writeFilters({ feature: '', source: '', page: 1 }), '');
  assert.deepEqual(readFilters(''), { feature: '', source: '', page: 1 });
});

test('una página que no es un número es la primera, y un filtro desconocido se conserva', () => {
  for (const page of ['0', '-1', '1.5', 'dos', '']) assert.equal(readFilters(`?page=${page}`).page, 1, page);
  const query = writeFilters(readFilters('?feature=ayuda&source=a%26b'));
  assert.equal(query, '?feature=ayuda&source=a%26b');
});

test('formatDuration elige la unidad y deja siempre un decimal en los segundos', () => {
  const write = (ms, locale = 'es-CO') => plain(formatDuration(ms, locale));
  assert.equal(write(0), '0 ms');
  assert.equal(write(0.2), '0,2 ms');
  assert.equal(write(1.2), '1 ms');
  assert.equal(write(501.7), '502 ms');
  assert.equal(write(999.6), '1,0 s');
  assert.equal(write(4006.6), '4,0 s');
  assert.equal(write(27160.7, 'en-US'), '27.2 s');
});

test('stepTree pone cada paso dentro del suyo, con su profundidad y en orden', () => {
  const tree = stepTree([
    span('raiz', '', 0, 100), span('espera', 'raiz', 1, 9), span('pasarela', 'raiz', 10, 50), span('modelo', 'pasarela', 11, 48),
    span('herramienta', 'raiz', 61, 5),
  ]);
  assert.deepEqual(outline(tree), ['raiz', '-espera', '-pasarela', '--modelo', '-herramienta']);
});

test('stepTree cuelga de la respuesta entera un paso cuyo padre no llegó, con los que tiene dentro', () => {
  const tree = stepTree([span('raiz', '', 0, 100), span('huerfano', 'perdido', 5, 10), span('hijo', 'huerfano', 6, 2)]);
  assert.deepEqual(outline(tree), ['raiz', '-huerfano', '--hijo']);
});

test('stepTree con un solo paso, y sin ninguno', () => {
  assert.deepEqual(outline(stepTree([span('raiz', '', 0, 0.1)])), ['raiz']);
  assert.equal(stepTree([]), null);
});

test('barPosition coloca la barra según cuándo empezó y cuánto duró', () => {
  assert.deepEqual(barPosition(span('a', '', 1000, 500), 4000), { left: 25, width: 12.5 });
  assert.deepEqual(barPosition(span('a', '', 0, 4000), 4000), { left: 0, width: 100 });
});

test('barPosition no se sale por la derecha ni divide entre cero', () => {
  // Cada tiempo se redondea por su cuenta: el último paso puede acabar una décima después que la respuesta
  const { left, width } = barPosition(span('a', '', 1327.6, 1), 1328.5);
  assert.ok(left < 100 && width > 0 && left + width === 100);
  assert.deepEqual(barPosition(span('a', '', 1328.6, 0.1), 1328.5), { left: 100, width: 0 });
  assert.deepEqual(barPosition(span('a', '', 0, 0), 0), { left: 0, width: 100 });
});

test('axisTicks da marcas redondas y pocas', () => {
  assert.deepEqual(axisTicks(4006.6), [0, 1000, 2000, 3000, 4000]);
  assert.deepEqual(axisTicks(27160.7), [0, 10000, 20000]);
  assert.deepEqual(axisTicks(803.7), [0, 200, 400, 600, 800]);
  assert.deepEqual(axisTicks(0.1), [0, 0.1]);
  assert.deepEqual(axisTicks(0), [0]);
  for (const total of [0.3, 1.2, 9, 47, 402.5, 1328.5, 5000, 61000]) {
    const ticks = axisTicks(total);
    assert.ok(ticks.length >= 2 && ticks.length <= 6 && ticks.at(-1) <= total, `${total}: ${ticks}`);
  }
});

test('codeText usa los textos de los otros paneles, y un código desconocido sale tal cual', () => {
  assert.equal(codeText('reason', 'daily_limit', t), 'Se acabó el cupo del día');
  assert.equal(codeText('reason', 'reviews_not_read', t), 'Opinaba de las reseñas sin haberlas leído');
  assert.equal(codeText('source', 'rules', t), 'Las reglas de respaldo');
  assert.equal(codeText('source', 'search', t), 'Solo la búsqueda');
  assert.equal(codeText('feature', 'agent', t), 'Asistente para contratar');
  assert.equal(codeText('feature', 'agreements', t), '¿Qué acordamos?');
  for (const kind of ['reason', 'source', 'outcome', 'feature', 'zone']) assert.equal(codeText(kind, 'algo_nuevo', t), 'algo_nuevo');
  assert.equal(codeText('reason', 'django.db.utils.OperationalError', t), 'django.db.utils.OperationalError');
});

const answer = (feature, outcome, source, duration, workers) => ({
  feature, outcome, source, duration_ms: duration, spans: [span('raiz', '', 0, duration, '', { 'findmyworker.workers': workers })],
});
const summary = (...fields) => plain(summaryText(answer(...fields), t, 'es-CO'));

test('summaryText cuenta qué salió, en cuánto y quién decidió', () => {
  assert.equal(summary('agent', 'proposal', 'model', 4006.6, [1, 2, 3]), 'El agente propuso a 3 personas en 4,0 s. Decidió el modelo.');
  assert.equal(summary('agent', 'proposal', 'rules', 1328.5, [7]), 'El agente propuso a 1 persona en 1,3 s. Decidieron las reglas de respaldo.');
  assert.equal(summary('intake', 'request', 'model', 803.7), '«Cuéntame qué pasa» armó una solicitud en 804 ms. Decidió el modelo.');
  assert.equal(summary('agent', 'error', '', 27160.7), 'El agente se rompió a los 27,2 s. Nadie alcanzó a contestar.');
  assert.equal(summary('knowledge', 'unavailable', 'search', 1220), 'La ayuda no enseñó una respuesta redactada. Tardó 1,2 s. Solo contestó la búsqueda.');
  assert.equal(summary('agreements', 'agreed', 'model', 2310), '«¿Qué acordamos?» encontró algo acordado en 2,3 s. Decidió el modelo.');
  assert.equal(summary('agreements', 'nothing', 'rules', 12), '«¿Qué acordamos?» no encontró acuerdos ni propuestas. Tardó 12 ms. Decidieron las reglas de respaldo.');
});

test('summaryText no se rompe con una función, un resultado o un origen que no conoce', () => {
  assert.equal(summary('precios', 'cita', 'otro', 500), 'cita en 500 ms. Contestó: otro.');
  assert.equal(summary('agent', 'proposal', 'model', 500), 'Propuso trabajadores en 500 ms. Decidió el modelo.');
  assert.equal(summaryText({ ...answer('agent', 'message', 'model', 500), spans: [] }, inEnglish, 'en-US').split('.')[1], ' The model decided');
});

const finding = (data) => plain(findingText(data, t, 'es-CO'));

test('findingText escribe una frase por cada código', () => {
  assert.equal(finding({ code: 'waited', ms: 2996 }), 'Esperó 3,0 s a que volviera la cuota del minuto.');
  assert.equal(
    finding({ code: 'refused', tool: 'proponer_opciones', reason: 'reviews_not_read' }),
    'El código no aceptó una propuesta: opinaba de las reseñas sin haberlas leído.',
  );
  assert.equal(
    finding({ code: 'refused', tool: 'check_message', reason: 'names_unproposed_workers' }),
    'El código no aceptó un mensaje: nombraba a trabajadores en vez de proponerlos.',
  );
  assert.equal(
    finding({ code: 'model_failed', model: 'openai/gpt-oss-20b', reason: 'rate_limited' }),
    'gpt-oss-20b no dio una respuesta que sirviera: el proveedor pidió esperar.',
  );
  assert.equal(
    finding({ code: 'nobody_asked', reason: 'cooling_down', states: ['groq:gpt-oss-20b=minute_limit', 'groq:gpt-oss-120b=daily_limit'] }),
    'No se pudo preguntar a ningún modelo: gpt-oss-20b (sin cuota este minuto) y gpt-oss-120b (sin cuota por hoy).',
  );
  assert.equal(finding({ code: 'nobody_asked', reason: 'disabled', states: [] }), 'No se pudo preguntar a ningún modelo: el modelo está apagado.');
  assert.equal(finding({ code: 'reasons_replaced', count: 1 }), 'El código cambió una razón que escribió el modelo, porque no salía de los datos.');
  assert.match(finding({ code: 'reasons_replaced', count: 2 }), /cambió 2 razones/);
  assert.equal(finding({ code: 'nothing_found', tool: 'buscar_trabajadores' }), 'Una búsqueda no encontró a nadie.');
  assert.equal(finding({ code: 'nothing_found', tool: 'retrieval' }), 'La búsqueda no encontró ningún texto que hable de la pregunta.');
  assert.equal(finding({ code: 'not_written', reason: 'daily_limit' }), 'La ayuda no enseñó una respuesta redactada: se acabó el cupo del día.');
  assert.equal(
    finding({ code: 'not_written', reason: 'not_backed' }),
    'La ayuda no enseñó una respuesta redactada: una frase no estaba entera en el texto que cita.',
  );
  assert.equal(
    finding({ code: 'model_failed', model: 'openai/gpt-oss-120b', reason: 'figures_not_in_passages' }),
    'gpt-oss-120b no dio una respuesta que sirviera: traía cifras que no están en el pasaje que cita.',
  );
  assert.equal(
    finding({ code: 'left_out', reason: 'value_not_in_messages' }),
    'Un dato leído en el chat no se enseñó: la cifra, el día o la hora no están en los mensajes que cita.',
  );
  assert.equal(finding({ code: 'left_out', reason: 'citation_missing' }), 'Un dato leído en el chat no se enseñó: faltaba decir de qué texto o mensaje salía.');
  assert.match(finding({ code: 'lowered', count: 1 }), /^Un dato leído como acuerdo salió como propuesta/);
  assert.match(finding({ code: 'lowered', count: 2 }), /^2 datos leídos como acuerdos salieron como propuestas/);
  assert.equal(
    finding({ code: 'broke', reason: 'RuntimeError', step: 'execute_tool buscar_trabajadores' }),
    'Se rompió en el paso «Busca trabajadores». Error del programa: RuntimeError.',
  );
});

test('findingText enseña tal cual lo que no conoce', () => {
  assert.equal(finding({ code: 'algo_nuevo' }), 'algo_nuevo');
  assert.equal(finding({ code: 'refused', tool: 'borrar_todo', reason: 'prohibido' }), 'El código no aceptó «borrar_todo»: prohibido.');
  assert.match(finding({ code: 'nobody_asked', reason: 'cooling_down', states: ['groq:gpt=dormido', 'raro'] }), /gpt \(dormido\) y raro\.$/);
  assert.match(finding({ code: 'broke', reason: 'KeyError', step: 'paso nuevo' }), /«paso nuevo»/);
});

test('cada paso tiene un nombre en llano, y uno desconocido, el suyo', () => {
  assert.equal(stepName('invoke_agent hiring_agent', t), 'La respuesta entera');
  assert.equal(stepName('chat openai/gpt-oss-20b', t), 'Pregunta a gpt-oss-20b');
  assert.equal(stepName('execute_tool ver_resenas_trabajadores', t), 'Lee las reseñas');
  assert.equal(stepName('execute_tool borrar_todo', t), 'execute_tool borrar_todo');
  assert.equal(stepName('algo', t), 'algo');
  assert.equal(stepAbout('algo', t), '');
  assert.deepEqual(
    ['invoke_workflow problem_intake', 'gateway intake', 'review', 'wait_for_room', 'chat x', 'rules', 'execute_tool unknown', 'algo'].map(stepKind),
    ['group', 'group', 'group', 'wait', 'model', 'code', 'code', 'code'],
  );
});

test('stepProblem distingue un fallo de lo que el código no aceptó o devolvió', () => {
  const of = (error, outcome, workers) => stepProblem(
    { 'error.type': error, 'findmyworker.tool.outcome': outcome, 'findmyworker.workers': workers }, t,
  );
  assert.deepEqual(of('timeout'), { kind: 'failed', text: 'Falló: el modelo tardó demasiado' });
  assert.deepEqual(of('RuntimeError'), { kind: 'failed', text: 'Falló: RuntimeError' });
  assert.deepEqual(of('reviews_not_read', 'rejected', [2, 1]), {
    kind: 'rejected', text: 'El código no lo aceptó: opinaba de las reseñas sin haberlas leído',
  });
  assert.equal(of('second_look', 'questioned', [2]).kind, 'questioned');
  assert.deepEqual(of(undefined, 'ok', []), { kind: 'empty', text: 'Sin resultados' });
  assert.equal(stepProblem({ 'findmyworker.knowledge.passages': [] }, t).kind, 'empty');
  assert.equal(stepProblem({ 'findmyworker.knowledge.passages': ['a#1'] }, t), null);
  assert.equal(of(undefined, 'ok', [1]), null);
  assert.deepEqual(stepProblem({ 'findmyworker.knowledge.verdicts': ['yes', 'partly'] }, t), { kind: 'rejected', text: 'Paró la respuesta' });
  assert.equal(stepProblem({ 'findmyworker.knowledge.verdicts': ['yes', 'yes'] }, t), null);
  assert.equal(stepProblem({}, t), null);
});

test('stepData escribe cada valor como lo lee una persona', () => {
  const value = (name, raw) => stepData({ [name]: raw }, t, 'es-CO')[0].value;
  assert.deepEqual(stepData({ 'gen_ai.usage.input_tokens': 4700 }, t, 'es-CO'), [
    { name: 'gen_ai.usage.input_tokens', label: 'Tokens leídos', value: '4.700' },
  ]);
  assert.equal(value('findmyworker.workers', [12, 3]), 'n.º 12, n.º 3');
  assert.equal(value('findmyworker.workers', []), 'Ninguno');
  assert.equal(value('findmyworker.proposal.reasons_kept', [true, false]), 'Sí, No');
  assert.equal(value('findmyworker.proposal.trades', ['PLUMBER', 'NUEVO']), 'Plomero, NUEVO');
  assert.equal(value('findmyworker.gateway.states', ['groq:gpt-oss-20b=no_key']), 'gpt-oss-20b (sin clave)');
  assert.equal(value('gen_ai.request.temperature', 0.2), '0,2');
  assert.equal(value('findmyworker.knowledge.mode', 'words'), 'Por palabras');
  assert.equal(value('findmyworker.knowledge.cited', ['ley-1480/articulo-08#3', 'app/pagos#1']), 'ley-1480/articulo-08#3, app/pagos#1');
  assert.equal(value('findmyworker.knowledge.verdicts', ['yes', 'partly', 'no']), 'Está entera, Está en parte, No está');
  assert.equal(value('findmyworker.gateway.route', 'knowledge_review'), 'Revisión de la ayuda');
  assert.equal(value('findmyworker.agreements.agreed', ['price', 'date']), 'Precio, Día');
  assert.equal(value('findmyworker.agreements.proposed', []), 'Ninguno');
  assert.equal(value('findmyworker.agreements.left_out', ['unknown_message']), 'Citaba un mensaje que no está en el chat');
  assert.equal(value('gen_ai.request.model', 'openai/gpt-oss-20b'), 'openai/gpt-oss-20b');
  assert.deepEqual(stepData({ 'dato.nuevo': 'x' }, t, 'es-CO'), [{ name: 'dato.nuevo', label: 'dato.nuevo', value: 'x' }]);
});

// Lo que puede mandar el servidor: docs/AI_TRACES.md, attributes.py, gateway.py y tools.py del backend
const ATTRIBUTES = [
  'gen_ai.operation.name', 'gen_ai.provider.name', 'gen_ai.request.model', 'gen_ai.response.model', 'gen_ai.request.max_tokens',
  'gen_ai.request.temperature', 'gen_ai.request.reasoning.level', 'gen_ai.response.finish_reasons', 'gen_ai.usage.input_tokens',
  'gen_ai.usage.output_tokens', 'gen_ai.usage.reasoning.output_tokens', 'gen_ai.agent.name', 'gen_ai.agent.invocation.root',
  'gen_ai.conversation.id', 'gen_ai.prompt.name', 'gen_ai.prompt.version', 'gen_ai.tool.name', 'gen_ai.tool.type',
  'gen_ai.retrieval.top_k', 'http.response.status_code', 'error.type', 'findmyworker.feature', 'findmyworker.source', 'findmyworker.outcome',
  'findmyworker.reason', 'findmyworker.trade', 'findmyworker.zone', 'findmyworker.minimum_rating', 'findmyworker.workers',
  'findmyworker.gateway.route', 'findmyworker.gateway.request_id', 'findmyworker.gateway.deployment', 'findmyworker.gateway.attempt',
  'findmyworker.gateway.states', 'findmyworker.intake.in_scope', 'findmyworker.intake.urgency', 'findmyworker.intake.redactions',
  'findmyworker.intake.blocked_sentences', 'findmyworker.agent.turn', 'findmyworker.agent.asks', 'findmyworker.agent.stopped',
  'findmyworker.agent.quality', 'findmyworker.agent.messages_cleared', 'findmyworker.agent.messages_as_notes', 'findmyworker.tool.outcome',
  'findmyworker.proposal.trades', 'findmyworker.proposal.meets', 'findmyworker.proposal.reasons_kept', 'findmyworker.proposal.notice',
  'findmyworker.knowledge.passages', 'findmyworker.knowledge.cited', 'findmyworker.knowledge.enough', 'findmyworker.knowledge.mode',
  'findmyworker.knowledge.verdicts',
  'findmyworker.agreements.messages_read', 'findmyworker.agreements.messages_total', 'findmyworker.agreements.masked',
  'findmyworker.agreements.messages_stripped', 'findmyworker.agreements.agreed', 'findmyworker.agreements.proposed',
  'findmyworker.agreements.left_out', 'findmyworker.agreements.lowered',
];
const CODES = {
  feature: ['agent', 'intake', 'knowledge', 'agreements'],
  source: ['model', 'cache', 'rules', 'guard', 'search'],
  outcome: [
    'request', 'out_of_scope', 'proposal', 'message', 'stopped', 'written', 'not_in_sources', 'unavailable', 'agreed', 'proposed', 'nothing', 'error',
  ],
  reason: [
    'disabled', 'no_key', 'not_recorded', 'daily_limit', 'person_limit', 'cooling_down', 'too_long', 'step_limit', 'rate_limited',
    'timeout', 'unreachable', 'http_error', 'bad_response', 'invalid_output', 'empty_answer', 'second_look', 'unknown_tool',
    'bad_arguments', 'too_many_calls', 'worker_not_found', 'cannot_take_orders', 'better_rated_left_out', 'reviews_not_read',
    'verdict_missing', 'quote_not_in_reviews', 'names_unproposed_workers',
    'citation_missing', 'unknown_passage', 'figures_not_in_passages', 'has_link', 'not_backed', 'review_incomplete',
    'no_messages', 'unknown_message', 'value_not_in_messages', 'unit_not_in_messages',
  ],
  state: ['ready', 'half_open', 'circuit_open', 'cooling_down', 'minute_limit', 'daily_limit', 'too_long', 'no_key'],
  trade: ['PLUMBER', 'ELECTRICIAN', 'MASON', 'PAINTER', 'CARPENTER', 'OTHER'],
  urgency: ['URGENT', 'SOON', 'FLEXIBLE'],
  zone: ['centro_historico', 'el_rodadero', 'taganga', 'gaira', 'bello_horizonte', 'pozos_colorados', 'mamatoco', 'bastidas'],
  quality: ['puntualidad', 'limpieza', 'buen_trato', 'honradez'],
  meets: ['si', 'no', 'sin_datos', 'not_asked'],
  toolOutcome: ['ok', 'repeated', 'rejected', 'questioned'],
  finishReason: ['stop', 'tool_calls', 'length'],
  mode: ['words', 'hybrid'],
  verdict: ['yes', 'partly', 'no'],
  topic: ['price', 'date', 'time', 'materials'],
};
const FINDINGS = [
  'model_failed', 'nobody_asked', 'waited', 'refused', 'second_look', 'nothing_found', 'rules', 'not_written', 'reasons_replaced', 'stopped',
  'broke', 'left_out', 'lowered',
];
const STEPS = [
  'invoke_agent hiring_agent', 'invoke_workflow problem_intake', 'invoke_workflow knowledge_answer', 'invoke_workflow chat_agreements',
  'wait_for_room', 'gateway agent', 'chat a/b', 'check_message', 'rules', 'retrieval', 'review',
  'execute_tool buscar_trabajadores', 'execute_tool ver_resenas_trabajadores', 'execute_tool proponer_opciones', 'execute_tool unknown',
];

for (const [language, translate] of [['es', t], ['en', inEnglish]]) {
  test(`todo lo que puede mandar el servidor tiene su texto (${language})`, () => {
    for (const [kind, codes] of Object.entries(CODES)) {
      for (const code of codes) assert.notEqual(codeText(kind, code, translate), code, `${kind}: ${code}`);
    }
    for (const { name, label } of stepData(Object.fromEntries(ATTRIBUTES.map((name) => [name, 1])), translate, language)) {
      assert.notEqual(label, name);
    }
    for (const code of FINDINGS) {
      const text = findingText({ code, tool: 't', reason: 'r', states: [], model: 'm', ms: 1, count: 2, step: 'chat m' }, translate, language);
      assert.ok(text !== code && !text.includes('{{'), text);
    }
    for (const name of STEPS) assert.ok(stepName(name, translate) !== name && stepAbout(name, translate), name);
  });

  test(`cada función tiene su resumen y sus textos en el panel de la pasarela (${language})`, () => {
    const { summary: summaries } = texts[language].aiTraces;
    for (const feature of CODES.feature) assert.ok(summaries[feature]?.error, feature);
    // La revisión de la ayuda gasta de otro modelo: en ese panel sale aparte, y en las trazas es un paso
    for (const route of [...CODES.feature, 'knowledge_review']) {
      const { title, unit, otherwise } = texts[language].aiGateway.routes[route];
      assert.ok(title && unit && otherwise, route);
    }
    for (const outcome of ['agreed', 'proposed', 'nothing']) assert.ok(summaries.agreements[outcome], outcome);
  });
}

test('el filtro ofrece todas las funciones', () => {
  assert.deepEqual(FEATURES, CODES.feature);
});

test('los dos idiomas tienen las mismas claves', () => {
  const keys = (value, path) => (
    typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => keys(inner, `${path}/${key}`)) : [path]
  );
  assert.deepEqual(keys(texts.en.aiTraces, ''), keys(texts.es.aiTraces, ''));
});
