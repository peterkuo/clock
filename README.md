# webClock

[Open the local preview](http://127.0.0.1:4404/) after starting the server below, or open [offline.html](offline.html) directly in a browser.

A quiet desk clock for iPhone, iPad, Android phones and tablets, and desktop browsers. It shows the device’s local time. Choose Oak, Red LED, Sunburst, Nixie, Station, Roman, Flip or LCD. No account, remote fonts, analytics or external services are required.

## Using the clock

- Select a miniature, swipe across the clock or press the left and right arrow keys to change faces.
- Red LED, Nixie and Flip use a pure black background at both brightness levels. Turn off seconds for four large digits. Open a preview such as [Red LED](http://127.0.0.1:4404/?face=led) without changing the last face you picked.
- Tap the clock to hide the controls. Tap again or press Escape to return. The expand button also requests browser full screen where available.
- Tap the moon to dim the clock. Use the sliders button to change seconds, 12/24-hour format, screen wake lock and language. The [flip clock](http://127.0.0.1:4404/?face=flip) turns only the digits that change. With seconds off, it turns once a minute. Reduced motion switches digits instantly.
- Keeping the screen on depends on device and browser support. A lock or app switch can suspend updates. The clock reads the current device time when you return. It does not set alarms or synchronize the device clock.

The browser stores your choices locally when available. Automatic language uses the first browser language and falls back to English if unsupported. Choose from 18 languages or open a one-visit link such as [繁體中文](http://127.0.0.1:4404/?lang=zh-TW).

## Offline and home screen

Once cached, the site and Home Screen app keep their installed version. Use **? → Check and update** to install a newer release. If you leave Help during the update, reopen the app to use the new version. Clearing browser data may load a newer release.

To keep your current version, download its offline HTML before updating. Each file stays on its original version even when online. Keep it when downloading a newer copy.

Press **Ctrl+S** or **⌘S** on the page, or use **? → Download offline HTML**. Open the saved webClock.html in a browser with JavaScript enabled. A single file includes every face, translation and the MIT license. Personal settings are excluded from the download. Download again for updates. Some mobile file viewers block scripts.

- **iPhone and iPad** — Open the hosted site in Safari, tap Share, choose Add to Home Screen, then Add.
- **Android phones and tablets** — Open the hosted site in Chrome, tap ⋮, then choose Install or Add to Home screen.

Launch once while online to let the browser cache the app. Use the standalone file if your browser clears the cache.

## Development

Run these commands from the project root with Node.js 22.15+ or 24+ and Git. No package installation is needed.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4404
```

Change the port for a fresh local cache. Run `node tools/icons.mjs` to regenerate the three home screen icons after editing their drawing code. Rebuild and commit offline.html after changing the page, styles, scripts, translations, license or version.

There is no production site configured yet. For an authorized release, confirm the GitHub destination and Pages settings, then run `node tools/publish.mjs` from a clean main branch with the correct origin. Verify the deployed page and offline file separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne. [MIT License](LICENSE) · [Sources and rights](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)
