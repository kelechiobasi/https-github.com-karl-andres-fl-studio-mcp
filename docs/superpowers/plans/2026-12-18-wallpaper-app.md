# Wallpaper App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expo app that browses high-res Pexels wallpapers by category with search, resolution filter, favorites, download.

**Architecture:** Pure logic in `src/lib` (Pexels client, resolution classing, favorites store) unit-tested with Jest; screens in `src/screens` wired with React Navigation (bottom tabs + stack). Images load at runtime via `expo-image` with disk caching.

**Tech Stack:** Expo SDK 58, TypeScript, React Navigation 7, expo-image, expo-media-library, expo-file-system, AsyncStorage, Jest (jest-expo).

**Spec:** `docs/superpowers/specs/2026-12-18-wallpaper-app-design.md`

## Global Constraints
- App lives in `wallpaper-app/`; must run in Expo Go (no custom native modules).
- API key from `process.env.EXPO_PUBLIC_PEXELS_API_KEY`; never committed.
- Minimum resolution: short side ≥ 1080 px. Labels: `4K` (short ≥ 2160), `1440p` (≥ 1440), `1080p` (≥ 1080).
- Pexels attribution ("Photo by X on Pexels") visible in viewer.
- No movie/game/anime IP; categories exactly as listed in spec.
- Ads/Pro: config flag `MONETIZATION_ENABLED = false`, no SDKs installed.

## Review Focus
- Missing/invalid API key → clear on-screen message, not a crash or blank grid. (Task 2 test: `fetchPhotos` throws `PexelsError` with `code: 'NO_KEY'`; Task 4 renders it.)
- Pexels 429 rate limit → readable "try again shortly" message. (Task 2 test: status 429 → `code: 'RATE_LIMIT'`.)
- Duplicate photos across pages → no duplicate grid keys. (Task 2 test: `mergeUnique`.)
- Landscape/low-res photos in results → filtered out. (Task 2 test: `toWallpaper` returns null.)
- Media-library permission denied on download → alert, no crash. (Task 5 manual check.)

---

### Task 1: Scaffold + resolution logic
**Files:** Create `wallpaper-app/` (blank-typescript template), `src/lib/resolution.ts`, `src/lib/__tests__/resolution.test.ts`
**Produces:** `type ResLabel = '4K'|'1440p'|'1080p'`; `classify(w:number,h:number): ResLabel|null`; `meetsFilter(label:ResLabel, filter:'all'|ResLabel): boolean` (filter is a minimum: '1440p' admits 4K and 1440p).
- [ ] Test: `classify(2160,3840)==='4K'`, `classify(1440,2560)==='1440p'`, `classify(1080,1920)==='1080p'`, `classify(1000,2000)===null`, `classify(3840,2160)==='4K'` (uses short side); `meetsFilter('4K','1440p')===true`, `meetsFilter('1080p','1440p')===false`.
- [ ] Run fail → implement → pass (`npx jest`) → commit.

### Task 2: Pexels client + categories
**Files:** `src/lib/pexels.ts`, `src/data/categories.ts`, tests.
**Produces:** `type Wallpaper = {id:string; width:number; height:number; res:ResLabel; thumb:string; full:string; original:string; photographer:string; photographerUrl:string; pageUrl:string; avgColor:string}`; `toWallpaper(p:PexelsPhoto): Wallpaper|null` (null if not portrait or classify null); `buildUrl(query:string,page:number): string` (search endpoint, `orientation=portrait&size=large&per_page=40`); `fetchPhotos(query,page,fetchFn=fetch): Promise<{items:Wallpaper[]; hasMore:boolean}>`; `class PexelsError {code:'NO_KEY'|'RATE_LIMIT'|'HTTP'|'NETWORK'}`; `mergeUnique(a,b): Wallpaper[]`. `CATEGORIES: {id,title,query,cover query}[]` — 20 entries from spec.
- [ ] Tests for Review Focus items 1–4 plus buildUrl params and CATEGORIES has 20 unique ids with no banned words (marvel, pokemon, naruto…).
- [ ] fail → implement → pass → commit.

### Task 3: Favorites store
**Files:** `src/lib/favorites.ts`, test (AsyncStorage jest mock).
**Produces:** `loadFavorites(): Promise<Wallpaper[]>`, `saveFavorites(list)`, `toggle(list, w): Wallpaper[]` (pure; newest first); React context `FavoritesProvider` + `useFavorites(): {favorites, isFav(id), toggleFav(w)}`.
- [ ] Test toggle add/remove + load of corrupt JSON returns [].
- [ ] fail → implement → pass → commit.

### Task 4: Screens + navigation
**Files:** `App.tsx`, `src/screens/{Home,Gallery,Viewer,Search,Favorites}Screen.tsx`, `src/components/{WallpaperGrid,ResFilter,ErrorView}.tsx`, `src/theme.ts`.
- Tabs: Browse (stack Home→Gallery→Viewer), Search, Favorites. Dark theme.
- Home: 2-col category tiles with cover image (first result of query).
- WallpaperGrid: 3-col FlatList, infinite scroll via `onEndReached`, res badge, pull-to-refresh, ErrorView with retry.
- Verify: `npx tsc --noEmit` clean; `npx expo export --platform android` succeeds. Commit.

### Task 5: Viewer actions + docs
- Viewer: full-screen `original` image, heart toggle, Download (MediaLibrary permission → FileSystem download → save to album "Wallpapers"; alert on deny), attribution link, Android hint to set from Photos.
- README in `wallpaper-app/` covering key setup, Expo Go run, store build (EAS), monetization plan; `.env.example`.
- Verify: tsc, jest, export. Commit + push.
