/** Lista sin nada todavía: qué falta y, si se puede, el botón para empezar */
const EmptyState = ({ title, action, className = '', children }) => (
  <div className={`py-10 px-4 text-center border border-dashed border-line-strong rounded-xl ${className}`}>
    <p className="font-semibold text-neutral-dark">{title}</p>
    {children && <p className="text-sm text-muted mt-1 max-w-md mx-auto">{children}</p>}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export default EmptyState;
