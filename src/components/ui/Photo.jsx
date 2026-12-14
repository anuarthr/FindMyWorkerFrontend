import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/** Foto subida por alguien. Si el archivo ya no está, queda el hueco y no un icono roto. */
const Photo = ({ src, alt, className = '' }) => {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div role="img" aria-label={alt} className={`bg-neutral-light text-muted flex items-center justify-center ${className}`}>
        <ImageOff size={24} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img src={src} alt={alt} loading="lazy" className={/(^|\s)bg-/.test(className) ? className : `bg-neutral-light ${className}`} onError={() => setFailedSrc(src)} />
  );
};

export default Photo;
