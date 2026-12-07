import { randomString, challengeFor } from "./pkce.js";

const SCOPES = "user-read-playback-state user-read-currently-playing user-modify-playback-state";
const AUTHORIZE = "https://accounts.spotify.com/authorize";
const TOKEN = "https://accounts.spotify.com/api/token";
const SKEW_MS = 60000; // refresh a minute early

export function createAuth({ clientId, redirectUri, storage, fetchFn = fetch.bind(globalThis), now = Date.now }) {
  const clear = () => ["access_token", "refresh_token", "expires_at"].forEach(k => storage.removeItem(k));

  async function postToken(params) {
    const res = await fetchFn(TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, ...params }),
    });
    if (!res.ok) return null;
    return res.json();
  }

  function save(t) {
    storage.setItem("access_token", t.access_token);
    if (t.refresh_token) storage.setItem("refresh_token", t.refresh_token);
    storage.setItem("expires_at", String(now() + (t.expires_in || 3600) * 1000));
  }

  return {
    async startLogin() {
      const verifier = randomString(64), state = randomString(16);
      storage.setItem("auth_verifier", verifier);
      storage.setItem("auth_state", state);
      return AUTHORIZE + "?" + new URLSearchParams({
        client_id: clientId, response_type: "code", redirect_uri: redirectUri, scope: SCOPES,
        state, code_challenge_method: "S256", code_challenge: await challengeFor(verifier),
      });
    },

    // Call on page load with location.search. True when a login was completed.
    async handleCallback(search) {
      const q = new URLSearchParams(search);
      const code = q.get("code");
      if (!code) return false;
      const ok = q.get("state") && q.get("state") === storage.getItem("auth_state");
      const verifier = storage.getItem("auth_verifier");
      storage.removeItem("auth_state"); storage.removeItem("auth_verifier");
      if (!ok || !verifier) return false;
      const t = await postToken({ grant_type: "authorization_code", code, redirect_uri: redirectUri, code_verifier: verifier });
      if (!t) return false;
      save(t);
      return true;
    },

    // Returns a valid access token, refreshing if needed; null means "log in again".
    async getAccessToken({ force = false } = {}) {
      const access = storage.getItem("access_token");
      const refresh = storage.getItem("refresh_token");
      if (!access && !refresh) return null;
      const expiresAt = Number(storage.getItem("expires_at") || 0);
      if (access && !force && expiresAt - now() > SKEW_MS) return access;
      if (!refresh) { clear(); return null; }
      const t = await postToken({ grant_type: "refresh_token", refresh_token: refresh });
      if (!t) { clear(); return null; }
      save(t);
      return t.access_token;
    },

    logout: clear,
  };
}
