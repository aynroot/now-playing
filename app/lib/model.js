// Pure functions: turn Spotify API responses into what the screen shows.

export function viewModel(pb) {
  const item = pb && pb.item;
  if (!item) return { state: "idle" };
  const imgs = (item.album && item.album.images) || (item.show && item.show.images) || [];
  const biggest = imgs.slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  return {
    state: pb.is_playing ? "playing" : "paused",
    title: item.name,
    // only real tracks can be liked (not episodes or local files)
    likeUri: item.uri && item.uri.startsWith("spotify:track:") ? item.uri : null,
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

// Smallest image that is at least `min` px wide (thumbnails should not download the 640px cover).
function thumb(images, min = 64) {
  const imgs = (images || []).slice().sort((a, b) => (a.width || 0) - (b.width || 0));
  const pick = imgs.find(i => (i.width || 0) >= min) || imgs[imgs.length - 1];
  return pick ? pick.url : null;
}

export function queueView(q, limit = 20) { // 20 is all Spotify returns
  const list = (q && q.queue) || [];
  return list.slice(0, limit).map(t => ({
    title: t.name,
    art: thumb((t.album && t.album.images) || (t.show && t.show.images)),
    artLarge: thumb((t.album && t.album.images) || (t.show && t.show.images), 160), // for the bigger "Next" cover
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

// Average colour of RGBA pixel data -> a readable accent (keeps the hue, fixes saturation/lightness).
export function accentFromPixels(data) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) continue; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  if (!n) return null;
  r /= n * 255; g /= n * 255; b /= n * 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h = Math.round(((h * 60) + 360) % 360);
  }
  const l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const sat = Math.round(Math.min(0.8, Math.max(0.35, s)) * 100);
  return `hsl(${h} ${sat}% 62%)`;
}
