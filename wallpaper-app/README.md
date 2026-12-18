# Vivid Walls

A phone wallpaper app (Android and iPhone) with HD, 1440p and 4K wallpapers in 20 categories. Each category scrolls endlessly. The app also has search, a resolution filter, favorites and full-resolution downloads.

The wallpapers come from **Pexels**. Pexels photos are free to use in commercial apps. The app shows a "Photo by … on Pexels" credit on every image, as the Pexels API rules require. Nothing is bundled in the app; images load as you scroll, so the catalogue runs into the millions.

## 1. Get your free API key (2 minutes)
1. Sign up at https://www.pexels.com/api/ and copy your key.
2. In this folder: `cp .env.example .env`, then paste the key into `.env`.

The free tier allows 200 requests an hour (each request loads 40 wallpapers). Before launch, email Pexels (from the API page) to ask for the free unlimited tier.

## 2. Run it on your phone
1. Install **Expo Go** from the Play Store or App Store.
2. Install Node.js 20+ on your computer, then:
   ```bash
   cd wallpaper-app
   npm install
   npx expo start
   ```
3. Scan the QR code with your phone (Android: inside Expo Go; iPhone: with the Camera app).

## 3. Publish to the stores
1. Change `com.yourname.vividwalls` in `app.json` to your own ID, and replace the icons in `assets/`.
2. `npx eas-cli@latest build --platform android` (or `ios`) builds the store file in the cloud.
3. `npx eas-cli@latest submit` uploads it. You need a Google Play developer account ($25 once) and/or an Apple developer account ($99/yr).

## Making money
`src/config.ts` has `MONETIZATION_ENABLED = false`. Once you have store accounts:
- **Ads:** add `react-native-google-mobile-ads` (AdMob). Put a banner on the grid screens and an interstitial ad every few downloads.
- **Pro upgrade:** add `react-native-purchases` (RevenueCat) to sell a "No ads + unlimited downloads" option. `FREE_DAILY_DOWNLOADS` is already defined for the free tier.
- Both libraries need a development build (`eas build --profile development`), not Expo Go.

## Content rules (keep the app in the stores)
- Categories are themes only (Cinematic, Gaming Setups, Anime-style Landscapes…). Don't add queries for movie, game or anime brands or characters; studios file takedowns and stores remove apps for it.
- Keep the photographer credit visible.

## Development
- `npm test`: unit tests for the Pexels client, resolution labels, categories and favorites
- `npm run typecheck`
- Screens live in `src/app` (Expo Router); logic lives in `src/lib`; categories live in `src/data/categories.ts`
