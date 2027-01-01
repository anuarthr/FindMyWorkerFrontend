import axios from 'axios';
import toast from 'react-hot-toast';
import i18n from '../i18n';
import { API_CONFIG, STORAGE_KEYS } from '../config/constants';
import { isSameAccount } from '../utils/tokens';
import { createBackendWake } from './backendWake';

/**
 * El backend en el plan gratuito de Render se duerme tras 15 minutos sin
 * tráfico y tarda un par de minutos en despertar (ver backendWake.js). Al abrir
 * la app, y si lleva 14 minutos sin contestar (la pestaña quedó abierta), las
 * peticiones esperan a que GET /api/health/ conteste antes de salir, en vez de
 * cortarse a los 60 s y fallar con un error de conexión.
 */
const backend = createBackendWake({ origin: API_CONFIG.BACKEND_ORIGIN });

/** Si la espera pasa de esto, el backend estaba dormido: se avisa al usuario. */
const COLD_START_TOAST_DELAY_MS = 3000;

let coldStartToastId = null;

const showColdStartToast = () => {
  if (coldStartToastId) return;
  coldStartToastId = toast.loading(
    i18n.t('common.coldStart', 'El servidor está despertando. La primera visita puede tardar un par de minutos…')
  );
};

const dismissColdStartToast = () => {
  if (!coldStartToastId) return;
  toast.dismiss(coldStartToastId);
  coldStartToastId = null;
};

/**
 * Espera a que el backend conteste y, si tarda, muestra el aviso mientras tanto.
 * @returns {Promise<{awake: boolean}>} awake: contestó dentro del plazo
 */
const waitForBackend = async () => {
  if (backend.isAwake()) return { awake: true };
  const timer = setTimeout(showColdStartToast, COLD_START_TOAST_DELAY_MS);
  try {
    const awake = await backend.wait();
    return { awake };
  } finally {
    clearTimeout(timer);
    dismissColdStartToast();
  }
};

/**
 * Empieza a despertar el backend sin esperar a que el usuario pida algo: App lo
 * llama al montar, mientras se lee la portada o el login. Sin aviso ni errores.
 * @returns {Promise<boolean>} true si el backend contestó dentro del plazo
 */
export const wakeBackend = () => backend.wait();

/** Se cumple con la próxima respuesta del backend, aunque el plazo de `wakeBackend` ya pasara */
export const nextBackendAnswer = () => backend.nextAnswer();

/** Cuándo empezó la espera en curso (Date.now), o null: lo enseña quien explica la espera */
export const backendWaitingSince = () => backend.waitingSince();

/**
 * Peticiones que se pueden repetir sin riesgo si se cortaron mientras el backend
 * despertaba: las de lectura y el inicio de sesión. Otra escritura (crear una
 * orden, por ejemplo) no se repite sola, por si llegó: el usuario la vuelve a mandar.
 */
const SAFE_TO_REPEAT_METHODS = new Set(['get', 'head', 'options']);
const isLogin = (config) => (config.url || '').includes('auth/login/');
const isSafeToRepeat = (config) =>
  SAFE_TO_REPEAT_METHODS.has((config.method || 'get').toLowerCase()) || isLogin(config);

/**
 * Instancia configurada de Axios para comunicación con el backend.
 * Se reutiliza en toda la app — única `axios.create` del frontend.
 * Incluye interceptores para autenticación automática, idioma, y rotación
 * transparente del refresh token (BLACKLIST_AFTER_ROTATION=True en backend).
 */
const api = axios.create({
  // baseURL = http(s)://host/api/  (BACKEND_ORIGIN + /api/)
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
});

/**
 * Cliente axios separado (sin interceptores) usado SOLO para llamar al endpoint
 * de refresh. Evita recursión infinita si el refresh devuelve 401.
 */
const rawClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
});

/**
 * Endpoint de refresh JWT.
 * Path real en backend: core/urls.py → 'api/auth/refresh/' (NO 'token/refresh/').
 * baseURL ya incluye '/api/', así que relativo queda 'auth/refresh/'.
 */
const REFRESH_ENDPOINT = 'auth/refresh/';

/**
 * Endpoint de logout: pone el refresh token en la lista negra del backend.
 */
const LOGOUT_ENDPOINT = 'auth/logout/';

/**
 * Revoca un refresh token en el backend al cerrar sesión. Usa el cliente sin
 * interceptores (un 401 aquí no debe disparar refresh ni redirecciones) y es
 * best-effort: la sesión del navegador ya quedó cerrada aunque esto falle
 * (backend dormido, token ya revocado o caducado).
 * @param {string|null} refresh - Refresh token a revocar
 * @returns {Promise<void>}
 */
const revokeRefreshToken = (refresh) => {
  if (!refresh) return Promise.resolve();
  return rawClient
    .post(LOGOUT_ENDPOINT, { refresh })
    .then(() => undefined)
    .catch(() => undefined);
};

// Promesa única en curso de refresh para evitar múltiples llamadas simultáneas
// cuando varias requests se topan con un 401 al mismo tiempo.
let refreshInFlight = null;

const clearTokens = () => {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
};

/**
 * Cada petición es de la sesión que la pidió. Al cerrarla cambia el número y la app no
 * vuelve a saber de las que seguían en camino: su respuesta traería datos de la cuenta
 * anterior, y repetirlas las mandaría con el token de la siguiente. Iniciar sesión no es
 * de ninguna: quien entra siempre recibe respuesta.
 */
let sessionNumber = 0;

const isFromClosedSession = (config) =>
  config?._session !== undefined && config._session !== sessionNumber;

/** Como si se hubiera recargado la página con la petición en camino. */
const neverAnswers = () => new Promise(() => {});

/**
 * Cierra la sesión que haya en el navegador: borra sus tokens y pide al backend que
 * revoque el refresh, para que no sirva aunque alguien lo haya copiado.
 */
export const closeSession = () => {
  const refresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  clearTokens();
  sessionNumber += 1;
  revokeRefreshToken(refresh);
};

/**
 * Cada refresh token vale una sola vez, así que las pestañas se turnan para renovar: dos que
 * se abren juntas gastarían el mismo y una se quedaría sin sesión. Sin Web Locks (la web
 * servida sin https), cada una va por su cuenta.
 */
const inTurn = (task) => (navigator.locks ? navigator.locks.request('token-refresh', task) : task());

/**
 * Renueva la sesión guardada.
 * @param {string} rejected - Token de acceso que el servidor ya no acepta
 * @returns {Promise<string>} Token de acceso con el que repetir la petición
 */
const performTokenRefresh = async (rejected) => {
  const saved = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (saved !== rejected) {
    // Otra pestaña se adelantó. Si renovó esta sesión, vale su token; si es otra cuenta, no
    if (isSameAccount(saved, rejected)) return saved;
    throw new Error('SESSION_CLOSED');
  }

  const refresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  if (!refresh) throw new Error('NO_REFRESH_TOKEN');

  const { data } = await rawClient.post(REFRESH_ENDPOINT, { refresh });

  // SimpleJWT con ROTATE_REFRESH_TOKENS + BLACKLIST_AFTER_ROTATION devuelve
  // SIEMPRE access + refresh nuevo. GUARDAR AMBOS o el siguiente refresh
  // fallará con 401 (token blacklisted).
  if (!data?.access) throw new Error('NO_ACCESS_IN_REFRESH');

  // Mientras llegaban se cerró esta sesión o se entró con otra cuenta, aquí o en otra
  // pestaña: guardarlos pisaría los de ahora, y el refresh nuevo seguiría valiendo.
  if (localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) !== refresh) {
    revokeRefreshToken(data.refresh);
    throw new Error('SESSION_CLOSED');
  }

  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access);
  if (data.refresh) {
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refresh);
  }
  return data.access;
};

/**
 * Lleva a /login a quien se quedó sin sesión a mitad de camino. Al abrir la web no
 * (`_opening`, en AuthProvider): quien llega a la portada con una sesión que ya no vale la ve
 * como cualquier visitante, y de las páginas que piden sesión se encarga ProtectedRoute.
 */
const leaveForLogin = (config) => {
  if (config._opening || window.location.pathname.includes('/login')) return;
  window.location.href = '/login';
};

/**
 * Interceptor de request: espera a que el backend esté despierto y añade token de
 * autenticación y lenguaje a todas las peticiones.
 */
api.interceptors.request.use(
  async (config) => {
    if (!isLogin(config)) config._session ??= sessionNumber;

    if (!backend.isAwake()) {
      const { awake } = await waitForBackend();
      // Si no despertó en el plazo, la petición sale igual y falla como siempre,
      // sin una segunda espera en el interceptor de response.
      if (!awake) config._wakeRetry = true;
    }

    // Su sesión se cerró mientras esperaba o antes de repetirla: ya no sale
    if (isFromClosedSession(config)) return neverAnswers();

    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    config.headers['Accept-Language'] = i18n.language;

    // Si los datos son FormData, NO establecer Content-Type:
    // axios añade el boundary correcto automáticamente. Imprescindible
    // para PATCH /users/me/ con avatar y para portfolio upload.
    if (!(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    } else {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Interceptor de response:
 *  - 401 con refresh disponible → intenta rotar y reintenta la request original.
 *  - 401 sin refresh, o refresh fallido → limpia sesión y redirige a /login.
 *  - 401 al iniciar sesión → credenciales malas; la sesión que hubiera sigue igual.
 *  - 5xx / 403 → log informativo.
 */
api.interceptors.response.use(
  (response) => {
    backend.noteAnswer();
    return isFromClosedSession(response.config) ? neverAnswers() : response;
  },
  async (error) => {
    const original = error.config;
    if (isFromClosedSession(original)) return neverAnswers();

    const isNetworkOrTimeout = error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || error.message === 'Network Error';
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    // El backend se durmió con la página abierta (15 minutos sin tráfico) y esta
    // petición se cortó mientras despertaba: se espera a que conteste y se repite
    // una vez si es seguro repetirla. Sin internet no hay nada que esperar.
    if (isNetworkOrTimeout && original && !original._wakeRetry && !isOffline) {
      original._wakeRetry = true;
      backend.markAsleep();
      const { awake } = await waitForBackend();
      if (awake && isSafeToRepeat(original)) {
        return api(original);
      }
    } else if (error.response && error.response.status < 500) {
      backend.noteAnswer(); // Django contestó (401, 404...): está despierto
    }

    // Sin respuesta no hay explicación del servidor, y el texto de axios es técnico y en inglés:
    // buscar y contratar enseñan este
    if (!error.response) {
      error.message = i18n.t(error.code === 'ECONNABORTED' ? 'errors.timeout' : 'errors.network');
    }

    const status = error.response?.status;
    const isRefreshCall = original?.url?.includes(REFRESH_ENDPOINT);

    if (status === 401 && original && !original._retry && !isRefreshCall && !isLogin(original)) {
      const hadToken = !!localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const refresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      const rejected = original.headers.Authorization?.replace('Bearer ', '');

      if (hadToken && refresh) {
        original._retry = true;
        try {
          if (!refreshInFlight) {
            refreshInFlight = inTurn(() => performTokenRefresh(rejected)).finally(() => {
              refreshInFlight = null;
            });
          }
          const newAccess = await refreshInFlight;
          original.headers = original.headers || {};
          original.headers['Authorization'] = `Bearer ${newAccess}`;
          return api(original);
        } catch (refreshErr) {
          if (isFromClosedSession(original)) return neverAnswers();
          console.warn('Refresh JWT falló, cerrando sesión:', refreshErr?.message);
          // Si ya hay otro, es de quien entró desde otra pestaña: no es el que falló
          if (localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) === rejected) clearTokens();
          leaveForLogin(original);
          return Promise.reject(refreshErr);
        }
      }

      // No hay refresh o no había sesión activa → comportamiento anterior.
      clearTokens();
      if (hadToken) {
        console.warn('Sesión expirada');
        leaveForLogin(original);
      }
    }

    if (status === 403) {
      console.error('Acceso denegado - permisos insuficientes');
    }

    if (status >= 500) {
      console.error('Error del servidor:', status);
    }

    return Promise.reject(error);
  }
);

export default api;
