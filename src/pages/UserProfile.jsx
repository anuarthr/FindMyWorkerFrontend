/**
 * Página de perfil de usuario
 * Permite editar información personal y de contacto
 * Disponible para todos los roles (CLIENT, WORKER, ADMIN)
 * @module pages/UserProfile
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, updateUserProfile } from '../api/users';
import LocationPicker from '../components/LocationPicker';
import AvatarInput from '../components/forms/AvatarInput';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { RangeInput, TextInput } from '../components/ui/Field';
import { FormActions, FormSection, FormSheet, Page, PageHeader, PageLoading } from '../components/ui/Page';
import { useFormErrors } from '../hooks/useFormErrors';
import { usePhotoFile } from '../hooks/usePhotoFile';
import { loadClientLocation, saveClientLocation, clearClientLocation } from '../utils/clientLocation';
import { readApiErrors } from '../utils/formErrors';

const DEFAULT_RADIUS_KM = 20;

/**
 * Punto desde el que el cliente busca trabajadores. Tiene su propio guardado
 * porque vive en este dispositivo y no en la cuenta.
 */
const PreferredLocation = () => {
  const { t } = useTranslation();
  const [location, setLocation] = useState(() => loadClientLocation());
  const radiusKm = location?.radiusKm || DEFAULT_RADIUS_KM;

  const handleLocationChange = useCallback((lat, lng) => {
    setLocation((prev) => ({ lat, lng, radiusKm: prev?.radiusKm || DEFAULT_RADIUS_KM }));
  }, []);

  const handleRadiusChange = (event) => {
    const value = parseInt(event.target.value, 10) || DEFAULT_RADIUS_KM;
    setLocation((prev) => ({ lat: prev?.lat ?? null, lng: prev?.lng ?? null, radiusKm: value }));
  };

  const handleSave = () => {
    if (!location?.lat || !location?.lng) {
      toast.error(t('userProfile.locationMissing'));
      return;
    }
    saveClientLocation(location.lat, location.lng, location.radiusKm);
    toast.success(t('userProfile.locationSaved'));
  };

  const handleClear = () => {
    clearClientLocation();
    setLocation(null);
    toast.success(t('userProfile.locationCleared'));
  };

  return (
    <FormSheet>
      <FormSection title={t('userProfile.locationTitle')} description={t('userProfile.locationSubtitle')}>
        <LocationPicker
          latitude={location?.lat ?? null}
          longitude={location?.lng ?? null}
          onLocationChange={handleLocationChange}
        />
        <RangeInput
          label={t('userProfile.locationRadiusLabel')}
          valueLabel={`${radiusKm} km`}
          min="5"
          max="100"
          step="5"
          minLabel="5 km"
          maxLabel="100 km"
          value={radiusKm}
          onChange={handleRadiusChange}
        />
      </FormSection>
      <FormActions>
        {location && (
          <Button variant="quiet" onClick={handleClear}>{t('userProfile.locationClear')}</Button>
        )}
        <Button variant="secondary" onClick={handleSave}>{t('userProfile.locationSave')}</Button>
      </FormActions>
    </FormSheet>
  );
};

/**
 * Componente de perfil de usuario
 * Permite modificar información personal y de contacto
 */
const UserProfile = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const photo = usePhotoFile();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  // Qué falló, sin traducir, para que el aviso cambie con el idioma: `text` es lo que
  // explica el backend y `key`, nuestro mensaje cuando no explica nada.
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    address: '',
    city: '',
    state: '',
    country: 'Colombia',
    postal_code: '',
  });

  // Solo al abrir. Si dependiera de `t`, cambiar de idioma volvería a pedir los
  // datos y borraría lo que la persona lleva escrito.
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getUserProfile();
        setFormData({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          phone_number: data.phone_number || '',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          country: data.country || 'Colombia',
          postal_code: data.postal_code || '',
        });
      } catch (err) {
        console.error('Error cargando perfil:', err);
        setError({ key: 'userProfile.loadError' });
      } finally {
        setFetching(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  /** Propiedades comunes de cada campo de texto */
  const field = (name) => ({
    name,
    value: formData[name],
    error: errors[name],
    onChange: handleChange,
    disabled: loading,
  });

  /**
   * Maneja envío del formulario.
   * Con foto nueva va en multipart/form-data; sin ella, en JSON.
   */
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    const hasErrors = showErrors({
      first_name: !formData.first_name.trim() && t('auth.nameRequired'),
      last_name: !formData.last_name.trim() && t('auth.lastNameRequired'),
    });
    if (hasErrors) return;

    setLoading(true);
    try {
      let payload = formData;
      if (photo.file) {
        payload = new FormData();
        Object.entries(formData).forEach(([key, value]) => {
          if (value) payload.append(key, value);
        });
        payload.append('avatar', photo.file);
      }

      const updatedUser = await updateUserProfile(payload);
      setUser((prev) => ({ ...prev, ...updatedUser }));
      toast.success(t('userProfile.saveSuccess'));
      navigate('/dashboard');
    } catch (err) {
      const { fields, general } = readApiErrors(err, Object.keys(formData));
      setError({ text: general, key: err.response ? 'userProfile.saveError' : 'errors.network' });
      setTimeout(() => showErrors(fields));
      setLoading(false);
    }
  };

  if (fetching) return <PageLoading />;

  const notice = error && (error.text ?? t(error.key));

  return (
    <Page width="form">
      <PageHeader title={t('userProfile.title')} />

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <FormSheet>
          <FormSection title={t('userProfile.personalInfoTitle')}>
            <AvatarInput user={user} photo={photo} disabled={loading} />
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5">
              <TextInput label={t('userProfile.firstName')} autoComplete="given-name" {...field('first_name')} />
              <TextInput label={t('userProfile.lastName')} autoComplete="family-name" {...field('last_name')} />
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-dark">{t('userProfile.email')}</p>
              <p className="text-neutral-dark mt-0.5 break-words">{user?.email}</p>
              <p className="text-sm text-muted mt-0.5">{t('userProfile.emailReadOnly')}</p>
            </div>
          </FormSection>

          <FormSection
            title={t('userProfile.contactInfoTitle')}
            description={t('userProfile.contactInfoSubtitle')}
          >
            <TextInput type="tel" label={t('userProfile.phoneNumber')} autoComplete="tel" maxLength={20} {...field('phone_number')} />
            <TextInput label={t('userProfile.address')} autoComplete="street-address" maxLength={255} {...field('address')} />
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5">
              <TextInput label={t('userProfile.city')} autoComplete="address-level2" maxLength={100} {...field('city')} />
              <TextInput label={t('userProfile.state')} autoComplete="address-level1" maxLength={100} {...field('state')} />
              <TextInput label={t('userProfile.country')} autoComplete="country-name" maxLength={100} {...field('country')} />
              <TextInput label={t('userProfile.postalCode')} autoComplete="postal-code" inputMode="numeric" maxLength={10} {...field('postal_code')} />
            </div>
          </FormSection>

          <FormActions message={notice && <Alert>{notice}</Alert>}>
            <Button type="submit" loading={loading}>
              {loading ? t('common.saving') : t('userProfile.saveButton')}
            </Button>
          </FormActions>
        </FormSheet>
      </form>

      {user?.role === 'CLIENT' && (
        <div className="mt-6">
          <PreferredLocation />
        </div>
      )}
    </Page>
  );
};

export default UserProfile;
