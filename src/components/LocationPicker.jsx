/**
 * Componente selector de ubicación con mapa interactivo
 * Permite seleccionar ubicación mediante click en mapa o GPS
 * 
 * @param {Object} props
 * @param {number} props.latitude - Latitud inicial
 * @param {number} props.longitude - Longitud inicial
 * @param {Function} props.onLocationChange - Callback cuando cambia la ubicación
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import Button from './ui/Button';
// Side effect: configura el L.Icon.Default con los assets bundleados,
// arreglando el marker roto en producción cuando no se pasa `icon` prop.
import '../utils/mapIcons';

const LocationPicker = ({ latitude, longitude, onLocationChange }) => {
  const { t } = useTranslation();
  
  // Centro por defecto (Santa Marta, Colombia)
  const defaultCenter = useMemo(() => ({ 
    lat: 11.24079, 
    lng: -74.19904 
  }), []); 
  const [position, setPosition] = useState(null);

  useEffect(() => {
    if (latitude && longitude) {
      setPosition({ lat: parseFloat(latitude), lng: parseFloat(longitude) });
    }
  }, [latitude, longitude]);

  // Obtener ubicación actual del GPS del dispositivo
  const handleGetCurrentLocation = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPosition(newPos);
        onLocationChange(newPos.lat, newPos.lng);
      }, () => toast.error(t('search.locationError')));
    } else {
      toast.error(t('locationPicker.gpsNotSupported'));
    }
  }, [onLocationChange, t]);

  // Componente interno para manejar eventos del mapa
  const MapController = useCallback(() => {
    const map = useMapEvents({
      click(e) {
        const newPos = e.latlng;
        setPosition(newPos);
        onLocationChange(newPos.lat, newPos.lng);
        map.flyTo(newPos, map.getZoom());
      },
    });

    useEffect(() => {
      if (position) {
        map.flyTo(position, map.getZoom());
      }
    }, [map]);

    return position === null ? null : <Marker position={position} />;
  }, [position, onLocationChange]);

  return (
    <div>
      <div className="h-72 w-full rounded-lg overflow-hidden border border-line-strong z-0 relative">
        <MapContainer 
          center={defaultCenter} 
          zoom={13} 
          className="h-full w-full"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap'
          />
          <MapController />
        </MapContainer>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-sm text-muted">{t('locationPicker.hint')}</p>
        <Button variant="quiet" icon={Navigation} className="-mx-3 px-3 text-sm" onClick={handleGetCurrentLocation}>
          {t('locationPicker.useGps')}
        </Button>
      </div>
    </div>
  );
};

LocationPicker.propTypes = {
  latitude: PropTypes.number,
  longitude: PropTypes.number,
  onLocationChange: PropTypes.func.isRequired,
};

export default LocationPicker;
