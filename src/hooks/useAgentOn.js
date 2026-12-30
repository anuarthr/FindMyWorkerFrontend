import { useEffect, useState } from 'react';
import { isAgentOn } from '../api/agent';

// Lo que contestó el backend en esta visita: la barra se monta en cada página y no lo pregunta otra vez
let known = null;

/**
 * Si el asistente está encendido. Mientras no se sabe es que no: solo se ofrece lo que funciona.
 * @param {boolean} [needed=true] - Con false no se pregunta, porque a esta persona no se le ofrece
 */
export const useAgentOn = (needed = true) => {
  const [isOn, setIsOn] = useState(known);

  useEffect(() => {
    if (!needed || known !== null) return undefined;
    let cancelled = false;
    isAgentOn().then((answer) => {
      known = answer;
      if (!cancelled) setIsOn(answer);
    }, () => {});
    return () => { cancelled = true; };
  }, [needed]);

  return Boolean(needed && isOn);
};
