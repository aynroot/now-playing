---
label: wayfinder:grilling
status: closed
assignee:
blocked-by: []
---
## Question

Spotify requires an HTTPS redirect URI (no `localhost`), so the iPad needs a hosted page. Where is the static page hosted, what is the redirect URI, and does login work in Safari and in the home-screen web app mode?

## Resolution

- Local first: develop and test on the user's computer, served from a loopback address with redirect URI `http://127.0.0.1:<port>/callback` (loopback IP literals are allowed by Spotify; `localhost` is not). No iPad needed at this stage; layout may differ slightly.
- Deploy target: GitHub Pages (public, static, no secrets since PKCE needs none). Its HTTPS URL is registered as a second redirect URI on the same Spotify app when the iPad is added.
- iPad: plain Safari first; home-screen web-app mode is a later stretch test because sign-in redirects there are undocumented.
- The user must have a GitHub account for the deploy step (confirmed fine with public hosting).
