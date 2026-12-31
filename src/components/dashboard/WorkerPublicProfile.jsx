import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { listMyOrders } from '../../api/orders';
import { getWorkerById } from '../../api/workers';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { usePortfolio } from '../../hooks/usePortfolio';
import { formatDecimal } from '../../utils/numberFormatters';
import { getFullName, getAvatarUrl, getProfessionLabel, formatHourlyRate } from '../../utils/profileHelpers';
import { canChatInStatus } from '../../utils/websocket';
import HiringModal from '../modals/HiringModal';
import ImageViewerModal from '../portfolio/ImageViewerModal';
import PortfolioGrid from '../portfolio/PortfolioGrid';
import ReviewsList from '../reviews/ReviewsList';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import Loading from '../ui/Loading';
import { Page, PageLoading } from '../ui/Page';

/** Nombre, oficio y señales de confianza del trabajador */
const WorkerSummary = ({ worker, name, t }) => {
  useDocumentTitle(name);
  const userData = worker.user || worker;
  const rating = parseFloat(worker.average_rating || 0);
  const { i18n } = useTranslation();
  // Ciudad del trabajador si la tiene en su cuenta; si no, no se muestra ninguna.
  const place = [userData.city, userData.state].filter(Boolean).join(', ');

  return (
    <header className="flex items-center gap-4 sm:gap-6">
      <img
        src={getAvatarUrl(userData)}
        alt=""
        className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover bg-neutral-light shrink-0"
      />
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold text-neutral-dark capitalize break-words">{name}</h1>
        <p className="text-lg text-neutral-dark">{getProfessionLabel(t, worker.profession)}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          {rating > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Star size={16} className="text-primary fill-current" aria-hidden="true" />
              <span className="font-semibold text-neutral-dark">{formatDecimal(rating, i18n.language)}</span>
              <span className="sr-only">{t('workerCard.outOfFive')}</span>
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
          {worker.is_verified ? (
            <span className="inline-flex items-center gap-1 text-green-800">
              <ShieldCheck size={16} aria-hidden="true" />
              {t('workerPublicProfile.verified')}
            </span>
          ) : (
            <span>{t('workerPublicProfile.unverified')}</span>
          )}
          {userData.is_demo && <span className="font-medium text-neutral-dark">{t('workerCard.sample')}</span>}
        </div>
      </div>
    </header>
  );
};

const WorkerPublicProfile = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  // Si se llegó desde un resultado de búsqueda, la orden que salga de aquí
  // cuenta como contratación de esa búsqueda.
  const recommendationLogId = useLocation().state?.recommendationLogId ?? null;
  const navigate = useNavigate();
  const { user, loading: openingSession } = useAuth();
  const { openChat } = useChat();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isHiringModalOpen, setIsHiringModalOpen] = useState(false);
  const [messageLoading, setMessageLoading] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const { items: portfolioItems, loading: portfolioLoading, error: portfolioError, loadPublicPortfolio } = usePortfolio();

  useEffect(() => {
    const fetchWorker = async () => {
      setLoading(true);
      setWorker(await getWorkerById(id));
      setLoading(false);
    };
    fetchWorker();
    loadPublicPortfolio(id);
  }, [id, loadPublicPortfolio]);

  /**
   * El chat vive dentro de una orden: si el cliente ya tiene una activa con este
   * trabajador se abre su chat y, si no, se le ofrece contratar.
   */
  const handleSendMessage = useCallback(async () => {
    if (openingSession) {
      toast(t('serverWait.openingSession'));
      return;
    }
    if (user?.role !== 'CLIENT') {
      toast.error(t('workerPublicProfile.messageOnlyClients'));
      return;
    }
    setMessageLoading(true);
    try {
      const active = (await listMyOrders()).find((order) =>
        canChatInStatus(order.status) && String(order.worker ?? order.worker_id ?? '') === String(id)
      );
      if (active) {
        openChat(active.id, active.status);
      } else {
        toast(t('workerPublicProfile.messageNoOrder'));
        setIsHiringModalOpen(true);
      }
    } catch (err) {
      console.error('Error buscando orden para chat:', err);
      toast.error(t('workerPublicProfile.messageError'));
    } finally {
      setMessageLoading(false);
    }
  }, [user, openingSession, id, openChat, t]);

  const handleHiringClose = (order) => {
    setIsHiringModalOpen(false);
    if (!order) return;
    toast.success(t('hiringModal.sent'));
    navigate(`/orders/${order.id}`);
  };

  if (loading) return <PageLoading />;

  if (!worker) {
    return (
      <Page>
        <EmptyState
          className="mt-6"
          title={t('workerPublicProfile.notFound')}
          action={<Button variant="secondary" onClick={() => navigate(-1)}>{t('workerPublicProfile.backToResults')}</Button>}
        />
      </Page>
    );
  }

  const fullName = getFullName(worker.user || worker, t('workerCard.defaultName'));
  const hourlyRate = formatHourlyRate(worker.hourly_rate);
  const canHire = Boolean(worker.is_verified);
  const isOwnProfile = user?.role === 'WORKER' && user.id === worker.user?.id;

  const rate = hourlyRate ? (
    <>
      <span className="text-xl md:text-2xl font-bold text-neutral-dark tabular-nums">{hourlyRate}</span>{' '}
      <span className="text-sm text-muted">{t('workerCard.perHour')}</span>
    </>
  ) : (
    <span className="text-muted">{t('workerCard.noRate')}</span>
  );

  return (
    <Page className="max-md:pb-32">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 min-h-11 text-sm font-medium text-muted hover:text-primary transition-colors"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('workerPublicProfile.backToResults')}
      </button>

      <div className="mt-2 grid md:grid-cols-[minmax(0,1fr)_18rem] gap-6 lg:gap-8 items-start">
        <div className="space-y-6 min-w-0">
          <WorkerSummary worker={worker} name={fullName} t={t} />
          {worker.user?.is_demo && <p className="text-sm text-muted">{t('workerPublicProfile.sampleNote')}</p>}

          {/* En el teléfono el aviso va aquí: la columna de la derecha no se ve */}
          {!canHire && (
            <Alert tone="warning" className="md:hidden">{t('workerPublicProfile.notVerifiedWarning')}</Alert>
          )}

          <Card title={t('workerPublicProfile.aboutMe')}>
            <p className="text-neutral-dark leading-relaxed whitespace-pre-line break-words max-w-prose">
              {worker.bio || t('workerPublicProfile.noBio')}
            </p>
          </Card>

          <Card
            title={t('portfolio.publicPortfolioTitle')}
            action={isOwnProfile && (
              <Button variant="secondary" className="px-4" to="/worker/portfolio">{t('portfolio.manageMyPortfolio')}</Button>
            )}
          >
            {portfolioError ? (
              <Alert>{t(portfolioError)}</Alert>
            ) : portfolioLoading ? (
              <Loading />
            ) : portfolioItems.length > 0 ? (
              <PortfolioGrid items={portfolioItems} onItemClick={(_item, index) => setViewerIndex(index)} />
            ) : (
              <p className="text-muted">{t('portfolio.emptyState')}</p>
            )}
          </Card>

          <Card title={t('workerPublicProfile.reviewsTitle')}>
            <ReviewsList workerId={worker.id} />
          </Card>
        </div>

        {/* Escritorio: tarifa y acciones, siempre a la vista */}
        <div className="hidden md:block sticky top-24">
          <Card>
            <p className="mb-4">{rate}</p>
            <div className="space-y-3">
              <Button className="w-full" onClick={() => setIsHiringModalOpen(true)} disabled={!canHire}>
                {t('workerPublicProfile.hireNow')}
              </Button>
              <Button variant="secondary" className="w-full" onClick={handleSendMessage} loading={messageLoading}>
                {messageLoading ? t('workerPublicProfile.openingChat') : t('workerPublicProfile.sendMessage')}
              </Button>
            </div>
            <p className="text-sm text-muted mt-4">
              {canHire ? t('workerPublicProfile.escrowNote') : t('workerPublicProfile.notVerifiedWarning')}
            </p>
          </Card>
        </div>
      </div>

      {/* Teléfono: la misma tarjeta, como barra fija abajo */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line px-4 py-3 flex items-center gap-2">
        <p className="flex-1 min-w-0 leading-tight">{rate}</p>
        <Button
          variant="secondary"
          icon={MessageSquare}
          className="px-3.5 shrink-0"
          onClick={handleSendMessage}
          loading={messageLoading}
          aria-label={t('workerPublicProfile.sendMessage')}
          title={t('workerPublicProfile.sendMessage')}
        />
        <Button className="shrink-0" onClick={() => setIsHiringModalOpen(true)} disabled={!canHire}>
          {t('workerPublicProfile.hireNow')}
        </Button>
      </div>

      <HiringModal
        isOpen={isHiringModalOpen}
        onClose={handleHiringClose}
        workerProfileId={worker.id}
        workerName={fullName}
        workerHourlyRate={worker.hourly_rate}
        recommendationLogId={recommendationLogId}
      />
      <ImageViewerModal
        isOpen={viewerIndex !== null}
        onClose={() => setViewerIndex(null)}
        item={portfolioItems[viewerIndex]}
        items={portfolioItems}
        currentIndex={viewerIndex ?? 0}
        onNavigate={setViewerIndex}
      />
    </Page>
  );
};

export default WorkerPublicProfile;
