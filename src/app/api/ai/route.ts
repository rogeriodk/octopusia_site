import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// O chat do site conversa com o Assistente Octopus (Núcleo Octopus, canal Web Chat).
// O assistente guarda o histórico da conversa pela sessão, usa a base oficial da Octopus,
// colhe o contato e marca o diagnóstico na agenda. Este endpoint só repassa a mensagem
// e espera a resposta: POST /api/v1/webchat/messages e GET /api/v1/webchat/requests/:id.
const ASSISTENTE_URL = (process.env.ASSISTENTE_URL || "https://assistente.octopusia.org").replace(/\/+$/, "");

type Bucket = { count: number; resetAt: number };
type WebchatMessage = { role?: string; text?: string; options?: { label?: string; value?: string }[] };
type WebchatRequest = {
  requestId?: string;
  status?: string;
  completed?: boolean;
  failed?: boolean;
  messages?: WebchatMessage[];
  pollAfterMs?: number;
  error?: { code?: string; message?: string };
};

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;
const SESSION_ID = /^[A-Za-z0-9_-]{16,128}$/;
const ANSWER_DEADLINE_MS = 50000;
const WAIT_MS = 8000;

function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "anonymous";
}

function rateLimited(key: string) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    if (buckets.size > 5000) buckets.clear();
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS;
}

// Texto das respostas; se o assistente oferecer opções, elas viram uma lista simples.
function answerText(messages: WebchatMessage[] = []) {
  return messages
    .map((message) => {
      const text = typeof message.text === "string" ? message.text.trim() : "";
      const options = (message.options || []).map((option) => option.label?.trim()).filter(Boolean);
      return [text, ...options.map((label) => `- ${label}`)].filter(Boolean).join("\n");
    })
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

function errorResponse(error: string, errorCode: string, status: number, upstreamStatus: number | null = null) {
  return NextResponse.json({ error, errorCode, upstreamStatus }, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Octopus-AI-Error": errorCode,
      ...(upstreamStatus ? { "X-Octopus-AI-Upstream-Status": String(upstreamStatus) } : {})
    }
  });
}

async function readJson(response: Response) {
  return await response.json().catch(() => null) as WebchatRequest | null;
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: Boolean(ASSISTENTE_URL),
    model: "assistente-octopus"
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    if (rateLimited(clientKey(request))) {
      return NextResponse.json({ error: "Muitas mensagens em sequência. Aguarde alguns minutos e tente novamente." }, { status: 429 });
    }

    const body = await request.json().catch(() => null) as { message?: unknown; session?: unknown } | null;
    const message = typeof body?.message === "string" ? body.message.trim().slice(0, 3000) : "";
    if (!message) {
      return NextResponse.json({ error: "Digite uma mensagem para continuar." }, { status: 400 });
    }
    const sessionId = typeof body?.session === "string" && SESSION_ID.test(body.session) ? body.session : randomUUID();
    const requestId = randomUUID();
    const deadline = Date.now() + ANSWER_DEADLINE_MS;

    let upstream: Response;
    try {
      upstream = await fetch(`${ASSISTENTE_URL}/api/v1/webchat/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, requestId, text: message }),
        signal: AbortSignal.timeout(15000),
        cache: "no-store"
      });
    } catch (error) {
      console.error("Assistente transport failed", { errorName: error instanceof Error ? error.name : "UnknownError" });
      return errorResponse("Não foi possível falar com o assistente agora.", "ASSISTENTE_TRANSPORT_ERROR", 503);
    }

    let result = await readJson(upstream);
    if (!upstream.ok || !result) {
      console.error("Assistente rejected the message", { status: upstream.status, code: result?.error?.code || null });
      return errorResponse("O assistente não conseguiu receber a mensagem agora.", "ASSISTENTE_UPSTREAM_ERROR", 424, upstream.status);
    }

    while (!result.completed && !result.failed && Date.now() < deadline) {
      const waitMs = Math.min(WAIT_MS, Math.max(deadline - Date.now(), 0));
      const url = `${ASSISTENTE_URL}/api/v1/webchat/requests/${encodeURIComponent(requestId)}?sessionId=${encodeURIComponent(sessionId)}&waitMs=${waitMs}`;
      try {
        const poll = await fetch(url, { signal: AbortSignal.timeout(waitMs + 5000), cache: "no-store" });
        const next = await readJson(poll);
        if (poll.ok && next) result = next;
        else await new Promise((resolve) => setTimeout(resolve, 500));
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    const answer = answerText(result.messages);
    if (!answer) {
      if (!result.completed && !result.failed) {
        return errorResponse("O assistente está demorando para responder. Tente de novo em instantes.", "ASSISTENTE_TIMEOUT", 504);
      }
      return errorResponse("O assistente não conseguiu responder agora. Tente novamente.", "EMPTY_OUTPUT", 422);
    }

    return new Response(answer, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Octopus-Session": sessionId
      }
    });
  } catch (error) {
    console.error("AI route failed", { errorName: error instanceof Error ? error.name.slice(0, 80) : "UnknownError" });
    return errorResponse("O chat encontrou uma falha interna temporária.", "AI_ROUTE_ERROR", 500);
  }
}
