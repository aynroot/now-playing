---
label: wayfinder:grilling
status: closed
assignee:
blocked-by: []
---
## Question

The playlist name lookup returns 404 for Spotify-made playlists (observed in ticket 06). What does the dashboard show as the "playlist name" in that case? Candidates: a generic label, the playlist name via another route (e.g. Spotify's public oEmbed endpoint, untested, possibly CORS-blocked), or showing it only for user-owned playlists. Also: does lookup work for the user's own playlists (untested)?

## Resolution

- Show the playlist name when the lookup succeeds; when it fails (e.g. 404 for Spotify-made playlists), simply show no name. No placeholder label and no workaround (oEmbed etc.) in the POC.
- Assumption (not tested, user's call): the lookup works for the user's own playlists. The build should verify this once and treat a failed lookup as "show nothing" in all cases.
