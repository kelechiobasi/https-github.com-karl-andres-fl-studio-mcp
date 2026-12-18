# Wallpaper App — Design (short)

## Intent
A mobile app (Android + iOS) where users scroll thousands of high-resolution (4K / 1440p / 1080p) phone wallpapers by category. Goal: publishable to app stores and monetizable without IP risk.

## Goals
- Category home → infinite-scroll grid → full-screen viewer.
- Only images ≥ 1080 px on the short side; each labeled 4K / 1440p / 1080p.
- Download to gallery; set as wallpaper on Android where possible (otherwise download + instructions).
- Favorites (stored on device), search, resolution filter.
- Photographer attribution on every image (Pexels terms).
- Monetization hooks (ads + Pro) present but disabled by default.

## Non-goals / anti-goals
- No copyrighted movie/game/anime art. Lookalike themes instead: Cinematic, Gaming Setups / RGB, Anime-style Landscapes.
- Images are NOT bundled (size limits); loaded at runtime from the Pexels API.

## Approaches
1. Expo (React Native) app fetching Pexels at runtime — **chosen**: one codebase, test instantly with Expo Go, store-publishable.
2. PWA — easiest to try, but weak store presence and no set-wallpaper.
3. Native Kotlin/Swift — two codebases, slower.

## Categories (Pexels queries)
Cars, Supercars, Cinematic, Gaming Setups / RGB, Anime-style Landscapes, Space, Nature, Mountains, Ocean, Cities at Night, Neon / Cyberpunk, Abstract, Dark / AMOLED, Minimal, Animals, Architecture, Sunsets, Rain & Moody, Flowers, Textures.

## Builder's calls
- Pexels key supplied by the user via `EXPO_PUBLIC_PEXELS_API_KEY` in `.env`.
- Portrait orientation filter; resolution computed from photo width/height.
- Code lives in `wallpaper-app/` in this repo.
