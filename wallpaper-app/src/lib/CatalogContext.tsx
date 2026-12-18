import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Catalog, CatalogError } from './catalog';
import { getCatalog } from './catalogStore';

type Ctx = {
  catalog: Catalog | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => void;
  retry: () => void;
};

const CatalogContext = createContext<Ctx | null>(null);

const messageOf = (e: unknown) => (e instanceof CatalogError ? e.message : 'Something went wrong. Please try again.');

/** Loads the wallpaper catalog once for the whole app. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const load = useCallback(async (force: boolean) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    if (force) setRefreshing(true);
    else setLoading(true);
    try {
      setCatalog(await getCatalog({ force }));
    } catch (e) {
      setError(messageOf(e));
    } finally {
      busy.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const value = useMemo(
    () => ({ catalog, loading, refreshing, error, refresh: () => load(true), retry: () => load(false) }),
    [catalog, loading, refreshing, error, load]
  );
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): Ctx {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
