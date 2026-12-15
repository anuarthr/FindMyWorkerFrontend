/**
 * Tarjeta de la aplicación: borde fino, sin sombra. No se mete una dentro de otra;
 * lo que va dentro se separa con líneas.
 *
 * @param {React.ReactNode} [title] - Título de la sección
 * @param {React.ReactNode} [description] - Una línea debajo del título
 * @param {React.ReactNode} [action] - Botón a la derecha del título (debajo, en el teléfono)
 */
const Card = ({ title, description, action, className = '', children }) => (
  <section className={`bg-surface rounded-xl border border-line p-4 sm:p-6 ${className}`}>
    {(title || action) && (
      <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-x-6 gap-y-4 ${children ? 'mb-4' : ''}`}>
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-neutral-dark">{title}</h2>
          {description && <p className="text-sm text-muted mt-1 max-w-prose">{description}</p>}
        </div>
        {action && <div className="shrink-0 flex flex-col sm:flex-row gap-3">{action}</div>}
      </div>
    )}
    {children}
  </section>
);

export default Card;
