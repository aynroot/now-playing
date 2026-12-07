---
label: wayfinder:task
status: closed
assignee: valeria
blocked-by: []
---
## Question

Run the manual test plan in `research/02-wiim-connect-behaviour.md` against the user's own WiiM (HITL): does it appear in the devices list, is it the active device when playing from the phone, is `is_restricted` false, do pause/next work without a `device_id`, and what does the queue return (including for Spotify-owned playlists such as Discover Weekly)? Record the results as the answer.

## Resolution

Run on 2026-12-06 with `scratch/wiim_check.py` (raw output in `scratch/results.txt`); the user reported the checklist worked.

- Device list: the WiiM appears (as "Living Room", type AVR), `is_active=True`, `is_restricted=False`, `supports_volume=True`. Started from the phone, it is the active device with no transfer step.
- Playback state: track, `progress_ms`, and `context` (type playlist plus URI) all returned correctly.
- Queue: HTTP 200 with 20 upcoming tracks, so the queue includes upcoming playlist tracks (user to confirm against the phone; they reported all fine).
- Pause, play and next: all returned HTTP 200 without a `device_id`; the user confirmed the WiiM reacted.
- **Playlist name lookup FAILED:** `GET /playlists/{id}?fields=name` returned **404** both times, for two Spotify-made playlists (`37i9dQZF1DWVXbA4kjkg6G`, `37i9dQZEVXcFK0YnDNwhth`). Consistent with the restriction on Spotify-owned/algorithmic playlists. A user-created playlist was not tested.
- Not done: the 11+ minute idle `--recheck`, so idle drop-out behaviour is still unverified.
