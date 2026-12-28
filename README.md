# Where’s My 10MM?! • Redline

This is an unsigned Capacitor source package based on honestechceo/10mm nextgen-lab aa753f9. The release candidate uses version 1.6.0 and com.honestech.wheresmy10mm. Confirm the version and build number against App Store Connect before signing. The ZIP cannot be uploaded to Apple.

## Private testing

Open the [private preview](https://tenmm-redline.tgcjuanf.chatgpt.site) with the owner account. Press Start Run for the opening comic. Use Race for the world map and Pit Stop for the garage, inventory and jobs. Claim the optional daily gift at the top of the cover. The new scarf character appears with unequipped default Chrome. Chain pickups within two seconds of game time to score up to 5×. Dispatch opens Jav’s roadside calls. Browser progress is local to the preview origin. It does not transfer to the iPhone app.

For a local preview run `python3 -m http.server 8080` from the extracted folder and open http://localhost:8080. The web edition contains all levels. Keep it private to preserve the public demo limit.

## iPhone build

Use the included files as a clean project, including the hidden .github directory. Existing unrelated release workflows should remain separate. This package uses a manual upload switch and no automatic push release. The in-game live bundle loader is disconnected to keep this version isolated. It uses the game's synthesized workshop effects because optional recorded workshop samples were absent.

The Redline iPhone workflow installs dependencies, creates the Capacitor project, applies native changes and checks an unsigned simulator build on macOS. Run with upload disabled first. Signing uses the existing repository secrets APPLE_TEAM_ID, ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8. Only a manually selected upload run with signing credentials sends a build to App Store Connect. Review submission remains manual.

## Checks and release gates

Browser checks covered the cover, gift, menu navigation, opening story, run and pause, chain scoring, level initialization and a simulated level 800 finish. The iOS web bundle, platform generation, icon setup and Capacitor sync ran on Linux. No signed archive, simulator build or device test was performed.

Before review, exercise the full run and final bonus, small-screen layouts, upgrade migration, interrupted missions, offline launch, saves, purchases and restore, ads, audio, Game Center and iCloud on devices. Confirm store metadata, privacy disclosures, screenshots and any reviewer access instructions. The existing gift-code tester feature remains in the source.

## Redline and Classic edition

Use Play Classic at the top of the Redline home screen. Play Redline on Classic returns to the illustrated edition. Changing presentation reloads the game at home. These two presentations use one save and a shared coin balance within the same app or preview origin. Classic uses the Midnight Garage presentation and regular scoring. Redline uses illustrated environments, character and prop sheets, and chain scoring. Some legacy illustrations including service steps and customization art use a comic palette treatment.

Browser smoke tests initialized 800 race levels and 50 regular drawers and rendered all 32 race locations. They also covered the first drawer, Valley entry, the shop, Dispatch and a round trip between editions after a coin award. The illustrated sheets are in the root. The original artwork is retained for Classic.
