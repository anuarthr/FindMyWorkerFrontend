import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { againstBaseline, barShare, betweenOthers, caveats, mixesPrompts, ownCaveats, valueKind } from './aiEvaluationsHelpers.js';

const RIGHT = { key: 'trade_accuracy', min: 0, max: 1, higher_is_better: true };
const TOKENS = { key: 'prompt_tokens', min: 0, max: null, higher_is_better: false };
const plain = (name, value, more = {}) => ({ name, value, count: null, of: null, baseline: false, evidence: 'computed', ...more });

test('la barra llena es el tope de la escala, no el mejor resultado', () => {
  const results = [plain('rules', 0.4), plain('model', 0.8)];
  assert.equal(barShare(0.8, RIGHT, results), 0.8);
});

test('sin tope, la barra llena es el resultado más alto', () => {
  const results = [plain('whole_log', 10000), plain('app', 2500)];
  assert.equal(barShare(10000, TOKENS, results), 1);
  assert.equal(barShare(2500, TOKENS, results), 0.25);
});

test('si todas las cuentas son cero no hay barra, ni una división entre cero', () => {
  assert.equal(barShare(0, TOKENS, [plain('rules', 0), plain('model', 0)]), 0);
});

test('cada cifra se escribe como lo que es', () => {
  assert.equal(valueKind(plain('rules', 0.8125, { count: 13, of: 16 }), RIGHT), 'outOf');
  assert.equal(valueKind(plain('app', 2451), TOKENS), 'count');
  assert.equal(valueKind(plain('hybrid', 0.861), { ...RIGHT, key: 'ndcg_at_5' }), 'score');
  assert.equal(valueKind(plain('words', 0.65), { ...RIGHT, key: 'recall_at_5' }), 'percent');
});

test('un acierto más alto no se da por mejor si la diferencia puede ser azar', () => {
  const rules = plain('rules', 0.81, { baseline: true });
  const model = plain('model', 1);
  const measured = (significant) => ({
    metric: RIGHT, results: [rules, model], comparisons: [{ name: 'model', against: 'rules', significant }],
  });
  assert.equal(againstBaseline(model, measured(false)), 'unproven');
  assert.equal(againstBaseline(model, measured(true)), 'better');
  assert.equal(againstBaseline(rules, measured(true)), null);
  assert.equal(againstBaseline(model, { ...measured(true), comparisons: [] }), null);
});

test('un empate no es una diferencia que pueda ser azar', () => {
  const words = plain('common_words', 4 / 11, { baseline: true });
  const model = plain('model', 4 / 11);
  const measured = { metric: RIGHT, results: [words, model], comparisons: [{ name: 'model', against: 'common_words', significant: false }] };
  assert.equal(againstBaseline(model, measured), 'same');
});

test('cuando menos es mejor, una cifra más alta es peor', () => {
  const rules = plain('rules', 4, { baseline: true });
  const model = plain('model', 6);
  const measured = { metric: TOKENS, results: [rules, model], comparisons: [{ name: 'model', against: 'rules', significant: true }] };
  assert.equal(againstBaseline(model, measured), 'worse');
});

test('aparte solo salen las parejas que no tienen la línea base, y dicen quién queda mejor', () => {
  const measured = {
    metric: { ...RIGHT, key: 'ndcg_at_5' },
    results: [plain('tfidf', 0.7, { baseline: true }), plain('hybrid', 0.8), plain('vectors', 0.6), plain('both', 0.81)],
    comparisons: [
      { name: 'hybrid', against: 'tfidf', significant: true },
      { name: 'vectors', against: 'hybrid', significant: true },
      { name: 'both', against: 'hybrid', significant: false },
    ],
  };
  assert.deepEqual(betweenOthers(measured).map(({ name, verdict }) => [name, verdict]), [['vectors', 'worse'], ['both', 'unproven']]);
  // Sin línea base no hay cifra que lo diga a su lado: salen todas
  const noBaseline = { ...measured, results: measured.results.map((result) => ({ ...result, baseline: false })) };
  assert.deepEqual(betweenOthers(noBaseline).map(({ verdict }) => verdict), ['better', 'worse', 'unproven']);
});

const SURE = { results: [plain('rules', 1)], held_out: true, graded_by: 'code', repeated_in_ci: true, written_by: null, human_reviewed: null };
const withEvidence = (evidence, more) => ({ ...SURE, results: [plain('rules', 1), plain('model', 1, { evidence })], ...more });

test('los avisos salen de lo que dice la medición', () => {
  assert.deepEqual(caveats(SURE), ['repeated']);
  assert.deepEqual(
    caveats(withEvidence('live', {
      held_out: false, graded_by: 'language_model', written_by: 'language_model', human_reviewed: false, repeated_in_ci: false,
    })),
    ['tuned', 'writtenByModel', 'gradedByModel', 'live', 'notRepeated'],
  );
  assert.deepEqual(caveats(withEvidence('recorded', { written_by: 'rule_author' })), ['writtenByAuthor', 'recorded', 'repeated']);
  // `null` es «no aplica» o «no consta», no «se ajustó con ellos» ni «nadie los revisó»
  assert.deepEqual(caveats(withEvidence('simulated', { held_out: null })), ['simulated', 'repeated']);
  assert.deepEqual(caveats({ ...SURE, written_by: 'language_model' }), ['repeated']);
});

test('una medida plegada avisa de lo suyo, y no repite lo que ya se dijo de la principal', () => {
  const live = withEvidence('live', { repeated_in_ci: false });
  assert.deepEqual(ownCaveats(live, SURE), ['live', 'notRepeated']);
  assert.deepEqual(ownCaveats(live, live), []);
  assert.deepEqual(ownCaveats(SURE, live), ['repeated']);
});

test('la versión de las instrucciones se dice cuando no es la misma en toda la función', () => {
  const measure = (version) => ({ results: [plain('rules', 1, { prompt_version: null }), plain('model', 1, { prompt_version: version })] });
  assert.equal(mixesPrompts({ ...measure('a6'), also_measured: [measure('a6'), measure('a3')] }), true);
  assert.equal(mixesPrompts({ ...measure('a6'), also_measured: [measure('a6'), measure(null)] }), false);
});

// Las claves que puede mandar el backend: la tabla de la sección 5.8 de su docs/FRONTEND_API_SPEC.md.
// Los modelos no están: su nombre no se traduce.
const CONTRACT = {
  worker_search: ['tfidf hybrid vectors tfidf_vectors hybrid_vectors hybrid_trade_vectors', 'ndcg_at_5', 'queries'],
  problem_intake: ['rules', 'trade_accuracy urgency_accuracy scope_accuracy', 'descriptions'],
  hiring_agent: ['rules', 'scenarios_completed verdicts_right', 'scenarios verdicts'],
  help_retrieval: ['words vectors hybrid', 'recall_at_5 ndcg_at_5 answered silent_without_answer', 'questions'],
  help_answers: ['search search_then_model model', 'answers_right answers_fully_supported answered silent_without_answer', 'questions'],
  help_review: [
    'common_words no_review model',
    'wrong_sentences_found good_sentences_accused answers_shown_with_an_error good_answers_shown',
    'sentences answers',
  ],
  chat_agreements: ['rules model model_without_rules model_without_checks', 'agreements_right agreements_made_up chats_without_errors', 'chats'],
  trade_classifier: ['rules classifier', 'macro_f1', 'texts'],
  review_aspects: ['rules trained_model both', 'macro_f1 complaints_read_as_praise', 'reviews complaints'],
  model_gateway: ['no_fallback priority round_robin most_quota_left lowest_latency', 'answered_by_a_model', 'requests'],
  agent_memory: ['whole_log without_results app notes last_two_turns', 'prompt_tokens facts_kept last_answers_right', 'turns conversations'],
};
const NOTES = 'simulated tuned writtenByModel writtenByAuthor gradedByModel live recorded repeated notRepeated';

test('todo lo que puede mandar el backend tiene su texto en los dos idiomas', () => {
  for (const language of ['es', 'en']) {
    const { aiEvaluations: texts } = JSON.parse(readFileSync(new URL(`../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
    const missing = [];
    const need = (text, key) => text || missing.push(`${language}: ${key}`);

    for (const [key, [results, metrics, units]] of Object.entries(CONTRACT)) {
      need(texts[key]?.name && texts[key].what, key);
      for (const name of results.split(' ')) need(texts[key]?.results?.[name] || texts.results[name], `${key}.${name}`);
      for (const metric of metrics.split(' ')) need(texts.metrics[metric], metric);
      for (const unit of units.split(' ')) need(texts.units[`${unit}_one`] && texts.units[`${unit}_other`], unit);
    }
    for (const note of NOTES.split(' ')) need(texts.caveats[note], note);
    for (const verdict of ['better', 'worse', 'unproven', 'same']) need(texts.verdict[verdict], verdict);
    assert.deepEqual(missing, []);
  }
});
