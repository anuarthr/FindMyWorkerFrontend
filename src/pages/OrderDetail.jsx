/**
 * Página de detalle de orden de servicio
 * Muestra información completa, horas trabajadas, chat, reviews y acciones disponibles
 * @module pages/OrderDetail
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, CreditCard, Loader2, AlertTriangle, MessageSquare, Star, Image } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../api/axios';
import WorkHoursTable from '../components/orders/WorkHoursTable';
import ApproveHoursTable from '../components/orders/ApproveHoursTable';
import PriceSummaryCard from '../components/orders/PriceSummaryCard';
import { usePriceSummary } from '../hooks/usePriceSummary';
import ConfirmModal from '../components/modals/ConfirmModal';
import ReviewModal from '../components/modals/ReviewModal';
import HiringModal from '../components/modals/HiringModal';
import ReviewCard from '../components/reviews/ReviewCard';
import { useChat } from '../context/ChatContext';
import { getWorkerPortfolio } from '../api/portfolio';
import ImageViewerModal from '../components/portfolio/ImageViewerModal';
import PortfolioGrid from '../components/portfolio/PortfolioGrid';
import PortfolioUploadModal from '../components/portfolio/PortfolioUploadModal';
import { usePortfolio } from '../hooks/usePortfolio';
import { getStatusLabel, getStatusBadgeClasses, getDateLocale } from '../utils/orderHelpers';

const CARD = 'bg-surface rounded-xl border border-neutral-dark/10 p-4 sm:p-6';
const CARD_TITLE = 'text-xl font-bold text-neutral-dark';
const CARD_TEXT = 'text-sm text-neutral-dark/65';
const PRIMARY_BUTTON = 'w-full sm:w-auto min-h-11 px-5 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer';
const SECONDARY_BUTTON = 'w-full sm:w-auto min-h-11 px-5 bg-surface border border-neutral-dark/20 hover:bg-neutral-light/50 text-neutral-dark rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer';

// ============================================================================
// SUB-COMPONENTES
// ============================================================================

/**
 * Pantalla de carga mientras se obtiene la orden
 * @param {Function} t - Función de traducción
 */
const LoadingScreen = ({ t }) => (
  <div className="min-h-screen bg-neutral-light flex items-center justify-center">
    <div className="text-center">
      <Loader2 className="animate-spin text-primary mx-auto mb-4" size={48} />
      <p className="text-neutral-dark/60 font-medium">{t('common.loading')}</p>
    </div>
  </div>
);

/** Número, fecha y estado de la orden, con quién es y qué trabajo se pidió */
const OrderHeader = ({ order, isWorker, t, language }) => (
  <div>
    <Link
      to="/dashboard"
      className="inline-flex items-center gap-2 min-h-11 text-neutral-dark/70 hover:text-primary font-medium transition-colors"
    >
      <ArrowLeft size={18} aria-hidden="true" />
      {t('common.backToDashboard')}
    </Link>

    <section className={`${CARD} mt-1`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-dark">
            {t('orders.orderNumber', { number: order.id })}
          </h1>
          <p className={`${CARD_TEXT} mt-1`}>
            {t('orders.createdOn')} {new Date(order.created_at).toLocaleDateString(getDateLocale(language), {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </p>
        </div>
        <span className={getStatusBadgeClasses(order.status)}>{getStatusLabel(order.status, t)}</span>
      </div>

      <dl className="mt-4 pt-4 border-t border-neutral-dark/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="min-w-0">
          <dt className={CARD_TEXT}>{isWorker ? t('orders.client') : t('orders.worker')}</dt>
          <dd className="font-semibold text-neutral-dark break-words">
            {isWorker ? order.client_email : order.worker_name}
          </dd>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <dt className={CARD_TEXT}>{t('orders.workDescription')}</dt>
          <dd className="text-neutral-dark break-words">{order.description}</dd>
        </div>
      </dl>
    </section>
  </div>
);

const PaymentWarning = ({ t }) => (
  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
    <AlertTriangle className="text-yellow-700 shrink-0 mt-0.5" size={18} aria-hidden="true" />
    <div className="text-sm text-yellow-900">
      <p className="font-semibold">{t('orders.cannotPayYet')}</p>
      <p className="mt-0.5">{t('orders.approveHoursBeforePayment')}</p>
    </div>
  </div>
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Componente principal de detalle de orden
 * Maneja visualización de información, acciones del cliente/trabajador, chat y reviews
 */
const OrderDetail = () => {
  const { t, i18n } = useTranslation();
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { openChat } = useChat();
  
  const [order, setOrder] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [orderReview, setOrderReview] = useState(null);
  const { summary, loading: summaryLoading, refreshSummary } = usePriceSummary(orderId);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isRehireModalOpen, setIsRehireModalOpen] = useState(false);
  // Lista de evidencias del trabajador asociadas a ESTA orden. El backend
  // filtra por ?order_id=, así que aquí solo guardamos lo que devuelve.
  const [evidenceItems, setEvidenceItems] = useState([]);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);
  const {
    createItem: createPortfolioItem,
    fieldErrors: portfolioFieldErrors,
    error: portfolioError,
    uploadProgress: portfolioUploadProgress,
  } = usePortfolio();
  
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    action: null,
    variant: 'warning'
  });

  // Fetch functions
  const fetchUser = useCallback(async () => {
    try {
      const { data } = await api.get('/users/me/');
      setUser(data);
    } catch (err) {
      console.error('Error fetching user:', err);
    }
  }, []);

  const fetchOrderReview = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${orderId}/review/`);
      setOrderReview(data);
    } catch (err) {
      if (err.response?.status !== 404 && err.response?.status !== 405) {
        console.error('Error fetching review:', err);
      }
    }
  }, [orderId]);

  const fetchEvidence = useCallback(async () => {
    if (!order?.worker) return;
    setEvidenceLoading(true);
    try {
      // El backend filtra por order_id — endpoint público, no necesita auth.
      const items = await getWorkerPortfolio(order.worker, { orderId });
      setEvidenceItems(Array.isArray(items) ? items : []);
    } catch (err) {
      console.error('Error fetching evidence:', err);
      setEvidenceItems([]);
    } finally {
      setEvidenceLoading(false);
    }
  }, [order?.worker, orderId]);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${orderId}/`);
      setOrder(data);
    } catch (err) {
      console.error('Error fetching order:', err);
      navigate('/dashboard');
    }
  }, [orderId, navigate]);

  useEffect(() => {
    fetchOrder();
    fetchUser();
    fetchOrderReview();
  }, [fetchOrder, fetchUser, fetchOrderReview]);

  useEffect(() => {
    if (order) {
      fetchEvidence();
    }
  }, [order, fetchEvidence]);

  // Helper para extraer mensaje de error
  const extractErrorMessage = (error, defaultMessage) => {
    if (!error.response?.data) return defaultMessage;
    
    const { data } = error.response;
    if (data.detail) return data.detail;
    if (data.error) return data.error;
    if (typeof data === 'string') return data;
    
    return defaultMessage;
  };

  const handleStatusChange = useCallback(async (newStatus) => {
    setConfirmModal({ isOpen: false, action: null });
    
    // Validación: No permitir completar sin precio acordado
    if (newStatus === 'COMPLETED' && (!summary || parseFloat(summary.agreed_price) === 0)) {
      toast.error(t('orders.cannotCompleteWithoutApprovedHours'));
      return;
    }

    try {
      setActionLoading(true);
      await api.patch(`/orders/${orderId}/status/`, { status: newStatus });
      await fetchOrder();
      await refreshSummary();
      toast.success(t(`orders.statusUpdated.${newStatus}`, t('orders.statusUpdatedGeneric', 'Estado actualizado')));
    } catch (error) {
      console.error('Error updating status:', error);
      const errorMessage = extractErrorMessage(error, t('orders.errorUpdatingStatus'));
      toast.error(errorMessage);
    } finally {
      setActionLoading(false);
    }
  }, [orderId, summary, t, fetchOrder, refreshSummary]);

  const handleReviewSuccess = useCallback(async (createdReview) => {
    setOrderReview(createdReview);
    await fetchOrder();
    setIsReviewModalOpen(false);
  }, [fetchOrder]);

  const openConfirmModal = useCallback((action, variant = 'warning') => {
    setConfirmModal({ isOpen: true, action, variant });
  }, []);

  // Modal configurations
  const getModalData = useCallback(() => {
    const modalConfigs = {
      payment: {
        title: t('clientOrders.confirmPaymentTitle'),
        message: t('clientOrders.confirmPayment'),
        confirmText: t('clientOrders.confirmPaymentButton'),
        variant: 'success'
      },
      complete: {
        title: t('clientOrders.confirmCompleteTitle'),
        message: t('clientOrders.confirmComplete'),
        confirmText: t('clientOrders.confirmCompleteButton'),
        variant: 'success'
      },
      cancel: {
        title: t('clientOrders.confirmCancelTitle'),
        message: t('clientOrders.confirmCancel'),
        confirmText: t('clientOrders.confirmCancelButton'),
        variant: 'danger'
      }
    };
    
    return modalConfigs[confirmModal.action] || {};
  }, [confirmModal.action, t]);

  const canPay = useMemo(() => 
    summary && summary.agreed_price > 0,
    [summary]
  );
  
  const showChatButton = useMemo(() =>
    order && ['PENDING', 'ACCEPTED', 'IN_ESCROW'].includes(order.status),
    [order]
  );
  
  const isOrderCompleted = useMemo(() =>
    order && order.status === 'COMPLETED',
    [order]
  );

  // El worker puede adjuntar evidencia mientras la orden esté activa
  // (aceptada o en escrow) o ya completada — útil para mostrar avance
  // y para dejar prueba final cuando el cliente vaya a calificar.
  const canUploadEvidence = useMemo(() =>
    order && ['ACCEPTED', 'IN_ESCROW', 'COMPLETED'].includes(order.status),
    [order]
  );

  const handleEvidenceSubmit = useCallback(async (formData) => {
    // PortfolioUploadModal manda FormData con title/description/image.
    // Inyectamos la orden de este detalle como linkeada.
    if (formData instanceof FormData) {
      formData.set('order', String(orderId));
      formData.set('is_external_work', 'false');
    }
    const result = await createPortfolioItem(formData);
    if (result?.success) {
      toast.success(t('orders.evidenceUploaded', 'Evidencia subida'));
      // Re-fetch del listado para que la nueva foto aparezca en el grid.
      fetchEvidence();
    } else {
      // El usuario ya ve el error en el banner del modal; este toast
      // sirve para casos donde el modal se cierre antes de leerlo.
      toast.error(t('orders.evidenceUploadFailed', 'No se pudo subir la evidencia'));
    }
    return result;
  }, [createPortfolioItem, orderId, fetchEvidence, t]);

  // Mientras no esté la orden de esta URL no hay nada que pintar (DESPUÉS de todos los hooks)
  if (!user || !order || String(order.id) !== String(orderId)) {
    return <LoadingScreen t={t} />;
  }

  const isWorker = user.role === 'WORKER';
  const isClient = user.role === 'CLIENT';
  const modalData = getModalData();
  const canCancel = ['PENDING', 'ACCEPTED'].includes(order.status);
  const hasClientActions = isClient && (canCancel || order.status === 'IN_ESCROW');

  return (
    <div className="min-h-screen bg-neutral-light py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
        <OrderHeader order={order} isWorker={isWorker} t={t} language={i18n.language} />

        {/* El precio sale siempre de las horas aprobadas: `agreed_price` es ese
            total, no un precio fijo, así que las horas no se esconden nunca. */}
        <PriceSummaryCard summary={summary} loading={summaryLoading} />

        {isWorker && (
          <WorkHoursTable
            orderId={orderId}
            workerRate={parseFloat(order.worker_hourly_rate) || 0}
            orderStatus={order.status}
            onHoursChanged={refreshSummary}
          />
        )}
        {isClient && (
          <ApproveHoursTable
            orderId={orderId}
            orderStatus={order.status}
            onHoursChanged={refreshSummary}
          />
        )}

        {/* Siguiente paso del cliente, justo debajo de las horas que lo desbloquean */}
        {hasClientActions && (
          <section className={CARD}>
            <h2 className={`${CARD_TITLE} mb-4`}>{t('orders.actions')}</h2>

            {order.status === 'PENDING' && (
              <p className="text-neutral-dark/75 mb-4">{t('clientOrders.waitingWorker')}</p>
            )}
            {order.status === 'ACCEPTED' && !canPay && (
              <div className="mb-4"><PaymentWarning t={t} /></div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              {order.status === 'ACCEPTED' && canPay && (
                <button
                  type="button"
                  onClick={() => openConfirmModal('payment', 'success')}
                  disabled={actionLoading}
                  className={PRIMARY_BUTTON}
                >
                  {actionLoading ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <CreditCard size={18} aria-hidden="true" />}
                  {t('clientOrders.simulatePayment')} (${parseFloat(summary.agreed_price).toLocaleString('es-CO')})
                </button>
              )}

              {order.status === 'IN_ESCROW' && (
                <button
                  type="button"
                  onClick={() => openConfirmModal('complete', 'success')}
                  disabled={actionLoading}
                  className={PRIMARY_BUTTON}
                >
                  {actionLoading ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <CheckCircle size={18} aria-hidden="true" />}
                  {t('clientOrders.markCompleted')}
                </button>
              )}

              {canCancel && (
                <button
                  type="button"
                  onClick={() => openConfirmModal('cancel', 'danger')}
                  disabled={actionLoading}
                  className={SECONDARY_BUTTON}
                >
                  <XCircle size={18} aria-hidden="true" />
                  {t('orders.cancelOrder')}
                </button>
              )}
            </div>
          </section>
        )}

        {/* Reseña */}
        {isOrderCompleted && (
          <section className={CARD}>
            <h2 className={`${CARD_TITLE} mb-3`}>
              {isClient
                ? (orderReview ? t('reviews.yourReview') : t('reviews.evaluateWorker'))
                : t('reviews.clientReview')
              }
            </h2>

            {orderReview ? (
              <ReviewCard review={orderReview} />
            ) : isClient ? (
              <>
                <p className={`${CARD_TEXT} mb-4`}>{t('orders.reviewInvite', { name: order.worker_name })}</p>
                <button type="button" onClick={() => setIsReviewModalOpen(true)} className={PRIMARY_BUTTON}>
                  <Star size={18} aria-hidden="true" />
                  {t('reviews.writeReview')}
                </button>
              </>
            ) : (
              <p className={CARD_TEXT}>{t('orders.noClientReviewYet')}</p>
            )}
          </section>
        )}

        {/* Chat */}
        {showChatButton && (
          <section className={CARD}>
            <h2 className={CARD_TITLE}>{t('orders.chatTitle')}</h2>
            <p className={`${CARD_TEXT} mt-1 mb-4`}>{t('orders.chatText')}</p>
            <button type="button" onClick={() => openChat(order.id, order.status)} className={SECONDARY_BUTTON}>
              <MessageSquare size={18} aria-hidden="true" />
              {t('chat.openChat')}
            </button>
          </section>
        )}

        {/* Fotos del trabajo asociadas a esta orden. El trabajador las sube desde
            aquí mientras la orden esté activa o ya completada. */}
        <section className={CARD}>
          <h2 className={CARD_TITLE}>
            {t('orders.workEvidence')}
            {evidenceItems.length > 0 && (
              <span className="ml-2 text-sm font-semibold text-neutral-dark/60">({evidenceItems.length})</span>
            )}
          </h2>

          {evidenceLoading ? (
            <p className={`${CARD_TEXT} mt-1`}>{t('common.loading')}</p>
          ) : evidenceItems.length > 0 ? (
            <>
              <p className={`${CARD_TEXT} mt-1 mb-4`}>{t('orders.evidenceDescription')}</p>
              <PortfolioGrid
                items={evidenceItems}
                readonly={true}
                onItemClick={(_item, index) => {
                  setViewerIndex(index);
                  setIsImageViewerOpen(true);
                }}
                currentLang={i18n.language}
              />
            </>
          ) : (
            <p className={`${CARD_TEXT} mt-1`}>
              {isOrderCompleted || order.status === 'CANCELLED'
                ? t('orders.noEvidenceYet')
                : t('orders.evidencePending')}
            </p>
          )}

          {isWorker && canUploadEvidence && (
            <div className="mt-4 pt-4 border-t border-neutral-dark/10">
              <p className={`${CARD_TEXT} mb-3`}>{t('orders.uploadEvidenceSubtitle')}</p>
              <button type="button" onClick={() => setIsEvidenceModalOpen(true)} className={SECONDARY_BUTTON}>
                <Image size={18} aria-hidden="true" />
                {t('orders.uploadEvidenceButton')}
              </button>
            </div>
          )}
        </section>

        {/* Volver a contratar: atajo para clientes con orden completada */}
        {isClient && isOrderCompleted && (
          <section className={CARD}>
            <h2 className={CARD_TITLE}>{t('orders.rehireTitle')}</h2>
            <p className={`${CARD_TEXT} mt-1 mb-4`}>{t('orders.rehireSubtitle', { name: order.worker_name || '' })}</p>
            <button type="button" onClick={() => setIsRehireModalOpen(true)} className={SECONDARY_BUTTON}>
              {t('orders.rehireButton', { name: order.worker_name || t('workerCard.defaultName') })}
            </button>
          </section>
        )}
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, action: null })}
        onConfirm={() => {
          if (confirmModal.action === 'payment') handleStatusChange('IN_ESCROW');
          else if (confirmModal.action === 'complete') handleStatusChange('COMPLETED');
          else if (confirmModal.action === 'cancel') handleStatusChange('CANCELLED');
        }}
        title={modalData.title}
        message={modalData.message}
        confirmText={modalData.confirmText}
        cancelText={confirmModal.action === 'cancel' ? t('clientOrders.keepOrder') : t('common.cancel')}
        variant={modalData.variant}
      />

      {/* Review Modal */}
      {isReviewModalOpen && order && (
        <ReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          orderId={order.id}
          workerName={order.worker_name}
          onSuccess={handleReviewSuccess}
        />
      )}

      {/* Subida de evidencia desde el detalle de la orden — reutiliza
          PortfolioUploadModal con lockedOrderId para evitar el dropdown
          de selección de orden. */}
      {isEvidenceModalOpen && order && (
        <PortfolioUploadModal
          isOpen={isEvidenceModalOpen}
          onClose={() => setIsEvidenceModalOpen(false)}
          onSubmit={handleEvidenceSubmit}
          lockedOrderId={order.id}
          fieldErrors={portfolioFieldErrors}
          submitError={portfolioError}
          uploadProgress={portfolioUploadProgress}
        />
      )}

      {/* Re-contratar — HiringModal pre-llenado con la descripción anterior */}
      {isRehireModalOpen && order && (
        <HiringModal
          isOpen={isRehireModalOpen}
          onClose={(createdOrder) => {
            setIsRehireModalOpen(false);
            if (createdOrder?.id) {
              toast.success(t('orders.rehireSuccess', 'Nueva orden creada'));
              navigate(`/orders/${createdOrder.id}`);
            }
          }}
          workerProfileId={order.worker}
          workerName={order.worker_name}
          workerHourlyRate={order.worker_hourly_rate}
          initialDescription={order.description}
        />
      )}

      {/* Image Viewer Modal — navega entre todas las evidencias */}
      {isImageViewerOpen && evidenceItems.length > 0 && (
        <ImageViewerModal
          isOpen={isImageViewerOpen}
          onClose={() => setIsImageViewerOpen(false)}
          item={evidenceItems[viewerIndex]}
          items={evidenceItems}
          currentIndex={viewerIndex}
          onNavigate={setViewerIndex}
        />
      )}
    </div>
  );
};

export default OrderDetail;
