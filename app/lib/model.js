// Pure functions: turn Spotify API responses into what the screen shows.

export function viewModel(pb) {
  const item = pb && pb.item;
  if (!item) return { state: "idle" };
  const imgs = (item.album && item.album.images) || (item.show && item.show.images) || [];
  const biggest = imgs.slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  return {
    state: pb.is_playing ? "playing" : "paused",
    title: item.name,
    artists: item.artists ? item.artists.map(a => a.name).join(", ") : (item.show ? item.show.name : ""),
    album: item.album ? item.album.name : null,
    art: biggest ? biggest.url : null,
    durationMs: item.duration_ms,
    progressMs: pb.progress_ms || 0,
    isPlaying: !!pb.is_playing,
    deviceName: pb.device ? pb.device.name : null,
  };
}

export function parsePlaylistId(uri) {
  const m = /^spotify:playlist:(.+)$/.exec(uri || "");
  return m ? m[1] : null;
}

// What to show where the playlist name goes. label is null when there is nothing to show.
export function contextInfo(pb, playlistName) {
  const type = pb && pb.context && pb.context.type;
  const item = pb && pb.item;
  if (type === "playlist") return { kind: "playlist", label: playlistName || null };
  if (type === "album") return { kind: "album", label: (item && item.album && item.album.name) || null };
  if (type === "artist") return { kind: "artist", label: (item && item.artists && item.artists[0] && item.artists[0].name) || null };
  return { kind: "none", label: null };
}

export function queueView(q, limit = 10) {
  const list = (q && q.queue) || [];
  return list.slice(0, limit).map(t => ({
    title: t.name,
    artists: t.artists ? t.artists.map(a => a.name).join(", ") : (t.show ? t.show.name : ""),
  }));
}

export function interpolateProgress({ progressMs, fetchedAt, now, isPlaying, durationMs }) {
  if (!isPlaying) return progressMs;
  return Math.min(durationMs, progressMs + Math.max(0, now - fetchedAt));
}

export function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Playback on any other device (phone, laptop...) counts as "nothing playing here".
export function forDevice(pb, deviceName) {
  return pb && pb.device && pb.device.name === deviceName ? pb : null;
}
