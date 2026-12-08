import { test, eq } from "./runner.js";
import { createSpotify } from "/lib/spotify.js";

const resp = (status, body, headers = {}) => ({ status, ok: status < 400, headers: { get: k => headers[k.toLowerCase()] ?? null }, text: async () => (body === undefined ? "" : JSON.stringify(body)) });
function make(fn) { const calls = []; const sp = createSpotify({ getToken: async () => "TOK", fetchFn: async (u, i) => { calls.push([u, i]); return fn(u, i); } }); return { sp, calls }; }

test("getPlayback sends bearer token and parses JSON", async () => {
  const { sp, calls } = make(() => resp(200, { is_playing: true }));
  const r = await sp.getPlayback();
  eq([r.status, r.data], [200, { is_playing: true }]);
  eq([calls[0][0], calls[0][1].headers.Authorization], ["https://api.spotify.com/v1/me/player", "Bearer TOK"]);
});
test("204 gives null data", async () => { const { sp } = make(() => resp(204)); const r = await sp.getPlayback(); eq([r.status, r.data], [204, null]); });
test("429 exposes Retry-After in ms", async () => { const { sp } = make(() => resp(429, {}, { "retry-after": "7" })); const r = await sp.getPlayback(); eq([r.status, r.retryAfterMs], [429, 7000]); });
test("no token gives status 401 without fetching", async () => {
  let called = false;
  const sp = createSpotify({ getToken: async () => null, fetchFn: async () => { called = true; return resp(200, {}); } });
  const r = await sp.getPlayback(); eq([r.status, called], [401, false]);
});
test("getPlaylistName returns name, or null on 404", async () => {
  const ok = make(() => resp(200, { name: "Mix" })); eq(await ok.sp.getPlaylistName("abc"), "Mix");
  eq(ok.calls[0][0], "https://api.spotify.com/v1/playlists/abc?fields=name");
  const bad = make(() => resp(404, { error: {} })); eq(await bad.sp.getPlaylistName("abc"), null);
});
test("controls use correct verbs and paths", async () => {
  const { sp, calls } = make(() => resp(204));
  await sp.pause(); await sp.play(); await sp.next(); await sp.previous();
  eq(calls.map(c => [c[1].method, c[0].replace("https://api.spotify.com/v1", "")]),
     [["PUT", "/me/player/pause"], ["PUT", "/me/player/play"], ["POST", "/me/player/next"], ["POST", "/me/player/previous"]]);
});

test("controls can target a device_id", async () => {
  const { sp, calls } = make(() => resp(204));
  await sp.pause("abc 1"); await sp.next("abc 1");
  eq(calls.map(c => c[0].replace("https://api.spotify.com/v1", "")), ["/me/player/pause?device_id=abc%201", "/me/player/next?device_id=abc%201"]);
});

test("liked songs: check, save, remove use /me/library with URIs in the query", async () => {
  const { sp, calls } = make((u, i) => (u.includes("contains") ? resp(200, [true]) : resp(200)));
  eq(await sp.isSaved("spotify:track:abc"), true);
  await sp.save("spotify:track:abc"); await sp.unsave("spotify:track:abc");
  eq(calls.map(c => [c[1].method, c[0].replace("https://api.spotify.com/v1", "")]), [
    ["GET", "/me/library/contains?uris=spotify%3Atrack%3Aabc"],
    ["PUT", "/me/library?uris=spotify%3Atrack%3Aabc"],
    ["DELETE", "/me/library?uris=spotify%3Atrack%3Aabc"]]);
});
test("isSaved is null when the check fails", async () => { const { sp } = make(() => resp(403, {})); eq(await sp.isSaved("spotify:track:a"), null); });
