# Follow Back

Desktop app that shows which Instagram accounts you follow that don't follow you back.

Press **Connect Instagram**, sign in on Instagram's own login page, and the app reads your followers and following lists and lists the difference. Nothing is sent anywhere except Instagram.

## Install

Download from [Releases](../../releases/latest):

- **Windows:** `Follow Back Setup x.y.z.exe`
- **Mac:** `Follow Back-x.y.z-universal.dmg`. The app isn't notarized, so the first time, right-click the app and choose **Open**. If macOS says the app is damaged, run `xattr -cr "/Applications/Follow Back.app"` in Terminal.
- **Android:** `Follow-Back-x.y.z.apk`. Open it on the phone and allow installing from your browser or Files app when asked.
- **iPhone:** `Follow-Back-x.y.z.ipa` is unsigned. Install it with [AltStore](https://altstore.io) or [Sideloadly](https://sideloadly.io), which sign it with your Apple ID. With a free Apple ID it has to be refreshed every 7 days.

The phone apps aren't on Google Play or the App Store, because both stores reject apps that use Instagram's private endpoints.

## Notes

Instagram's official API doesn't expose follower lists, so the app uses the same endpoints instagram.com uses, with your own session. It pauses 1 to 2 seconds between pages of 50. Very large accounts can still hit Instagram's rate limit; if that happens, wait an hour and scan again.

## Develop

```bash
npm install
npm start      # run
npm test       # unit tests
npm run dist   # build installer for the current OS
```

Every push to `main` builds the Windows installer, Mac .dmg, Android APK and iPhone IPA in GitHub Actions and publishes them to the release for the version in `package.json`. Bump the version for a new release.

### Phone apps

The phone app is a [Capacitor](https://capacitorjs.com) wrapper around `renderer/`. `mobile/build.js` assembles `www/` from it, and `mobile/api.js` replaces the desktop `preload.js` bridge: Instagram sign-in and the scan run in an in-app webview on instagram.com.

```bash
npm run mobile:sync    # rebuild www/ and copy it into android/ and ios/
npx cap open android   # Android Studio
npx cap open ios       # Xcode (Mac only)
```

**Android signing.** Without signing secrets, CI builds a debug APK, and each build has a different signature, so you have to uninstall before installing a newer one. To sign releases with one key, create it once and add four repo secrets (Settings → Secrets and variables → Actions):

```bash
keytool -genkeypair -v -keystore release.jks -alias followback -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks   # macOS: base64 -i release.jks
```

`ANDROID_KEYSTORE_BASE64` (the base64 output), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`followback`) and `ANDROID_KEY_PASSWORD`. Keep `release.jks` somewhere safe, because updates must be signed with the same key.
