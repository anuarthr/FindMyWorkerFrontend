/**
 * Página de detalle de orden de servicio
 * Muestra información completa, horas trabajadas, chat, reviews y acciones disponibles
 * @module pages/OrderDetail
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../api/axios';
import WorkHoursTable from '../components/orders/WorkHoursTable';
import ApproveHoursTable from '../components/orders/ApproveHoursTable';
import PriceSummaryCard from '../components/orders/PriceSummaryCard';
import StatusBadge from '../components/orders/StatusBadge';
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
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Loading from '../components/ui/Loading';
import { Page, PageHeader, PageLoading } from '../components/ui/Page';
import { usePortfolio } from '../hooks/usePortfolio';
import { getDateLocale, extractErrorMessage } from '../utils/orderHelpers';
import { formatPesos } from '../utils/profileHelpers';

/** Con quién es la orden y qué trabajo se pidió */
const OrderSummary = ({ order, isWorker, t }) => (
  <Card>
    <dl className="grid sm:grid-cols-3 gap-x-6 gap-y-4">
      <div className="min-w-0">
        <dt className="text-sm text-muted">{isWorker ? t('orders.client') : t('orders.worker')}</dt>
        <dd className="font-semibold text-neutral-dark break-words">
          {isWorker ? order.client_email : order.worker_name}
        </dd>
      </div>
      <div className="min-w-0 sm:col-span-2">
        <dt className="text-sm text-muted">{t('orders.workDescription')}</dt>
        <dd className="text-neutral-dark break-words whitespace-pre-line max-w-prose">{order.description}</dd>
      </div>
    </dl>
  </Card>
);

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
    action: null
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
      toast.success(t(`orders.statusUpdated.${newStatus}`, t('orders.statusUpdatedGeneric')));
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

  const openConfirmModal = useCallback((action) => {
    setConfirmModal({ isOpen: true, action });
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
      toast.success(t('orders.evidenceUploaded'));
      // Re-fetch del listado para que la nueva foto aparezca en el grid.
      fetchEvidence();
    }
    // Si falla, la ventana sigue abierta y enseña el motivo
    return result;
  }, [createPortfolioItem, orderId, fetchEvidence, t]);

  // Mientras no esté la orden de esta URL no hay nada que pintar (DESPUÉS de todos los hooks)
  if (!user || !order || String(order.id) !== String(orderId)) {
    return <PageLoading />;
  }

  const isWorker = user.role === 'WORKER';
  const isClient = user.role === 'CLIENT';
  const modalData = getModalData();
  const canCancel = ['PENDING', 'ACCEPTED'].includes(order.status);
  const hasClientActions = isClient && (canCancel || order.status === 'IN_ESCROW');

  return (
    <Page width="form">
      <PageHeader
        title={t('orders.orderNumber', { number: order.id })}
        subtitle={`${t('orders.createdOn')} ${new Date(order.created_at).toLocaleDateString(getDateLocale(i18n.language), {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}`}
        actions={<StatusBadge status={order.status} />}
      />

      <div className="space-y-4">
        <OrderSummary order={order} isWorker={isWorker} t={t} />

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
          <Card title={t('orders.actions')}>
            {order.status === 'PENDING' && <p className="text-muted">{t('clientOrders.waitingWorker')}</p>}
            {order.status === 'ACCEPTED' && !canPay && (
              <Alert tone="warning" title={t('orders.cannotPayYet')}>{t('orders.approveHoursBeforePayment')}</Alert>
            )}

            <div className={`flex flex-col sm:flex-row gap-3 ${order.status === 'PENDING' || !canPay ? 'mt-4' : ''}`}>
              {order.status === 'ACCEPTED' && canPay && (
                <Button onClick={() => openConfirmModal('payment')} loading={actionLoading}>
                  {t('clientOrders.simulatePayment')} ({formatPesos(summary.agreed_price)})
                </Button>
              )}
              {order.status === 'IN_ESCROW' && (
                <Button onClick={() => openConfirmModal('complete')} loading={actionLoading}>
                  {t('clientOrders.markCompleted')}
                </Button>
              )}
              {canCancel && (
                <Button variant="secondary" onClick={() => openConfirmModal('cancel')} disabled={actionLoading}>
                  {t('orders.cancelOrder')}
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* Reseña */}
        {isOrderCompleted && (
          <Card
            title={isClient
              ? (orderReview ? t('reviews.yourReview') : t('reviews.evaluateWorker'))
              : t('reviews.clientReview')}
            description={!orderReview && (isClient
              ? t('orders.reviewInvite', { name: order.worker_name })
              : t('orders.noClientReviewYet'))}
            action={!orderReview && isClient && (
              <Button onClick={() => setIsReviewModalOpen(true)}>{t('reviews.writeReview')}</Button>
            )}
          >
            {orderReview && <ReviewCard review={orderReview} />}
          </Card>
        )}

        {/* Mensajes */}
        {showChatButton && (
          <Card
            title={t('orders.chatTitle')}
            description={t('orders.chatText')}
            action={(
              <Button variant="secondary" onClick={() => openChat(order.id, order.status)}>{t('chat.openChat')}</Button>
            )}
          />
        )}

        {/* Fotos del trabajo asociadas a esta orden. El trabajador las sube desde
            aquí mientras la orden esté activa o ya completada. */}
        <Card
          title={t('orders.workEvidence')}
          description={isWorker && canUploadEvidence
            ? t('orders.uploadEvidenceSubtitle')
            : evidenceItems.length > 0 && t('orders.evidenceDescription')}
          action={isWorker && canUploadEvidence && (
            <Button variant="secondary" onClick={() => setIsEvidenceModalOpen(true)}>{t('orders.uploadEvidenceButton')}</Button>
          )}
        >
          {evidenceLoading ? (
            <Loading />
          ) : evidenceItems.length > 0 ? (
            <PortfolioGrid
              items={evidenceItems}
              onItemClick={(_item, index) => {
                setViewerIndex(index);
                setIsImageViewerOpen(true);
              }}
            />
          ) : (
            <p className="text-sm text-muted">
              {isOrderCompleted || order.status === 'CANCELLED'
                ? t('orders.noEvidenceYet')
                : t('orders.evidencePending')}
            </p>
          )}
        </Card>

        {/* Volver a contratar: atajo para clientes con orden completada */}
        {isClient && isOrderCompleted && (
          <Card
            title={t('orders.rehireTitle')}
            description={t('orders.rehireSubtitle', { name: order.worker_name || '' })}
            action={(
              <Button variant="secondary" onClick={() => setIsRehireModalOpen(true)}>{t('orders.rehireButton')}</Button>
            )}
          />
        )}

        <Card
          title={t('orders.helpTitle')}
          description={t('orders.helpText')}
          action={<Button variant="secondary" to="/help">{t('orders.helpButton')}</Button>}
        />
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
        cancelText={t('clientOrders.keepOrder')}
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
              toast.success(t('orders.rehireSuccess'));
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
    </Page>
  );
};

export default OrderDetail;
