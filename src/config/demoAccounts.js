/**
 * Cuentas de ejemplo que crea el backend (seed_demo) para probar la app sin registrarse.
 * Comparten contraseña: están marcadas como demo, así que no pueden cambiarla ni entrar al
 * admin de Django, y la de administrador es staff pero no superusuario. Nunca pongas aquí
 * credenciales de una cuenta real: todo lo que está en este fichero se publica en el JavaScript.
 */
export const DEMO_PASSWORD = 'Demo1234!';

/** `key` da nombre al rol (auth.demoRole_*) y a lo que se puede probar con él (demo.try_*) */
export const DEMO_ACCOUNTS = [
  { key: 'client', email: 'demo_cliente@findmyworker.com' },
  { key: 'plumber', email: 'carlos.plomero@findmyworker.com' },
  { key: 'electrician', email: 'lucia.electricista@findmyworker.com' },
  { key: 'painter', email: 'miguel.pintor@findmyworker.com' },
  { key: 'admin', email: 'demo_admin@findmyworker.com' },
];
