import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { userIcon, workerIcon } from '../../utils/mapIcons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import Button from '../ui/Button';
import { formatDecimal } from '../../utils/numberFormatters';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';
import 'leaflet/dist/leaflet.css';

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.flyTo([lat, lng], 14, { duration: 1.5 });
    }
  }, [lat, lng, map]);
  return null;
}

export default function WorkerMap({ workers = [], userLocation }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const center = userLocation ? [userLocation.lat, userLocation.lng] : [11.24079, -74.19904];

  return (
    <div className="relative w-full h-full z-0">
      <MapContainer center={center} zoom={13} className="w-full h-full z-0">
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {userLocation && <RecenterMap lat={userLocation.lat} lng={userLocation.lng} />}

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup><span className="font-semibold text-neutral-dark">{t('workerMap.youAreHere')}</span></Popup>
          </Marker>
        )}

        {workers.map((worker) => {
          const lat = parseFloat(worker.latitude);
          const lng = parseFloat(worker.longitude);
          
          if (!lat || !lng) return null;

          const userData = worker.user || worker;
          const fullName = getFullName(userData, t('workerCard.defaultName'));

          return (
            <Marker key={worker.id} position={[lat, lng]} icon={workerIcon}>
              <Popup>
                <div className="min-w-44">
                  <div className="flex items-center gap-3">
                    <img src={getAvatarUrl(userData)} alt="" className="w-10 h-10 rounded-full object-cover bg-neutral-light" />
                    <div>
                      <h3 className="text-sm font-bold text-neutral-dark leading-tight capitalize">{fullName}</h3>
                      <span className="text-sm text-muted">{getProfessionLabel(t, worker.profession)}</span>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm my-3">
                    <span className="font-bold text-neutral-dark">{formatHourlyRate(worker.hourly_rate) || t('workerCard.noRate')}</span>
                    <span className="inline-flex items-center gap-1 text-neutral-dark">
                      {parseFloat(worker.average_rating) > 0 ? (
                        <>
                          <Star size={14} className="text-primary fill-current" aria-hidden="true" />
                          {formatDecimal(worker.average_rating, i18n.language)}
                        </>
                      ) : t('workerCard.noRating')}
                    </span>
                  </div>
                  <Button variant="secondary" className="w-full px-4 text-sm" onClick={() => navigate(`/worker/${worker.id}`)}>
                    {t('workerCard.viewProfile')}
                  </Button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
