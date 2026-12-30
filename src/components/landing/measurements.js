/**
 * Lo medido de cada función de IA. Son los resultados guardados en el repositorio del backend,
 * los mismos de su README: si cambian allí, se cambian aquí con su fecha.
 * `share` es el largo de la barra (de 0 a 1); los textos están en `landing.ai.*`.
 */
export const MEASURED_ON = '2026-12-28';

const outOf = (total) => (value) => ({ value, total, share: value / total });
const requests = outOf(16);
const descriptions = outOf(23);
const agreements = outOf(49);

export const MEASURED = [
  { key: 'agent', results: [{ name: 'rules', ...requests(13) }, { name: 'gpt-oss-20b', ...requests(16), main: true }] },
  { key: 'intake', results: [{ name: 'rules', ...descriptions(19) }, { name: 'gpt-oss-20b', ...descriptions(23), main: true }] },
  { key: 'search', results: [{ name: 'words', value: 0.755, share: 0.755 }, { name: 'ours', value: 0.861, share: 0.861, main: true }] },
  { key: 'help', results: [{ name: 'words', percent: 65, share: 0.65, main: true }] },
  { key: 'agreements', results: [{ name: 'rules', ...agreements(42), main: true }, { name: 'model_and_rules', ...agreements(46) }] },
];
