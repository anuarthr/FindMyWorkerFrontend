const BASE =
  'inline-flex items-center justify-center gap-2 min-h-11 py-2 rounded-lg font-semibold text-center leading-tight transition-colors disabled:cursor-not-allowed';

const VARIANTS = {
  primary: 'bg-primary text-white enabled:hover:bg-primary-hover [a&]:hover:bg-primary-hover disabled:opacity-60',
  secondary:
    'bg-surface text-neutral-dark border border-line-strong enabled:hover:border-neutral-dark enabled:hover:bg-neutral-light/40 [a&]:hover:border-neutral-dark [a&]:hover:bg-neutral-light/40 disabled:opacity-60',
  quiet: 'text-primary enabled:hover:bg-primary/10 [a&]:hover:bg-primary/10 disabled:opacity-60',
  danger: 'bg-red-700 text-white enabled:hover:bg-red-800 disabled:opacity-60',
  confirm: 'bg-green-700 text-white enabled:hover:bg-green-800 disabled:opacity-60',
};

/**
 * Clases del botón de la aplicación, para usarlas también en un enlace.
 * @param {'primary'|'secondary'|'quiet'|'danger'|'confirm'} [variant='primary'] - Un solo `primary` por vista
 * @param {string} [extra=''] - Ancho, márgenes o un `px-` distinto del normal
 */
export const buttonClass = (variant = 'primary', extra = '') =>
  [BASE, VARIANTS[variant], /(^|\s)px-/.test(extra) ? '' : 'px-5', extra].filter(Boolean).join(' ');
