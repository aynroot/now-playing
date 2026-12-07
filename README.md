# Spotify now-playing dashboard (POC)

Static page that shows what is playing on your Spotify Connect device (e.g. WiiM), with the playlist name, up-next queue and basic controls. Spec: `docs/spec/poc.md`.

## Run locally
1. In the Spotify developer dashboard, add the redirect URI `http://127.0.0.1:8888/` (exact, with trailing slash).
2. `python3 serve.py`
3. Open http://127.0.0.1:8888/ (use `127.0.0.1`, not `localhost`) and log in.

## Tests
With the server running, open http://127.0.0.1:8888/tests/ — the title shows `RESULT n/n`.
Headless: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --virtual-time-budget=5000 --dump-dom http://127.0.0.1:8888/tests/ | grep -E "PASS|FAIL|RESULT"`

## Deploy (later)
Publish the `app/` folder to GitHub Pages and register its HTTPS URL (the exact page URL) as a second redirect URI.
