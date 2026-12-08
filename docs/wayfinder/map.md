---
label: wayfinder:map
---
# Map: Spotify "now playing" iPad dashboard

## Destination

One written POC spec at `docs/spec/poc.md`, clear enough to hand to a build session: scope, architecture, auth flow, polling approach, and the data/controls shown. No app code is built in this effort.

## Notes

- Domain: Spotify Web API + Spotify Connect. Playback is started from the phone, played on a WiiM device (Spotify Connect target); the iPad only observes (and sends basic controls).
- Account: Spotify Premium, single user, personal developer-mode app.
- Default architecture: static SPA, PKCE auth, direct polling of the Spotify Web API, no backend. A backend is considered only if research shows the API blocks this.
- iPad: always-on landscape dashboard (Safari or home-screen web app), glanceable large type.
- Display: current track, **name** of the currently playing playlist (not its full track list), and the upcoming queue.
- Controls (play/pause/next/previous) ARE in the POC, mainly to prove they would work with the WiiM as the active device. Needs Premium and modify-playback scope.
- Tracker: local markdown. Tickets in `tickets/`; blocking via `blocked-by:` in frontmatter; claim via `assignee:`.

## Decisions so far

- [Spotify API capabilities](tickets/01-spotify-api-capabilities.md): Player state, queue, controls and playlist-name lookup are all available to a Premium dev-mode app via PKCE with no backend. Access token 1h, refresh token 6 months (needs a re-login path). Redirect URI must be HTTPS (loopback IPs only otherwise), so the iPad needs a hosted page. No push/webhooks, so polling. Details: [findings](research/01-spotify-api-capabilities.md).
- [WiiM Connect behaviour](tickets/02-wiim-connect-behaviour.md): Docs don't say whether the WiiM appears in the device list or accepts API commands; it must be tested live on the user's own device. Details: [findings](research/02-wiim-connect-behaviour.md).

- [Hosting and redirect URI](tickets/05-hosting-and-redirect-uri.md): Test locally first via loopback redirect `http://127.0.0.1:<port>/callback`; deploy later to GitHub Pages with a second redirect URI; iPad Safari first, home-screen mode as a stretch.
- [Live WiiM validation](tickets/06-live-wiim-validation.md): Passed. WiiM is listed, active and unrestricted; state, queue and pause/play/next all work with no device transfer. Playlist-name lookup returns 404 for Spotify-made playlists. Idle drop-out untested.
- [Playlist name fallback](tickets/07-playlist-name-fallback.md): Show the name when the lookup works (assumed for the user's own playlists, untested); otherwise show no name at all.
- [Polling and token lifecycle](tickets/03-polling-and-token-lifecycle.md): Poll every 3 s with interpolated progress, queue only on track change; back off on 429/network errors; silent token refresh, tokens in localStorage, "Log in again" button when the refresh token expires; pause while hidden.
- [States and controls scope](tickets/04-states-and-controls-scope.md): Controls are play/pause/next/previous with optimistic update; idle screen when nothing plays; album/artist name for non-playlist contexts; queue shows next 10, hidden when empty.
- [Liked songs button](tickets/10-liked-songs-button.md): Use `/me/library` (save, remove, contains) with `user-library-read` and `user-library-modify`; existing logins must log in once more. Built as a toggle next to the controls.

## Not yet specified

- Idle drop-out of the WiiM after 11+ minutes paused (untested; may need a recheck run).

## Out of scope

- Playlist browsing/search, multi-user support, native iOS app, lyrics or audio visualisation.
