# Better Lichess

Better Lichess is a Firefox extension that redesigns the real [lichess.org](https://lichess.org/) interface to match the **Dprofile “Lichess | UX/UI | Redesign Concept”** reference set.

It uses your real Lichess session and API data — no fake games, ratings, messages, lessons, avatars, or notifications.

## Download

- **[ lichess-reference.xpi ](./lichess-reference.xpi)** — ready-to-load Firefox add-on (version 1.1.0).
- The repository also contains the complete extension source.

## Install in Firefox

1. Download `lichess-reference.xpi`.
2. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select the `.xpi` file.
4. Open [lichess.org](https://lichess.org/) and sign in with your Lichess account.

Firefox requires add-ons to be signed for permanent installation. This XPI is unsigned, so load it as a temporary add-on (it remains active until Firefox restarts). To install it permanently, either sign the add-on or disable signature requirements in `about:config` with `xpinstall.signatures.required = false`.

## What it does

- Full light/dark reference-style dashboard for Home, Profiles, Messages, Notifications, and Notification Preferences.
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
| `core.js` | Shared state, API helpers, rail/shell, modal, formatting |
| `home.js` | Home dashboard and play-setup flow |
| `profile.js` | Profile dashboard and real game/rating/lesson cards |
| `pages.js` | Messages, notifications, and notification preferences |
| `main.js` | Route classification and page bootstrapping |
| `assets.css` | Embedded reference fonts and particle-chess artwork |
| `dashboard.css` | Complete reference theme |
| `lichess-reference.xpi` | Packaged add-on for download |

## Rebuild the XPI

From this directory:

```sh
zip -9 lichess-reference.xpi manifest.json core.js home.js profile.js pages.js main.js assets.css dashboard.css
```

## Privacy

The extension runs only on `lichess.org` and `www.lichess.org`. It reads the signed-in user's public account data and sends preference/message/setup requests back to Lichess using the existing browser session.
