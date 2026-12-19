(function () {
  "use strict";
  // Reproductor VAST mínimo y aislado. Solo se inicia si la página que lo contiene confirma
  // el consentimiento de publicidad y la etiqueta está en ads.config.json con host permitido.
  var video = document.getElementById("v");
  var muteBtn = document.getElementById("mute");
  var parentWindow = window.parent;
  var MAX_WRAPPERS = 4;

  function hide() {
    try { parentWindow.postMessage({ type: "noticiase-vast-failed" }, "*"); } catch (_) {}
  }

  function askParentForConsent() {
    return new Promise(function (resolve) {
      if (!parentWindow || parentWindow === window) return resolve(false);
      var timer = 0;
      function done(value) {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        resolve(value);
      }
      function onMessage(event) {
        if (event.source !== parentWindow) return;
        if (!event.data || event.data.type !== "noticiase-ad-consent") return;
        done(event.data.ads === true);
      }
      window.addEventListener("message", onMessage);
      timer = window.setTimeout(function () { done(false); }, 4000);
      parentWindow.postMessage({ type: "noticiase-ad-ready" }, "*");
    });
  }

  function isHttps(u) {
    try { var x = new URL(u); return x.protocol === "https:" && !x.username && !x.password; } catch (_) { return false; }
  }
  function text(node) { return node && node.textContent ? node.textContent.trim() : ""; }
  function all(doc, tag) { return Array.prototype.slice.call(doc.getElementsByTagName(tag)); }

  function beacon(url) {
    if (!isHttps(url)) return;
    var img = new Image();
    img.referrerPolicy = "no-referrer";
    img.src = url;
  }

  async function resolveVast(url, depth, acc) {
    if (depth > MAX_WRAPPERS || !isHttps(url)) throw new Error("vast");
    var res = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!res.ok) throw new Error("vast-http");
    var doc = new DOMParser().parseFromString(await res.text(), "text/xml");
    all(doc, "Impression").forEach(function (n) { acc.impressions.push(text(n)); });
    all(doc, "Error").forEach(function (n) { acc.errors.push(text(n)); });
    all(doc, "Tracking").forEach(function (n) {
      var ev = n.getAttribute("event");
      if (ev) (acc.tracking[ev] = acc.tracking[ev] || []).push(text(n));
    });
    all(doc, "ClickTracking").forEach(function (n) { acc.clickTracking.push(text(n)); });
    var through = all(doc, "ClickThrough")[0];
    if (through && !acc.clickThrough) acc.clickThrough = text(through);
    var wrapper = all(doc, "VASTAdTagURI")[0];
    if (wrapper) return resolveVast(text(wrapper), depth + 1, acc);
    var files = all(doc, "MediaFile").filter(function (n) {
      return /video\/(mp4|webm)/i.test(n.getAttribute("type") || "") && isHttps(text(n));
    });
    if (!files.length) throw new Error("vast-empty");
    files.sort(function (a, b) {
      return Math.abs((+a.getAttribute("height") || 360) - 360) - Math.abs((+b.getAttribute("height") || 360) - 360);
    });
    acc.media = text(files[0]);
    return acc;
  }

  async function main() {
    try {
      var configRes = await fetch("/ads.config.json", { cache: "no-store" });
      if (!configRes.ok) return hide();
      var config = await configRes.json();
      var fmt = config && config.formats && config.formats.vastVideo;
      var hosts = (config && config.allowedVastHosts) || [];
      if (!config || config.enabled !== true || config.requireAepdConsent !== true || !fmt) return hide();
      var tag = new URL(String(fmt.url || ""));
      if (tag.protocol !== "https:" || tag.username || tag.password || hosts.indexOf(tag.hostname) < 0) return hide();
      if (!(await askParentForConsent())) return hide();

      var vast = await resolveVast(tag.href, 0, { impressions: [], errors: [], tracking: {}, clickTracking: [], clickThrough: "", media: "" });
      var fired = {};
      function fire(name) {
        if (fired[name]) return;
        fired[name] = true;
        (vast.tracking[name] || []).forEach(beacon);
      }
      video.src = vast.media;
      video.addEventListener("playing", function () {
        if (!fired.impression) { fired.impression = true; vast.impressions.forEach(beacon); }
        fire("start");
      });
      video.addEventListener("timeupdate", function () {
        var d = video.duration; if (!d) return;
        var p = video.currentTime / d;
        if (p >= 0.25) fire("firstQuartile");
        if (p >= 0.5) fire("midpoint");
        if (p >= 0.75) fire("thirdQuartile");
      });
      video.addEventListener("ended", function () { fire("complete"); hide(); });
      video.addEventListener("error", function () { vast.errors.forEach(beacon); hide(); });
      video.addEventListener("click", function () {
        if (!isHttps(vast.clickThrough)) return;
        vast.clickTracking.forEach(beacon);
        window.open(vast.clickThrough, "_blank", "noopener");
      });
      muteBtn.addEventListener("click", function () {
        video.muted = !video.muted;
        muteBtn.textContent = video.muted ? "Sonido" : "Silenciar";
        muteBtn.setAttribute("aria-label", video.muted ? "Activar sonido" : "Silenciar");
      });
      var play = video.play();
      if (play && play.catch) play.catch(function () { /* el lector pulsa para reproducir */ });
      parentWindow.postMessage({ type: "noticiase-vast-ready" }, "*");
    } catch (_) {
      hide();
    }
  }
  main();
})();
