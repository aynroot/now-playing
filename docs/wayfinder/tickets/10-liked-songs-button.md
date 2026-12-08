---
label: wayfinder:research
status: closed
assignee:
blocked-by: []
---
## Question

How does a developer-mode Spotify app add the current track to the user's Liked Songs and read whether it is already liked, under the current (2026) Web API? Cover: the endpoint(s) and exact scopes (e.g. `user-library-modify`, `user-library-read`), whether the Feb 2026 library/endpoint changes affect this, and what happens to existing logins when a new scope is added (re-login needed?). Use primary sources (developer.spotify.com).

## Resolution

Use `PUT` / `DELETE /me/library` and `GET /me/library/contains`, with `?uris=spotify:track:{id}` in the query string. Scopes: `user-library-modify` and `user-library-read`. The old `/me/tracks` save/remove/contains endpoints are removed for development mode. Existing logins need one re-login to gain the new scopes (inferred from OAuth rules). Not yet tested live. Details: [findings](../research/10-liked-songs.md).
