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

test("el botón invita a un café sin anunciar un importe no confirmado", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  const legal = read("src/pages/Legal.jsx");
  assert.match(component, /<span>Donar para un café<\/span>/);
  assert.match(legal, /«Donar para un café»/);
  assert.doesNotMatch(component, /Donar \d+ ?€/);
});

test("la integración de PayPal no presenta Stripe como método activo", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  assert.doesNotMatch(component, /stripeDonateUrl|Tarjeta \/ Bizum/);
});

test("la página pública no expone un alias PayPal de respaldo innecesario", () => {
  const config = read("src/config/site.js");
  assert.doesNotMatch(config, /paypalMeUser|paypal\.me\//i);
});

test("PayPal está activado y conserva un interruptor para pausarlo", () => {
  const component = read("src/components/CoffeeDonate.jsx");
  assert.equal(SITE_CONFIG.paypalDonationsEnabled, true);
  assert.match(component, /paypalDonationsEnabled\s*===\s*true/);
  assert.match(component, /donationsEnabled\s*\?\s*\(/);
  assert.match(component, /href=\{donateHref\}/);
});
