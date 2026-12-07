import { test, eq } from "./runner.js";
import { createPoller, nextBackoff } from "/lib/poller.js";

function fakeTimers() {
  let id = 0; const pending = new Map();
  return { pending,
    setTimeoutFn: (fn, ms) => { pending.set(++id, { fn, ms }); return id; },
    clearTimeoutFn: i => pending.delete(i),
    fire() { const [i, t] = [...pending][0]; pending.delete(i); return t.fn(); },
    delays: () => [...pending.values()].map(t => t.ms) };
}

test("nextBackoff doubles to a 30s cap", () => eq([nextBackoff(0), nextBackoff(1000), nextBackoff(20000), nextBackoff(30000)], [1000, 2000, 30000, 30000]));

test("polls immediately then every interval", async () => {
  const f = fakeTimers(); let n = 0;
  const p = createPoller({ tick: async () => { n++; return {}; }, intervalMs: 3000, isVisible: () => true, ...f });
  await p.start(); eq(n, 1); eq(f.delays(), [3000]);
  await f.fire(); eq(n, 2);
});
test("errors back off, success resets", async () => {
  const f = fakeTimers(); const results = [{ error: true }, { error: true }, {}];
  const p = createPoller({ tick: async () => results.shift(), intervalMs: 3000, isVisible: () => true, ...f });
  await p.start(); eq(f.delays(), [1000]);
  await f.fire(); eq(f.delays(), [2000]);
  await f.fire(); eq(f.delays(), [3000]);
});
test("honours retryAfterMs", async () => {
  const f = fakeTimers();
  const p = createPoller({ tick: async () => ({ retryAfterMs: 9000 }), intervalMs: 3000, isVisible: () => true, ...f });
  await p.start(); eq(f.delays(), [9000]);
});
test("hidden tab schedules nothing; becoming visible polls immediately", async () => {
  const f = fakeTimers(); let vis = false; let n = 0;
  const p = createPoller({ tick: async () => { n++; return {}; }, intervalMs: 3000, isVisible: () => vis, ...f });
  await p.start(); eq([n, f.delays()], [0, []]);
  vis = true; await p.visibilityChanged(); eq(n, 1); eq(f.delays(), [3000]);
});
test("stop cancels the schedule", async () => {
  const f = fakeTimers();
  const p = createPoller({ tick: async () => ({}), intervalMs: 3000, isVisible: () => true, ...f });
  await p.start(); p.stop(); eq(f.delays(), []);
});
test("trigger polls now and reschedules once", async () => {
  const f = fakeTimers(); let n = 0;
  const p = createPoller({ tick: async () => { n++; return {}; }, intervalMs: 3000, isVisible: () => true, ...f });
  await p.start(); await p.trigger(); eq(n, 2); eq(f.delays(), [3000]);
});
