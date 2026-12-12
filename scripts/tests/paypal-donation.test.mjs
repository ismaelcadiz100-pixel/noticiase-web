import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_CONFIG, getPayPalDonateUrl } from "../../src/config/site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("PayPal conserva el botón alojado del proyecto y no inventa un destino", () => {
  assert.equal(SITE_CONFIG.paypalHostedButtonId, "8TS2PD4ND9BSC");
  assert.equal(getPayPalDonateUrl(), "https://www.paypal.com/donate/?hosted_button_id=8TS2PD4ND9BSC");
});

test("la página no anuncia un importe ni ofrece cobros mientras PayPal está pausado", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  const legal = read("src/pages/Legal.jsx");
  assert.match(component, /aportaciones está temporalmente pausada/i);
  assert.match(component, /Apoyo temporalmente pausado/i);
  assert.match(legal, /función de aportaciones.*temporalmente desactivada/i);
  assert.match(legal, /no se muestra un enlace de cobro/i);
  assert.doesNotMatch(component, /Donar 1 € para un café/);
});

test("la integración de PayPal no presenta Stripe como método activo", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  assert.doesNotMatch(component, /stripeDonateUrl|Tarjeta \/ Bizum/);
});

test("la página pública no expone un alias PayPal de respaldo innecesario", () => {
  const config = read("src/config/site.js");
  assert.doesNotMatch(config, /paypalMeUser|paypal\.me\//i);
});

test("PayPal permanece desactivado por defecto hasta validación por un titular legalmente elegible", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  assert.equal(SITE_CONFIG.paypalDonationsEnabled, false);
  assert.match(component, /paypalDonationsEnabled\s*===\s*true/);
  assert.match(component, /aportaciones.*temporalmente pausadas/i);
  assert.match(component, /donationsEnabled\s*\?\s*\(/);
  assert.match(component, /href=\{donateHref\}/);
});
