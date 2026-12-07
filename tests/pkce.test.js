import { test, eq } from "./runner.js";
import { challengeFor, randomString } from "/lib/pkce.js";

test("challengeFor matches RFC 7636 vector", async () =>
  eq(await challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"));
test("randomString is url-safe and right length", () => {
  const s = randomString(64);
  eq(s.length, 64); eq(/^[A-Za-z0-9\-._~]+$/.test(s), true);
});
