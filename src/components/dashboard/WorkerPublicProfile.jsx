import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin, Star, Clock, ArrowLeft, ShieldCheck,
  MessageSquare, CalendarCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getWorkerById } from '../../api/workers';
import { listMyOrders } from '../../api/orders';
import { useTranslation } from 'react-i18next';
import HiringModal from '../modals/HiringModal';
import ReviewsList from '../reviews/ReviewsList';
import ReviewSummary from '../reviews/ReviewSummary';
import { getFullName, getAvatarUrl, getProfessionLabel } from '../../utils/profileHelpers';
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
  const hourlyRate = parseInt(worker.hourly_rate || 0).toLocaleString();

  return (
    <div className="min-h-screen bg-neutral-light pb-10">
      
      {/* Navegación */}
      <div className="bg-neutral-dark text-white px-6 py-4 flex items-center gap-4 sticky top-0 z-50 shadow-md">
        <button 
          onClick={() => navigate(-1)} 
          className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="font-bold text-lg hidden md:block">{t('workerPublicProfile.backToResults')}</h1>
      </div>

      <div className="max-w-5xl mx-auto px-4 -mt-8 relative z-10">
        
        {/* HERO */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-neutral-dark/5">
          {/* Portada decorativa */}
          <div className="h-32 bg-gradient-to-r from-primary to-secondary"></div>
          
          <div className="px-6 pb-6 md:px-10 flex flex-col md:flex-row gap-6">
            {/* Avatar Flotante */}
            <div className="-mt-16 flex-shrink-0">
              <img 
                src={avatar} 
                alt={fullName} 
                className="w-32 h-32 rounded-full border-4 border-white shadow-lg object-cover bg-white"
              />
            </div>

            {/* Info Principal */}
            <div className="pt-2 md:pt-4 flex-1">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-neutral-dark capitalize">{fullName}</h1>
                  <p className="text-primary font-bold uppercase tracking-wider text-sm mt-1">
                    {getProfessionLabel(t, worker.profession)}
                  </p>
                  
                  <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
                    {place && (
                      <div className="flex items-center gap-1">
                        <MapPin size={16} />
                        <span>{place}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <ShieldCheck size={16} className={worker.is_verified ? "text-green-600" : "text-gray-300"} />
                      <span>{worker.is_verified ? t('workerPublicProfile.verified') : t('workerPublicProfile.unverified')}</span>
                    </div>
                  </div>
                </div>

                {/* Bloque de Precio y Rating */}
                <div className="flex items-center gap-6 bg-neutral-light/50 p-4 rounded-xl border border-neutral-dark/10">
                  <div className="text-center">
                    <p className="text-xs text-gray-500 uppercase font-bold">{t('workerPublicProfile.rate')}</p>
                    <p className="text-2xl font-bold text-primary">${hourlyRate}<span className="text-sm text-gray-400">{t('workerPublicProfile.perHour')}</span></p>
                  </div>
                  <div className="w-px h-10 bg-gray-300"></div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 uppercase font-bold">{t('workerPublicProfile.rating')}</p>
                    <div className="flex items-center justify-center gap-1">
                      <span className="text-2xl font-bold text-neutral-dark">{worker.average_rating}</span>
                      <Star size={20} className="text-yellow-500 fill-current" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* --- GRID DE CONTENIDO --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          
          {/* Columna Izquierda: Detalles */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Sobre Mí */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-dark/5">
              <h3 className="font-bold text-xl text-neutral-dark mb-4">{t('workerPublicProfile.aboutMe')}</h3>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                {worker.bio || t('workerPublicProfile.noBio')}
              </p>
            </div>

            {/* Sección de Reviews */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-dark/5">
              <h3 className="font-bold text-xl text-neutral-dark mb-6">
                {t('workerPublicProfile.reviewsTitle')}
              </h3>

              {/* Reviews List */}
              <ReviewsList workerId={worker.id} pageSize={10} showSummary />
            </div>

            {/* Sección de Portafolio */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-dark/5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold text-xl text-neutral-dark">
                  {t('portfolio.publicPortfolioTitle')}
                </h3>

                {user && user.role === 'WORKER' && String(user.id) === String(id) && (
                  <button
                    type="button"
                    onClick={() => navigate('/worker/portfolio')}
                    className="text-sm text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded px-2 py-1"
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
                  <p className="text-sm text-gray-500">{t('common.loading')}</p>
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
            </div>
          </div>

          {/* Columna Derecha: Sticky Action Card */}
          <div className="relative">
            <div className="sticky top-24 space-y-4">
              <div className="bg-white p-6 rounded-2xl shadow-md border border-primary/20">
                <h3 className="font-bold text-lg text-neutral-dark mb-4">{t('workerPublicProfile.interestTitle')}</h3>
                
                <div className="space-y-3">
                  <button
                    onClick={() => setIsHiringModalOpen(true)}
                    disabled={!worker.is_verified}
                    className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold transition-all shadow-sm ${
                      worker.is_verified
                        ? 'bg-primary text-white hover:bg-primary-hover hover:shadow-md cursor-pointer'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <CalendarCheck size={20} />
                    {t('workerPublicProfile.hireNow')}
                  </button>
                  
                  <button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={messageLoading}
                    className="w-full flex items-center justify-center gap-2 bg-white border-2 border-neutral-dark text-neutral-dark py-3.5 rounded-xl font-bold hover:bg-gray-50 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                  >
                    <MessageSquare size={20} />
                    {messageLoading
                      ? t('workerPublicProfile.openingChat', 'Abriendo chat...')
                      : t('workerPublicProfile.sendMessage')}
                  </button>
                </div>
                {!worker.is_verified && (
                  <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-xs text-yellow-800 text-center">
                      {t('workerPublicProfile.notVerifiedWarning')}
                    </p>
                  </div>
                )}
                
                <p className="text-xs text-center text-gray-400 mt-4">
                  {t('workerPublicProfile.escrowNote')}
                </p>
              </div>
            </div>
          </div>

        </div>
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
