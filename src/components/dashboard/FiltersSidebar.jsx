import React, { useEffect, useRef } from 'react';
import { Star, X, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useModalBehavior } from '../../hooks/useModalBehavior';

/**
 * Filtros del panel del cliente: columna fija desde 1024 px y, por debajo,
 * panel lateral que se abre encima de la lista.
 */
const FiltersSidebar = ({ filters, setFilters, isOpen, onClose, resultCount }) => {
  const { t } = useTranslation();
  const closeButtonRef = useRef(null);
  useModalBehavior(isOpen, onClose);

  // Al abrir, el foco entra en el panel; al cerrar, vuelve al botón que lo abrió
  useEffect(() => {
    if (!isOpen) return undefined;
    const opener = document.activeElement;
    closeButtonRef.current?.focus();
    return () => opener?.focus?.();
  }, [isOpen]);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const categories = ["PLUMBER", "ELECTRICIAN", "MASON", "PAINTER", "CARPENTER"];

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Cerrado queda `invisible` para que el teclado no entre en él */}
      <aside
        role={isOpen ? 'dialog' : undefined}
        aria-modal={isOpen || undefined}
        aria-labelledby="filters-heading"
        className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-neutral-dark/10
        duration-300 ease-in-out flex flex-col shadow-2xl
        lg:static lg:translate-x-0 lg:visible lg:shrink-0 lg:shadow-none
        ${isOpen ? 'translate-x-0 transition-transform' : '-translate-x-full invisible transition-[translate,visibility]'}
      `}>
        
        <div className="p-6 flex justify-between items-center border-b border-neutral-dark/10">
          <h2 id="filters-heading" className="font-bold text-xl text-neutral-dark">{t('filtersSidebar.title')}</h2>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label={t('filtersSidebar.close')} className="lg:hidden w-11 h-11 -my-2 -mr-2.5 flex items-center justify-center text-neutral-dark cursor-pointer">
            <X size={24} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-8 overflow-y-auto flex-1">

          {/* Solo verificados */}
          <div>
            <label className="flex items-center justify-between min-h-11 cursor-pointer group">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className={filters.verifiedOnly ? "text-green-600" : "text-gray-400"} />
                <span className="text-sm font-bold text-neutral-dark uppercase tracking-wider">
                  {t('filtersSidebar.verifiedOnly', 'Solo verificados')}
                </span>
              </div>
              <span className="relative">
                <input
                  type="checkbox"
                  checked={Boolean(filters.verifiedOnly)}
                  onChange={(e) => setFilters(prev => ({ ...prev, verifiedOnly: e.target.checked }))}
                  className="sr-only peer"
                />
                <span className="block w-10 h-5 bg-gray-300 rounded-full peer-checked:bg-primary transition-colors"></span>
                <span className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow peer-checked:translate-x-5 transition-transform"></span>
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-1.5 ml-6">
              {t('filtersSidebar.verifiedOnlyHint', 'Oculta trabajadores pendientes de verificación.')}
            </p>
          </div>

          {/* Categoría */}
          <div>
            <h3 className="text-sm font-bold text-neutral-dark uppercase mb-3 tracking-wider">
                {t('filtersSidebar.profession')}
            </h3>
            <div>
              {categories.map(cat => (
                <label key={cat} className="flex items-center space-x-3 cursor-pointer group min-h-11">
                  <input 
                    type="radio" 
                    name="category" 
                    value={cat}
                    checked={filters.category === cat}
                    onChange={handleChange}
                    className="accent-primary w-4 h-4"
                  />
                  <span className={`text-sm ${filters.category === cat ? 'text-primary font-bold' : 'text-gray-600'}`}>
                    {t(`professions.${cat}`)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Precio Slider */}
          <div>
            <h3 className="text-sm font-bold text-neutral-dark uppercase mb-3 tracking-wider">
              {t('filtersSidebar.maxPrice')}
            </h3>
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span>$0</span>
              <span className="font-bold text-primary">${parseInt(filters.maxPrice || 0).toLocaleString()}</span>
            </div>
            <input 
              type="range" 
              name="maxPrice" 
              min="10000" 
              max="200000" 
              step="5000"
              value={filters.maxPrice} 
              onChange={handleChange}
              aria-label={t('filtersSidebar.maxPrice')}
              className="w-full h-11 cursor-pointer accent-primary"
            />
          </div>

          {/* Rating */}
          <div>
            <h3 className="text-sm font-bold text-neutral-dark uppercase mb-3 tracking-wider">
                {t('filtersSidebar.rating')}
            </h3>
            <div className="flex flex-col gap-2">
              {[5, 4, 3, 2].map((stars) => (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setFilters(prev => ({ ...prev, minRating: prev.minRating === stars ? 0 : stars }))}
                  aria-pressed={filters.minRating === stars}
                  aria-label={t('filtersSidebar.starsAndMore', { stars })}
                  className={`flex items-center min-h-11 px-3 rounded-lg border transition-colors cursor-pointer ${
                    filters.minRating === stars 
                      ? 'border-primary bg-primary/5' 
                      : 'border-transparent hover:bg-gray-50'
                  }`}
                >
                  <div className="flex text-secondary mr-2">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} fill={i < stars ? "currentColor" : "none"} className={i >= stars ? "text-gray-300" : ""} />
                    ))}
                  </div>
                  <span className="text-sm text-gray-600 font-medium">{t('filtersSidebar.andMore')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Limpiar */}
        <div className="p-4 lg:p-6 border-t border-neutral-dark/10 bg-gray-50">
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden w-full min-h-11 mb-1 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {t('filtersSidebar.showResults', { count: resultCount })}
          </button>
          <button
            type="button"
            onClick={() => setFilters(prev => ({ ...prev, category: '', minPrice: 0, maxPrice: 200000, minRating: 0, search: '', verifiedOnly: false }))}
            className="w-full min-h-11 text-sm font-bold text-primary hover:underline cursor-pointer"
          >
            {t('filtersSidebar.clear')}
          </button>
        </div>
      </aside>
    </>
  );
};

export default FiltersSidebar;
