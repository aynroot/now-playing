import { test, eq } from "./runner.js";
import { accentFromPixels, forDevice, viewModel, contextInfo, queueView, interpolateProgress, formatTime, parsePlaylistId } from "/lib/model.js";

const track = { name: "Suzuki", duration_ms: 200000, artists: [{ name: "Tosca" }], album: { name: "Suzuki Album", images: [{ url: "big", width: 640 }, { url: "small", width: 64 }] } };

test("viewModel: null playback is idle", () => eq(viewModel(null).state, "idle"));
test("viewModel: playing track", () => {
  const vm = viewModel({ is_playing: true, progress_ms: 5000, item: track, device: { name: "Living Room" } });
  eq([vm.state, vm.title, vm.artists, vm.art, vm.durationMs, vm.progressMs, vm.deviceName],
     ["playing", "Suzuki", "Tosca", "big", 200000, 5000, "Living Room"]);
});
test("viewModel: paused", () => eq(viewModel({ is_playing: false, progress_ms: 0, item: track }).state, "paused"));
test("viewModel: no item is idle", () => eq(viewModel({ is_playing: false, item: null }).state, "idle"));
test("viewModel: podcast episode uses show name", () => {
  const vm = viewModel({ is_playing: true, progress_ms: 1, item: { name: "Ep", duration_ms: 10, show: { name: "Pod", images: [{ url: "p" }] } } });
  eq([vm.artists, vm.art], ["Pod", "p"]);
});

test("contextInfo: playlist uses fetched name", () => eq(contextInfo({ context: { type: "playlist", uri: "spotify:playlist:abc" }, item: track }, "My Mix"), { kind: "playlist", label: "My Mix" }));
test("contextInfo: playlist without name shows nothing", () => eq(contextInfo({ context: { type: "playlist", uri: "spotify:playlist:abc" }, item: track }, null).label, null));
test("contextInfo: album uses album name", () => eq(contextInfo({ context: { type: "album" }, item: track }).label, "Suzuki Album"));
test("contextInfo: artist uses first artist", () => eq(contextInfo({ context: { type: "artist" }, item: track }).label, "Tosca"));
test("contextInfo: no context", () => eq(contextInfo({ context: null, item: track }).label, null));

test("parsePlaylistId", () => { eq(parsePlaylistId("spotify:playlist:abc"), "abc"); eq(parsePlaylistId("spotify:album:x"), null); });

test("queueView: limits to 10 and maps fields", () => {
  const q = { queue: Array.from({ length: 20 }, (_, i) => ({ name: "t" + i, artists: [{ name: "a" }, { name: "b" }] })) };
  const v = queueView(q);
  eq(v.length, 10); eq(v[0], { title: "t0", art: null, artLarge: null, artists: "a, b" });
});
test("queueView: empty / missing", () => { eq(queueView({ queue: [] }), []); eq(queueView(null), []); });

test("interpolateProgress: advances while playing", () => eq(interpolateProgress({ progressMs: 1000, fetchedAt: 0, now: 2500, isPlaying: true, durationMs: 200000 }), 3500));
test("interpolateProgress: frozen when paused", () => eq(interpolateProgress({ progressMs: 1000, fetchedAt: 0, now: 9000, isPlaying: false, durationMs: 200000 }), 1000));
test("interpolateProgress: clamps to duration", () => eq(interpolateProgress({ progressMs: 199000, fetchedAt: 0, now: 9000, isPlaying: true, durationMs: 200000 }), 200000));

test("formatTime", () => { eq(formatTime(0), "0:00"); eq(formatTime(126566), "2:06"); eq(formatTime(3600000), "60:00"); });

test("forDevice keeps playback on the chosen device", () => { const pb = { device: { name: "Living Room" } }; eq(forDevice(pb, "Living Room"), pb); });
test("forDevice drops playback on other devices or none", () => { eq(forDevice({ device: { name: "iPhone" } }, "Living Room"), null); eq(forDevice(null, "Living Room"), null); eq(forDevice({}, "Living Room"), null); });

test("accentFromPixels keeps hue of a red image", () => eq(accentFromPixels(new Uint8ClampedArray([200, 20, 20, 255, 200, 20, 20, 255])).startsWith("hsl(0 "), true));
test("accentFromPixels keeps hue of a blue image", () => eq(accentFromPixels(new Uint8ClampedArray([20, 20, 200, 255])).startsWith("hsl(240 "), true));
test("accentFromPixels: grey gets a floor on saturation", () => eq(accentFromPixels(new Uint8ClampedArray([100, 100, 100, 255])), "hsl(0 35% 62%)"));
test("accentFromPixels: all transparent gives null", () => eq(accentFromPixels(new Uint8ClampedArray([0, 0, 0, 0])), null));

test("queueView: picks the smallest image that is at least 64px", () => {
  const imgs = [{ url: "big", width: 640 }, { url: "mid", width: 300 }, { url: "tiny", width: 64 }];
  eq(queueView({ queue: [{ name: "x", artists: [], album: { images: imgs } }] })[0].art, "tiny");
  eq(queueView({ queue: [{ name: "x", artists: [], album: { images: [{ url: "only", width: 32 }] } }] })[0].art, "only");
});

test("viewModel: only tracks can be liked", () => {
  const vm = uri => viewModel({ is_playing: true, item: { ...track, uri } }).likeUri;
  eq(vm("spotify:track:abc"), "spotify:track:abc"); eq(vm("spotify:episode:x"), null); eq(vm("spotify:local:x"), null);
});
