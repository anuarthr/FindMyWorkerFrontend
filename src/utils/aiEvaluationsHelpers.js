/**
 * Cuentas de la página de mediciones de la IA, sin React ni i18n.
 * No importa nada: las pruebas lo cargan en Node sin Vite.
 */

const DOCS_URL = 'https://github.com/anuarthr/FindMyWorkerBackend/blob/master/';

// Notas de 0 a 1 que no son una parte de algo: se leen con decimales y no como porcentaje
const SCORES = ['ndcg_at_5', 'macro_f1'];

/** El documento que explica una medición, en el repositorio público del backend */
export const docUrl = (path) => DOCS_URL + path;

/**
 * Largo de la barra, de 0 a 1. Con una escala que tiene tope la barra llena es el tope; sin él
 * (los tokens), el resultado más alto.
 */
export const barShare = (value, metric, results) => {
  const top = metric.max ?? Math.max(...results.map((result) => result.value));
  if (top <= metric.min) return 0;
  return Math.min(Math.max((value - metric.min) / (top - metric.min), 0), 1);
};

/** Cómo se escribe una cifra: «outOf» (13 de 16), «count» (2.451), «score» (0,861) o «percent» (65 %) */
export const valueKind = (result, metric) => {
  if (result.count !== null && result.of !== null) return 'outOf';
  if (metric.max === null) return 'count';
  return SCORES.includes(metric.key) ? 'score' : 'percent';
};

const baselineOf = ({ results }) => results.find((result) => result.baseline)?.name;

/** Cómo quedó `name` frente a `against`: «better», «worse», «same» si empatan o «unproven» si puede ser azar */
const verdictOf = ({ name, against, significant }, { results, metric }) => {
  const valueOf = (wanted) => results.find((result) => result.name === wanted).value;
  if (!significant) return valueOf(name) === valueOf(against) ? 'same' : 'unproven';
  return (valueOf(name) > valueOf(against)) === metric.higher_is_better ? 'better' : 'worse';
};

/** El veredicto de un resultado frente a la línea base; `null` si no la hay, es ella misma o no se comparó */
export const againstBaseline = (result, measured) => {
  const baseline = baselineOf(measured);
  const comparison = measured.comparisons.find(({ name, against }) => name === result.name && against === baseline);
  return comparison ? verdictOf(comparison, measured) : null;
};

/** Las demás parejas comparadas, con su veredicto: las de la línea base ya lo dicen junto a su cifra */
export const betweenOthers = (measured) => {
  const baseline = baselineOf(measured);
  return measured.comparisons
    .filter(({ against }) => against !== baseline)
    .map((comparison) => ({ ...comparison, verdict: verdictOf(comparison, measured) }));
};

/** Si las cifras de una función salen de instrucciones distintas, hay que decir de cuáles es cada una */
export const mixesPrompts = (evaluation) => {
  const versions = [evaluation, ...evaluation.also_measured]
    .flatMap(({ results }) => results.map((result) => result.prompt_version))
    .filter(Boolean);
  return new Set(versions).size > 1;
};

/**
 * Lo que hay que saber antes de fiarse de una medida: las claves de sus avisos, del más al menos
 * importante. Quién escribió los casos solo viene en la función, porque vale para todas sus medidas.
 */
export const caveats = (measured) => {
  const { results, held_out: heldOut, graded_by: gradedBy, written_by: writtenBy, human_reviewed: reviewed } = measured;
  const evidence = (kind) => results.some((result) => result.evidence === kind);

  return [
    evidence('simulated') && 'simulated',
    heldOut === false && 'tuned',
    writtenBy === 'language_model' && reviewed === false && 'writtenByModel',
    writtenBy === 'rule_author' && 'writtenByAuthor',
    gradedBy === 'language_model' && 'gradedByModel',
    evidence('live') && 'live',
    evidence('recorded') && 'recorded',
    measured.repeated_in_ci ? 'repeated' : 'notRepeated',
  ].filter(Boolean);
};

/** Los avisos de otra medida de la función que no se han dicho ya de la principal */
export const ownCaveats = (measured, evaluation) => {
  const said = caveats(evaluation);
  return caveats(measured).filter((note) => !said.includes(note));
};
