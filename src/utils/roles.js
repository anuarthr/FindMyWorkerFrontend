/**
 * Reglas de rol compartidas por las rutas y las pantallas.
 * @module utils/roles
 */

/**
 * ¿La cuenta administra la plataforma?
 *
 * El backend decide los permisos de administración por `is_staff` (no por el
 * rol, que cualquiera podía elegir al registrarse) y lo envía en /users/me.
 * Si una versión anterior del backend aún no lo envía, se usa el rol ADMIN.
 *
 * @param {Object|null} user - Usuario de /users/me
 * @returns {boolean}
 */
export const isPlatformAdmin = (user) => {
  if (!user) return false;
  if (typeof user.is_staff === 'boolean') return user.is_staff;
  return user.role === 'ADMIN';
};

/**
 * ¿El usuario puede entrar a una ruta que pide `requiredRole`?
 *
 * ADMIN exige administrador de la plataforma; CLIENT y WORKER exigen ese rol
 * exacto. Sin rol requerido basta con tener sesión.
 *
 * @param {Object|null} user - Usuario de /users/me
 * @param {('ADMIN'|'CLIENT'|'WORKER'|undefined)} requiredRole
 * @returns {boolean}
 */
export const canAccessRole = (user, requiredRole) => {
  if (!requiredRole) return true;
  if (requiredRole === 'ADMIN') return isPlatformAdmin(user);
  return user?.role === requiredRole;
};
