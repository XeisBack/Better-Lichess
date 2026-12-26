# Better Lichess desktop app

A standalone Electron app that uses the Better Lichess dashboard with real Lichess API data. Firefox is not required.

## Run

Install [Node.js](https://nodejs.org/) and then:

```sh
npm install
npm start
```

Enter your Lichess username. Public games, ratings, and stats work without a token. Add a Lichess API token if you want private account data.

The app includes a light/dark button in the sidebar. Lichess links open in your default browser.

## Windows

The same source runs on Windows with Node.js installed. For a packaged Windows `.exe`, build it with [electron-builder](https://www.electron.build/) or ask for a Windows release build.
