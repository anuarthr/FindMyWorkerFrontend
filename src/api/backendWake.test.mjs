// Pruebas de backendWake.js con el corredor de Node (npm test), sin navegador.
// Un reloj falso imita a Render: mientras el backend arranca retiene cada
// petición hasta que el puerto abre o hasta que la petición se corta.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HEALTH_PATH, createBackendWake } from './backendWake.js';

const ORIGIN = 'https://backend.example';
const ATTEMPT_MS = 30000;
const PAUSE_MS = 2000;
const MAX_WAIT_MS = 180000;

/**
 * Backend falso que despierta en wakesAt (ms del reloj falso). answers da la
 * respuesta de /api/health/ una vez despierto, en orden (la última se repite).
 */
function fakeRender({ wakesAt = 0, answers = [200] } = {}) {
  const state = { clock: 0, calls: [], cutAfter: null };
  let answered = 0;
  const fetchImpl = async (url, options) => {
    state.calls.push({ url, options, at: state.clock, cutAfter: state.cutAfter });
    if (state.clock < wakesAt) {
      // Render retiene la petición: o abre el puerto o el código la corta.
      state.clock = Math.min(wakesAt, state.clock + state.cutAfter);
      if (state.clock < wakesAt) {
        throw new DOMException('This operation was aborted', 'AbortError');
      }
    }
    const status = answers[Math.min(answered, answers.length - 1)];
    answered += 1;
    return { ok: status >= 200 && status < 300, status };
  };
  const wake = createBackendWake({
    origin: ORIGIN,
    fetchImpl,
    now: () => state.clock,
    sleep: async (ms) => {
      state.clock += ms;
    },
    // El corte de cada pregunta: el backend falso lo aplica en su reloj.
    startTimer: (callback, ms) => {
      state.cutAfter = ms;
      return ms;
    },
    stopTimer: () => {},
    maxWaitMs: MAX_WAIT_MS,
    attemptTimeoutMs: ATTEMPT_MS,
    pauseMs: PAUSE_MS,
  });
  return { state, wake };
}

test('con el backend despierto contesta a la primera y no vuelve a preguntar', async () => {
  const { state, wake } = fakeRender();

  assert.equal(await wake.wait(), true);
  assert.equal(await wake.wait(), true);

  assert.equal(wake.isAwake(), true);
  assert.equal(state.calls.length, 1);
});

test('pregunta a /api/health/ sin cookies y sin caché', async () => {
  const { state, wake } = fakeRender();

  await wake.wait();

  const [{ url, options }] = state.calls;
  assert.equal(url, `${ORIGIN}${HEALTH_PATH}`);
  assert.equal(options.method, 'GET');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.mode, undefined, 'con no-cors no se puede leer el estado de la respuesta');
});

test('con el backend dormido espera a que abra el puerto (100 s, como el 2026-12-18)', async () => {
  const { state, wake } = fakeRender({ wakesAt: 100000 });

  assert.equal(await wake.wait(), true);

  assert.equal(state.clock, 100000);
  assert.equal(wake.isAwake(), true);
  assert.deepEqual(state.calls.map((call) => call.at), [0, 32000, 64000, 96000]);
});

test('sigue preguntando mientras la base no contesta (503)', async () => {
  const { state, wake } = fakeRender({ answers: [503, 503, 200] });

  assert.equal(await wake.wait(), true);

  assert.equal(state.calls.length, 3);
});

test('si no despierta en el plazo devuelve false y no pregunta después del plazo', async () => {
  const { state, wake } = fakeRender({ wakesAt: 10 * 60 * 1000 });

  assert.equal(await wake.wait(), false);

  assert.equal(wake.isAwake(), false);
  assert.ok(state.clock <= MAX_WAIT_MS, `el reloj llegó a ${state.clock} ms`);
  assert.ok(state.calls.every((call) => call.at < MAX_WAIT_MS));
  // La última pregunta se corta en el plazo, no 30 s después.
  const last = state.calls.at(-1);
  assert.equal(last.at + last.cutAfter, MAX_WAIT_MS);
});

test('las esperas simultáneas comparten las mismas preguntas', async () => {
  const { state, wake } = fakeRender({ wakesAt: 40000 });

  const results = await Promise.all([wake.wait(), wake.wait(), wake.wait()]);

  assert.deepEqual(results, [true, true, true]);
  assert.equal(state.calls.length, 2);
});

test('mientras espera dice desde cuándo, y deja de decirlo cuando contesta', async () => {
  const { state, wake } = fakeRender({ wakesAt: 40000 });
  state.clock = 5000;
  assert.equal(wake.waitingSince(), null);

  const waiting = wake.wait();
  assert.equal(wake.waitingSince(), 5000);
  await waiting;

  assert.equal(wake.waitingSince(), null);
});

test('tras 14 minutos sin respuestas vuelve a preguntar antes de dar el backend por despierto', async () => {
  const { state, wake } = fakeRender();
  await wake.wait();

  state.clock += 13 * 60 * 1000;
  assert.equal(wake.isAwake(), true);
  state.clock += 60 * 1000;
  assert.equal(wake.isAwake(), false);

  assert.equal(await wake.wait(), true);
  assert.equal(state.calls.length, 2);
});

test('cada respuesta de la app cuenta como señal de vida', async () => {
  const { state, wake } = fakeRender();
  await wake.wait();

  state.clock += 10 * 60 * 1000;
  wake.noteAnswer();
  state.clock += 10 * 60 * 1000;

  assert.equal(wake.isAwake(), true);
  assert.equal(await wake.wait(), true);
  assert.equal(state.calls.length, 1);
});

test('quien se quedó sin respuesta en el plazo se entera de la siguiente', async () => {
  const { state, wake } = fakeRender();
  let answered = false;
  wake.nextAnswer().then(() => { answered = true; });

  await Promise.resolve();
  assert.equal(answered, false);
  assert.equal(state.calls.length, 0); // esperar no pregunta nada

  wake.noteAnswer();
  await Promise.resolve();
  assert.equal(answered, true);
});

test('tras markAsleep vuelve a preguntar', async () => {
  const { state, wake } = fakeRender();
  await wake.wait();

  wake.markAsleep();

  assert.equal(wake.isAwake(), false);
  assert.equal(await wake.wait(), true);
  assert.equal(state.calls.length, 2);
});
