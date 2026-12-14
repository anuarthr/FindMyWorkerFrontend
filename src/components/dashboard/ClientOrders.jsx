import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { listMyOrders, updateOrderStatus } from '../../api/orders';
import { Clock, CreditCard, CheckCircle, XCircle, User, FileText, Loader2, ArrowRight, MessageSquare } from 'lucide-react';
import ConfirmModal from '../modals/ConfirmModal';
import { useChat } from '../../context/ChatContext';
import { getStatusLabel, getStatusBadgeClasses, formatDate, getDateLocale, extractErrorMessage } from '../../utils/orderHelpers';
import { OrdersListSkeleton } from '../common/Skeletons';

const ClientOrders = () => {
  const { t, i18n } = useTranslation();
  const { openChat } = useChat();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [actionLoading, setActionLoading] = useState(null);
  
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    action: null,
    orderId: null,
    variant: 'warning'
  });

  useEffect(() => {
    fetchOrders();
  }, [filter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const statusFilter = filter === 'ALL' ? null : filter;
      const data = await listMyOrders(statusFilter);
      
      // Handle paginated response
      const ordersArray = data?.results || data?.data || data;
      setOrders(Array.isArray(ordersArray) ? ordersArray : []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const openConfirmModal = useCallback((action, orderId, variant = 'warning') => {
    setConfirmModal({
      isOpen: true,
      action,
      orderId,
      variant
    });
  }, []);

  const closeConfirmModal = useCallback(() => {
    setConfirmModal({
      isOpen: false,
      action: null,
      orderId: null,
      variant: 'warning'
    });
  }, []);

  const handleConfirmedAction = async () => {
  const { action, orderId } = confirmModal;
  
  try {
    setActionLoading(orderId);
    
    if (action === 'payment') {
      await updateOrderStatus(orderId, 'IN_ESCROW');
    } else if (action === 'complete') {
      await updateOrderStatus(orderId, 'COMPLETED');
    } else if (action === 'cancel') {
      await updateOrderStatus(orderId, 'CANCELLED');
    }
    
    await fetchOrders();
    closeConfirmModal();
  } catch (error) {
    console.error(`Error executing ${action}:`, error);
    
    const fallbackMessage = t(`clientOrders.error${action.charAt(0).toUpperCase() + action.slice(1)}`);
    const errorMessage = extractErrorMessage(error, fallbackMessage);
    
    toast.error(errorMessage);
    closeConfirmModal();
  } finally {
    setActionLoading(null);
  }
};

  const getModalData = useCallback(() => {
    const { action } = confirmModal;
    
    if (action === 'payment') {
      return {
        title: t('clientOrders.confirmPaymentTitle'),
        message: t('clientOrders.confirmPayment'),
        confirmText: t('clientOrders.confirmPaymentButton'),
        variant: 'success'
      };
    } else if (action === 'complete') {
      return {
        title: t('clientOrders.confirmCompleteTitle'),
        message: t('clientOrders.confirmComplete'),
        confirmText: t('clientOrders.confirmCompleteButton'),
        variant: 'success'
      };
    } else if (action === 'cancel') {
      return {
        title: t('clientOrders.confirmCancelTitle'),
        message: t('clientOrders.confirmCancel'),
        confirmText: t('clientOrders.confirmCancelButton'),
        variant: 'danger'
      };
    }
    
    return {};
  }, [confirmModal, t]);

  if (loading) {
    return <OrdersListSkeleton count={3} />;
  }

  const modalData = getModalData();

  return (
    <>
      <div className="space-y-6">
        
        {/* Header y Filtros */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-neutral-dark">{t('clientOrders.title')}</h2>
            <p className="text-gray-600 text-sm mt-1">{t('clientOrders.subtitle')}</p>
          </div>

          {/* Filtros con cursor pointer */}
          <div className="flex gap-2 flex-wrap">
            {['ALL', 'PENDING', 'ACCEPTED', 'IN_ESCROW', 'COMPLETED'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`min-h-11 px-4 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  filter === status
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:shadow'
                }`}
              >
                {t(`clientOrders.filter.${status.toLowerCase()}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de Órdenes */}
        {orders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">{t('clientOrders.noOrders')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div 
                key={order.id} 
                className="bg-surface rounded-xl border border-neutral-dark/10 p-4 sm:p-6 cursor-default"
              >
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  
                  {/* Info de la Orden */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-neutral-light flex items-center justify-center">
                          <User size={20} className="text-neutral-dark" />
                        </div>
                        <div>
                          <p className="font-bold text-neutral-dark">{order.worker_name}</p>
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock size={12} />
                            {formatDate(order.created_at, getDateLocale(i18n.language))}
                          </p>
                        </div>
                      </div>
                      <span className={getStatusBadgeClasses(order.status)}>
                        {getStatusLabel(order.status, t)}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 mb-3">
                      <p className="text-sm font-medium text-gray-700 mb-1">{t('clientOrders.description')}:</p>
                      <p className="text-gray-600 text-sm leading-relaxed">{order.description}</p>
                    </div>

                    <div className="mt-3">
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center gap-2 min-h-11 text-primary hover:text-primary-hover font-medium text-sm transition-colors"
                      >
                        <Clock size={16} />
                        {t('orders.viewHoursDetail')}
                        <ArrowRight size={16} />
                      </Link>
                    </div>

                    {parseFloat(order.agreed_price) > 0 && (
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">{t('clientOrders.agreedPrice')}:</span> ${Number(order.agreed_price).toLocaleString('es-CO')}
                      </p>
                    )}
                  </div>

                  {/* Acciones según estado */}
                  <div className="flex flex-wrap md:flex-nowrap md:flex-col gap-2 w-full md:w-44">
                    
                    {/* PENDING */}
                    {order.status === 'PENDING' && (
                      <>
                        <div className="flex-1 bg-yellow-50 p-3 rounded-lg text-center">
                          <p className="text-xs text-yellow-800 font-medium">{t('clientOrders.waitingWorker')}</p>
                        </div>
                        <button
                          onClick={() => openConfirmModal('cancel', order.id, 'danger')}
                          disabled={actionLoading === order.id}
                          className="flex items-center justify-center gap-2 bg-white border border-red-300 text-red-700 min-h-11 px-4 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <XCircle size={16} />
                          {t('clientOrders.cancel')}
                        </button>
                      </>
                    )}

                    {/* ACCEPTED */}
                    {order.status === 'ACCEPTED' && (
                      <>
                        {/* Botón de Chat */}
                        <button
                          onClick={() => openChat(order.id, order.status)}
                          className="flex-1 flex items-center justify-center gap-2 bg-neutral-dark text-white min-h-11 py-2 px-4 rounded-lg font-semibold hover:bg-neutral-dark/90 transition-all cursor-pointer"
                        >
                          <MessageSquare size={18} />
                          {t('chat.openChat')}
                        </button>
                        
                        <button
                          onClick={() => openConfirmModal('payment', order.id, 'success')}
                          disabled={actionLoading === order.id}
                          className="flex-1 flex items-center justify-center gap-2 bg-primary text-white min-h-11 py-2 px-4 rounded-lg font-semibold hover:bg-primary-hover transition-all disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {actionLoading === order.id ? (
                            <Loader2 className="animate-spin h-4 w-4" />
                          ) : (
                            <>
                              <CreditCard size={18} />
                              {t('clientOrders.simulatePayment')}
                            </>
                          )}
                        </button>
                        
                        <button
                          onClick={() => openConfirmModal('cancel', order.id, 'danger')}
                          disabled={actionLoading === order.id}
                          className="flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 min-h-11 px-4 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <XCircle size={16} />
                          {t('clientOrders.cancel')}
                        </button>
                      </>
                    )}

                    {/* IN_ESCROW */}
                    {order.status === 'IN_ESCROW' && (
                      <>
                        {/* Botón de Chat */}
                        <button
                          onClick={() => openChat(order.id, order.status)}
                          className="flex-1 flex items-center justify-center gap-2 bg-neutral-dark text-white min-h-11 py-2 px-4 rounded-lg font-semibold hover:bg-neutral-dark/90 transition-all cursor-pointer"
                        >
                          <MessageSquare size={18} />
                          {t('chat.openChat')}
                        </button>
                        
                        <button
                          onClick={() => openConfirmModal('complete', order.id, 'success')}
                          disabled={actionLoading === order.id}
                          className="flex-1 flex items-center justify-center gap-2 bg-primary text-white min-h-11 py-2 px-4 rounded-lg font-semibold hover:bg-primary-hover transition-all disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {actionLoading === order.id ? (
                            <Loader2 className="animate-spin h-4 w-4" />
                          ) : (
                            <>
                              <CheckCircle size={18} />
                              {t('clientOrders.markCompleted')}
                            </>
                          )}
                        </button>
                      </>
                    )}

                    {/* COMPLETED */}
                    {order.status === 'COMPLETED' && (
                      <div className="flex-1 bg-gray-50 p-3 rounded-lg text-center">
                        <CheckCircle size={20} className="mx-auto text-green-600 mb-1" />
                        <p className="text-xs text-gray-700 font-medium">{t('clientOrders.completed')}</p>
                      </div>
                    )}

                    {/* CANCELLED */}
                    {order.status === 'CANCELLED' && (
                      <div className="flex-1 bg-red-50 p-3 rounded-lg text-center">
                        <XCircle size={20} className="mx-auto text-red-600 mb-1" />
                        <p className="text-xs text-red-700 font-medium">{t('clientOrders.cancelled')}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmedAction}
        title={modalData.title}
        message={modalData.message}
        confirmText={modalData.confirmText}
        cancelText={confirmModal.action === 'cancel' ? t('clientOrders.keepOrder') : t('common.cancel')}
        variant={modalData.variant}
      />
    </>
  );
};

export default ClientOrders;
