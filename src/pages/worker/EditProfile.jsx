/**
 * Página de edición de perfil de trabajador
 * Permite actualizar profesión, experiencia, tarifa, biografía y ubicación
 * @module pages/worker/EditProfile
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { updateUserProfile } from '../../api/users';
import { PROFESSION_CODES } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import LocationPicker from '../../components/LocationPicker';
import AvatarInput from '../../components/forms/AvatarInput';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { Select, TextArea, TextInput } from '../../components/ui/Field';
import { FormActions, FormSection, FormSheet, Page, PageHeader, PageLoading } from '../../components/ui/Page';
import { useFormErrors } from '../../hooks/useFormErrors';
import { usePhotoFile } from '../../hooks/usePhotoFile';
import { readApiErrors } from '../../utils/formErrors';

const BIO_MAX_LENGTH = 500;

/**
 * Componente de edición de perfil de trabajador
 * Permite modificar información profesional y ubicación en el mapa
 */
const EditProfile = () => {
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
    profession: '',
    years_experience: 0,
    hourly_rate: '',
    bio: '',
    latitude: null,
    longitude: null,
  });

  // Solo al abrir. Si dependiera de `t`, cambiar de idioma volvería a pedir los
  // datos y borraría lo que la persona lleva escrito.
  useEffect(() => {
    const fetchWorkerProfile = async () => {
      try {
        const { data } = await api.get('workers/me/');
        setFormData({
          profession: data.profession || '',
          years_experience: data.years_experience || 0,
          hourly_rate: parseFloat(data.hourly_rate) || '',
          bio: data.bio || '',
          latitude: data.latitude,
          longitude: data.longitude,
        });
      } catch (err) {
        console.error('Error cargando perfil:', err);
        setError({ key: 'userProfile.loadError' });
      } finally {
        setFetching(false);
      }
    };
    fetchWorkerProfile();
  }, []);

  const handleLocationChange = useCallback((lat, lng) => {
    setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
  }, []);

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const field = (name) => ({
    name,
    value: formData[name],
    error: errors[name],
    onChange: handleChange,
    disabled: loading,
  });

  /**
   * Maneja envío del formulario de edición.
   * El avatar vive en User (no en WorkerProfile), así que va en una request
   * separada multipart a /users/me/ antes del PATCH al worker profile.
   */
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    const hasErrors = showErrors({
      profession: !formData.profession && t('editProfile.professionRequired'),
      years_experience: !(parseInt(formData.years_experience, 10) >= 0) && t('editProfile.experienceRequired'),
      hourly_rate: !(parseFloat(formData.hourly_rate) > 0) && t('editProfile.rateRequired'),
    });
    if (hasErrors) return;

    const payload = {
      profession: formData.profession,
      years_experience: parseInt(formData.years_experience, 10),
      hourly_rate: parseFloat(formData.hourly_rate),
      bio: formData.bio,
    };
    if (formData.latitude !== null && formData.longitude !== null) {
      payload.latitude = parseFloat(formData.latitude);
      payload.longitude = parseFloat(formData.longitude);
    }

    setLoading(true);
    try {
      if (photo.file) {
        const avatarData = new FormData();
        avatarData.append('avatar', photo.file);
        const updatedUser = await updateUserProfile(avatarData);
        setUser((prev) => ({ ...prev, ...updatedUser }));
      }
      await api.patch('workers/me/', payload);
      toast.success(t('editProfile.success'));
      navigate('/dashboard');
    } catch (err) {
      const { fields, general } = readApiErrors(err, ['profession', 'years_experience', 'hourly_rate', 'bio']);
      setError({ text: general, key: err.response ? 'editProfile.error' : 'errors.network' });
      setTimeout(() => showErrors(fields));
      setLoading(false);
    }
  };

  if (fetching) return <PageLoading />;

  const notice = error && (error.text ?? t(error.key));

  return (
    <Page width="form">
      <PageHeader backTo={null} title={t('editProfile.title')} subtitle={t('editProfile.subtitle')} />

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <FormSheet>
          <FormSection title={t('editProfile.professionalInfoTitle')}>
            <AvatarInput user={user} photo={photo} disabled={loading} />
            <Select label={t('editProfile.professionLabel')} {...field('profession')}>
              <option value="">{t('professions.select')}</option>
              {PROFESSION_CODES.map((code) => (
                <option key={code} value={code}>{t(`professions.${code}`)}</option>
              ))}
            </Select>
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5">
              <TextInput
                type="number"
                inputMode="numeric"
                min="0"
                label={t('editProfile.experienceLabel')}
                {...field('years_experience')}
              />
              <TextInput
                type="number"
                inputMode="numeric"
                min="0"
                step="1000"
                prefix="$"
                label={t('editProfile.rateLabel')}
                hint={t('editProfile.rateHint')}
                {...field('hourly_rate')}
              />
            </div>
            <TextArea
              label={t('editProfile.bioLabel')}
              optional
              hint={t('editProfile.bioPlaceholder')}
              rows={5}
              maxLength={BIO_MAX_LENGTH}
              {...field('bio')}
            />
          </FormSection>

          <FormSection title={t('editProfile.mapTitle')} description={t('editProfile.mapSubtitle')}>
            <LocationPicker
              latitude={formData.latitude}
              longitude={formData.longitude}
              onLocationChange={handleLocationChange}
            />
          </FormSection>

          <FormActions message={notice && <Alert>{notice}</Alert>}>
            <Button type="submit" loading={loading}>
              {loading ? t('common.saving') : t('editProfile.saveBtn')}
            </Button>
          </FormActions>
        </FormSheet>
      </form>
    </Page>
  );
};

export default EditProfile;
