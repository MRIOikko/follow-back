# Follow Back

Desktop app that shows which Instagram accounts you follow that don't follow you back.

Press **Connect Instagram**, sign in on Instagram's own login page, and the app reads your followers and following lists and lists the difference. Nothing is sent anywhere except Instagram.

## Install

Download from [Releases](../../releases/latest):

- **Windows:** `Follow Back Setup x.y.z.exe`
- **Mac:** `Follow Back-x.y.z-universal.dmg`. The app isn't notarized, so the first time, right-click the app and choose **Open**. If macOS says the app is damaged, run `xattr -cr "/Applications/Follow Back.app"` in Terminal.

## Notes

Instagram's official API doesn't expose follower lists, so the app uses the same endpoints instagram.com uses, with your own session. It pauses 1 to 2 seconds between pages of 50. Very large accounts can still hit Instagram's rate limit; if that happens, wait an hour and scan again.

## Develop

```bash
npm install
npm start      # run
npm test       # unit tests
npm run dist   # build installer for the current OS
```

Every push to `main` builds the Windows installer and Mac .dmg in GitHub Actions and publishes them to the release for the version in `package.json`. Bump the version for a new release.
