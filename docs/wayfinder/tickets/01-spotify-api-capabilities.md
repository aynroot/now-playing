---
label: wayfinder:research
status: closed
assignee:
blocked-by: []
---
## Question

With Spotify's current Web API and developer-mode rules, what can a personal Premium app do for this POC? Cover: playback state (track, device, context), queue read, resolving a playlist name from the context URI, and the play/pause/next/previous endpoints. Also: required scopes, PKCE redirect/URI rules (incl. use from an iPad browser), rate limits, polling guidance (no webhooks?), and any recent restrictions on developer-mode apps. Use primary sources (official Spotify docs/changelog).

## Resolution

Closed 2026-12-06. A personal Premium developer-mode app can read playback state, the queue and a playlist name, and can send play/pause/next/previous, using PKCE with no backend. Open points that need a hands-on test are the WiiM as an active device, Spotify-owned playlist names, queue contents, and the iPad HTTPS redirect. Findings and sources: [research/01-spotify-api-capabilities.md](../research/01-spotify-api-capabilities.md)
