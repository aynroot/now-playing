# POC spec: Spotify "now playing" dashboard

Source of truth for decisions: `docs/wayfinder/map.md` and its tickets.

## Goal
A web page that shows, on an iPad, what is playing on the WiiM speakers ("Living Room", a Spotify Connect device) when playback is started from the phone. Shows the current track, the playlist name, and the queue, with basic controls.

## Architecture
- Static single-page app. No backend, no secrets. Spotify Web API called directly from the browser.
- Auth: Authorization Code with PKCE. Scopes: `user-read-playback-state user-read-currently-playing user-modify-playback-state`. Needs Premium (confirmed).
- Spotify developer-mode app, owner = the user. Redirect URIs: `http://127.0.0.1:<port>/callback` (local dev; `localhost` is not allowed) and, later, the GitHub Pages HTTPS URL.
- Stages: (1) local on the computer, (2) deploy to GitHub Pages, (3) iPad Safari. Home-screen web-app mode is a stretch test (login redirects there are undocumented).

## Data
| Need | Source |
|---|---|
| Track, artists, art, progress, device, context | `GET /me/player` |
| Playlist name | `GET /playlists/{id}?fields=name`, id from `context.uri` |
| Queue | `GET /me/player/queue` |
| Controls | `PUT /me/player/pause`, `PUT /me/player/play`, `POST /me/player/next`, `POST /me/player/previous` (no `device_id`) |

## Behaviour
- Poll `/me/player` every 3 s; interpolate progress between polls; fetch the queue only when the track changes.
- 429: wait `Retry-After`. Network errors: back off up to 30 s, show a small "reconnecting" marker.
- Pause polling while the tab is hidden; refresh immediately when visible.
- Access token refreshed silently before the 1 h expiry; tokens in `localStorage`. When the refresh token (~6 months) fails, show one large "Log in again" button.
- Playlist name: shown when the lookup works, otherwise no name (Spotify-made playlists return 404; own playlists assumed to work, verify once). Non-playlist context: show album or artist name instead.
- Queue: next 10 tracks (title, artist); hidden when empty.
- Controls: play/pause, next, previous. Optimistic update, then an immediate poll; brief error on failure.
- Nothing playing / no active device: "Nothing playing", last track dimmed, controls disabled.
- Liked Songs button (added after the POC spec): `PUT/DELETE /me/library` and `GET /me/library/contains` with track URIs; scopes `user-library-read user-library-modify`; tap again to remove.
- Display: landscape, always-on, large type, read from a distance.

## Validated facts (ticket 06, 2026-12-06)
WiiM listed as active device (type AVR), not restricted; state, queue (20 tracks) and pause/play/next all work with no device transfer. Tool: `scratch/wiim_check.py`.

## Known risks and open checks
- Own-playlist name lookup: confirmed working by the user in the running app (2026-12-06).
- WiiM idle drop-out after 10+ min paused (WiiM docs mention reconnecting) is untested: run `wiim_check.py --recheck`.
- Home-screen web-app login unverified.
- Spotify may change developer-mode rules; the API reports no push, so polling is the only option.

## Out of scope
Playlist browsing/search, volume/seek/shuffle, multi-user, native app, lyrics, audio visualisation.

## Left to the build
Visual layout and design; project structure and framework choice.
