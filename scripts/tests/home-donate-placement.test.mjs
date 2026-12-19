import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shouldRenderTrailingDonate } from "../../src/lib/homeLayout.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("la portada no duplica el bloque de apoyo cuando la densidad revista ya lo insertó", () => {
  assert.equal(shouldRenderTrailingDonate("magazine", 11), true);
  assert.equal(shouldRenderTrailingDonate("magazine", 12), false);
  assert.equal(shouldRenderTrailingDonate("magazine", 14), false);
});

test("la portada añade un único bloque final cuando la inserción intermedia no se alcanza", () => {
  assert.equal(shouldRenderTrailingDonate("compact", 14), true);
  assert.equal(shouldRenderTrailingDonate("compact", 15), false);
  assert.equal(shouldRenderTrailingDonate("grid", 14), true);
  assert.equal(shouldRenderTrailingDonate("grid", 15), false);
});

test("las instancias del bloque de apoyo tienen identificadores DOM únicos", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  const home = read("src/pages/Home.jsx");
  assert.match(home, /shouldRenderTrailingDonate\(prefs\.density, feedItems\.length\)/);
  assert.doesNotMatch(home, /feedItems\.length <= 14 && <CoffeeDonateInline \/>/);
  assert.match(component, /useId/);
  assert.match(component, /donate-button-container-\$\{/);
  assert.match(component, /donate-button-\$\{/);
  assert.match(component, /Aportaciones temporalmente pausadas/);
  assert.match(component, /aria-disabled="true"/);
  assert.match(read("src/config/site.js"), /paypalDonationsEnabled:\s*true/);
});

test("la portada distingue una edición caducada de un filtro sin resultados", () => {
  const home = read("src/pages/Home.jsx");
  assert.match(home, /snapshotStale\s*\?/);
  assert.match(home, /Volver a comprobar actualidad/);
  assert.match(home, /No hay noticias que coincidan con este filtro/);
});

test("las páginas de sección respetan la ventana activa de 3 meses y cargan días anteriores del archivo", () => {
  const section = read("src/pages/SectionPage.jsx");
  assert.match(section, /filterFreshNewsItems\(sectionData\)/);
  assert.match(section, /label: "3 meses"/);
  assert.match(section, /Cargar días anteriores \(hasta 3 meses\)/);
  assert.match(section, /filterFreshNewsItems\(lists\.flat\(\)\)/);
  assert.doesNotMatch(section, /label: "30 días"/);
  assert.match(section, /noindex: !currentSectionFresh \|\| currentItems\.length === 0/);
});
