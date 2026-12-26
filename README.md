# Better Lichess

Better Lichess is a Firefox extension that redesigns the real [lichess.org](https://lichess.org/) interface to match the **Dprofile “Lichess | UX/UI | Redesign Concept”** reference set.

It uses your real Lichess session and API data — no fake games, ratings, messages, lessons, avatars, or notifications.

## Install in Firefox

1. Download the Light or Dark `.xpi` file.
   - **[Better Lichess — Light](./better-lichess-light.xpi)** — white cards, dark text, neon yellow highlights.
   - **[Better Lichess — Dark](./better-lichess-dark.xpi)** — dark grey cards, white text, purple highlights.
   Both are also attached to the latest GitHub release: https://github.com/XeisBack/Better-Lichess/releases/latest

(more file actions on the right corner -> download!)

2. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
3. 
4. Click **Load Temporary Add-on…** and select the `.xpi` file.
5. 
6. Open [lichess.org](https://lichess.org/) and sign in with your Lichess account.

Firefox requires add-ons to be signed for permanent installation. These XPIs are unsigned, so load them as temporary add-ons (they remain active until Firefox restarts). To install permanently, either sign the add-on or disable signature requirements in `about:config` with `xpinstall.signatures.required = false`.

## Light and dark mode

Each download opens with its matching theme. You can also change the theme at any time:

1. Open Firefox’s **Add-ons Manager** (`about:addons`).
2. Find **Lichess Reference Dashboard** and open its **Settings** / **Preferences**.
3. Choose **Light** or **Dark** under **Appearance**.
4. Reload lichess.org.

The setting is saved in Firefox’s extension storage and applies to the dashboard and supported native Lichess pages.

## What it does

- Full reference-style dashboard for Home, Profiles, Messages, Notifications, and Notification Preferences.
- Three-pill sidebar rail: logo, main navigation, and account/settings/logout.
- Real account stats, rating-history charts, recent games, puzzle rating, win/loss/draw statistics, and Learn progress.
- Real inbox conversations and replies, plus real notification lists and links.
- Real notification-preference form parsed from Lichess and saved back to the account.
- Play setup for Computer, Friend, and Open Seek using Lichess' own setup endpoints.
- Themed wrapped native pages and an injected floating rail for games, analysis, puzzles, Learn, and other Lichess pages.

## Source layout

| File | Purpose |
| --- | --- |
| `manifest.json` | Firefox extension manifest |
| `theme-default.js` | Default theme used by each downloadable variant |
| `core.js` | Shared state, API helpers, theme loading, rail/shell, modal, formatting |
| `home.js` | Home dashboard and play-setup flow |
| `profile.js` | Profile dashboard and real game/rating/lesson cards |
| `pages.js` | Messages, notifications, and notification preferences |
| `main.js` | Route classification and page bootstrapping |
| `options.html` / `options.js` / `options.css` | Extension appearance settings |
| `assets.css` | Embedded reference fonts and particle-chess artwork |
| `dashboard.css` | Complete light and dark reference themes |
| `better-lichess-light.xpi` | Packaged light add-on |
| `better-lichess-dark.xpi` | Packaged dark add-on |

## Rebuild the XPIs

From the extension source directory:

```sh
zip -9 better-lichess-light.xpi manifest.json theme-default.js core.js home.js profile.js pages.js main.js assets.css dashboard.css options.html options.js options.css
```

For the dark variant, set `window.LR_DEFAULT_THEME = 'dark';` in `theme-default.js` before packaging.

## Privacy

The extension runs only on `lichess.org` and `www.lichess.org`. It reads the signed-in user's public account data and sends preference/message/setup requests back to Lichess using the existing browser session.


## Desktop app

A standalone Electron version is included in [`desktop-app/`](./desktop-app/) and as [`better-lichess-desktop.zip`](./better-lichess-desktop.zip). It uses real Lichess API data and does not require Firefox.

```sh
cd desktop-app
npm install
npm start
```

Enter your Lichess username to open the dashboard. A Lichess API token is optional.

## License

GNU General Public License v3. See [LICENSE](./LICENSE).
