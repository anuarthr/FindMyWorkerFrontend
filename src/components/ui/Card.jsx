import { createElement } from 'react';

/**
 * Tarjeta de la aplicación: borde fino, sin sombra. No se mete una dentro de otra;
 * lo que va dentro se separa con líneas.
 *
 * @param {React.ReactNode} [title] - Título de la sección
 * @param {React.ReactNode} [description] - Una línea debajo del título
 * @param {React.ReactNode} [action] - Botón a la derecha del título (debajo, en el teléfono)
 * @param {string} [titleAs] - Etiqueta del título: 'h3' si la tarjeta va dentro de una sección con su propio h2
 */
const Card = ({ title, description, action, titleAs = 'h2', className = '', children }) => (
  <section className={`bg-surface rounded-xl border border-line p-4 sm:p-6 ${className}`}>
    {(title || action) && (
      <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-x-6 gap-y-4 ${children ? 'mb-4' : ''}`}>
        <div className="min-w-0">
          {createElement(titleAs, { className: 'text-lg font-bold text-neutral-dark' }, title)}
          {description && <p className="text-sm text-muted mt-1 max-w-prose">{description}</p>}
        </div>
        {action && <div className="shrink-0 flex flex-col sm:flex-row gap-3">{action}</div>}
      </div>
    )}
    {children}
  </section>
);

export default Card;
