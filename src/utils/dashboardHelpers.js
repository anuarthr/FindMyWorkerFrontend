/**
 * Formatea un número con separadores de miles de la locale colombiana.
 */
export const formatNumber = (value) =>
  new Intl.NumberFormat('es-CO').format(value ?? 0);
