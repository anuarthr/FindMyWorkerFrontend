/**
 * Espera a que el backend esté despierto antes de mandarle peticiones.
 *
 * En el plan gratuito de Render el backend se duerme tras 15 minutos sin
 * tráfico. Al despertar repite su arranque entero: en el registro de Render del
 * 2026-12-18 tardó de 50 a 80 s en abrir el puerto, más lo que tarda Render en
 * levantar el contenedor. Mientras tanto Render retiene las peticiones. Una
 * petición con un límite de tiempo corto se corta antes, y la acción del usuario
 * (iniciar sesión, por ejemplo) falla con un error de conexión.
 *
 * Aquí se pregunta a GET /api/health/ (público, sin sesión) hasta que contesta
 * 200 o se acaba el plazo. Las peticiones de la app esperan a esa respuesta.
 * Es un módulo sin React ni Vite para poder probarlo con Node
 * (backendWake.test.mjs).
 * @module api/backendWake
 */

/** Ruta pública que responde 200 cuando el proceso y la base contestan. */
export const HEALTH_PATH = '/api/health/';

/** Plazo total para que el backend despierte (milisegundos). */
export const WAKE_MAX_WAIT_MS = 180000;

/** Límite de cada pregunta a /api/health/; Render la retiene mientras arranca. */
export const WAKE_ATTEMPT_TIMEOUT_MS = 30000;

/** Pausa entre una pregunta fallida y la siguiente. */
export const WAKE_PAUSE_MS = 2000;

/**
 * Tras este tiempo sin respuestas del backend se vuelve a preguntar antes de
 * mandar nada: Render lo duerme a los 15 minutos sin tráfico (de nadie, no solo
 * de esta pestaña, así que puede seguir despierto: entonces contesta enseguida).
 */
export const WAKE_IDLE_MS = 14 * 60 * 1000;

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Crea el vigilante del backend.
 * @param {Object} options
 * @param {string} options.origin - Origen del backend, sin barra final (http(s)://host)
 * @param {Function} [options.fetchImpl] - fetch a usar (por defecto, el del navegador)
 * @param {Function} [options.now] - Reloj en milisegundos (por defecto, Date.now)
 * @param {Function} [options.sleep] - Espera en milisegundos que devuelve una promesa
 * @param {Function} [options.startTimer] - setTimeout para cortar cada pregunta
 * @param {Function} [options.stopTimer] - clearTimeout del anterior
 * @param {number} [options.maxWaitMs] - Plazo total
 * @param {number} [options.attemptTimeoutMs] - Límite de cada pregunta
 * @param {number} [options.pauseMs] - Pausa entre preguntas
 * @param {number} [options.idleMs] - Sin respuestas durante este tiempo, se vuelve a preguntar
 * @returns {{isAwake: Function, noteAnswer: Function, markAsleep: Function, wait: Function, waitingSince: Function, nextAnswer: Function}}
 */
export function createBackendWake({
  origin,
  fetchImpl = (...args) => fetch(...args),
  now = () => Date.now(),
  sleep = defaultSleep,
  startTimer = (callback, ms) => setTimeout(callback, ms),
  stopTimer = (timer) => clearTimeout(timer),
  maxWaitMs = WAKE_MAX_WAIT_MS,
  attemptTimeoutMs = WAKE_ATTEMPT_TIMEOUT_MS,
  pauseMs = WAKE_PAUSE_MS,
  idleMs = WAKE_IDLE_MS,
}) {
  const healthUrl = `${origin}${HEALTH_PATH}`;
  let awake = false;
  let lastAnswerAt = 0;
  let pending = null;
  let pendingSince = null;
  let onAnswer = [];

  const noteAnswer = () => {
    awake = true;
    lastAnswerAt = now();
    onAnswer.forEach((resolve) => resolve());
    onAnswer = [];
  };

  const isAwake = () => awake && now() - lastAnswerAt < idleMs;

  /** Una pregunta a /api/health/: true solo con un 200. */
  const askOnce = async (timeoutMs) => {
    const controller = new AbortController();
    const timer = startTimer(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(healthUrl, {
        method: 'GET',
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
      });
      return response.ok;
    } catch {
      return false; // red caída, petición cortada o CORS: se vuelve a preguntar
    } finally {
      stopTimer(timer);
    }
  };

  const poll = async () => {
    const deadline = now() + maxWaitMs;
    for (;;) {
      const left = deadline - now();
      if (left <= 0) return false;
      if (await askOnce(Math.min(attemptTimeoutMs, left))) {
        noteAnswer();
        return true;
      }
      if (deadline - now() <= pauseMs) return false;
      await sleep(pauseMs);
    }
  };

  return {
    /** Si el backend contestó hace menos de idleMs. */
    isAwake,

    /** Apunta que el backend acaba de contestar (cualquier respuesta de Django). */
    noteAnswer,

    /** Olvida que estaba despierto: una petición se cortó sin respuesta. */
    markAsleep: () => {
      awake = false;
    },

    /**
     * Espera a que el backend conteste. Todas las llamadas simultáneas
     * comparten la misma espera.
     * @returns {Promise<boolean>} true si contestó dentro del plazo
     */
    wait: () => {
      if (isAwake()) return Promise.resolve(true);
      if (!pending) {
        pendingSince = now();
        pending = poll().finally(() => {
          pending = null;
          pendingSince = null;
        });
      }
      return pending;
    },

    /** Cuándo empezó la espera en curso (milisegundos del reloj), o null si no se espera nada. */
    waitingSince: () => pendingSince,

    /**
     * Lo próximo que conteste, a quien sea y tarde lo que tarde. No pregunta nada: es para quien
     * se quedó sin respuesta en el plazo y puede seguir en cuanto la haya.
     */
    nextAnswer: () => new Promise((resolve) => { onAnswer.push(resolve); }),
  };
}
