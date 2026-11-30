# HobbyJobby shopping app

Customer phone app for hobbyjobby.co.uk. The same code also builds the Luca-S app, which lives in Patternly/Luca-S-Shop; copy shared fixes between the two repos. Expo SDK 58, Expo Router, Shopify Storefront API.

- Pick the shop with `EXPO_PUBLIC_BRAND=hobbyjobby` (default) or `EXPO_PUBLIC_BRAND=luca-s`. Brand settings live in `src/brands/`.
- The shop menu is read live from the Shopify menu (`main-menu-2` for HobbyJobby) every time the app opens, so menu edits on the website show in the app without an app update. `src/brands/menus/` holds a snapshot used only when the phone is offline on first launch.
- Website links map to app screens in `src/shopify/routes.ts`. Collections open one shared collection screen and products one shared product screen, so new collections need no setup.
- App icons per shop are in `assets/brands/<brand>/`.

## Run locally

```bash
npm ci
npx expo start
npx tsc --noEmit
```

## iPhone build (no Mac needed)

GitHub → Actions → **iOS app** → Run workflow (choose the shop). It builds on GitHub's Mac machines, signs with the App Store Connect API key and uploads to App Store Connect, where the build appears in TestFlight and can be submitted for review.

One-time setup, done by the account holder:

1. App Store Connect → Users and Access → Integrations → App Store Connect API → Team Keys → **+**. Name "Shop App", access **App Manager**. Download the .p8 file (only downloadable once).
2. This repository → Settings → Secrets and variables → Actions → New repository secret, three times:
   - `ASC_KEY_ID`: the Key ID shown next to the key
   - `ASC_ISSUER_ID`: the Issuer ID shown above the keys list
   - `ASC_KEY_P8`: the whole text of the .p8 file
3. Never paste these into chat.

Apple team 466D5X6AYU. Bundle IDs: `com.lucas.shop` (Luca-S), `com.hobbyjobby.shop` (HobbyJobby). Build numbers are 100 + the workflow run number.

## Android build (Google Play)

GitHub → Actions → **Android app** → Run workflow (choose the shop). It builds the Play Store file (`.aab`) and attaches it to the run as **app-bundle**. Package names: `com.hobbyjobby.shop` (HobbyJobby), `com.lucas.shop` (Luca-S).

One-time setup, done by the account holder:

1. This repository → Settings → Secrets and variables → Actions → New repository secret `ANDROID_KEY_PASSWORD`: a long password you make up and keep safe (password manager). Never paste it into chat.
2. Run the workflow once. Because there is no key yet, it creates the upload key (locked with that password) and attaches it to the run as **new-upload-key** for 3 days. Download it, open `ANDROID_KEYSTORE_B64.txt`, and paste the whole text into a new repository secret `ANDROID_KEYSTORE_B64`. Keep the downloaded file in your password manager too.
3. Download **app-bundle** from the same run and upload it by hand in Play Console → the app → Testing → Internal testing → Create new release (Google requires the first upload by hand; accept Play App Signing).
4. Optional, for automatic uploads afterwards: Play Console → Users and permissions → invite a Google Cloud service account with release rights, and save its JSON key as secret `PLAY_SERVICE_ACCOUNT_JSON`. Then tick "Upload to Google Play" when running the workflow.
