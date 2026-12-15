/**
 * Clases de un campo: las mismas para texto, lista y buscador.
 * @param {string|boolean} [error] - Con error, el borde va en rojo
 * @param {string} [extra=''] - Ancho, márgenes internos o alto
 */
export const controlClass = (error, extra = '') =>
  `w-full min-h-12 px-3.5 rounded-lg border bg-surface text-base text-neutral-dark placeholder:text-muted/90 transition-colors ` +
  `enabled:hover:border-neutral-dark focus:outline-none focus:ring-3 ` +
  `disabled:bg-neutral-light/50 disabled:text-muted disabled:border-line disabled:cursor-not-allowed ` +
  `${error ? 'border-red-700 focus:border-red-700 focus:ring-red-700/20' : 'border-line-strong focus:border-primary focus:ring-primary/20'} ${extra}`;
