import { useCallback, useEffect, useRef, useState } from 'react';
import { getOrderDetail, getPriceSummary } from '../api/orders';
import { getOrderReview } from '../api/reviews';
import { listHours } from '../api/workHours';

const readOrder = async (orderId) => {
  const [order, summary, hours] = await Promise.all([
    getOrderDetail(orderId), getPriceSummary(orderId), listHours(orderId),
  ]);
  // Sin terminar no hay reseña, y pedirla sería un 404 en la consola
  const mayHaveReview = order.status === 'COMPLETED' && order.has_review !== false;
  // Si no se puede leer queda en `undefined`: la orden se ve igual y no se ofrece escribirla
  const review = mayHaveReview ? await getOrderReview(orderId).catch(() => undefined) : null;
  return { order, summary, hours, review };
};

/**
 * Una orden con sus horas, su cuenta y su reseña, leídas a la vez para que no se contradigan.
 * `pending_hours` y `has_review` salen de ahí y no de la orden: así son los de ahora también con
 * un backend que no los manda.
 * @returns {{order: Object|null, summary: Object|null, hours: Object[], review: Object|null,
 *   failure: 'missing'|'error'|null, reload: Function, setOrder: Function}}
 */
export const useOrder = (orderId) => {
  const [data, setData] = useState(null);
  const [failure, setFailure] = useState(null);
  const lastRead = useRef(0);

  const reload = useCallback(() => {
    // Si llega después de que empezara otra lectura, ya es vieja
    const read = ++lastRead.current;
    const isLast = () => read === lastRead.current;

    return readOrder(orderId).then((result) => {
      if (!isLast()) return;
      setData(result);
      setFailure(null);
    }, (error) => {
      if (!isLast()) return;
      console.error('Error cargando la orden:', error);
      setFailure([403, 404].includes(error.response?.status) ? 'missing' : 'error');
    });
  }, [orderId]);

  useEffect(() => {
    reload();
  }, [reload]);

  /** Tras un cambio de estado: la orden como quedó se enseña ya, y lo demás se vuelve a leer */
  const setOrder = useCallback((order) => {
    setData((prev) => ({ ...prev, order }));
    reload();
  }, [reload]);

  return {
    order: data && {
      ...data.order,
      agreed_price: data.summary.agreed_price,
      pending_hours: data.summary.total_hours_pending,
      has_review: data.review === undefined ? undefined : data.review !== null,
    },
    summary: data?.summary ?? null,
    hours: data?.hours ?? [],
    review: data?.review ?? null,
    failure,
    reload,
    setOrder,
  };
};
