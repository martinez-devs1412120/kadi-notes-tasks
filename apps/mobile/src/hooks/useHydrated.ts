import { useEffect } from 'react';

import { useStore } from '@/store/useStore';

/** Flip `hydrated` once AsyncStorage state has been restored. */
export function useHydrated(): boolean {
  const hydrated = useStore((s) => s.hydrated);

  useEffect(() => {
    const finish = () => useStore.getState().setHydrated(true);
    if (useStore.persist.hasHydrated()) finish();
    const unsubscribe = useStore.persist.onFinishHydration(finish);
    return unsubscribe;
  }, []);

  return hydrated;
}
