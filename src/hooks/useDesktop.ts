import { useEffect, useState } from 'react';

const QUERY = '(min-width: 768px)';

export function useDesktop(): boolean {
  const [desktop, setDesktop] = useState(() => window.matchMedia(QUERY).matches);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return desktop;
}
