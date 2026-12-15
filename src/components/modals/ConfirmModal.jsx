import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

const BUTTONS = { warning: 'primary', success: 'confirm', danger: 'danger' };

/**
 * Pregunta antes de una acción que no se deshace fácilmente.
 * @param {'warning'|'success'|'danger'} [variant='warning'] - Color del botón que confirma
 */
const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText, cancelText, variant = 'warning' }) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <Modal
      size="sm"
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{cancelText || t('common.cancel')}</Button>
          <Button variant={BUTTONS[variant]} onClick={() => { onConfirm(); onClose(); }}>
            {confirmText || t('common.confirm')}
          </Button>
        </>
      }
    >
      <p className="text-muted">{message}</p>
    </Modal>
  );
};

export default ConfirmModal;
