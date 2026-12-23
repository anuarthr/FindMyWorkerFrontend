import { createContext, useContext } from 'react';

/**
 * Contexto de autenticación
 * Su estado y sus funciones los pone AuthProvider (AuthProvider.jsx). Van en ficheros
 * distintos porque Vite solo actualiza en caliente los que exportan únicamente componentes.
 * @module context/AuthContext
 */
export const AuthContext = createContext();

/**
 * Hook para acceder al contexto de autenticación
 * @returns {Object} Estado y métodos de autenticación {user, login, logout, isAuthenticated, loading}
 * @throws {Error} Si se usa fuera del AuthProvider
 */

export const useAuth = () => useContext(AuthContext);
