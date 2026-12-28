/**
 * Mantiene una lista en su final cuando encoge: sale un aviso, se gira el teléfono o se
 * amplía la página. Sin esto, lo último queda por debajo de la vista. Quien subió a leer
 * se queda donde estaba.
 * @param {HTMLElement} list - Lista recién pintada
 * @param {boolean} [atEnd=true] - Está al final o bajando hacia él. false si se llevó a un mensaje anterior
 * @returns {Function} Deja de vigilarla
 */
export const keepAtEnd = (list, atEnd = true) => {
  let { scrollTop: top, offsetWidth: width, offsetHeight: height } = list;

  const handleScroll = () => {
    // Al cambiar de tamaño también la mueve el navegador: de eso se encarga el observador.
    if (list.offsetWidth !== width || list.offsetHeight !== height) return;

    const reached = list.scrollHeight - list.scrollTop - list.clientHeight < 2;
    // Solo se va del final quien sube: mientras baja deslizándose todavía no ha llegado.
    if (reached || list.scrollTop < top) atEnd = reached;
    top = list.scrollTop;
  };

  const observer = new ResizeObserver(() => {
    const shrank = list.offsetWidth < width || list.offsetHeight < height;
    width = list.offsetWidth;
    height = list.offsetHeight;
    if (shrank && atEnd) list.scrollTop = list.scrollHeight;
  });

  list.addEventListener('scroll', handleScroll, { passive: true });
  observer.observe(list);

  return () => {
    list.removeEventListener('scroll', handleScroll);
    observer.disconnect();
  };
};
