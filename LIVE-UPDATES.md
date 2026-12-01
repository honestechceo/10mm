# Live updates (no App Store review)

The iPhone app can update the game's **web files** (game code, levels, art, sounds, text) by itself.

## How it works
1. Every merge to `main` that touches the game runs the **Live update** workflow. It zips `www/` and
   publishes it as a GitHub Release (`live-<time>`, with `bundle.zip` and `live.json`). Only the last 5 are kept.
   It also stores every file under `f/<sha256>` on the `live-files` branch (only new files are added) and
   publishes `files.json`, the list of files with their SHA-256.
2. In the app, `live.js` checks `releases/latest/download/live.json` a few seconds after launch and when the
   app comes back to the front (at most every 10 minutes).
3. If it's newer and built for the same native app, the phone downloads **only the files that changed** (the
   updater reuses every file it already has, from the App Store build or an earlier update) and switches to it
   the **next time the game restarts**. If that fails it falls back to the whole `bundle.zip`.
   The updater plugin refuses a zip without its SHA-256 (`checksum` in `live.json`); 1.5.1 didn't send one, so
   live updates never reached 1.5.1 phones. 1.5.2 is the first App Store version that takes them.
   The 5-tap diagnostics log (tap the top title 5 times) shows `live ...` lines with what the updater did.
4. Once the game loads, it tells the updater the version works. If a bad update never gets that far, the phone
   **rolls back** to the last working version automatically.

## What still needs an App Store update
Anything native: new or updated Capacitor plugins (`package.json`), Swift code in `ci/native/`, or
`capacitor.config.json`. Those change the app's *native fingerprint* (`scripts/live-version.mjs`), and phones only
take live updates with their own fingerprint, so older App Store builds keep running safely until players update.
The App Store version (`APP_VERSION` in `ios.yml`) is part of the fingerprint from 1.5 on, so bumping it for a
new release also stops that release's web code from reaching phones still on the older version.
Also send big new features and new in-app purchases through review (Apple's rule: live updates can't change what the app is).

When installing a new App Store version, the phone starts fresh from that version (`resetWhenUpdate`).
