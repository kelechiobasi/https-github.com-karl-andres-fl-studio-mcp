import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadFavorites, saveFavorites, toggle } from './favorites';
import { Wallpaper } from './pexels';

type Ctx = { favorites: Wallpaper[]; isFav: (id: string) => boolean; toggleFav: (w: Wallpaper) => void };

const FavoritesContext = createContext<Ctx | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Wallpaper[]>([]);

  useEffect(() => {
    loadFavorites().then(setFavorites);
  }, []);

  const toggleFav = useCallback((w: Wallpaper) => {
    setFavorites((prev) => {
      const next = toggle(prev, w);
      saveFavorites(next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => {
    const ids = new Set(favorites.map((f) => f.id));
    return { favorites, isFav: (id: string) => ids.has(id), toggleFav };
  }, [favorites, toggleFav]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): Ctx {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
