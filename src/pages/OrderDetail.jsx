import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import HiringModal from '../components/modals/HiringModal';
import ReviewModal from '../components/modals/ReviewModal';
import ApproveHoursTable from '../components/orders/ApproveHoursTable';
import NextStepCard from '../components/orders/NextStepCard';
import OrderBrief from '../components/orders/OrderBrief';
import OrderPhotos from '../components/orders/OrderPhotos';
import PriceSummary from '../components/orders/PriceSummary';
import StatusBadge from '../components/orders/StatusBadge';
import WorkHoursTable from '../components/orders/WorkHoursTable';
import ReviewCard from '../components/reviews/ReviewCard';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { Page, PageHeader, PageLoading } from '../components/ui/Page';
import { useAuth } from '../context/AuthContext';
import { useOrder } from '../hooks/useOrder';
import { useOrderAction } from '../hooks/useOrderAction';
import { isClientOf, STATUS_AFTER } from '../utils/nextStep';
import { getDateLocale, isOrderOpen } from '../utils/orderHelpers';

const TAKES_PHOTOS = ['ACCEPTED', 'IN_ESCROW', 'COMPLETED'];

const OrderScreen = ({ orderId }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { order, summary, hours, review, failure, reload, setOrder } = useOrder(orderId);
  const { ask, busy, dialog } = useOrderAction(setOrder, reload);
  const [openModal, setOpenModal] = useState(null); // 'logHours' | 'review' | 'rehire'
  const [photosVersion, setPhotosVersion] = useState(0);
  const hoursRef = useRef(null);

  const back = { backTo: '/orders', backLabel: t(user?.role === 'CLIENT' ? 'clientOrders.title' : 'workerOrders.title') };

  const failureNotice = failure && (
    <Alert
      className="mb-4"
      action={failure === 'error' && (
        <Button variant="secondary" className="px-4" onClick={reload}>{t('common.retry')}</Button>
      )}
    >
      {t(failure === 'missing' ? 'chat.orderNotFound' : 'orders.loadOrderError')}
    </Alert>
  );

  if (!order) {
    if (!failure) return <PageLoading />;
    return (
      <Page width="form">
        <PageHeader {...back} title={t('orders.orderNumber', { number: orderId })} />
        {failureNotice}
      </Page>
    );
  }

  const isClient = isClientOf(order, user);

  const act = (action) => {
    if (STATUS_AFTER[action]) {
      ask(action, order);
    } else if (action === 'approveHours') {
      hoursRef.current.scrollIntoView();
      hoursRef.current.focus({ preventScroll: true });
    } else {
      setOpenModal(action);
    }
  };

  // Con las horas también se puede subir una foto del día
  const handleHoursModalEnd = () => {
    setOpenModal(null);
    setPhotosVersion((version) => version + 1);
  };

  const handleRehireEnd = (newOrder) => {
    setOpenModal(null);
    if (!newOrder) return;
    toast.success(t('hiringModal.sent'));
    navigate(`/orders/${newOrder.id}`);
  };

  // Antes de aceptarla no hay horas. Una cancelada solo las enseña si llegó a tenerlas
  const showsHours = isOrderOpen(order.status) || hours.length > 0;
  const account = <PriceSummary summary={summary} />;

  return (
    <Page width="form">
      <PageHeader
        {...back}
        title={t('orders.orderNumber', { number: order.id })}
        subtitle={`${t('orders.createdOn')} ${new Date(order.created_at).toLocaleDateString(getDateLocale(i18n.language), { dateStyle: 'long' })}`}
        actions={<StatusBadge status={order.status} />}
      />
      {failureNotice}

      <NextStepCard order={order} isClient={isClient} onAct={act} busy={busy?.action} />

      <div className={`mt-4 grid items-start gap-4 ${showsHours ? 'lg:grid-cols-[minmax(0,1fr)_18rem]' : ''}`}>
        <div className={`min-w-0 ${showsHours ? 'lg:col-start-2 lg:row-start-1' : ''}`}>
          <OrderBrief order={order} isClient={isClient} />
        </div>

        {order.status !== 'PENDING' && (
          <div className="min-w-0 space-y-4 empty:hidden">
            {showsHours && (
              // scroll-mt: la barra de arriba se queda fija y taparía el título
              <div ref={hoursRef} tabIndex={-1} className="scroll-mt-20 rounded-xl">
                {isClient ? (
                  <ApproveHoursTable orderId={order.id} orderStatus={order.status} hours={hours} onHoursChanged={reload}>
                    {account}
                  </ApproveHoursTable>
                ) : (
                  <WorkHoursTable
                    orderId={order.id}
                    workerRate={parseFloat(order.worker_hourly_rate) || 0}
                    orderStatus={order.status}
                    hours={hours}
                    onHoursChanged={reload}
                    isRegistering={openModal === 'logHours'}
                    onRegister={() => setOpenModal('logHours')}
                    onRegisterEnd={handleHoursModalEnd}
                  >
                    {account}
                  </WorkHoursTable>
                )}
              </div>
            )}

            {review && (
              <Card title={t(isClient ? 'reviews.yourReview' : 'reviews.clientReview')}>
                <ReviewCard review={review} />
              </Card>
            )}

            <OrderPhotos
              orderId={orderId}
              workerId={order.worker}
              canUpload={!isClient && TAKES_PHOTOS.includes(order.status)}
              version={photosVersion}
            />
          </div>
        )}
      </div>

      {dialog}
      {openModal === 'review' && (
        <ReviewModal
          isOpen
          onClose={() => setOpenModal(null)}
          orderId={orderId}
          workerName={order.worker_name}
          onSuccess={reload}
        />
      )}
      {openModal === 'rehire' && (
        <HiringModal
          isOpen
          onClose={handleRehireEnd}
          workerProfileId={order.worker}
          workerName={order.worker_name}
          workerHourlyRate={order.worker_hourly_rate}
          initialDescription={order.description}
        />
      )}
    </Page>
  );
};

/** Una orden: qué toca ahora, con quién es, sus horas con la cuenta y las fotos del trabajo */
const OrderDetail = () => {
  const { orderId } = useParams();
  // Al pasar de una orden a otra se empieza de cero: ni ventanas ni datos de la anterior
  return <OrderScreen key={orderId} orderId={orderId} />;
};

export default OrderDetail;
