---
label: wayfinder:task
status: open
assignee:
blocked-by: []
---
## Question

Get the dashboard running on the real iPad (HITL, needs the user's GitHub account and iPad):
1. First commit; create a public GitHub repo and push (needs the user's go-ahead).
2. Enable GitHub Pages for the `app/` folder (or a deploy branch containing it).
3. Add the exact Pages URL as a second redirect URI in the Spotify dashboard.
4. Open it in iPad Safari, log in, confirm playback, queue and controls work.
5. Test home-screen web-app mode: does login complete and does the token persist?
6. Run the idle check: pause 11+ minutes on the WiiM, confirm the dashboard recovers when playback resumes (`scratch/wiim_check.py --recheck` can help diagnose).

Record what worked, the final URL, and any problems as the answer.

## Progress (2026-12-07)

Done: repo pushed (https://github.com/aynroot/now-playing), Pages live at https://aynroot.github.io/now-playing/, redirect URI registered, login works and the page shows on the iPad in Safari.
Still open: playback/controls check on the iPad, home-screen mode test, 11+ minute idle check.

## Deferred (2026-12-08)

Home Screen (standalone) mode asks for login on every open. The user will look at it later; do not pursue unless asked. Done so far: a failed token refresh no longer wipes the saved login on transient errors, and the login screen states why it appeared. Not yet known: whether the login redirect returns to the standalone app or to Safari, and what message shows on reopen.
