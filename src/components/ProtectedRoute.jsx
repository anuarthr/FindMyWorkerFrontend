/**
 * Componente de ruta protegida que requiere autenticación
 * Opcionalmente puede requerir un rol específico (ej: ADMIN)
 * Redirige a login si no está autenticado, o a dashboard si no tiene el rol requerido
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Componente hijo a renderizar si pasa las validaciones
 * @param {string} [props.requiredRole] - Rol requerido: 'ADMIN', 'CLIENT', o 'WORKER'
 */

import { Navigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useAuth } from '../context/AuthContext';
import { canAccessRole } from '../utils/roles';
import Loading from './ui/Loading';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, isAuthenticated, loading } = useAuth();

  // Estado de carga
  if (loading) return <Loading className="min-h-screen" />;

  // No autenticado - redirigir a login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Verificar rol requerido: ADMIN por is_staff; CLIENT y WORKER por el rol de
  // la cuenta. Antes solo se comprobaba ADMIN, y un cliente que abría
  // /profile/edit terminaba con un perfil de trabajador creado por el backend.
  if (!canAccessRole(user, requiredRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
  requiredRole: PropTypes.oneOf(['ADMIN', 'CLIENT', 'WORKER']),
};

export default ProtectedRoute;
