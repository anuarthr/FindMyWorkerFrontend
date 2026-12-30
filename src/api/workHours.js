/**
 * Horas que el trabajador registra en una orden y el cliente aprueba.
 * @module api/workHours
 */

import { allPages } from './allPages';
import api from './axios';

const url = (orderId, logId) => `/orders/${orderId}/work-hours/${logId ? `${logId}/` : ''}`;

/** Todas las de una orden, del último día al primero */
export const listHours = (orderId) =>
  allPages(async (page) => (await api.get(url(orderId), { params: { page } })).data);

/** @param {{date: string, hours: number, description: string}} log - `date` en formato AAAA-MM-DD */
export const createHours = (orderId, { date, hours, description }) =>
  api.post(url(orderId), { service_order: Number(orderId), date, hours, description });

/** El día de un registro no se puede cambiar */
export const updateHours = (orderId, logId, { hours, description }) =>
  api.patch(url(orderId, logId), { hours, description });

export const deleteHours = (orderId, logId) => api.delete(url(orderId, logId));

/** Aprueba un registro o, con `approved` en false, le retira la aprobación */
export const approveHours = (orderId, logId, approved) =>
  api.post(`${url(orderId, logId)}approve/`, { approved });
