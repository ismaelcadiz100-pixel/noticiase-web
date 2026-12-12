/**
 * Motor gratuito y deduplicado de sindicacion multicanal (Telegram + Bluesky ATProto + Mastodon) y alertas RSS.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const STATE_PATH = path.join(ROOT, "public/data/syndication-log.json");
const BSKY_CACHE = "/tmp/noticiase-bsky-jwt.json";

function loadSentIds() {
  if (!fs.existsSync(STATE_PATH)) return [];
  try {
    const d = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    return Array.isArray(d?.sentIds) ? d.sentIds : [];
  } catch {
    return [];
  }
}

function saveSentIds(ids) {
  fs.writeFileSync(
    STATE_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), sentIds: ids.slice(-120) }, null, 2)
  );
}

async function postTelegram({ token, chatId, text, url, photoUrl }) {
  if (!token || !chatId) return false;
  const endpoint = photoUrl
    ? `https://api.telegram.org/bot${token}/sendPhoto`
    : `https://api.telegram.org/bot${token}/sendMessage`;
  const payload = photoUrl
    ? {
        chat_id: chatId,
        photo: photoUrl,
        caption: text.slice(0, 1000),
        parse_mode: "HTML",
        reply_markup: url ? { inline_keyboard: [[{ text: "Leer en NOTICIASE 24 H", url }]] } : undefined,
      }
    : {
        chat_id: chatId,
        text: text.slice(0, 4000),
        parse_mode: "HTML",
        disable_web_page_preview: false,
      };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.status === 429) {
    const err = await res.json().catch(() => ({}));
    const waitSec = Number(err?.parameters?.retry_after || 3);
    await new Promise((r) => setTimeout(r, Math.min(waitSec, 10) * 1000));
  }
  return res.ok;
}

async function getBlueskySession(identifier, appPassword) {
  if (fs.existsSync(BSKY_CACHE)) {
    try {
      const cached = JSON.parse(fs.readFileSync(BSKY_CACHE, "utf8"));
      if (cached?.accessJwt && cached?.did && Date.now() - cached.savedAt < 45 * 60 * 1000) {
        return cached;
      }
    } catch {}
  }
  const res = await fetch("https://bsky.social/xrpc/com.atproto.server.createSession", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password: appPassword }),
  });
  if (!res.ok) throw new Error(`Bluesky auth HTTP ${res.status}`);
  const session = await res.json();
  fs.writeFileSync(BSKY_CACHE, JSON.stringify({ ...session, savedAt: Date.now() }));
  return session;
}

async function postBluesky({ handle, appPassword, title, description, url, localOgPath }) {
  if (!handle || !appPassword) return false;
  const session = await getBlueskySession(handle, appPassword);
  const prefix = `📰 ${title.slice(0, 210)}\n👉 `;
  const fullText = `${prefix}${url}`;

  const byteStart = Buffer.byteLength(prefix, "utf8");
  const byteEnd = byteStart + Buffer.byteLength(url, "utf8");

  let thumbBlob = undefined;
  if (localOgPath && fs.existsSync(localOgPath)) {
    const imgBytes = fs.readFileSync(localOgPath);
    if (imgBytes.length > 0 && imgBytes.length <= 1_000_000) {
      const up = await fetch("https://bsky.social/xrpc/com.atproto.repo.uploadBlob", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.accessJwt}`,
          "Content-Type": "image/png",
        },
        body: imgBytes,
      });
      if (up.ok) {
        const upJson = await up.json();
        thumbBlob = upJson?.blob;
      }
    }
  }

  const record = {
    $type: "app.bsky.feed.post",
    text: fullText,
    createdAt: new Date().toISOString(),
    langs: ["es"],
    facets: [
      {
        index: { byteStart, byteEnd },
        features: [{ $type: "app.bsky.richtext.facet#link", uri: url }],
      },
    ],
    embed: {
      $type: "app.bsky.embed.external",
      external: {
        uri: url,
        title: title.slice(0, 200),
        description: (description || title).slice(0, 280),
        ...(thumbBlob ? { thumb: thumbBlob } : {}),
      },
    },
  };

  const res = await fetch("https://bsky.social/xrpc/com.atproto.repo.createRecord", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.accessJwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ repo: session.did, collection: "app.bsky.feed.post", record }),
  });
  return res.ok;
}

async function postMastodon({ instanceUrl, accessToken, text, idempotencyKey }) {
  if (!instanceUrl || !accessToken) return false;
  const base = instanceUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}/api/v1/statuses`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ status: text.slice(0, 480), visibility: "public", language: "es" }),
  });
  return res.ok;
}

export async function runSyndicationAndAlerts({ baseUrl, expressBriefing, feedsHealth }) {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChannel = process.env.TELEGRAM_CHANNEL_ID;
  const tgAdmin = process.env.TELEGRAM_ADMIN_CHAT_ID || tgChannel;

  if (tgToken && tgAdmin && feedsHealth?.alertTriggered) {
    await postTelegram({
      token: tgToken,
      chatId: tgAdmin,
      text: `⚠️ <b>ALERTA SALUD RSS · NOTICIASE 24 H</b>\nFuentes operativas: ${feedsHealth.feedsOk}/${feedsHealth.feedsTotal} (fallo ${(feedsHealth.failureRatio * 100).toFixed(1)}%).`,
    }).catch(() => {});
  }

  if (!expressBriefing) return;
  const editionKey = `expres-${(expressBriefing.updatedAt || "").slice(0, 10)}`;
  const sentIds = loadSentIds();
  if (sentIds.includes(editionKey)) return;

  const targetUrl = `${baseUrl}/resumen-expres?utm_source=social&utm_medium=auto&utm_campaign=expres`;
  const title = `NOTICIASE 24 H · ${expressBriefing.edition || "Resumen Diario Exprés"}`;
  const kpis = expressBriefing.kpis || {};
  const verifiedFacts = [
    kpis.pvpcAvg != null ? `PVPC comprobado ${kpis.pvpcAvg} €/kWh` : null,
    kpis.g95Avg != null ? `Gasolina 95 comprobada ${kpis.g95Avg} €/L` : null,
    kpis.euribor12m != null ? `Euríbor comprobado ${kpis.euribor12m}%` : null,
  ].filter(Boolean);
  const desc = `${verifiedFacts.length ? `${verifiedFacts.join(" · ")} · ` : "Indicadores oficiales pendientes de comprobación · "}claves de consenso en prensa española.`;
  const localOgPath = path.join(ROOT, "public/og/resumen-expres.png");

  let anySent = false;
  if (tgToken && tgChannel) {
    const ok = await postTelegram({
      token: tgToken,
      chatId: tgChannel,
      text: `<b>${title}</b>\n\n${desc}`,
      url: targetUrl,
      photoUrl: `${baseUrl}/og/resumen-expres.png`,
    }).catch(() => false);
    if (ok) anySent = true;
  }

  if (process.env.BLUESKY_HANDLE && process.env.BLUESKY_APP_PASSWORD) {
    const ok = await postBluesky({
      handle: process.env.BLUESKY_HANDLE,
      appPassword: process.env.BLUESKY_APP_PASSWORD,
      title,
      description: desc,
      url: targetUrl,
      localOgPath,
    }).catch(() => false);
    if (ok) anySent = true;
  }

  if (process.env.MASTODON_INSTANCE && process.env.MASTODON_TOKEN) {
    const idem = crypto.createHash("sha256").update(editionKey).digest("hex").slice(0, 24);
    const ok = await postMastodon({
      instanceUrl: process.env.MASTODON_INSTANCE,
      accessToken: process.env.MASTODON_TOKEN,
      text: `📰 ${title}\n\n${desc}\n\n${targetUrl}`,
      idempotencyKey: idem,
    }).catch(() => false);
    if (ok) anySent = true;
  }

  if (anySent) {
    sentIds.push(editionKey);
    saveSentIds(sentIds);
  }
}
