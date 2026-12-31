import { useEffect, useState } from 'react';
import { backendWaitingSince, wakeBackend } from '../api/axios';

/** Por debajo de esto es una respuesta normal: no hay nada que explicar */
const QUIET_MS = 2500;

/**
 * Si el servidor contesta y, si no, cuánto lleva la espera. Todas las pantallas comparten la
 * misma, que empieza al abrir la app (App.jsx).
 * @returns {{status: 'checking'|'waking'|'ready'|'down', seconds: number}} ready: contestó;
 *   down: se acabó el plazo sin respuesta
 */
export const useServerWait = () => {
  const [wait, setWait] = useState({ status: 'checking', seconds: 0 });

  useEffect(() => {
    let mounted = true;
    const timer = setInterval(() => {
      const since = backendWaitingSince();
      const ms = since === null ? 0 : Date.now() - since;
      if (ms >= QUIET_MS) setWait({ status: 'waking', seconds: Math.floor(ms / 1000) });
    }, 500);

    wakeBackend().then((awake) => {
      clearInterval(timer);
      if (mounted) setWait({ status: awake ? 'ready' : 'down', seconds: 0 });
    });

    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  return wait;
};
