---
label: wayfinder:grilling
status: closed
assignee:
blocked-by: []
---
## Question

Which controls are in the POC and what does each do when the WiiM is or isn't the active device? How should the display behave with no active device, nothing playing, or a context with no playlist?

## Resolution

- Controls: play/pause, next, previous only (no volume, seek, shuffle), sent to the active device with no `device_id`.
- Optimistic UI update after a tap, then an immediate extra poll; brief error message on failure.
- No active device / nothing playing: calm idle screen, "Nothing playing", last track dimmed, controls disabled.
- Non-playlist context: show the album name (from the track) or the artist name where the playlist name would go.
- Queue: show the next 10 tracks (title, artist); hide the section when empty.
