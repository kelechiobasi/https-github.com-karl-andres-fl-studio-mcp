import { useCallback, useEffect, useRef, useState } from 'react';
import { getPhotos } from './cache';
import { mergeUnique, PexelsError, Wallpaper } from './pexels';

type State = { items: Wallpaper[]; loading: boolean; refreshing: boolean; error: string | null; hasMore: boolean };

const initial: State = { items: [], loading: false, refreshing: false, error: null, hasMore: true };

/** Paged, de-duplicated wallpaper feed for a search query. */
export function useWallpaperFeed(query: string) {
  const [state, setState] = useState<State>(initial);
  const page = useRef(0);
  const busy = useRef(false);
  const current = useRef(query);

  const load = useCallback(async (reset: boolean, force = false) => {
    if (!current.current || busy.current) return;
    busy.current = true;
    const q = current.current;
    const nextPage = reset ? 1 : page.current + 1;
    setState((s) => ({ ...s, loading: true, refreshing: reset && s.items.length > 0, error: null }));
    try {
      const { items, hasMore } = await getPhotos(q, nextPage, { force });
      if (current.current !== q) return;
      page.current = nextPage;
      setState((s) => ({
        items: reset ? items : mergeUnique(s.items, items),
        loading: false,
        refreshing: false,
        error: null,
        hasMore,
      }));
    } catch (e) {
      if (current.current !== q) return;
      const msg = e instanceof PexelsError ? e.message : 'Something went wrong. Please try again.';
      setState((s) => ({ ...s, loading: false, refreshing: false, error: msg }));
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    current.current = query;
    page.current = 0;
    busy.current = false;
    setState(initial);
    if (query) load(true);
  }, [query, load]);

  const loadMore = useCallback(() => {
    if (state.hasMore && !state.error) load(false);
  }, [state.hasMore, state.error, load]);

  return { ...state, loadMore, refresh: () => load(true, true), retry: () => load(state.items.length === 0) };
}
