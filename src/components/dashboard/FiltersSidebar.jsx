import { useTranslation } from 'react-i18next';
import { PROFESSION_CODES } from '../../config/constants';
import { formatPesos } from '../../utils/profileHelpers';
import Button from '../ui/Button';
import { Checkbox, RangeInput, Select } from '../ui/Field';
import Modal from '../ui/Modal';
import { EMPTY_FILTERS, MAX_PRICE, countFilters } from './workerFilters';

const MIN_PRICE = 10000;

const FilterFields = ({ filters, onChange }) => {
  const { t } = useTranslation();

  return (
    <>
      <Select
        label={t('filtersSidebar.profession')}
        value={filters.category}
        onChange={(event) => onChange({ category: event.target.value })}
      >
        <option value="">{t('intake.allTrades')}</option>
        {PROFESSION_CODES.map((code) => (
          <option key={code} value={code}>{t(`professions.${code}`)}</option>
        ))}
      </Select>
      <Select
        label={t('filtersSidebar.rating')}
        value={filters.minRating}
        onChange={(event) => onChange({ minRating: Number(event.target.value) })}
      >
        <option value={0}>{t('filtersSidebar.anyRating')}</option>
        {[5, 4, 3, 2].map((stars) => (
          <option key={stars} value={stars}>
            {stars === 5 ? t('filtersSidebar.fiveStars') : t('filtersSidebar.starsAndMore', { stars })}
          </option>
        ))}
      </Select>
      <RangeInput
        label={t('filtersSidebar.maxPrice')}
        valueLabel={formatPesos(filters.maxPrice)}
        min={MIN_PRICE}
        max={MAX_PRICE}
        minLabel={formatPesos(MIN_PRICE)}
        maxLabel={formatPesos(MAX_PRICE)}
        step={5000}
        value={filters.maxPrice}
        onChange={(event) => onChange({ maxPrice: Number(event.target.value) })}
      />
      <Checkbox
        label={t('filtersSidebar.verifiedOnly')}
        checked={Boolean(filters.verifiedOnly)}
        onChange={(event) => onChange({ verifiedOnly: event.target.checked })}
      />
    </>
  );
};

/**
 * Filtros del panel del cliente: columna fija desde 1024 px y, por debajo, una
 * ventana que se abre con el botón «Filtros» de la lista.
 */
const FiltersSidebar = ({ filters, setFilters, isOpen, onClose, resultCount }) => {
  const { t } = useTranslation();
  const hasFilters = countFilters(filters) > 0;
  const update = (changes) => setFilters((prev) => ({ ...prev, ...changes }));
  const clear = () => update(EMPTY_FILTERS);
  const fields = <FilterFields filters={filters} onChange={update} />;

  return (
    <>
      <aside aria-labelledby="filters-heading" className="hidden lg:block w-64 shrink-0 bg-surface rounded-xl border border-line px-5 pt-3 pb-5">
        <div className="flex items-center justify-between min-h-11 mb-2">
          <h2 id="filters-heading" className="text-lg font-bold text-neutral-dark">{t('filtersSidebar.title')}</h2>
          {hasFilters && (
            <Button variant="quiet" className="px-2 -mr-2 text-sm" onClick={clear}>{t('filtersSidebar.clear')}</Button>
          )}
        </div>
        <div className="space-y-5">{fields}</div>
      </aside>

      {isOpen && (
        <Modal
          size="sm"
          title={t('filtersSidebar.title')}
          onClose={onClose}
          footer={
            <>
              <Button variant="secondary" onClick={clear} disabled={!hasFilters}>{t('filtersSidebar.clearShort')}</Button>
              <Button onClick={onClose}>{t('filtersSidebar.showResults', { count: resultCount })}</Button>
            </>
          }
        >
          {fields}
        </Modal>
      )}
    </>
  );
};

export default FiltersSidebar;
