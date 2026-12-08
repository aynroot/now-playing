import { randomString, challengeFor } from "./pkce.js";

const SCOPES = "user-read-playback-state user-read-currently-playing user-modify-playback-state user-library-read user-library-modify";
const AUTHORIZE = "https://accounts.spotify.com/authorize";
const TOKEN = "https://accounts.spotify.com/api/token";
const SKEW_MS = 60000; // refresh a minute early

export function createAuth({ clientId, redirectUri, storage, fetchFn = fetch.bind(globalThis), now = Date.now }) {
  let failure = null; // status of the last failed token request, for diagnostics
  const clear = () => ["access_token", "refresh_token", "expires_at", "scope"].forEach(k => storage.removeItem(k));

  async function postToken(params) {
    let res;
    try {
      res = await fetchFn(TOKEN, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: clientId, ...params }),
      });
    } catch (e) { return { status: 0 }; } // offline etc.
    if (!res.ok) return { status: res.status };
    return { status: res.status, data: await res.json() };
  }

  function save(t) {
    storage.setItem("access_token", t.access_token);
    if (t.refresh_token) storage.setItem("refresh_token", t.refresh_token);
    if (t.scope) storage.setItem("scope", t.scope);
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
      if (!t.data) { failure = t.status; return false; }
      save({ scope: SCOPES, ...t.data }); // a fresh login grants what we asked for unless Spotify says otherwise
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
      if (!t.data) {
        failure = t.status;
        // Only a definite rejection means the login is dead; offline/5xx/429 must not wipe it.
        if (t.status === 400 || t.status === 401) clear();
        return null;
      }
      failure = null;
      save(t.data);
      return t.data.access_token;
    },

    // False for logins made before a permission was added: those need to log in once more.
    hasAllScopes() {
      const granted = (storage.getItem("scope") || "").split(" ");
      return SCOPES.split(" ").every(s => granted.includes(s));
    },
    lastFailure: () => failure,
    logout: clear,
  };
}
