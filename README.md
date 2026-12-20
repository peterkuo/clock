# webClock

[Open webClock](https://peterkuo.github.io/webClock/) · [Standalone HTML](https://peterkuo.github.io/webClock/offline.html) · [Browse all apps](https://peterkuo.github.io/webApps/)

A quiet desk clock for iPhone, iPad, Android phones and tablets, and desktop browsers. It shows the device’s local time. Choose Minimal, Oak, Red LED, Sunburst, Nixie, Station, Flip, Roman or LCD. No account or remote fonts are required.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/webClock/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Using the clock

- [Minimal](https://peterkuo.github.io/webClock/?face=minimal) is the default until you choose another face. It shows hours above minutes in portrait and a single line with a steady colon in landscape. It uses soft gray system numerals on black, inspired by the iPhone Lock Screen. The exact shapes depend on your device. It always hides seconds and preserves your seconds setting for the other faces.
- Select a miniature or use the arrow keys. Swipe left for the next face or right for the previous one. Both directions wrap around. Swipes also work in the black space beside the clock. On phones with a vertical thumbnail strip, swipe sideways on the strip to change faces or scroll it vertically.
- All nine faces use a pure black background at both brightness levels. On Red LED, Nixie and Flip, turn off seconds for four large digits. Open a preview such as [Red LED](https://peterkuo.github.io/webClock/?face=led) without changing the last face you picked.
- Tap the clock to hide the controls. Tap again or press Escape to return. The expand button also requests browser full screen where available.
- Tap the moon to dim the clock. Use the sliders button to change seconds, 12/24-hour format, screen wake lock and language. The [flip clock](https://peterkuo.github.io/webClock/?face=flip) turns only the digits that change. Seconds take 0.8 seconds to flip, while hour and minute cards take 0.9 seconds. With seconds off, it turns once a minute. With reduced motion enabled, the cards make a shorter, flat fold without perspective or rebound.
- Keeping the screen on depends on device and browser support. A lock or app switch can suspend updates. The clock reads the current device time when you return. It does not set alarms or synchronize the device clock.

The browser stores your choices locally when available. The hosted site uses [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), which logs IP addresses for security. The standalone HTML works without network requests.

Automatic language uses the first browser language and falls back to English if unsupported. Choose from 18 languages or open a one-visit link such as [繁體中文](https://peterkuo.github.io/webClock/?lang=zh-TW).

## Offline and home screen

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If you have work in progress, reopen the app after finishing. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

To keep your current version, download its offline HTML before updating. Each file stays on its original version even when online. Keep it when downloading a newer copy.

Press **Ctrl+S** or **⌘S** on the page, or use **? → Download offline HTML**. Open the saved webClock.html in a browser with JavaScript enabled. A single file includes every face, translation and the MIT license. Personal settings are excluded from the download. Download again for updates. Some mobile file viewers block scripts.

- **iPhone and iPad** — Open the hosted site in Safari, tap Share, choose Add to Home Screen, then Add.
- **Android phones and tablets** — Open the hosted site in Chrome, tap ⋮, then choose Install or Add to Home screen.

Launch once while online to let the browser cache the app. Use the standalone file if your browser clears the cache.

## Version history

Open Help (?) and expand **Version history** while online. The three most recent older releases appear first. Choose **Open** to try a fixed version in a separate tab or **Download** to keep its standalone HTML. Each release has separate preferences. Your current tab and installed version stay in place.

On an authorized release, `node tools/publish.mjs` archives the previous published build before pushing the prepared version. Verify the previous deployment first. To backfill a reviewed release, run `node tools/history.mjs <full-commit-id>` with its confirmed Git ID on the history of `origin/main`. Check the resulting `history/index.json`, matching HTML, license and isolated storage. Exclude unsafe versions in `tools/blocked-versions.json` and remove their files and index entries.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Run these commands from the project root with Node.js 22.15+ or 24+ and Git. No package installation is needed.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4404
```

[Open the local preview](http://127.0.0.1:4404/). Change the port for a fresh local cache. Run `node tools/icons.mjs` to regenerate the three home screen icons after editing their drawing code. Rebuild and commit offline.html after changing the page, styles, scripts, translations, license or version.

GitHub Pages serves the root of `main` in [peterkuo/webClock](https://github.com/peterkuo/webClock). Before previewing changes, set version.js to the next version after origin/main and rebuild the offline HTML. For an authorized release, verify the origin and run `node tools/publish.mjs` from a clean main branch. Confirm the deployed commit, version and offline file.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne. [MIT License](LICENSE) · [Sources and rights](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)
