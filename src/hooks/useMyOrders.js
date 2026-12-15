import { useCallback, useEffect, useState } from 'react';
import { listMyOrders } from '../api/orders';

/**
 * Órdenes de quien tiene la sesión, filtradas por estado.
 * @returns {{orders: Object[], loading: boolean, failed: boolean, filter: string, setFilter: Function, reload: Function}}
 */
export const useMyOrders = () => {
  const [filter, setFilter] = useState('ALL');
  const [version, setVersion] = useState(0);
  // La respuesta recuerda a qué petición contesta: si no es la actual, sigue cargando
  const request = `${filter}:${version}`;
  const [result, setResult] = useState({ request: null, orders: [], failed: false });

  useEffect(() => {
    let cancelled = false;
    listMyOrders(filter === 'ALL' ? null : filter)
      .then((data) => {
        const list = data?.results || data?.data || data;
        if (!cancelled) setResult({ request, orders: Array.isArray(list) ? list : [], failed: false });
      })
      .catch(() => {
        if (!cancelled) setResult({ request, orders: [], failed: true });
      });
    return () => { cancelled = true; };
  }, [filter, request]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const loading = result.request !== request;

  return { orders: result.orders, loading, failed: result.failed && !loading, filter, setFilter, reload };
};
