import { NextResponse } from "next/server";
import { DEMO_INSTRUCTIONS, DEMO_SCHEMA } from "../../../lib/demo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Monta a demonstração ao vivo com a OpenAI (Responses API, saída estruturada em fluxo).
// Devolve o JSON da demonstração como texto, pedaço a pedaço, para a tela ir se montando.
const MODEL = process.env.DEMO_MODEL || process.env.OPENAI_MODEL || "gpt-5.6";
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 8;
const hits = new Map<string, number[]>();

function rateLimited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(key, recent);
  return recent.length > MAX_PER_WINDOW;
}

export async function GET() {
  return NextResponse.json({ ok: true, configured: Boolean(process.env.OPENAI_API_KEY) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "anonymous";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Você já montou várias demonstrações. Tente de novo em alguns minutos." }, { status: 429 });
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "A demonstração ainda não está ativa neste ambiente." }, { status: 503 });
  }
  const body = await request.json().catch(() => null) as { pedido?: unknown } | null;
  const pedido = typeof body?.pedido === "string" ? body.pedido.replace(/\s+/g, " ").trim().slice(0, 600) : "";
  if (pedido.length < 8) {
    return NextResponse.json({ error: "Descreva o processo em pelo menos uma frase." }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${(process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "")}/responses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        instructions: DEMO_INSTRUCTIONS,
        input: [{ role: "user", content: pedido }],
        reasoning: { effort: "low" },
        text: { format: { type: "json_schema", name: "demonstracao", strict: true, schema: DEMO_SCHEMA } },
        max_output_tokens: 3000,
        store: false,
        stream: true
      }),
      signal: AbortSignal.timeout(60000),
      cache: "no-store"
    });
  } catch (error) {
    console.error("Demo transport failed", { errorName: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ error: "Não foi possível montar a demonstração agora." }, { status: 503 });
  }

  if (!upstream.ok || !upstream.body) {
    const payload = await upstream.json().catch(() => null) as { error?: { code?: string } } | null;
    console.error("Demo upstream failed", { status: upstream.status, code: payload?.error?.code || null });
    return NextResponse.json({ error: "Não foi possível montar a demonstração agora." }, { status: 424 });
  }

  // Converte os eventos SSE da OpenAI em texto puro (só os pedaços do JSON).
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let boundary = buffer.indexOf("\n\n");
          while (boundary >= 0) {
            const event = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf("\n\n");
            const data = event.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("");
            if (!data || data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data) as { type?: string; delta?: string };
              if (parsed.type === "response.output_text.delta" && typeof parsed.delta === "string") {
                controller.enqueue(encoder.encode(parsed.delta));
              } else if (parsed.type === "response.failed" || parsed.type === "error") {
                console.error("Demo stream failed", { type: parsed.type });
              }
            } catch {
              // evento que não é JSON: ignora
            }
          }
        }
      } catch (error) {
        console.error("Demo stream interrupted", { errorName: error instanceof Error ? error.name : "UnknownError" });
      } finally {
        controller.close();
      }
    },
    cancel() {
      void reader.cancel();
    }
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" }
  });
}
