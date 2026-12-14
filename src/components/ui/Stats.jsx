/** Una cifra con su nombre y, si hace falta, una línea que la explica */
export const Stat = ({ label, value, hint, loading = false }) => (
  <div className="p-4 sm:p-5">
    <dt className="text-sm text-muted">{label}</dt>
    <dd>
      {loading ? (
        <div className="h-8 w-28 my-1 bg-neutral-light rounded animate-pulse" aria-hidden="true" />
      ) : (
        <span className="block text-2xl sm:text-3xl font-bold text-neutral-dark tabular-nums">{value}</span>
      )}
      {hint && <span className="block text-sm text-muted mt-1">{hint}</span>}
    </dd>
  </div>
);

/** Cifras del resumen en una sola tarjeta, separadas por líneas */
export const StatStrip = ({ className = 'sm:grid-cols-3', children }) => (
  <dl className={`bg-line rounded-xl border border-line overflow-hidden grid gap-px *:bg-surface ${className}`}>{children}</dl>
);
