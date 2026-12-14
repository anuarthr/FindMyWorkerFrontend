/** Tope del deslizador de precio: ahí el filtro no descarta a nadie */
export const MAX_PRICE = 200000;

/** Filtros del panel sin nada elegido (el texto del buscador va aparte) */
export const EMPTY_FILTERS = {
  category: '',
  minPrice: 0,
  maxPrice: MAX_PRICE,
  minRating: 0,
  verifiedOnly: false,
};

/** Cuántos filtros hay puestos */
export const countFilters = (filters) =>
  Object.keys(EMPTY_FILTERS).filter((key) => filters[key] !== EMPTY_FILTERS[key]).length;
