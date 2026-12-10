import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { UserPrefsProvider } from "./context/UserPrefsContext.jsx";
import { ConsentProvider } from "./context/ConsentContext.jsx";
import App from "./App.jsx";
import { initRumTelemetry } from "./lib/rum.js";
import "./index.css";

if (typeof window !== "undefined") {
  window.__noticiasePwaPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    window.__noticiasePwaPrompt = e;
    window.dispatchEvent(new Event("noticiase-pwa-ready"));
  });
  window.addEventListener("appinstalled", () => {
    window.__noticiasePwaPrompt = null;
    window.dispatchEvent(new Event("noticiase-pwa-installed"));
  });
}

initRumTelemetry();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <UserPrefsProvider>
        <ConsentProvider>
          <App />
        </ConsentProvider>
      </UserPrefsProvider>
    </BrowserRouter>
  </StrictMode>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  let refreshingSw = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshingSw) return;
    refreshingSw = true;
    window.location.reload();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => reg.update())
      .catch(() => {});
  });
}
