/**
 * Junta todas las páginas de una lista, que el backend manda por partes.
 * @param {(page: number) => Promise<{results: Array, next: string|null}>} getPage
 * @returns {Promise<Array>}
 */
export const allPages = async (getPage) => {
  const items = [];
  for (let page = 1; ; page += 1) {
    const { results, next } = await getPage(page);
    items.push(...results);
    if (!next) return items;
  }
};
