// Pruebas de useCreateReview con el corredor de Node (npm test), sin navegador ni backend:
// el hook, createReview y React son los de verdad; el cliente de axios y los textos, falsos.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { mock, test } from 'node:test';

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const FAKES = {
  './axios': 'export default { post: () => globalThis.fakeAnswer() }',
  '../i18n': 'export default { t: (key) => key }',
  'react-i18next': 'export const useTranslation = () => ({ t: (key) => key })',
};
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (FAKES[specifier]) return { url: `data:text/javascript,${FAKES[specifier]}`, shortCircuit: true };
    // Vite completa la extensión de los imports del proyecto; Node no
    const fromApp = /^\.\.?\//.test(specifier) && !context.parentURL.includes('/node_modules/');
    return nextResolve(fromApp && !/\.\w+$/.test(specifier) ? `${specifier}.js` : specifier, context);
  },
});

const { useCreateReview } = await import('./useCreateReview.js');

// El componente de prueba no pinta nada: a React le basta con un contenedor que no haga nada.
const ignore = () => {};
const fakeDocument = { nodeType: 9, addEventListener: ignore, removeEventListener: ignore };
const container = {
  nodeType: 1, nodeName: 'DIV', tagName: 'DIV', ownerDocument: fakeDocument, addEventListener: ignore, removeEventListener: ignore,
};
globalThis.window = globalThis;
globalThis.HTMLIFrameElement = class {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
mock.method(console, 'error', ignore); // el hook apunta cada fallo en la consola

let form;
const Form = () => {
  form = useCreateReview(103);
  return null;
};
await act(() => createRoot(container).render(createElement(Form)));

/** Envía una reseña y devuelve lo que le llega a la ventana: el resultado y el aviso general. */
const submitWhen = async (answer) => {
  globalThis.fakeAnswer = answer;
  let result;
  await act(async () => { result = await form.submitReview({ rating: 4, comment: 'Quedó muy bien' }); });
  assert.equal(form.submitting, false);
  return { ...result, error: form.error };
};
const rejects = (status, data) => async () => {
  throw Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data, headers: {} } });
};

test('el motivo por el que el servidor rechaza la foto va en su campo', async () => {
  assert.deepEqual(
    await submitWhen(rejects(400, { image: ['La foto está dañada.'], comment: ['Es muy corto.'] })),
    { review: null, fields: { image: 'La foto está dañada.', comment: 'Es muy corto.' }, error: '' },
  );
});

test('un fallo que no es de un campo de la ventana siempre tiene un aviso general', async () => {
  for (const [answer, error] of [
    [rejects(400, { non_field_errors: ['Ya existe una reseña.'] }), 'Ya existe una reseña.'],
    [rejects(400, { service_order: ['No se encontró la orden.'] }), 'No se encontró la orden.'],
    [rejects(400, {}), 'reviews.errors.generic'],
    [rejects(403, { detail: 'Prohibido' }), 'reviews.errors.onlyClient'],
    [rejects(500, '<h1>Server Error (500)</h1>'), 'reviews.errors.generic'],
    [async () => { throw new Error('Network Error'); }, 'reviews.errors.generic'],
  ]) {
    assert.deepEqual(await submitWhen(answer), { review: null, fields: {}, error });
  }
});

test('una reseña publicada borra el aviso anterior', async () => {
  await submitWhen(rejects(500));
  const review = { id: 7, rating: 4 };
  assert.deepEqual(await submitWhen(async () => ({ data: review })), { review, fields: {}, error: null });
});
