import { test, eq } from "./runner.js";
import { createAuth } from "/lib/auth.js";

const memStore = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m }; };
const resp = (status, body) => ({ ok: status < 400, status, json: async () => body });
function make(fetchFn, now = () => 1000000) {
  const storage = memStore();
  return { storage, auth: createAuth({ clientId: "cid", redirectUri: "http://127.0.0.1:8888/", storage, fetchFn, now }) };
}

test("startLogin builds a PKCE authorize URL and stores verifier+state", async () => {
  const { auth, storage } = make(async () => { throw new Error("no fetch"); });
  const url = new URL(await auth.startLogin());
  eq(url.origin + url.pathname, "https://accounts.spotify.com/authorize");
  eq(url.searchParams.get("client_id"), "cid");
  eq(url.searchParams.get("code_challenge_method"), "S256");
  eq(url.searchParams.get("redirect_uri"), "http://127.0.0.1:8888/");
  eq(url.searchParams.get("scope").includes("user-modify-playback-state"), true);
  eq(url.searchParams.get("state"), storage.m["auth_state"]);
  eq(!!storage.m["auth_verifier"], true);
});

test("handleCallback exchanges code and stores tokens", async () => {
  let sent;
  const { auth, storage } = make(async (url, init) => { sent = init.body.toString(); return resp(200, { access_token: "A", refresh_token: "R", expires_in: 3600 }); });
  await auth.startLogin();
  const state = storage.m["auth_state"];
  eq(await auth.handleCallback(`?code=xyz&state=${state}`), true);
  eq(sent.includes("grant_type=authorization_code") && sent.includes("code=xyz") && sent.includes("code_verifier="), true);
  eq([storage.m["access_token"], storage.m["refresh_token"]], ["A", "R"]);
  eq(await auth.getAccessToken(), "A");
});

test("handleCallback rejects state mismatch", async () => {
  const { auth } = make(async () => resp(200, {}));
  await auth.startLogin();
  eq(await auth.handleCallback("?code=xyz&state=WRONG"), false);
});

test("handleCallback with no code returns false", async () => {
  const { auth } = make(async () => resp(200, {}));
  eq(await auth.handleCallback(""), false);
});

test("getAccessToken refreshes when near expiry and keeps old refresh token if none returned", async () => {
  let t = 1000000; let calls = 0;
  const { auth, storage } = make(async (url, init) => { calls++; return resp(200, { access_token: "A2", expires_in: 3600 }); }, () => t);
  storage.setItem("access_token", "A1"); storage.setItem("refresh_token", "R1"); storage.setItem("expires_at", String(t + 30000));
  eq(await auth.getAccessToken(), "A2");
  eq([calls, storage.m["refresh_token"]], [1, "R1"]);
});

test("getAccessToken returns cached token while valid", async () => {
  let calls = 0; const t = 1000000;
  const { auth, storage } = make(async () => { calls++; return resp(200, {}); }, () => t);
  storage.setItem("access_token", "A1"); storage.setItem("refresh_token", "R1"); storage.setItem("expires_at", String(t + 600000));
  eq(await auth.getAccessToken(), "A1"); eq(calls, 0);
});

test("refresh failure clears tokens and returns null", async () => {
  const { auth, storage } = make(async () => resp(400, { error: "invalid_grant" }));
  storage.setItem("access_token", "A1"); storage.setItem("refresh_token", "R1"); storage.setItem("expires_at", "0");
  eq(await auth.getAccessToken(), null);
  eq([storage.getItem("access_token"), storage.getItem("refresh_token")], [null, null]);
});

test("no tokens means not logged in", async () => {
  const { auth } = make(async () => resp(200, {}));
  eq(await auth.getAccessToken(), null);
});

test("force refresh ignores expiry", async () => {
  const t = 1000000;
  const { auth, storage } = make(async () => resp(200, { access_token: "A3", expires_in: 3600 }), () => t);
  storage.setItem("access_token", "A1"); storage.setItem("refresh_token", "R1"); storage.setItem("expires_at", String(t + 600000));
  eq(await auth.getAccessToken({ force: true }), "A3");
});

test("transient refresh failure (500, offline) keeps the saved login", async () => {
  for (const f of [async () => resp(500, {}), async () => { throw new Error("offline"); }]) {
    const { auth, storage } = make(f);
    storage.setItem("access_token", "A1"); storage.setItem("refresh_token", "R1"); storage.setItem("expires_at", "0");
    eq(await auth.getAccessToken(), null);
    eq(storage.getItem("refresh_token"), "R1");
  }
});
test("lastFailure reports the status", async () => {
  const { auth, storage } = make(async () => resp(400, {}));
  storage.setItem("refresh_token", "R1");
  await auth.getAccessToken(); eq(auth.lastFailure(), 400);
});

test("a login saved before the library permissions existed needs a new login", () => {
  const { auth, storage } = make(async () => resp(200, {}));
  eq(auth.hasAllScopes(), false);
  storage.setItem("scope", "user-read-playback-state user-read-currently-playing user-modify-playback-state");
  eq(auth.hasAllScopes(), false);
});
test("a fresh login has all scopes", async () => {
  const { auth, storage } = make(async () => resp(200, { access_token: "A", refresh_token: "R", expires_in: 3600 }));
  const url = new URL(await auth.startLogin());
  eq(url.searchParams.get("scope").includes("user-library-modify"), true);
  await auth.handleCallback(`?code=c&state=${storage.m["auth_state"]}`);
  eq(auth.hasAllScopes(), true);
});
