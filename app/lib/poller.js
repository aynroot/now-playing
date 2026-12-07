export const MAX_BACKOFF_MS = 30000;
export const nextBackoff = prev => Math.min(MAX_BACKOFF_MS, prev ? prev * 2 : 1000);

// tick() returns { error?: bool, retryAfterMs?: number }. The poller decides when the next tick happens.
export function createPoller({ tick, intervalMs = 3000, isVisible = () => true,
                               setTimeoutFn = setTimeout.bind(globalThis), clearTimeoutFn = clearTimeout.bind(globalThis) }) {
  let timer = null, running = false, backoff = 0, busy = false;

  const cancel = () => { if (timer !== null) { clearTimeoutFn(timer); timer = null; } };

  async function run() {
    cancel();
    if (!running || !isVisible() || busy) return;
    busy = true;
    let r;
    try { r = (await tick()) || {}; } catch (e) { r = { error: true }; }
    busy = false;
    if (!running) return;
    let delay;
    if (r.retryAfterMs) delay = r.retryAfterMs;
    else if (r.error) { backoff = nextBackoff(backoff); delay = backoff; }
    else { backoff = 0; delay = intervalMs; }
    if (isVisible()) timer = setTimeoutFn(run, delay);
  }

  return {
    start() { running = true; return run(); },
    stop() { running = false; cancel(); },
    trigger: run,
    visibilityChanged() { return isVisible() ? run() : (cancel(), Promise.resolve()); },
  };
}
