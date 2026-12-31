import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthProvider';
import { ChatProvider } from './context/ChatProvider';
import { wakeBackend } from './api/axios';
import Landing from './pages/Landing';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/admin/ErrorBoundary';
import PageFailed from './components/common/PageFailed';
import Loading from './components/ui/Loading';
import FloatingChatManager from './components/chat/FloatingChatManager';

// Con la portada llega solo lo suyo; cada pantalla se carga al abrirla. Leaflet y
// recharts, lo que más pesa, van con las pantallas que los usan.
const Demo = lazy(() => import('./pages/Demo'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));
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
const Orders = lazy(() => import('./pages/Orders'));

const RouteFallback = () => <Loading className="min-h-screen" />;

/** Si una pantalla no se pudo abrir, las demás siguen: «atrás» vuelve a la anterior */
const PageBoundary = ({ children }) => {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname} fallback={<PageFailed />}>{children}</ErrorBoundary>;
};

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
          <PageBoundary>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/demo" element={<Demo />} />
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
              path="/orders"
              element={
                <ProtectedRoute>
                  <Orders />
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
          </PageBoundary>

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
