import { useEffect, useState } from 'react';
import { loadEscuelas } from '../lib/escuelas';

function useEscuelasIndex(enabled = true) {
  const [index, setIndex] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || index) return undefined;

    let cancelled = false;
    setLoading(true);
    loadEscuelas().then((data) => {
      if (cancelled) return;
      setIndex(data);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, index]);

  return { index, loading };
}

export default useEscuelasIndex;
