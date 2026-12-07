// Minimal browser test runner (no Node available). Results are rendered into the page.
const tests = [];
export const test = (name, fn) => tests.push({ name, fn });
export const eq = (a, b, msg = "") => {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error(`${msg} expected ${y} got ${x}`);
};
export async function run() {
  let pass = 0; const out = [];
  for (const t of tests) {
    try { await t.fn(); pass++; out.push(`PASS ${t.name}`); }
    catch (e) { out.push(`FAIL ${t.name}: ${e.message}`); }
  }
  const summary = `RESULT ${pass}/${tests.length}`;
  document.body.innerHTML = `<pre id="out">${[...out, summary].join("\n")}</pre>`;
  document.title = summary;
}
