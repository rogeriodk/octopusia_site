import { isBot, visitSource } from "@/lib/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Repassa ao agente comercial só a página e o tipo de origem. O endereço IP, o navegador e o endereço completo de
// onde a pessoa veio não saem daqui nem são gravados. O total aparece no resumo diário da equipe.
const VISITAS_URL = process.env.VISITAS_URL ?? "https://agente-comercial-painel.5qyx9b.easypanel.host/api/visitas";

export async function POST(request: Request) {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (!VISITAS_URL || process.env.NODE_ENV !== "production") return done;
  if (isBot(request.headers.get("user-agent"))) return done;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return done;

  const body = await request.json().catch(() => null) as { page?: unknown; referrer?: unknown } | null;
  if (typeof body?.page !== "string") return done;
  const origem = visitSource(typeof body.referrer === "string" ? body.referrer : "", request.headers.get("host"));
  if (!origem) return done;

  try {
    const response = await fetch(VISITAS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pagina: body.page.slice(0, 60), origem }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store"
    });
    if (!response.ok) console.error("Visit counter rejected", { status: response.status });
  } catch (error) {
    console.error("Visit counter failed", { errorName: error instanceof Error ? error.name : "UnknownError" });
  }
  return done;
}
