# Maj Vault and Maj Clients: how the code is organized

Copyright (c) 2026 Adil Majarali. All rights reserved.

Two installable web apps (PWAs) built from one codebase, hosted on GitHub Pages:

- **Maj Vault** (`/`): Maj's own songs (Maj, Lil Maj).
- **Maj Clients** (`/clients/`): client files, grouped by client and artist.

There is no build step. The files below are served as they are.

## Files

| Path | What it is |
|---|---|
| `index.html` | The Maj Vault page: markup only. Loads `config.js`, `platform.js` and the modules. |
| `clients/index.html` | The Maj Clients page. Same markup; loads the shared files from `../`. |
| `config.js`, `clients/config.js` | Per-app settings: Google client id, owner hash, Drive index folder. `mode: "clients"` turns on Maj Clients behaviour. |
| `platform.js` | Sign-in with Google, the encrypted song index (`vault.bin`, AES-GCM, key kept in the owner's Drive), Gmail and Drive calls (paced to stay under Gmail's per-minute quota, retried on 429 / 5xx), the offline copy, Settings, and loading `app.js` after sign-in. Exposes `window.MV`. |
| `app.js` | The main app: song list, search, open-song tabs, player, sending, lyrics, albums, stems, Studio, background work. Sections are listed at the top of the file and marked with `// ====` banners. |
| `app.css` | All styles for both apps, including skins (`data-skin`) and light/dark (`data-theme`). |
| `modules/*.js` | Features added on top of `app.js`, one file each (below). |
| `sw.js`, `clients/sw.js` | Service workers: stream Drive audio with seeking and keep the app shell for instant, offline opening. Each app has its own cache name (`mv-shell-…`, `mv-cshell-…`). |
| `listen/index.html` | The public "peel to open" page that people you send songs to open. Locked-down CSP, no access to the app's data. |
| `vendor/` | Third-party code: LAME (MP3), ffmpeg.wasm wrapper, Demucs (stems) worker. |
| `tools/release.py` | Stamps cache-busting versions before publishing (see below). |

## Modules

Each module is an IIFE that runs after the page loads. Modules read the app's top-level names lazily with
`g('name')` (indirect `eval`), because `app.js` declares them with `let` / `function` at the top level, and the app
only loads after sign-in.

| Module | Feature |
|---|---|
| `group.js` | Joins same-song names into one song, "Split names", vocal focus filter for lyrics. Loaded before the app (not deferred). |
| `crm.js` | CRM: clients, bookings, deliveries, AI mix check (LUFS, true peak, phase), sender rules. Data in Drive `appDataFolder/maj-crm.json`. |
| `live.js` | "Show in Finder" for files present on the Mac or a plugged-in drive (talks to the Mac helper on `127.0.0.1:47647`). |
| `np.js` | Spinning record, scratching (AudioWorklet), vinyl stop / spin-up, mini player record, cover art cropper, "peel to open" links. |
| `npui.js` | Full-screen player layout and the grouped settings under it. |
| `comments.js` | SoundCloud-style timed comments on the waveform, the comments list, and comments on lyric lines. Stored as song note `marks`. |
| `meters.js` | Live meters (peak with clip light, loudness, width; spectrogram, stereo scope and VU under "More"). |
| `trim.js` | Trim handles on the waveform, loop, export MP3 / WAV / new version. |
| `tidy.js` | Hides redundant UI, focus rings and touch targets, Gmail-busy toast, search by date (`window.mvDateQ`), off-screen rows skip layout. |

## How the pieces talk

```
config.js ─► platform.js ──sign-in──► app.js (top-level: songs, draw, noteOf, writeNote, artUrl, ...)
                │                         ▲
                └─ window.MV (gfetch, Drive/Gmail helpers)   modules/*.js read app names via g('name')
                                                             and hook in with window.mvXxx functions
```

Hooks the app calls into modules (all optional, guarded with `?.`): `mvRegroup`, `mvThin`, `mvVoxFocus`,
`mvSenders`, `mvListen`, `mvLive`, `mvMeters`, `mvDateQ`, `mvNP`, `mvCoverArt`.

## Data

- **Song index**: `vault.bin` (encrypted) plus live Gmail / Drive scans, merged in `app.js`.
- **Notes, comments, albums, groups, artists**: JSON in the owner's Drive (`_index/`), cached in IndexedDB.
- **Lyrics**: `_index/lyrics.json.gz` from the Mac (Whisper large-v3 + Demucs), plus `lyrics-web.json` from the cloud worker (Groq).
- **Keys**: Groq / AI keys stay in the browser (`localStorage`), never in the repo.

## Security notes

- Every page has a Content-Security-Policy listing the only hosts it may contact. `listen/` is stricter still.
- Everything from Gmail (file names, subjects, senders) is untrusted: HTML is built with `esc()` / `h()`, and
  outgoing email headers strip line breaks.
- `'unsafe-eval'` is needed because modules read the app's top-level names with indirect `eval`.

## Publishing

```
python3 tools/release.py        # stamps ?v= on every script/style and renames the service worker caches
git commit -am "What changed" && git push
```

GitHub Pages serves the new files within a minute. Phones pick them up on the next full reopen.

## Testing

Browser tests use Playwright with Google mocked (sign-in, Drive, the vault key). They click through the list,
open songs and every tab, the full and mini player, the CRM and the meters, and fail on page errors or CSP
violations.
