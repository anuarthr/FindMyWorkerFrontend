/**
 * Siluetas de lo que está por llegar. Tienen la forma de la ficha que sustituyen
 * para que la página no salte cuando llegan los datos.
 */

const Block = ({ className = '' }) => <div className={`bg-neutral-light rounded ${className}`} />;

const repeat = (count, render) => Array.from({ length: count }, (_, index) => render(index));

/** Rejilla de WorkerCard */
export const WorkerGridSkeleton = ({ count = 4, className = 'md:grid-cols-2' }) => (
  <div className={`grid gap-4 animate-pulse ${className}`} aria-hidden="true">
    {repeat(count, (index) => (
      <div key={index} className="bg-surface border border-line rounded-xl p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-neutral-light shrink-0" />
          <div className="flex-1 space-y-2.5 pt-1">
            <Block className="h-4 w-3/4" />
            <Block className="h-3 w-1/3" />
            <Block className="h-3 w-1/2" />
          </div>
        </div>
        <Block className="h-3 w-full mt-5" />
        <Block className="h-3 w-4/5 mt-2.5" />
        <div className="flex items-center justify-between mt-6">
          <Block className="h-5 w-24" />
          <Block className="h-11 w-28" />
        </div>
      </div>
    ))}
  </div>
);

/** Lista de OrderCard */
export const OrdersListSkeleton = ({ count = 3 }) => (
  <div className="space-y-3 animate-pulse" aria-hidden="true">
    {repeat(count, (index) => (
      <div key={index} className="bg-surface border border-line rounded-xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <Block className="h-4 w-1/3" />
          <Block className="h-6 w-24" />
        </div>
        <Block className="h-3 w-1/4 mt-2.5" />
        <Block className="h-3 w-4/5 mt-5" />
        <div className="flex justify-end mt-5">
          <Block className="h-11 w-32" />
        </div>
      </div>
    ))}
  </div>
);
