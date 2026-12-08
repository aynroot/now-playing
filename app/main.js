import { CLIENT_ID, DEVICE_NAME } from "./config.js";
import { createAuth } from "./lib/auth.js";
import { createSpotify } from "./lib/spotify.js";
import { createPoller } from "./lib/poller.js";
import { ICON } from "./lib/icons.js";
import { accentFromPixels, forDevice, viewModel, contextInfo, queueView, interpolateProgress, formatTime, parsePlaylistId } from "./lib/model.js";

const $ = id => document.getElementById(id);
const QUEUE_LIMIT = 20; // all Spotify returns
const redirectUri = location.origin + location.pathname; // register exactly this in the Spotify dashboard

const auth = createAuth({ clientId: CLIENT_ID, redirectUri, storage: localStorage });
const spotify = createSpotify({ getToken: () => auth.getAccessToken() });

const state = {
  vm: null, pb: null, fetchedAt: 0, lastVm: null, trackId: null,
  queue: [], rawQueue: [], liked: new Map(), likeClicks: 0, controlSeq: 0, playlistNames: new Map(), loggedIn: false,
};

// ---------- screens ----------
function showLogin(msg, label = "Log in with Spotify") {
  state.loggedIn = false; poller.stop();
  $("dash").hidden = true; $("login").hidden = false;
  $("login-btn").textContent = label; $("login-msg").textContent = msg || "";
}
function showDash() { $("login").hidden = true; $("dash").hidden = false; }

function setStatus(text, isError = false) { $("status").textContent = text; $("status").className = isError ? "error" : ""; }

// ---------- rendering ----------
function render() {
  const vm = state.vm && state.vm.state !== "idle" ? state.vm : null;
  if (vm) state.lastVm = vm;
  const shown = vm || state.lastVm;
  $("dash").classList.toggle("idle", !vm);
  if (shown) {
    $("title").textContent = vm ? shown.title : "Nothing playing on " + DEVICE_NAME;
    $("artists").textContent = vm ? shown.artists : shown.title + " · " + shown.artists;
    $("device").textContent = vm && shown.deviceName ? "on " + shown.deviceName : "";
    $("art").src = shown.art || "";
    $("dur").textContent = formatTime(shown.durationMs);
  } else {
    $("title").textContent = "Nothing playing on " + DEVICE_NAME; $("artists").textContent = ""; $("device").textContent = "";
    $("art").removeAttribute("src"); $("dur").textContent = "0:00";
  }
  const ctx = vm ? contextInfo(state.pb, state.playlistNames.get(state.pb.context && state.pb.context.uri)) : { label: null };
  $("context").textContent = ctx.label || "";
  $("toggle").innerHTML = vm && vm.isPlaying ? ICON.pause : ICON.play;
  for (const id of ["prev", "toggle", "next"]) $(id).disabled = !vm;
  renderLike(vm);
  renderProgress();
  $("queue-wrap").hidden = !(vm && state.queue.length);
  const next = vm && state.queue[0];
  $("upnext").hidden = !next;
  $("upnext-title").textContent = next ? next.title : "";
  $("upnext-artists").textContent = next ? next.artists : "";
  // only touch src when it changes, so the cover doesn't reload on every poll
  const art = (next && next.artLarge) || null;
  if ($("upnext-art").getAttribute("src") !== art) {
    if (art) $("upnext-art").src = art; else $("upnext-art").removeAttribute("src");
  }
  if (!next) openQueue(false);
  renderQueue();
}

let shownQueue = "";
function renderQueue() {
  const key = JSON.stringify(state.queue);
  if (key === shownQueue) return;
  shownQueue = key;
  const ql = $("queue"); ql.textContent = "";
  for (const q of state.queue) {
    const li = document.createElement("li");
    const img = document.createElement("img"); img.className = "th"; img.alt = ""; img.loading = "lazy";
    if (q.art) img.src = q.art;
    const text = document.createElement("div"); text.className = "tx";
    const t = document.createElement("div"); t.className = "t"; t.textContent = q.title;
    const a = document.createElement("div"); a.className = "a"; a.textContent = q.artists;
    text.append(t, a); li.append(img, text); ql.append(li);
  }
}

function renderLike(vm) {
  const uri = vm && vm.likeUri;
  const liked = uri ? state.liked.get(uri) : undefined;
  const b = $("like");
  b.hidden = !uri;
  b.disabled = liked === undefined; // not known yet
  b.classList.toggle("liked", liked === true);
  b.innerHTML = liked ? ICON.added : ICON.add;
  b.setAttribute("aria-label", liked ? "Remove from Liked Songs" : "Add to Liked Songs");
}

function renderProgress() {
  const vm = state.vm;
  if (!vm || vm.state === "idle") { $("fill").style.width = "0%"; $("pos").textContent = "0:00"; return; }
  const p = interpolateProgress({ progressMs: vm.progressMs, fetchedAt: state.fetchedAt, now: Date.now(), isPlaying: vm.isPlaying, durationMs: vm.durationMs });
  $("fill").style.width = (vm.durationMs ? (p / vm.durationMs) * 100 : 0) + "%";
  $("pos").textContent = formatTime(p);
}
setInterval(renderProgress, 250);

// ---------- data ----------
async function refreshQueue() {
  const r = await spotify.getQueue();
  if (r.status === 200) { state.rawQueue = (r.data && r.data.queue) || []; state.queue = queueView(r.data, QUEUE_LIMIT); render(); }
}

async function refreshLiked(uri) {
  const clicks = state.likeClicks;
  const saved = await spotify.isSaved(uri);
  // ignore the answer if the button was tapped meanwhile
  if (saved !== null && clicks === state.likeClicks) { state.liked.set(uri, saved); render(); }
}

async function ensurePlaylistName(pb) {
  const uri = pb.context && pb.context.type === "playlist" ? pb.context.uri : null;
  if (!uri || state.playlistNames.has(uri)) return;
  state.playlistNames.set(uri, null); // negative-cache so failures are not retried every poll
  const name = await spotify.getPlaylistName(parsePlaylistId(uri));
  state.playlistNames.set(uri, name);
  render();
}

async function tick() {
  const seq = state.controlSeq;
  let r = await spotify.getPlayback();
  if (r.status === 401) {
    const t = await auth.getAccessToken({ force: true });
    if (!t) { showLogin("Session expired.", "Log in again"); return {}; }
    r = await spotify.getPlayback();
  }
  if (r.status === 429) { setStatus("Rate limited, waiting…"); return { retryAfterMs: r.retryAfterMs || 5000 }; }
  if (r.status === 0 || r.status >= 500 || r.status === 401) { setStatus("Reconnecting…"); return { error: true }; }
  if (r.status !== 200 && r.status !== 204) { setStatus("Spotify error " + r.status, true); return { error: true }; }

  // A control was pressed while this request was in flight: its answer may be stale. Poll again shortly.
  if (seq !== state.controlSeq) return { retryAfterMs: 400 };

  setStatus("");
  const pb = forDevice(r.data, DEVICE_NAME);
  state.fetchedAt = Date.now();
  state.pb = pb;
  state.vm = viewModel(pb);
  const id = pb && pb.item ? pb.item.id : null;
  if (id !== state.trackId) {
    state.trackId = id;
    if (state.vm.likeUri) refreshLiked(state.vm.likeUri); // re-checked per track: it may change on the phone
    if (id) refreshQueue(); else { state.queue = []; state.rawQueue = []; }
  }
  if (pb) ensurePlaylistName(pb);
  render();
  return {};
}

const poller = createPoller({ tick, intervalMs: 3000, isVisible: () => !document.hidden });

// ---------- controls ----------
// Spotify takes a moment to reflect a command, so: update the screen at once, then poll a few times shortly after.
async function control(fn, optimistic) {
  state.controlSeq++;
  if (optimistic) { optimistic(); render(); }
  const deviceId = state.pb && state.pb.device ? state.pb.device.id : undefined;
  const r = await fn(deviceId);
  if (r.status >= 400 || r.status === 0) {
    setStatus(r.status === 403 ? "Control not allowed on this device" : "Command failed (" + r.status + ")", true);
    setTimeout(() => setStatus(""), 4000);
  }
  state.controlSeq++;
  for (const ms of [400, 1200, 2500]) setTimeout(() => poller.trigger(), ms);
}
$("toggle").onclick = () => {
  const playing = state.vm && state.vm.isPlaying;
  control(playing ? spotify.pause : spotify.play, () => {
    // freeze/unfreeze progress from where it visibly is now
    const now = interpolateProgress({ progressMs: state.vm.progressMs, fetchedAt: state.fetchedAt, now: Date.now(), isPlaying: state.vm.isPlaying, durationMs: state.vm.durationMs });
    state.vm = { ...state.vm, isPlaying: !playing, state: playing ? "paused" : "playing", progressMs: now };
    state.fetchedAt = Date.now();
  });
};
$("next").onclick = () => control(spotify.next, () => {
  const n = state.rawQueue[0];
  if (!n || !state.vm) return;
  // Show the next queued track immediately; the real poll confirms it.
  state.vm = { ...viewModel({ is_playing: true, progress_ms: 0, item: n, device: state.pb && state.pb.device }) };
  state.fetchedAt = Date.now();
  state.rawQueue = state.rawQueue.slice(1); state.queue = queueView({ queue: state.rawQueue }, QUEUE_LIMIT);
});
$("prev").onclick = () => control(spotify.previous, () => {
  if (!state.vm) return;
  state.vm = { ...state.vm, progressMs: 0 }; state.fetchedAt = Date.now(); // previous restarts or goes back; progress resets either way
});

$("prev").innerHTML = ICON.prev; $("next").innerHTML = ICON.next; $("toggle").innerHTML = ICON.play;

$("like").onclick = async () => {
  const uri = state.vm && state.vm.likeUri;
  if (!uri || !state.liked.has(uri)) return;
  const was = state.liked.get(uri);
  state.likeClicks++;
  state.liked.set(uri, !was); render();
  const r = await (was ? spotify.unsave(uri) : spotify.save(uri));
  if (r.status < 200 || r.status >= 300) {
    state.liked.set(uri, was); render();
    setStatus("Could not update Liked Songs (" + r.status + ")", true);
    setTimeout(() => setStatus(""), 4000);
  }
};

// ---------- layout ----------
// Two layouts being compared: queue at the side (default), or tucked into a slide-in panel. The choice is remembered on this device.
function openQueue(open) {
  if (open) $("queue-wrap").scrollTop = 0;
  $("queue-wrap").classList.toggle("open", open);
}
const setLayout = drawer => { $("dash").classList.toggle("drawer", drawer); openQueue(false); };
const saved = localStorage.getItem("layout");
setLayout(!!saved && saved !== "side"); // any other value, including the earlier "below", means the second layout
$("layout").onclick = () => {
  const drawer = !$("dash").classList.contains("drawer");
  localStorage.setItem("layout", drawer ? "drawer" : "side");
  setLayout(drawer);
};
$("upnext").onclick = () => openQueue(!$("queue-wrap").classList.contains("open"));
$("close").onclick = () => openQueue(false);
// A tap anywhere else closes the panel too.
$("dash").addEventListener("click", e => {
  if (!$("queue-wrap").contains(e.target) && !$("upnext").contains(e.target)) openQueue(false);
});

// ---------- boot ----------
$("login-btn").onclick = async () => { location.href = await auth.startLogin(); };

document.addEventListener("visibilitychange", () => { if (state.loggedIn) poller.visibilityChanged(); wakeLock(); });

let lock = null;
async function wakeLock() {
  try { if ("wakeLock" in navigator && !document.hidden && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch (e) { /* optional */ }
}

async function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get("error")) { history.replaceState({}, "", location.pathname); return showLogin("Login was cancelled."); }
  if (q.has("code")) {
    const ok = await auth.handleCallback(location.search);
    history.replaceState({}, "", location.pathname);
    if (!ok) return showLogin("Login failed, try again.");
  }
  if (!(await auth.getAccessToken())) {
    const f = auth.lastFailure();
    const why = f === null ? "" : f === 0 ? "Could not reach Spotify. Reload to retry." : "Saved login was rejected (" + f + ").";
    return showLogin(why, localStorage.getItem("had_login") ? "Log in again" : "Log in with Spotify");
  }
  if (!auth.hasAllScopes()) return showLogin("Log in once more to allow adding to Liked Songs.", "Log in again");
  localStorage.setItem("had_login", "1");
  state.loggedIn = true; showDash(); wakeLock();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // ask the browser not to evict our token
  poller.start();
}
boot();

// ---------- look & feel ----------
// Accent colour follows the cover art (if the image host allows pixel access; otherwise the default stays).
$("art").addEventListener("load", () => {
  try {
    const c = document.createElement("canvas"); c.width = c.height = 16;
    const ctx = c.getContext("2d"); ctx.drawImage($("art"), 0, 0, 16, 16);
    const accent = accentFromPixels(ctx.getImageData(0, 0, 16, 16).data);
    if (accent) document.documentElement.style.setProperty("--accent", accent);
  } catch (e) { /* tainted canvas: keep default accent */ }
});

// Idle clock
const tickClock = () => { $("clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
tickClock(); setInterval(tickClock, 1000);

// Nudge the layout a few pixels now and then (burn-in guard)
setInterval(() => {
  const r = () => Math.round((Math.random() * 2 - 1) * 6);
  // left/top rather than transform, so the fixed clock and buttons stay put while the page is scrolled
  Object.assign($("dash").style, { left: r() + "px", top: r() + "px" });
}, 3 * 60 * 1000);

// Screen wake lock is best effort and may need a tap on iOS; the iPad's Auto-Lock setting is the reliable fix.
document.addEventListener("pointerdown", () => wakeLock(), { once: true });
