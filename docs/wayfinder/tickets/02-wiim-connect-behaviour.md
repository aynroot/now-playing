---
label: wayfinder:research
status: closed
assignee:
blocked-by: []
---
## Question

How does a WiiM device behave as a Spotify Connect target with respect to the Web API? Does it appear in the devices list and as the active device in playback state when playback is started from the phone? Does the API report accurate progress/queue/context, and do control commands (pause, next) work against it? Any known quirks (idle device dropping out, volume control restrictions)? Use WiiM and Spotify docs plus credible community reports, and mark which claims are unverified.

## Resolution

Closed 2026-12-06. Findings: [research/02-wiim-connect-behaviour.md](../research/02-wiim-connect-behaviour.md). Official docs do not say whether a WiiM appears in the Web API device list, is restricted, or accepts commands, and no WiiM-specific report was found. The POC spec should include a live validation step and a fallback for no active device or a restricted device.
