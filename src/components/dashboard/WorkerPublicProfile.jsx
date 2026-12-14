import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin, Star, ArrowLeft, ShieldCheck,
  MessageSquare, CalendarCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getWorkerById } from '../../api/workers';
import { listMyOrders } from '../../api/orders';
import { useTranslation } from 'react-i18next';
import HiringModal from '../modals/HiringModal';
import ReviewsList from '../reviews/ReviewsList';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { canChatInStatus } from '../../utils/websocket';
import { usePortfolio } from '../../hooks/usePortfolio';
import PortfolioGrid from '../portfolio/PortfolioGrid';
import ImageViewerModal from '../portfolio/ImageViewerModal';

const WorkerPublicProfile = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  // Si se llegó desde un resultado de búsqueda, la orden que salga de aquí
  // cuenta como contratación de esa búsqueda.
  const location = useLocation();
  const recommendationLogId = location.state?.recommendationLogId ?? null;
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openChat } = useChat();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isHiringModalOpen, setIsHiringModalOpen] = useState(false);
  const [messageLoading, setMessageLoading] = useState(false);

  /**
   * Click en "Enviar mensaje" desde el perfil del trabajador.
   * El chat vive dentro de una orden, así que:
   *  1. Si el cliente ya tiene una orden activa con este worker
   *     (PENDING/ACCEPTED/IN_ESCROW), abrimos el chat de esa orden.
   *  2. Si no hay orden activa, abrimos el HiringModal — porque
   *     sin contratar no hay sala de chat. El usuario verá un
   *     toast aclaratorio para que entienda el flujo.
   */
  const handleSendMessage = useCallback(async () => {
    if (!user || user.role !== 'CLIENT') {
      toast.error(t('workerPublicProfile.messageOnlyClients', 'Solo los clientes pueden iniciar chats.'));
      return;
    }
    setMessageLoading(true);
    try {
      const data = await listMyOrders();
      const orders = Array.isArray(data) ? data : (data?.results || data?.data || []);
      const targetWorkerId = String(id);
      const active = orders.find((o) =>
        canChatInStatus(o.status) && String(o.worker ?? o.worker_id ?? '') === targetWorkerId
      );
      if (active) {
        openChat(active.id, active.status);
      } else {
        toast(t('workerPublicProfile.messageNoOrder', 'Necesitas una orden activa para chatear. Empieza una contratación.'));
        setIsHiringModalOpen(true);
      }
    } catch (err) {
      console.error('Error buscando orden para chat:', err);
      toast.error(t('workerPublicProfile.messageError', 'No se pudo abrir el chat. Intenta de nuevo.'));
    } finally {
      setMessageLoading(false);
    }
  }, [user, id, openChat, t]);
  
  // Image viewer modal state
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [selectedImageItem, setSelectedImageItem] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const { items: portfolioItems, loading: portfolioLoading, error: portfolioError, loadPublicPortfolio } = usePortfolio();

  useEffect(() => {
    const fetchWorker = async () => {
      setLoading(true);
      const data = await getWorkerById(id);
      setWorker(data);
      setLoading(false);
    };
    fetchWorker();
  }, [id]);

  useEffect(() => {
    if (id) {
      loadPublicPortfolio(id);
    }
  }, [id, loadPublicPortfolio]);

  const handleOrderCreated = (order) => {
    console.log('Order created successfully:', order);
  };

  const handleItemClick = (item, index) => {
    setSelectedImageItem(item);
    setSelectedImageIndex(index);
    setIsImageViewerOpen(true);
  };

  const handleImageNavigate = (newIndex) => {
    setSelectedImageIndex(newIndex);
    setSelectedImageItem(portfolioItems[newIndex]);
  };

  if (loading) return (
    <div className="min-h-screen bg-neutral-light flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );

  if (!worker) return (
    <div className="min-h-screen bg-neutral-light flex flex-col items-center justify-center text-neutral-dark">
      <h2 className="text-2xl font-bold mb-2">{t('workerPublicProfile.notFound')}</h2>
      <button onClick={() => navigate(-1)} className="text-primary underline">{t('workerPublicProfile.backToMap')}</button>
    </div>
  );

  const userData = worker.user || worker;
  const fullName = getFullName(userData, t('workerCard.defaultName'));
  const avatar = getAvatarUrl(userData);
  // Ciudad del trabajador si la tiene en su cuenta; si no, no se muestra ninguna.
  const place = [userData.city, userData.state].filter(Boolean).join(', ');
  const hourlyRate = formatHourlyRate(worker.hourly_rate);
  const ratingNum = parseFloat(worker.average_rating || 0);
  const rating = ratingNum > 0 ? ratingNum.toFixed(1) : null;
  const canHire = Boolean(worker.is_verified);

  const hireButtonClasses = `flex items-center justify-center gap-2 min-h-11 px-5 rounded-lg font-semibold transition-colors ${
    canHire
      ? 'bg-primary text-white hover:bg-primary-hover cursor-pointer'
      : 'bg-neutral-dark/15 text-neutral-dark/50 cursor-not-allowed'
  }`;

  return (
    <div className="min-h-screen bg-neutral-light pb-28 md:pb-10">

      {/* Navegación */}
      <div className="bg-neutral-dark text-white px-2 sm:px-4 h-16 flex items-center gap-2 sticky top-0 z-50">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-11 h-11 flex items-center justify-center hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          aria-label={t('workerPublicProfile.backToResults')}
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <span className="font-semibold">{t('workerPublicProfile.backToResults')}</span>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-6">

        {/* Quién es */}
        <section className="bg-surface rounded-xl border border-neutral-dark/10 p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src={avatar}
            alt={fullName}
            className="w-20 h-20 sm:w-28 sm:h-28 rounded-full object-cover bg-neutral-light shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-dark capitalize break-words">{fullName}</h1>
            <p className="text-primary font-semibold mt-0.5">
              {getProfessionLabel(t, worker.profession)}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-sm text-neutral-dark/75">
              {rating ? (
                <span className="inline-flex items-center gap-1">
                  <Star size={16} className="text-secondary fill-current" aria-hidden="true" />
                  <span className="font-semibold text-neutral-dark">{rating}</span>
                  <span className="sr-only">{t('workerPublicProfile.rating')}</span>
                </span>
              ) : (
                <span>{t('workerCard.noRating')}</span>
              )}
              {place && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={16} aria-hidden="true" />
                  {place}
                </span>
              )}
              <span className={`inline-flex items-center gap-1 ${canHire ? 'text-green-700' : ''}`}>
                <ShieldCheck size={16} aria-hidden="true" />
                {canHire ? t('workerPublicProfile.verified') : t('workerPublicProfile.unverified')}
              </span>
            </div>
          </div>
        </section>

        {/* En el teléfono el aviso va aquí: la columna de la derecha no se ve */}
        {!canHire && (
          <p className="md:hidden mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
            {t('workerPublicProfile.notVerifiedWarning')}
          </p>
        )}

        {/* --- GRID DE CONTENIDO --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">

          {/* Columna izquierda: detalles */}
          <div className="md:col-span-2 space-y-6">

            {/* Sobre mí */}
            <section className="bg-surface p-5 sm:p-8 rounded-xl border border-neutral-dark/10">
              <h2 className="font-bold text-xl text-neutral-dark mb-3">{t('workerPublicProfile.aboutMe')}</h2>
              <p className="text-neutral-dark/80 leading-relaxed whitespace-pre-line">
                {worker.bio || t('workerPublicProfile.noBio')}
              </p>
            </section>

            {/* Reseñas */}
            <section className="bg-surface p-5 sm:p-8 rounded-xl border border-neutral-dark/10">
              <h2 className="font-bold text-xl text-neutral-dark mb-5">
                {t('workerPublicProfile.reviewsTitle')}
              </h2>
              <ReviewsList workerId={worker.id} pageSize={10} showSummary />
            </section>

            {/* Portafolio */}
            <section className="bg-surface p-5 sm:p-8 rounded-xl border border-neutral-dark/10">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-bold text-xl text-neutral-dark">
                  {t('portfolio.publicPortfolioTitle')}
                </h2>

                {user && user.role === 'WORKER' && String(user.id) === String(id) && (
                  <button
                    type="button"
                    onClick={() => navigate('/worker/portfolio')}
                    className="min-h-11 text-sm text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded px-2"
                  >
                    {t('portfolio.manageMyPortfolio')}
                  </button>
                )}
              </div>

              {portfolioError && (
                <p className="mb-2 text-sm text-red-600">
                  {t(portfolioError)}
                </p>
              )}

              {portfolioLoading ? (
                <div className="flex items-center justify-center py-8">
                  <p className="text-sm text-neutral-dark/60">{t('common.loading')}</p>
                </div>
              ) : (
                <PortfolioGrid
                  items={portfolioItems}
                  readonly={true}
                  onItemClick={handleItemClick}
                  currentLang={i18n.language}
                  variant="large"
                />
              )}
            </section>
          </div>

          {/* Columna derecha (escritorio): tarifa y acciones, fija al desplazar */}
          <div className="hidden md:block relative">
            <div className="sticky top-24">
              <section className="bg-surface p-6 rounded-xl border border-neutral-dark/10">
                <p className="text-sm text-neutral-dark/65">{t('workerPublicProfile.rate')}</p>
                <p className="text-2xl font-bold text-neutral-dark mb-5">
                  {hourlyRate || t('workerCard.noRate')}
                </p>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setIsHiringModalOpen(true)}
                    disabled={!canHire}
                    className={`w-full ${hireButtonClasses}`}
                  >
                    <CalendarCheck size={20} aria-hidden="true" />
                    {t('workerPublicProfile.hireNow')}
                  </button>

                  <button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={messageLoading}
                    className="w-full flex items-center justify-center gap-2 min-h-11 bg-surface border border-neutral-dark/30 text-neutral-dark rounded-lg font-semibold hover:border-neutral-dark/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                  >
                    <MessageSquare size={20} aria-hidden="true" />
                    {messageLoading
                      ? t('workerPublicProfile.openingChat')
                      : t('workerPublicProfile.sendMessage')}
                  </button>
                </div>
                {!canHire && (
                  <p className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
                    {t('workerPublicProfile.notVerifiedWarning')}
                  </p>
                )}

                <p className="text-xs text-neutral-dark/60 mt-4">
                  {t('workerPublicProfile.escrowNote')}
                </p>
              </section>
            </div>
          </div>

        </div>
      </div>

      {/* Barra fija en el teléfono: tarifa y acciones siempre a mano. Deja libre
          la esquina izquierda para el botón de la bandeja de chats. */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-neutral-dark/10 pl-[4.5rem] pr-3 py-3 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-neutral-dark/60 leading-tight">{t('workerCard.rateLabel')}</p>
          <p className="font-bold text-neutral-dark leading-tight truncate">{hourlyRate || t('workerCard.noRate')}</p>
        </div>
        <button
          type="button"
          onClick={handleSendMessage}
          disabled={messageLoading}
          className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg border border-neutral-dark/30 text-neutral-dark cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          aria-label={t('workerPublicProfile.sendMessage')}
          title={t('workerPublicProfile.sendMessage')}
        >
          <MessageSquare size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setIsHiringModalOpen(true)}
          disabled={!canHire}
          className={`shrink-0 ${hireButtonClasses}`}
          title={canHire ? undefined : t('workerPublicProfile.notVerifiedWarning')}
        >
          {t('workerPublicProfile.hireNow')}
        </button>
      </div>

      {/* Modals */}
      <HiringModal 
        isOpen={isHiringModalOpen}
        onClose={(order) => {
          setIsHiringModalOpen(false);
          if (order) {
            handleOrderCreated(order);
          }
        }}
        workerProfileId={worker.id}
        workerName={fullName}
        workerHourlyRate={worker.hourly_rate}
        recommendationLogId={recommendationLogId}
      />
      
      <ImageViewerModal
        isOpen={isImageViewerOpen}
        onClose={() => setIsImageViewerOpen(false)}
        item={selectedImageItem}
        items={portfolioItems}
        currentIndex={selectedImageIndex}
        onNavigate={handleImageNavigate}
      />
    </div>
  );
};

export default WorkerPublicProfile;
