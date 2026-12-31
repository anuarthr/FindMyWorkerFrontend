import { useState, useEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';
import PropTypes from 'prop-types';
import api, { closeSession, nextBackendAnswer, wakeBackend } from '../api/axios';
import { STORAGE_KEYS } from '../config/constants';
import { minutesToWait } from '../utils/requestFailure';
import { isCurrent, isSameAccount } from '../utils/tokens';
import { AuthContext } from './AuthContext';

/** Con el almacenamiento bloqueado no hay sesión que comprobar */
const savedToken = (key = STORAGE_KEYS.ACCESS_TOKEN) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/**
 * Provider de autenticación que envuelve la aplicación
 * Proporciona estado global de autenticación, información del usuario y funciones de login/logout
 * @module context/AuthProvider
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  // Solo hay algo que comprobar si quedó una sesión guardada
  const [loading, setLoading] = useState(() => Boolean(savedToken()));

  /** Cierra la sesión: revoca y borra sus tokens, y vacía la cuenta */
  const logout = useCallback(() => {
    closeSession();
    setUser(null);
    setIsAuthenticated(false);
    // Si se estaba comprobando la sesión que se cierra, su respuesta ya no llega nunca (api/axios)
    setLoading(false);
  }, []);

  /**
   * Verifica si el usuario está autenticado al cargar la aplicación
   */
  useEffect(() => {
    const checkAuth = async () => {
      const token = savedToken();
      if (token) {
        try {
          // El token de acceso dura una hora y el de renovación, un día. Mientras valga uno hay
          // sesión: al pedir la cuenta, api/axios renueva el de acceso si hace falta
          if (isCurrent(token) || isCurrent(savedToken(STORAGE_KEYS.REFRESH_TOKEN))) {
            // Sin respuesta en el plazo la sesión sigue por comprobar: se hace en cuanto conteste algo
            if (!(await wakeBackend())) await nextBackendAnswer();
            const res = await api.get('users/me/', { _opening: true });
            setUser(res.data);
            setIsAuthenticated(true);
          } else {
            console.warn('Token expirado, cerrando sesión...');
            logout();
          }
        } catch (error) {
          // No hacer logout si es timeout - el backend puede estar lento
          if (!savedToken() || (error.code !== 'ECONNABORTED' && error.response?.status === 401)) {
            console.error("Error de autenticación:", error);
            logout();
          } else {
            console.warn('Error al verificar sesión (backend lento):', error.message);
            // Mantener sesión si el token aún es válido
            setIsAuthenticated(true);
          }
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, [logout]);

  /**
   * Las pestañas comparten la sesión guardada. Si en otra se entró con otra cuenta o se cerró,
   * esta se recarga: seguiría enseñando lo de una cuenta y pidiendo con los permisos de la otra.
   */
  useEffect(() => {
    const followOtherTab = ({ key, oldValue, newValue }) => {
      if (key !== STORAGE_KEYS.ACCESS_TOKEN || !oldValue || isSameAccount(oldValue, newValue)) return;
      window.location.reload();
    };
    window.addEventListener('storage', followOtherTab);
    return () => window.removeEventListener('storage', followOtherTab);
  }, []);

  /**
   * Inicia sesión con email y contraseña. Si ya había una sesión, la cierra en cuanto el
   * servidor acepta las credenciales; con un intento fallido sigue como estaba.
   * @param {string} email - Email del usuario
   * @param {string} password - Contraseña del usuario
   * @returns {Promise<Object>} Resultado de la operación {success: boolean, error?: string, minutes?: number}.
   *   `minutes` acompaña a 'THROTTLED' (demasiados intentos) si el servidor dice cuánto hay que esperar
   */
  const login = useCallback(async (email, password) => {
    try {
      const res = await api.post('auth/login/', { email, password });
      // flushSync: la app ve cerrada la sesión anterior antes de abrir la nueva. Si React
      // juntara los dos cambios, el chat seguiría con el contador de la otra cuenta.
      flushSync(logout);
      // Guardar tokens en localStorage usando constantes
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, res.data.access);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, res.data.refresh);
      
      setIsAuthenticated(true);
      
      // Obtener datos completos del usuario
      const userRes = await api.get('users/me/');
      setUser(userRes.data);
      
      return { success: true };
    } catch (error) {
      console.error('Error en login:', error);
      if (error.response?.status === 429) {
        return { success: false, error: 'THROTTLED', minutes: minutesToWait(error) };
      }
      return { 
        success: false, 
        error: error.response ? error.response.data?.detail || "Credenciales inválidas" : "NETWORK" 
      };
    }
  }, [logout]);

  return (
    // Mientras se comprueba la sesión, `loading`: la portada y las demás páginas públicas ya se
    // ven, y las que piden sesión lo explican (ProtectedRoute). Con el servidor dormido son minutos.
    <AuthContext.Provider value={{ user, setUser, login, logout, isAuthenticated, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
