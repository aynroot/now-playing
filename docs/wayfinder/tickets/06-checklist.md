# Checklist for ticket 06: live WiiM validation (you run this)

Goal: find out if the WiiM is visible to and controllable through the Spotify Web API. Takes about 20 minutes plus a 10 minute wait.

## Setup (once)
1. Go to developer.spotify.com/dashboard and create an app (any name). Add redirect URI `http://127.0.0.1:8888/callback`. Tick "Web API".
2. Get a token with the scopes `user-read-playback-state user-read-currently-playing user-modify-playback-state`.
   - Easiest: the "Try it" widget on an endpoint page in the Web API reference, if it is still offered. It shows a token after you log in.
   - If that no longer exists, tell me and I'll write a small throwaway script that does the PKCE login and prints a token (a short one-off, not the POC).

## Tests (start playback on your phone, with the WiiM as the device, and keep it playing)
| # | Call | Write down |
|---|------|------------|
| 1 | GET /me/player/devices | Is the WiiM listed? `is_active`, `is_restricted`, `supports_volume` |
| 2 | GET /me/player | Is `device` the WiiM? `context` (playlist URI), `item`, `progress_ms` |
| 3 | GET /playlists/{id}?fields=name using the id from `context.uri` | Does the name come back? |
| 4 | GET /me/player/queue | Does it list the upcoming playlist tracks, or only ones you queued by hand? |
| 5 | PUT /me/player/pause, then PUT /me/player/play (no device_id) | Does the WiiM actually pause and resume? |
| 6 | POST /me/player/next (no device_id) | Does it skip? |
| 7 | Repeat 2 to 4 with a Spotify-made playlist (e.g. Discover Weekly) | Does the name lookup fail? What error? |
| 8 | Pause for 11+ minutes, then repeat 1 and 2 | Does the WiiM still show up? |

Reply with the results (even rough notes) and I'll record them as the answer to ticket 06.
