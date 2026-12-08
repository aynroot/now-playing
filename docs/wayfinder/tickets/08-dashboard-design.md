---
label: wayfinder:task
status: open
assignee: valeria
blocked-by: []
---
## Question

Design the dashboard's look and layout (typography, colours, cover art treatment, queue styling, idle screen, landscape iPad proportions). Do this after the page is running on the real iPad, so it is judged on the actual screen from viewing distance. Starting point: the plain functional layout in `app/style.css`.

## Requirements added

- **Standalone display:** the page should run without Safari's tabs and address bar. Approach: a web app manifest (`display: standalone`, name, icons, theme/background colour) plus the Apple home-screen meta tags, then "Add to Home Screen" on the iPad. Open risk, tracked in `09-ipad-setup`: whether Spotify login completes and the token persists in that mode. Fallback if it doesn't: log in once in Safari, or use iPadOS Guided Access to lock the screen to Safari.

## Design decisions (2026-12-07)

- Dark minimal look; accent colour taken from the cover art (falls back to green if the image can't be read).
- Layout: art left, track/progress/controls beside it, queue in a narrower, smaller-type column on the right. Title limited to two lines (it was too big and wrapped awkwardly).
- Controls smaller and quieter. A quick "add to liked" button is wanted: see `10-liked-songs-button`.
- Idle: dimmed last track plus a large clock.
- Burn-in guard: layout shifts a few pixels every 3 minutes.
- Always on: best-effort Wake Lock in the page, but the reliable fix is the iPad setting Settings > Display & Brightness > Auto-Lock > Never (keep the iPad charging).
- Standalone: web app manifest + Apple meta tags + icons added; works after "Add to Home Screen". Login behaviour in that mode is still to be tested.

- (2026-12-08) Second layout to compare: bigger now-playing with the queue below. A vertically scrolling list and a sideways cover strip were tried first; now only the next track shows, and tapping it slides the full queue (up to 20) in from the right. Switched with the button in the top-right corner, remembered per device. Landscape only.

Status: implemented in the first pass; needs to be judged on the iPad and tuned. Left open until the user is happy with how it looks.
