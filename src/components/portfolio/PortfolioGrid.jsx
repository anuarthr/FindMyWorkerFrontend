import PortfolioItemCard from './PortfolioItemCard';

/**
 * Fotos de trabajos. Con `onEdit` y `onDelete` cada una lleva sus botones.
 * @param {Function} [onItemClick] - onItemClick(item, index) abre la foto en grande
 * @param {string} [className] - Columnas, si no caben las tres
 */
const PortfolioGrid = ({ items, onEdit, onDelete, onItemClick, className = 'sm:grid-cols-2 lg:grid-cols-3' }) => (
  <ul className={`grid gap-x-4 gap-y-6 ${className}`}>
    {items.map((item, index) => (
      <PortfolioItemCard
        key={item.id}
        item={item}
        onEdit={onEdit}
        onDelete={onDelete}
        onClick={onItemClick && (() => onItemClick(item, index))}
      />
    ))}
  </ul>
);

export default PortfolioGrid;
