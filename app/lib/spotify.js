const BASE = "https://api.spotify.com/v1";

const dev = id => (id ? "?device_id=" + encodeURIComponent(id) : "");

export function createSpotify({ getToken, fetchFn = fetch.bind(globalThis) }) {
  async function request(method, path) {
    const token = await getToken();
    if (!token) return { status: 401, data: null };
    let res;
    try {
      res = await fetchFn(BASE + path, { method, headers: { Authorization: "Bearer " + token } });
    } catch (e) {
      return { status: 0, data: null, networkError: true };
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    const ra = res.headers.get("retry-after");
    return { status: res.status, data, retryAfterMs: ra ? Number(ra) * 1000 : undefined };
  }

  return {
    request,
    getPlayback: () => request("GET", "/me/player"),
    getQueue: () => request("GET", "/me/player/queue"),
    async getPlaylistName(id) {
      const r = await request("GET", `/playlists/${encodeURIComponent(id)}?fields=name`);
      return r.status === 200 && r.data ? r.data.name : null;
    },
    // Liked Songs (Feb 2026 library endpoints take URIs as a query parameter)
    async isSaved(uri) {
      const r = await request("GET", "/me/library/contains?uris=" + encodeURIComponent(uri));
      return r.status === 200 && Array.isArray(r.data) ? r.data[0] === true : null;
    },
    save: uri => request("PUT", "/me/library?uris=" + encodeURIComponent(uri)),
    unsave: uri => request("DELETE", "/me/library?uris=" + encodeURIComponent(uri)),
    pause: deviceId => request("PUT", "/me/player/pause" + dev(deviceId)),
    play: deviceId => request("PUT", "/me/player/play" + dev(deviceId)),
    next: deviceId => request("POST", "/me/player/next" + dev(deviceId)),
    previous: deviceId => request("POST", "/me/player/previous" + dev(deviceId)),
  };
}
