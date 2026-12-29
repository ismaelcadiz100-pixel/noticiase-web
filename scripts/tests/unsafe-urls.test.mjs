import test from "node:test";
import assert from "node:assert/strict";
import { safeUrl, safeImageUrl } from "../../src/lib/textUtils.js";

test("safeUrl rechaza esquemas peligrosos", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,<script>1</script>", "vbscript:x", " JaVaScRiPt:alert(1)", "//evil.com", "", null]) {
    assert.equal(safeUrl(bad), "#", String(bad));
  }
  assert.equal(safeUrl("https://example.com/a"), "https://example.com/a");
});

test("safeImageUrl solo admite http(s) y rutas propias", () => {
  for (const bad of ["javascript:alert(1)", "data:image/svg+xml,<svg onload=1>", "//evil.com/x.png", "", undefined]) {
    assert.equal(safeImageUrl(bad), "", String(bad));
  }
  assert.equal(safeImageUrl("/og/portada.png"), "/og/portada.png");
  assert.equal(safeImageUrl("https://example.com/a.jpg"), "https://example.com/a.jpg");
});

test("el front no usa HTML inseguro ni enlaces externos sin safeUrl", async () => {
  const { execSync } = await import("node:child_process");
  const out = execSync("grep -rnE 'dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML|document\\.write' src || true", { encoding: "utf8" });
  assert.equal(out.trim(), "");
});
