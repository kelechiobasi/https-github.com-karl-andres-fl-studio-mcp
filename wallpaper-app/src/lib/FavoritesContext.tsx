import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Wallpaper } from './catalog';
import { useCatalog } from './CatalogContext';
import { loadFavorites, saveFavorites, toggle } from './favorites';

type Ctx = { favorites: Wallpaper[]; isFav: (id: string) => boolean; toggleFav: (w: Wallpaper) => void };

const FavoritesContext = createContext<Ctx | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { catalog } = useCatalog();
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    loadFavorites().then(setIds);
  }, []);

  const toggleFav = useCallback((w: Wallpaper) => {
    setIds((prev) => {
      const next = toggle(prev, w.id);
      saveFavorites(next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => {
    const set = new Set(ids);
    // Ids no longer in the catalog are kept in storage but not shown.
    const favorites = catalog ? ids.map((id) => catalog.byId.get(id)).filter((w): w is Wallpaper => Boolean(w)) : [];
    return { favorites, isFav: (id: string) => set.has(id), toggleFav };
  }, [ids, catalog, toggleFav]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): Ctx {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
