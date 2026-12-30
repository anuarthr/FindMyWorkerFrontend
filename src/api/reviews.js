/**
 * @fileoverview Servicio API para gestión de evaluaciones de trabajadores
 * Maneja la creación, obtención y paginación de reviews
 */

import api from './axios';
import i18n from '../i18n';

/** La reseña de una orden terminada, o null si el cliente todavía no la ha escrito */
export const getOrderReview = async (orderId) => {
  try {
    return (await api.get(`/orders/${orderId}/review/`)).data;
  } catch (error) {
    if (error.response?.status === 404) return null;
    throw error;
  }
};

/**
 * Crear una evaluación para una orden completada
 * 
 * @param {number} orderId - ID de la orden completada
 * @param {Object} reviewData - Datos de la evaluación
 * @param {number} reviewData.rating - Calificación de 1 a 5 estrellas
 * @param {string} reviewData.comment - Comentario de la evaluación (mínimo 10 caracteres)
 * @returns {Promise<Object>} Objeto de la evaluación creada
 * @throws {Error} Si falla la validación, orden no completada, o límite de tasa excedido
 */
export const createReview = async (orderId, reviewData) => {
  try {
    // Si hay foto, multipart. Sin foto, JSON (como antes).
    let payload;
    if (reviewData.image instanceof File) {
      payload = new FormData();
      payload.append('rating', String(reviewData.rating));
      payload.append('comment', reviewData.comment.trim());
      payload.append('image', reviewData.image);
    } else {
      payload = {
        rating: reviewData.rating,
        comment: reviewData.comment.trim(),
      };
    }
    const { data } = await api.post(`/orders/${orderId}/review/`, payload);
    return data;
  } catch (error) {
    const status = error.response?.status;

    if (status === 429) {
      const retryAfter = parseInt(error.response.headers['retry-after']) || 60;
      const minutes = Math.ceil(retryAfter / 60);
      throw new Error(i18n.t('reviews.errors.tooMany', { count: minutes }));
    }

    if (status === 400) {
      // Reglas del backend (orden no completada, reseña repetida...): su
      // mensaje es el que explica qué pasó.
      const errors = error.response.data;
      if (errors.non_field_errors) {
        throw new Error(errors.non_field_errors[0]);
      }
      throw error;
    }

    if (status === 403) {
      // Con la ruta del backend corregida, un 403 solo significa que quien
      // intenta reseñar no es el cliente de la orden.
      throw new Error(i18n.t('reviews.errors.onlyClient'));
    }

    if (status === 404) {
      throw new Error(i18n.t('reviews.errors.orderNotFound'));
    }

    throw new Error(i18n.t('reviews.errors.generic'));
  }
};

/**
 * Obtener evaluaciones paginadas de un trabajador específico
 * @param {string} workerId - ID del trabajador
 * @param {number} [page=1] - Número de página
 * @param {number} [pageSize=10] - Elementos por página (máximo 100)
 * @returns {Promise<Object>} Respuesta de evaluaciones paginadas
 * @returns {Array} reviews - Array de objetos de evaluaciones
 * @returns {Object} worker - Datos resumidos del trabajador
 * @returns {Object} pagination - Metadatos de paginación
 */
export const getWorkerReviews = async (workerId, page = 1, pageSize = 10) => {
  try {
    const { data } = await api.get(
      `/reviews/?worker=${workerId}&page=${page}&page_size=${pageSize}`
    );

    return {
      reviews: data.results || [],
      worker: data.worker,
      pagination: {
        count: data.count,
        next: data.next,
        previous: data.previous,
        currentPage: page,
        totalPages: Math.ceil(data.count / pageSize)
      }
    };
  } catch (error) {
    if (error.response?.status === 404) {
      throw new Error(i18n.t('reviews.errors.workerNotFound'));
    }
    throw new Error(i18n.t('reviews.errors.loadFailed'));
  }
};
