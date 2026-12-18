# Vivid Walls

A phone wallpaper app (Android and iPhone) with HD, 1440p and 4K wallpapers in 20 categories. Each category scrolls endlessly. The app also has search, a resolution filter, favorites and full-resolution downloads.

The wallpapers come from **Pexels**, whose photos are free to use in commercial apps. The app follows the Pexels API rules: a "Photos provided by Pexels" link wherever results appear, and a "Photo by … on Pexels" credit on every wallpaper. Nothing is bundled in the app; images load as you scroll.

**Steps marked ✋ need you personally** (your accounts, payments, ID checks or your phone). Everything else, Claude can run on your computer once it's connected.

---

## 1. ✋ Get your free Pexels API key (2 minutes)
1. Sign up at https://www.pexels.com/api/ and copy your key.
2. In this folder, copy `.env.example` to `.env` and paste the key after `EXPO_PUBLIC_PEXELS_API_KEY=`.

The free key allows 200 requests an hour and 20,000 a month (one request = 40 wallpapers). The app caches results to stay well under that. For a public launch, email api@pexels.com with screenshots of the Pexels credits in the app to ask for a higher limit (free if you qualify).

## 2. Run it on your phone (quick test)
1. ✋ Install **Expo Go** from the Play Store or App Store.
2. On your computer (needs Node.js 20 or newer):
   ```bash
   cd wallpaper-app
   npm install
   npx expo start
   ```
3. ✋ Scan the QR code: Android, inside Expo Go; iPhone, with the Camera app. Phone and computer must be on the same Wi-Fi. If they can't be, use `npx expo start --tunnel`.

## 3. Get a real installable Android app (APK)
This builds in Expo's cloud; no Android Studio needed.
1. ✋ Create a free account at https://expo.dev/signup, then run `npx eas-cli@latest login`.
2. Link the project (adds its ID to `app.json`): `npx eas-cli@latest init`
3. Give the cloud build your Pexels key. Your `.env` file isn't uploaded, on purpose, so the key goes in here; the command asks you for it:
   ```bash
   npx eas-cli@latest env:set --environment preview --environment production --name EXPO_PUBLIC_PEXELS_API_KEY --visibility sensitive
   ```
4. Build: `npx eas-cli@latest build --platform android --profile preview`
5. ✋ When it finishes (about 10 to 20 minutes), open the link it prints on your phone and install the APK.

## 4. Publish on Google Play
1. ✋ Create a Google Play developer account at https://play.google.com/console ($25 one-time). Google verifies your identity.
2. Change `com.yourname.vividwalls` in `app.json` (`android.package` and `ios.bundleIdentifier`) to your own unique ID, for example `com.yourstudio.vividwalls`. **This can never change after the first upload.**
3. Build the store version: `npx eas-cli@latest build --platform android --profile production`. Download the `.aab` file it produces.
4. ✋ In Play Console, create the app and fill in the listing from `store/LISTING.md`. Upload the icon and feature graphic from `store/`, plus 4 to 8 screenshots from your phone.
5. ✋ Host `store/PRIVACY.md` at a public web address (a free Google Sites page works) and put the link in Play Console. Fill in your contact email first.
6. ✋ **New personal accounts must run a closed test first**: at least 12 testers, opted in for 14 days in a row, before Google lets you publish to everyone. Upload the `.aab` to Testing → Closed testing, add your testers' emails, and share the opt-in link with them.
7. ✋ After the 14 days, apply for production access in Play Console. Once approved, promote the build to Production.

Later updates: run step 3 again (the version number goes up automatically) and upload the new `.aab`.

## 5. iPhone App Store (optional, later)
✋ Needs an Apple Developer account ($99/year). Then `npx eas-cli@latest build --platform ios --profile production` and `npx eas-cli@latest submit --platform ios`. EAS walks you through signing.

## Making money
`src/config.ts` has `MONETIZATION_ENABLED = false`. Once the app is on the store:
- **Ads:** ✋ create an AdMob account (https://admob.google.com) and an app with ad units, then add `react-native-google-mobile-ads`. Put a banner on the grid screens and an interstitial ad every few downloads.
- **Pro upgrade:** ✋ create a RevenueCat account, then add `react-native-purchases` to sell a "No ads + unlimited downloads" option. `FREE_DAILY_DOWNLOADS` is already defined for the free tier.
- Both need the development or production build from step 3 (they don't run in Expo Go).
- **Before releasing ads, update** `store/PRIVACY.md` and the Play Console Data safety form; AdMob collects device identifiers.

## Content rules (keep the app in the stores)
- Categories are themes only (Cinematic, Gaming Setups, Anime-style Landscapes…). Don't add queries for movie, game or anime brands or characters; studios file takedowns and stores remove apps for it.
- Keep the Pexels link and photographer credits visible.
- The app only asks to *save* photos, never to read your library (Google Play restricts photo-reading permissions). `app.json` blocks those permissions on Android; keep it that way.

## Development
- `npm test` runs unit tests for the Pexels client, cache, resolution labels, categories, favorites and file names
- `npm run typecheck`
- Screens live in `src/app` (Expo Router); logic lives in `src/lib`; categories live in `src/data/categories.ts`
- Icons and store graphics are generated from `design/mark.js`: `node design/render.js .` then `python3 design/flatten.py .` (needs Playwright and Pillow)
