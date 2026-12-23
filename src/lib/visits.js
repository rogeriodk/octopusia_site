// Contagem de visitas sem cookies nem identificador: do endereço de origem só fica o tipo (Google, LinkedIn...).
// Os códigos são os da lista OrigensVisita do agente-comercial.

const SOURCES = [
  ["ia", ["chatgpt.com", "chat.openai.com", "claude.ai", "perplexity.ai", "gemini.google.com", "copilot.microsoft.com"]],
  ["whatsapp", ["whatsapp.com", "wa.me", "com.whatsapp"]],
  ["linkedin", ["linkedin.com", "lnkd.in", "com.linkedin.android"]],
  ["instagram", ["instagram.com", "com.instagram.android"]],
  ["facebook", ["facebook.com", "fb.com", "com.facebook.katana"]],
  ["buscadores", ["bing.com", "duckduckgo.com", "yahoo.com", "ecosia.org", "search.brave.com"]]
];

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp\/|curl|wget|python|monitor/i;

export function isBot(userAgent) {
  return !userAgent || BOT.test(userAgent);
}

/** Tipo da origem pelo endereço de onde a pessoa veio. Null: veio do próprio site, não é visita nova. */
export function visitSource(referrer, siteHost) {
  let host = "";
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direto";
  }
  if (!host) return "direto";
  if (host === String(siteHost || "").toLowerCase().split(":")[0].replace(/^www\./, "")) return null;
  const matches = (domain) => host === domain || host.endsWith(`.${domain}`);
  for (const [source, domains] of SOURCES) if (domains.some(matches)) return source;
  if (/(^|\.)google\.[a-z.]+$/.test(host) || host === "com.google.android.googlequicksearchbox") return "google";
  return "outros";
}
