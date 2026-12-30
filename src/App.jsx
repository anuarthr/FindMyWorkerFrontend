import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthProvider';
import { ChatProvider } from './context/ChatProvider';
import { wakeBackend } from './api/axios';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import UserProfile from './pages/UserProfile';
import ChangePassword from './pages/ChangePassword';
import ProtectedRoute from './components/ProtectedRoute';
import Loading from './components/ui/Loading';
import FloatingChatManager from './components/chat/FloatingChatManager';

// Rutas con dependencias pesadas (Leaflet, recharts, mapa de portfolio) se
// cargan bajo demanda para reducir el bundle inicial.
const SearchWorkers = lazy(() => import('./pages/SearchWorkers'));
const Help = lazy(() => import('./pages/Help'));
const Assistant = lazy(() => import('./pages/Assistant'));
const EditProfile = lazy(() => import('./pages/worker/EditProfile'));
const MyPortfolio = lazy(() => import('./pages/worker/MyPortfolio'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AIQualityPage = lazy(() => import('./pages/admin/AIQualityPage'));
const AIGatewayPage = lazy(() => import('./pages/admin/AIGatewayPage'));
const AITracesPage = lazy(() => import('./pages/admin/AITracesPage'));
const AITracePage = lazy(() => import('./pages/admin/AITracePage'));
const AIEvaluationsPage = lazy(() => import('./pages/admin/AIEvaluationsPage'));
const WorkerPublicProfile = lazy(() => import('./components/dashboard/WorkerPublicProfile'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));

const RouteFallback = () => <Loading className="min-h-screen" />;

function App() {
  // Empieza a despertar el backend al montar la app, mientras el usuario lee
  // la portada o el login: pregunta a /api/health/ hasta que contesta. Las
  // peticiones de la app esperan a esa misma respuesta (api/backendWake.js).
  useEffect(() => {
    wakeBackend();
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatProvider>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/search-workers" 
              element={
                <ProtectedRoute requiredRole="CLIENT">
                  <SearchWorkers />
                </ProtectedRoute>
              } 
            />

            <Route
              path="/assistant"
              element={
                <ProtectedRoute requiredRole="CLIENT">
                  <Assistant />
                </ProtectedRoute>
              }
            />

            <Route
              path="/help"
              element={
                <ProtectedRoute>
                  <Help />
                </ProtectedRoute>
              }
            />

            <Route 
              path="/profile/edit" 
              element={
                <ProtectedRoute requiredRole="WORKER">
                  <EditProfile />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <UserProfile />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/change-password" 
              element={
                <ProtectedRoute>
                  <ChangePassword />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/worker/portfolio" 
              element={
                <ProtectedRoute requiredRole="WORKER">
                  <MyPortfolio />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/orders/:orderId" 
              element={
                <ProtectedRoute>
                  <OrderDetail />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/worker/:id" 
              element={
                <WorkerPublicProfile />
              }
            />

            <Route 
              path="/admin" 
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/admin/dashboard" 
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminDashboardPage />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/admin/ai-quality" 
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AIQualityPage />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/admin/ai-gateway" 
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AIGatewayPage />
                </ProtectedRoute>
              } 
            />

            <Route
              path="/admin/ai-traces"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AITracesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/ai-traces/:id"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AITracePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/ai-evaluations"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AIEvaluationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>

          <FloatingChatManager />
          <Toaster
            position="top-right"
            containerStyle={{ top: 76 }}
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--color-neutral-dark)',
                color: '#FFFFFF',
                fontSize: '15px',
                borderRadius: '8px',
              },
              success: { iconTheme: { primary: '#86EFAC', secondary: '#4A3B32' } },
              error: { iconTheme: { primary: '#FCA5A5', secondary: '#4A3B32' } },
            }}
          />
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
