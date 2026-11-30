// App GR – sauvegarde en ligne (Cloudflare Worker + KV)
// Liaisons à créer dans le Worker : KV namespace « APPGR », secret « SECRET ».
const ORIGIN = "https://davidozon.github.io";
export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Methods": "GET,PUT,OPTIONS",
      "Access-Control-Allow-Headers": "Authorization,Content-Type",
      "Access-Control-Max-Age": "86400",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (url.pathname !== "/backup") return new Response("Introuvable", { status: 404, headers: cors });
    if (!env.SECRET || req.headers.get("Authorization") !== "Bearer " + env.SECRET)
      return new Response("Non autorisé", { status: 401, headers: cors });
    if (req.method === "PUT") {
      const body = await req.text();
      if (body.length > 20e6) return new Response("Trop volumineux", { status: 413, headers: cors });
      try { const o = JSON.parse(body); if (o.app !== "App GR") throw 0; } catch { return new Response("Contenu invalide", { status: 400, headers: cors }); }
      await env.APPGR.put("backup", body);
      await env.APPGR.put("backup-" + new Date().toISOString().slice(0, 10), body, { expirationTtl: 60 * 60 * 24 * 30 });
      return new Response("OK", { headers: cors });
    }
    if (req.method === "GET") {
      const v = await env.APPGR.get("backup");
      return v ? new Response(v, { headers: { ...cors, "Content-Type": "application/json" } })
               : new Response("Aucune sauvegarde", { status: 404, headers: cors });
    }
    return new Response("Méthode non permise", { status: 405, headers: cors });
  },
};
