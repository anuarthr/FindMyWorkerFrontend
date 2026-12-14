/**
 * Página principal del Dashboard
 * Renderiza diferentes vistas según el rol del usuario (Client, Worker, Admin)
 * @module pages/Dashboard
 */

import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import ClientHome from '../components/dashboard/ClientHome';
import WorkerHome from '../components/dashboard/WorkerHome';
import AppNavbar from '../components/common/AppNavbar';
import { isPlatformAdmin } from '../utils/roles';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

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
    <div className="min-h-screen bg-neutral-light">
      <AppNavbar />

      {/* pb-20 en el teléfono: espacio para el botón de la bandeja de chats */}
      <main className="max-w-6xl mx-auto px-4 pt-6 pb-20 sm:pt-8 md:pb-8">
        {user?.role === 'WORKER' ? (
          <WorkerHome user={user} />
        ) : (
          <ClientHome user={user} />
        )}
      </main>
    </div>
  );
};

export default Dashboard;
