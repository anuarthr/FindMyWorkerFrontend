/**
 * Fortaleza orientativa de una contraseña, de 0 (vacía) a 3.
 * Quien decide si vale es el backend; esto solo ayuda mientras se escribe.
 */
export const getPasswordStrength = (password) => {
  if (!password) return 0;
  if (password.length < 8) return 1;

  let points = 1;
  if (password.length >= 12) points++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points++;
  if (/\d/.test(password)) points++;
  if (/[^a-zA-Z\d]/.test(password)) points++;

  if (points >= 4) return 3;
  return points >= 2 ? 2 : 1;
};
