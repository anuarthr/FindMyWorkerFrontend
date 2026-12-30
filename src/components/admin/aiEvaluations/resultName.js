/** Un mismo nombre dice cosas distintas según la función («hybrid»): primero el suyo y, si no tiene, el común */
export const resultName = (t, evaluationKey, name) => (
  t([`aiEvaluations.${evaluationKey}.results.${name}`, `aiEvaluations.results.${name}`], { defaultValue: name })
);
