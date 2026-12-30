import { useCallback, useEffect, useState } from 'react';
import { listMyOrders } from '../api/orders';

/**
 * Órdenes de quien tiene la sesión.
 * @returns {{orders: Object[], loading: boolean, failed: boolean, reload: Function, replace: Function}}
 *   replace(order): cambia una por como quedó, sin pedir la lista otra vez
 */
export const useMyOrders = () => {
  const [attempt, setAttempt] = useState(0);
  // La respuesta recuerda a qué intento contesta: si no es el actual, sigue cargando
  const [result, setResult] = useState({ attempt: null, orders: [], failed: false });

  useEffect(() => {
    let cancelled = false;
    listMyOrders().then(
      (orders) => { if (!cancelled) setResult({ attempt, orders, failed: false }); },
      () => { if (!cancelled) setResult({ attempt, orders: [], failed: true }); },
    );
    return () => { cancelled = true; };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const replace = useCallback((changed) => setResult((prev) => ({
    ...prev,
    orders: prev.orders.map((order) => (order.id === changed.id ? changed : order)),
  })), []);
  const loading = result.attempt !== attempt;

  return { orders: result.orders, loading, failed: result.failed && !loading, reload, replace };
};
