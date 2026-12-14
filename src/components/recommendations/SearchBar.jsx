/**
 * Búsqueda de trabajadores por palabras, con ubicación y filtros opcionales
 */

import { useState, useCallback, useEffect } from 'react';
import { ChevronDown, MapPin, Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { PROFESSION_CODES } from '../../config/constants';
import { useFormErrors } from '../../hooks/useFormErrors';
import LocationPicker from '../LocationPicker';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { RangeInput, Select, TextInput } from '../ui/Field';

const MIN_QUERY_LENGTH = 3;

/** Ubicación del trabajo: con el GPS o tocando el mapa, que solo se abre si hace falta */
const JobLocation = ({ location, onChange }) => {
  const { t } = useTranslation();
  const [showMap, setShowMap] = useState(false);
  const [locating, setLocating] = useState(false);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error(t('search.gpsNotSupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onChange({ lat: coords.latitude, lon: coords.longitude });
        setLocating(false);
      },
      () => {
        toast.error(t('search.locationError'));
        setLocating(false);
      },
    );
  };

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-neutral-dark mb-1.5">
        {t('search.locationLabel')} <span className="font-normal text-muted">({t('common.optional')})</span>
      </legend>
      {showMap ? (
        <LocationPicker
          latitude={location?.lat}
          longitude={location?.lon}
          onLocationChange={(lat, lon) => onChange({ lat, lon })}
        />
      ) : location ? (
        <p className="flex items-center gap-2 text-neutral-dark min-h-11">
          <MapPin size={18} className="text-primary" aria-hidden="true" />
          {t('search.locationSet')}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {!location && !showMap && (
          <Button variant="secondary" icon={Navigation} loading={locating} className="px-4 text-sm" onClick={handleUseGps}>
            {t('search.useLocation')}
          </Button>
        )}
        <Button
          variant={location || showMap ? 'quiet' : 'secondary'}
          className={`text-sm ${location || showMap ? '-ml-3 px-3' : 'px-4'}`}
          onClick={() => setShowMap(!showMap)}
        >
          {showMap ? t('search.hideMap') : location ? t('search.showMap') : t('search.selectOnMap')}
        </Button>
        {location && (
          <Button variant="quiet" className="px-3 text-sm" onClick={() => { onChange(null); setShowMap(false); }}>
            {t('search.clearLocation')}
          </Button>
        )}
      </div>
    </fieldset>
  );
};

/**
 * @param {Function} onSearch - onSearch(query, location, filters)
 * @param {boolean} loading - Hay una búsqueda en curso
 * @param {Object} modelStatus - Estado del buscador
 * @param {Function} [onContextChange] - Recibe {location, maxDistanceKm} cada vez que cambian
 * @param {boolean} [secondary] - «Cuéntame qué pasa» está en la página y lleva el botón principal
 */
const SearchBar = ({ onSearch, loading, modelStatus, onContextChange, secondary = false }) => {
  const { t } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState(null);
  const [filters, setFilters] = useState({ serviceCategory: '', maxDistanceKm: 50 });

  // «Cuéntame qué pasa» busca con la misma ubicación y el mismo radio que se eligen aquí.
  useEffect(() => {
    onContextChange?.({ location, maxDistanceKm: filters.maxDistanceKm });
  }, [location, filters.maxDistanceKm, onContextChange]);

  const handleSubmit = useCallback((event) => {
    event.preventDefault();
    const length = query.trim().length;
    const hasErrors = showErrors({
      query: length < MIN_QUERY_LENGTH && (length ? t('search.queryTooShort') : t('search.enterQuery')),
    });
    if (!hasErrors) onSearch(query, location, filters);
  }, [query, location, filters, onSearch, showErrors, t]);

  return (
    <Card title={t('search.keywordsTitle')} description={t('search.languageNote')}>
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
        {!modelStatus.trained && (
          <Alert tone="info" title={t('search.modelTraining')}>{t('search.modelTrainingDesc')}</Alert>
        )}
        <TextInput
          type="search"
          name="query"
          label={t('search.queryLabel')}
          hint={t('search.placeholder')}
          error={errors.query}
          value={query}
          onChange={(event) => { setQuery(event.target.value); clearError('query'); }}
        />
        <JobLocation location={location} onChange={setLocation} />
        <details className="group">
          <summary className="flex items-center gap-2 min-h-11 text-sm font-semibold text-neutral-dark hover:text-primary list-none [&::-webkit-details-marker]:hidden">
            <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />
            {t('search.advancedFilters')}
          </summary>
          <div className="space-y-5 pt-2">
            <Select
              label={t('search.categoryLabel')}
              value={filters.serviceCategory}
              onChange={(event) => setFilters({ ...filters, serviceCategory: event.target.value })}
            >
              <option value="">{t('search.allCategories')}</option>
              {PROFESSION_CODES.map((code) => (
                <option key={code} value={code}>{t(`professions.${code}`)}</option>
              ))}
            </Select>
            <RangeInput
              label={t('search.radiusLabel')}
              valueLabel={`${filters.maxDistanceKm} km`}
              min={5}
              max={100}
              step={5}
              minLabel="5 km"
              maxLabel="100 km"
              value={filters.maxDistanceKm}
              onChange={(event) => setFilters({ ...filters, maxDistanceKm: Number(event.target.value) })}
            />
          </div>
        </details>
        <Button
          type="submit"
          variant={secondary ? 'secondary' : 'primary'}
          loading={loading}
          disabled={!modelStatus.trained}
          className="w-full sm:w-auto"
        >
          {loading ? t('search.searching') : t('search.button')}
        </Button>
      </form>
    </Card>
  );
};

export default SearchBar;
