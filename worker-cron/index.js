/**
 * Plantilla opcional inactiva. No desplegar ni programar mientras GitHub Actions sea el único scheduler autorizado.
 * Sustituye TU_USUARIO_GITHUB por tu nombre de usuario en GitHub y guarda GH_DISPATCH_TOKEN en Variables & Secrets.
 */
export default {
  async scheduled(controller, env) {
    const owner = env.GH_OWNER || "TU_USUARIO_GITHUB";
    const repo = env.GH_REPO || "noticiase-web";
    const url = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/update-news.yml/dispatches`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${env.GH_DISPATCH_TOKEN}`,
        "User-Agent": "NOTICIASE-Cron/5.0",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: "main" }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Fallo al disparar GitHub Actions (${res.status}): ${txt}`);
    }
  },
};
