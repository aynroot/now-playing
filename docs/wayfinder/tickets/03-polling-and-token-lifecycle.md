---
label: wayfinder:grilling
status: closed
assignee:
blocked-by: []
---
## Question

Given the research findings: what polling cadence and progress-interpolation approach fits an always-on iPad, and how are token refresh, sleep/wake and network loss handled so the display recovers without manual re-login?

## Resolution

- Poll `GET /me/player` every 3 s; interpolate progress between polls; fetch the queue only when the track changes.
- On 429: wait `Retry-After`, no alarming UI.
- Token: refresh the access token silently before the 1 h expiry. When the ~6 month refresh token fails, show one large "Log in again" button.
- Store tokens in `localStorage` (no secrets in the page; single user).
- Pause polling while the tab is hidden; refresh immediately when visible again. On network errors, back off up to 30 s and show a small "reconnecting" marker.
