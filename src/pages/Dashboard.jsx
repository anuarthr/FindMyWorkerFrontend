/**
 * Página principal del Dashboard
 * Renderiza diferentes vistas según el rol del usuario (Client, Worker, Admin)
 * @module pages/Dashboard
 */

import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ClientHome from '../components/dashboard/ClientHome';
import WorkerHome from '../components/dashboard/WorkerHome';
import { Page } from '../components/ui/Page';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { isPlatformAdmin } from '../utils/roles';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  useDocumentTitle(t('common.dashboard'));

  // Admin tiene su propio panel en /admin (con navbar y métricas). Si
  // un admin aterriza aquí (p.ej. tras login), lo redirigimos para que
  // no se renderice un navbar duplicado encima de AdminDashboard.
  const isAdmin = isPlatformAdmin(user);

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAdmin, navigate]);

  if (isAdmin) return null;

  return (
    <Page className="sm:pt-8">
      {user?.role === 'WORKER' ? <WorkerHome user={user} /> : <ClientHome user={user} />}
    </Page>
  );
};

export default Dashboard;
