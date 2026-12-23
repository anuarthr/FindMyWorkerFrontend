/**
 * Cuentas del panel de la pasarela de modelos (IA-12), sin React ni i18n.
 * No importa nada: las pruebas lo cargan en Node sin Vite.
 */

/** Rangos que ofrece el panel; el backend admite de 1 a 90 días */
export const RANGES = [7, 30, 90];

export const OUTCOMES = ['ok', 'rate_limited', 'timeout', 'unreachable', 'http_error', 'bad_response', 'invalid_output', 'pending'];
export const STRATEGIES = ['priority', 'round_robin', 'most_quota_left', 'lowest_latency'];

/** Cada estado: su tono y si el modelo está parado (no se le pregunta) */
const STATES = {
  ready: { tone: 'good', stopped: false },
  half_open: { tone: 'warning', stopped: false },
  circuit_open: { tone: 'bad', stopped: true },
  cooling_down: { tone: 'warning', stopped: true },
  minute_limit: { tone: 'warning', stopped: true },
  daily_limit: { tone: 'warning', stopped: true },
  too_long: { tone: 'warning', stopped: true },
  no_key: { tone: 'bad', stopped: true },
};

/** `known` en falso: un estado que esta versión de la web no conoce y se enseña tal cual */
export const stateInfo = (state) => (
  STATES[state] ? { known: true, ...STATES[state] } : { known: false, tone: 'warning', stopped: false }
);

/** Proporción gastada de una cuota, de 0 a 1. `null` si no hay límite conocido. */
export const quotaShare = ({ used, limit }) => {
  if (limit === null || limit === undefined) return null;
  if (limit <= 0) return 1;
  return Math.min(Math.max(used / limit, 0), 1);
};

export const share = (part, total) => (total > 0 ? part / total : null);

/** «openai/gpt-oss-20b» se queda en «gpt-oss-20b» */
export const modelName = (model) => model.split('/').pop();

/**
 * Los modelos en el orden de las rutas, y al final los que no están en ninguna. Cada uno, con las
 * funciones de las que es titular (el primero de su ruta) y aquellas en las que es respaldo.
 */
export const orderDeployments = (deployments, routes) => {
  const order = routes.flatMap((route) => route.deployments);
  const position = (id) => (order.includes(id) ? order.indexOf(id) : order.length);
  const titles = (isTheirs) => routes.filter(isTheirs).map((route) => route.title);
  return [...deployments]
    .sort((a, b) => position(a.id) - position(b.id))
    .map((deployment) => ({
      ...deployment,
      primaryIn: titles((route) => route.deployments[0] === deployment.id),
      backupIn: titles((route) => route.deployments.indexOf(deployment.id) > 0),
    }));
};

/** En qué acabaron las llamadas, de más a menos */
export const sortedOutcomes = (outcomes) => (
  Object.entries(outcomes ?? {})
    .map(([key, count]) => ({ key, count, known: OUTCOMES.includes(key) }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
);

/**
 * Datos del gráfico: una serie por modelo y una fila por día. Las claves son
 * `m0`, `m1`… porque recharts lee un punto del identificador como una ruta.
 */
export const chartData = (days, deployments) => {
  const series = deployments.map((deployment, index) => ({
    key: `m${index}`,
    id: deployment.id,
    name: modelName(deployment.model),
  }));
  const rows = days.map((day) => ({
    date: day.date,
    total: day.total,
    answered: day.answered,
    turnedAway: day.turned_away,
    ...Object.fromEntries(series.map(({ key, id }) => [key, day.calls?.[id] ?? 0])),
  }));
  const hasCalls = rows.some((row) => series.some(({ key }) => row[key] > 0));
  return { series, rows, hasCalls };
};

/** Fecha y hora cortas en la zona del panel, no en la del navegador */
export const formatMoment = (iso, locale, timeZone) => new Intl.DateTimeFormat(locale, {
  day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone,
}).format(new Date(iso));
