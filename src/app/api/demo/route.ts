import { NextResponse } from "next/server";
import { availableProviders, publicInfo } from "../../../lib/demo-providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Demonstração ao vivo: monta a simulação com o fornecedor escolhido (OpenAI, Anthropic ou
// Google) e devolve o JSON da demonstração em fluxo, pedaço a pedaço.
// GET lista os modelos disponíveis (os que têm chave no servidor).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 12; // comparar três modelos conta três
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
  const modelos = availableProviders().map(publicInfo);
  return NextResponse.json({ ok: true, configured: modelos.length > 0, modelos }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "anonymous";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Você já montou várias demonstrações. Tente de novo em alguns minutos." }, { status: 429 });
  }
  const providers = availableProviders();
  if (!providers.length) {
    return NextResponse.json({ error: "A demonstração ainda não está ativa neste ambiente." }, { status: 503 });
  }
  const body = await request.json().catch(() => null) as { pedido?: unknown; provedor?: unknown } | null;
  const pedido = typeof body?.pedido === "string" ? body.pedido.replace(/\s+/g, " ").trim().slice(0, 600) : "";
  if (pedido.length < 8) {
    return NextResponse.json({ error: "Descreva o processo em pelo menos uma frase." }, { status: 400 });
  }
  const provider = providers.find((item) => item.id === body?.provedor) || providers[0];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  const iterator = provider.stream(pedido, controller.signal);

  // Espera o primeiro pedaço antes de responder, para devolver erro HTTP se o fornecedor falhar logo.
  let first: IteratorResult<string>;
  try {
    first = await iterator.next();
  } catch (error) {
    clearTimeout(timeout);
    console.error("Demo provider failed", { provider: provider.id, error: error instanceof Error ? error.message.slice(0, 80) : "unknown" });
    return NextResponse.json({ error: `O modelo da ${provider.nome} não conseguiu montar a demonstração agora.` }, { status: 424 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(out) {
      try {
        if (!first.done) out.enqueue(encoder.encode(first.value));
        for (;;) {
          const next = await iterator.next();
          if (next.done) break;
          out.enqueue(encoder.encode(next.value));
        }
      } catch (error) {
        console.error("Demo stream interrupted", { provider: provider.id, error: error instanceof Error ? error.message.slice(0, 80) : "unknown" });
      } finally {
        clearTimeout(timeout);
        out.close();
      }
    },
    cancel() {
      controller.abort();
      clearTimeout(timeout);
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "X-Demo-Provider": provider.id,
      "X-Demo-Model": provider.modelo
    }
  });
}
