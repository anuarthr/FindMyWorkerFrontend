import { jwtDecode } from 'jwt-decode';

/** Si ese token no ha caducado, según el reloj de este equipo. */
export const isCurrent = (token) => {
  try {
    return jwtDecode(token).exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

/** Si los dos tokens son de la misma cuenta. */
export const isSameAccount = (one, other) => {
  try {
    return jwtDecode(one).user_id === jwtDecode(other).user_id;
  } catch {
    return false;
  }
};
