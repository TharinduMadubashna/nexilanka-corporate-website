// NEX-WEB-001 route + API audit. Read-only: GET/POST against a running server only.
// Usage: node scripts/qa/route-audit.mjs [baseUrl]
// Exit code 0 only when every required check passes.

const BASE = process.argv[2] || "http://127.0.0.1:3001";

const results = [];
function record(group, name, ok, detail) {
  results.push({ group, name, ok, detail });
  const tag = ok ? "PASS" : "FAIL";
  console.log(`${tag}  ${group.padEnd(9)} ${name}${detail ? "  " + detail : ""}`);
}

async function probe(path, init = {}) {
  const started = Date.now();
  try {
    const res = await fetch(BASE + path, { redirect: "manual", ...init });
    const body = await res.text();
    return { status: res.status, body, ms: Date.now() - started, headers: res.headers };
  } catch (err) {
    return { status: 0, body: "", ms: Date.now() - started, error: err.message };
  }
}

// 1. Server alive
const home = await probe("/");
record("server", "GET /", home.status === 200, `status=${home.status} ${home.ms}ms`);
if (home.status !== 200) {
  console.log("\nServer not responding. Aborting.");
  process.exit(2);
}

// 2. Sitemap
const sm = await probe("/sitemap.xml");
record("seo", "GET /sitemap.xml", sm.status === 200, `status=${sm.status}`);
const urls = [...sm.body.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
record("seo", "sitemap url count", urls.length === 27, `count=${urls.length} (expected 27)`);

// 3. Every sitemap URL must answer 200
let sitemapFails = 0;
for (const raw of urls) {
  const path = raw.startsWith("http") ? new URL(raw).pathname : raw;
  const r = await probe(path);
  if (r.status !== 200) sitemapFails++;
  record("url", path, r.status === 200, `status=${r.status} ${r.ms}ms`);
}
record("url", "all sitemap urls 200", sitemapFails === 0, `${urls.length - sitemapFails}/${urls.length}`);

// 4. robots.txt
const rb = await probe("/robots.txt");
const robotsOk = rb.status === 200 && /Disallow:\s*\/admin/.test(rb.body) && /Disallow:\s*\/api/.test(rb.body);
record("seo", "GET /robots.txt", robotsOk, `status=${rb.status}`);

// 5. Unknown slugs must 404, not 500 or 200
for (const p of ["/services/does-not-exist-xyz", "/portfolio/does-not-exist-xyz", "/insights/does-not-exist-xyz"]) {
  const r = await probe(p);
  record("404", p, r.status === 404, `status=${r.status}`);
}

// 6. Admin pages must redirect (307/302) to login when unauthenticated, never 200 with content
for (const p of ["/admin", "/admin/pricing", "/admin/inquiries", "/admin/pages"]) {
  const r = await probe(p);
  const ok = r.status === 307 || r.status === 302 || r.status === 303;
  const leaks = r.status === 200 && /sign out|logout|dashboard/i.test(r.body);
  record("auth", p, ok && !leaks, `status=${r.status}`);
}

// 7. Public API
const ps = await probe("/api/public/settings");
record("api", "GET /api/public/settings", ps.status === 200, `status=${ps.status}`);
const psJson = (() => { try { return JSON.parse(ps.body); } catch { return null; } })();
record("api", "settings is JSON", psJson !== null, psJson ? "parsed" : "not json");

// 8. Admin API must not answer 200 unauthenticated
for (const p of ["/api/admin/pages", "/api/admin/inquiries", "/api/admin/users"]) {
  const r = await probe(p);
  record("api", `GET ${p} (no auth)`, r.status === 401 || r.status === 403, `status=${r.status}`);
}

// 9. Contact API rejects invalid payload with 400 and does not accept empty
const cEmpty = await probe("/api/contact", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: "{}",
});
record("api", "POST /api/contact empty body", cEmpty.status === 400, `status=${cEmpty.status}`);
const cBad = await probe("/api/contact", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "QA", email: "not-an-email", message: "test" }),
});
record("api", "POST /api/contact invalid email", cBad.status === 400, `status=${cBad.status}`);

// 10. HTML sanity on the home page
record("html", "single h1 on /", (home.body.match(/<h1[\s>]/gi) || []).length === 1, `h1=${(home.body.match(/<h1[\s>]/gi) || []).length}`);
record("html", "no draft content leaked", !/draft_/i.test(home.body), "");
record("html", "no placeholder text", !/\bTODO\b|lorem ipsum|coming soon/i.test(home.body), "");
record("html", "JSON-LD present", /application\/ld\+json/.test(home.body), "");

// 11. Gemini/tell-tale errors
record("html", "no stack trace in body", !/at Object\.|ReferenceError|TypeError:/i.test(home.body), "");

const fails = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length}  PASS ${results.length - fails.length}  FAIL ${fails.length}`);
if (fails.length) {
  console.log("\nFAILURES:");
  for (const f of fails) console.log(`- [${f.group}] ${f.name} ${f.detail}`);
}
process.exit(fails.length ? 1 : 0);
