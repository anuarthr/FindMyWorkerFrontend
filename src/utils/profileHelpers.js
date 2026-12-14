/**
 * Funciones auxiliares para formateo de datos de perfil de usuario/trabajador
 * Proporciona utilidades para nombres, moneda y avatares
 * @module utils/profileHelpers
 */

import { API_CONFIG } from '../config/constants';

/**
 * Convierte una ruta de media del backend a una URL absoluta usable en <img src>.
 * - Si la URL ya es absoluta (http/https/data:/blob:) la devuelve tal cual: importante
 *   porque cuando el backend usa S3 (USE_S3=True) los serializers devuelven URLs
 *   absolutas https://<bucket>.s3..., y prependerle el host duplica el dominio.
 * - Si es relativa (ej. "/media/avatars/foo.jpg" o "media/foo.jpg") la prepende con
 *   el host del backend (BACKEND_ORIGIN, sin /api).
 * - Si es falsy (null/undefined/'') retorna null para que el caller decida fallback.
 *
 * @param {string|null|undefined} url
 * @returns {string|null}
 */
export const resolveMediaUrl = (url) => {
  if (!url) return null;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const origin = API_CONFIG.BACKEND_ORIGIN.replace(/\/+$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${origin}${path}`;
};

/**
 * Obtiene nombre completo desde datos de usuario o trabajador
 * Combina first_name y last_name, con fallback si no existen
 * @param {Object} userData - Objeto de datos de usuario o trabajador con first_name y last_name
 * @param {string} [defaultName='Usuario'] - Nombre por defecto si no se encuentra ninguno
 * @returns {string} Nombre completo o nombre por defecto
 * @example getFullName({first_name: 'Juan', last_name: 'Pérez'}) // "Juan Pérez"
 * @example getFullName({first_name: 'Ana'}) // "Ana"
 * @example getFullName({}) // "Usuario"
 */
export const getFullName = (userData, defaultName = 'Usuario') => {
  const firstName = userData?.first_name || '';
  const lastName = userData?.last_name || '';
  const fullName = `${firstName} ${lastName}`.trim();
  return fullName || defaultName;
};

/**
 * Pesos colombianos sin decimales, con el mismo formato en toda la aplicación
 * @param {number|string} value - Importe, también como texto («120000.00»)
 * @returns {string}
 * @example formatPesos(50000) // "$50.000"
 */
export const formatPesos = (value) => `$${Math.round(parseFloat(value) || 0).toLocaleString('es-CO')}`;

/**
 * Tarifa por hora lista para mostrar. Un trabajador recién registrado no la
 * tiene: entonces devuelve null para que la pantalla lo diga en vez de "$0".
 * @param {string|number|null} rate - Tarifa tal como llega del backend
 * @returns {string|null}
 * @example formatHourlyRate('35000.00') // "$35.000"
 */
export const formatHourlyRate = (rate) => {
  const value = parseFloat(rate);
  return value > 0 ? formatPesos(value) : null;
};

/**
 * Iniciales de nombre y apellido (solo letras), en mayúsculas.
 * @param {Object} userData - Objeto con first_name y last_name
 * @returns {string} Hasta dos letras, o "?" si no hay nombre
 * @example getInitials({first_name: 'Lucía', last_name: 'Mendoza'}) // "LM"
 */
export const getInitials = (userData) => {
  const first = (name) => (name || '').match(/\p{L}/u)?.[0] || '';
  const initials = `${first(userData?.first_name)}${first(userData?.last_name)}`.toUpperCase();
  return initials || '?';
};

/**
 * Obtiene la URL del avatar. Sin foto, devuelve un SVG local con las iniciales
 * (sin pedir nada a un servicio externo), en los colores de la marca.
 * @param {Object} userData - Objeto de datos de usuario con avatar, first_name y last_name
 * @returns {string} URL del avatar o data URI del SVG con iniciales
 * @example getAvatarUrl({avatar: 'https://cdn.com/avatar.jpg'}) // "https://cdn.com/avatar.jpg"
 * @example getAvatarUrl({first_name: 'Carlos', last_name: 'Ramírez'}) // "data:image/svg+xml,...CR..."
 */
export const getAvatarUrl = (userData) => {
  const resolved = resolveMediaUrl(userData?.avatar);
  if (resolved) return resolved;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#EFE6DD"/>`
    + `<text x="50" y="50" dy=".35em" text-anchor="middle" font-family="system-ui, sans-serif" font-size="38" font-weight="600" fill="#4A3B32">${getInitials(userData)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

/**
 * Nombre del oficio en el idioma actual a partir de su código (PLUMBER, MASON...).
 * @param {Function} t - Función de traducción
 * @param {string|null} code - Código del oficio
 * @returns {string} Nombre traducido, o el texto por defecto si no hay código
 */
export const getProfessionLabel = (t, code) => (
  code ? t(`professions.${code}`, { defaultValue: code }) : t('workerCard.defaultProfession')
);
