import test from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";

const ficheros = execSync("git ls-files", { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\n").filter((f) => f && !/\.(png|jpe?g|webp|gif|ico|zip|woff2?|pdf)$/i.test(f) && !f.startsWith("public/data/") && !f.startsWith("package-lock") && !f.endsWith(".test.mjs"));

const PATRONES = {
  "clave privada": /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  "token de GitHub": /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  "token fino de GitHub": /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  "clave de AWS": /\bAKIA[0-9A-Z]{16}\b/,
  "clave de Google": /\bAIza[0-9A-Za-z_-]{35}\b/,
  "token de Slack": /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/,
  "clave sk- de API": /\bsk-[A-Za-z0-9]{32,}\b/,
  "token de Cloudflare asignado": /CLOUDFLARE_API_TOKEN\s*[:=]\s*["']?[A-Za-z0-9_-]{30,}/,
  "NIF/DNI asignado a TITULAR": /TITULAR_(?:NIF|DOMICILIO)\s*[:=]\s*["'][^"']{4,}["']/,
};

test("ningún fichero versionado contiene secretos ni datos personales del titular", () => {
  const hallazgos = [];
  for (const f of ficheros) {
    let txt;
    try { txt = fs.readFileSync(f, "utf8"); } catch { continue; }
    for (const [nombre, re] of Object.entries(PATRONES)) if (re.test(txt)) hallazgos.push(`${f}: ${nombre}`);
  }
  assert.deepEqual(hallazgos, []);
});

test("no se versionan ficheros de entorno ni claves", () => {
  const malos = execSync("git ls-files", { encoding: "utf8" }).split("\n").filter((f) => /(^|\/)\.env(\.|$)|\.pem$|\.p12$|id_rsa/.test(f) && !/\.example$/.test(f));
  assert.deepEqual(malos, []);
});
