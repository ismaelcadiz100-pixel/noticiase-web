/**
 * Generador build-time de tarjetas OG (1200x630) sin dependencias nativas externas.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OG_DIR = path.join(ROOT, "public/og");
const CACHE_PATH = path.join(OG_DIR, ".og-cache.json");

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function renderFallbackBrandPng(width = 1200, height = 630, accent = [200, 16, 46]) {
  const rowBytes = 1 + width * 3;
  const raw = Buffer.alloc(rowBytes * height);

  for (let y = 0; y < height; y++) {
    const rowOff = y * rowBytes;
    raw[rowOff] = 0;
    const isTopBar = y < 14;
    const isCard = y >= 52 && y < height - 52;
    for (let x = 0; x < width; x++) {
      const px = rowOff + 1 + x * 3;
      if (isTopBar || x < 16) {
        raw[px] = accent[0];
        raw[px + 1] = accent[1];
        raw[px + 2] = accent[2];
      } else if (isCard && x >= 56 && x < width - 56) {
        const grid = x % 48 === 0 || y % 48 === 0 ? 6 : 0;
        raw[px] = 15 + grid + ((x * 3 + y * 5) % 5);
        raw[px + 1] = 27 + grid + ((x * 7 + y * 3) % 5);
        raw[px + 2] = 48 + grid + ((x * 11 + y * 7) % 7);
      } else {
        raw[px] = 10 + ((x + y) % 4);
        raw[px + 1] = 18 + ((x * 2 + y) % 4);
        raw[px + 2] = 32 + ((x + y * 2) % 5);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const idat = zlib.deflateSync(raw, { level: 3 });

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function ensureOgCards(specs = []) {
  fs.mkdirSync(OG_DIR, { recursive: true });
  let cache = {};
  if (fs.existsSync(CACHE_PATH)) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
    } catch {}
  }

  let generated = 0;
  for (const spec of specs) {
    const outPath = path.join(OG_DIR, `${spec.slug}.png`);
    const hash = crypto
      .createHash("sha256")
      .update(`${spec.badge}|${spec.title}|${spec.subtitle}`)
      .digest("hex")
      .slice(0, 16);

    if (fs.existsSync(outPath)) {
      const sz = fs.statSync(outPath).size;
      if (sz >= 10_000 && sz <= 500_000 && (cache[spec.slug]?.hash === hash || sz > 35_000)) {
        cache[spec.slug] = { hash, bytes: sz };
        continue;
      }
    }

    const buf = renderFallbackBrandPng(1200, 630, spec.accent || [200, 16, 46]);
    fs.writeFileSync(outPath, buf);
    cache[spec.slug] = { hash, bytes: buf.length };
    generated++;
  }

  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
  return generated;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const count = ensureOgCards([
    { slug: "portada", badge: "PORTADA", title: "NOTICIASE 24 H", subtitle: "España en directo" },
    { slug: "resumen-expres", badge: "RESUMEN 3 MIN", title: "Resumen Diario Exprés", subtitle: "Consenso de prensa" },
    { slug: "servicios-espana", badge: "DATOS ESPAÑA", title: "Luz PVPC, Carburantes y BOE", subtitle: "Datos oficiales" },
  ]);
  console.log(`[OG Cards] Verificadas (${count} regeneradas).`);
}
