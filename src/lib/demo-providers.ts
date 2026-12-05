import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { DEMO_INSTRUCTIONS, DEMO_SCHEMA } from "./demo";

// Fornecedores de IA da demonstração ao vivo. Cada um aparece no site só se a chave
// estiver configurada no servidor; o modelo de cada um pode ser trocado por variável.
export type ProviderId = "openai" | "anthropic" | "google";
export type ProviderInfo = { id: ProviderId; nome: string; modelo: string };

type Provider = ProviderInfo & { stream: (pedido: string, signal: AbortSignal) => AsyncGenerator<string> };

function openaiProvider(apiKey: string): Provider {
  const modelo = process.env.DEMO_MODEL_OPENAI || process.env.DEMO_MODEL || process.env.OPENAI_MODEL || "gpt-5.6";
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  return {
    id: "openai",
    nome: "OpenAI",
    modelo,
    async *stream(pedido, signal) {
      const upstream = await fetch(`${baseUrl}/responses`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelo,
          instructions: DEMO_INSTRUCTIONS,
          input: [{ role: "user", content: pedido }],
          reasoning: { effort: "low" },
          text: { format: { type: "json_schema", name: "demonstracao", strict: true, schema: DEMO_SCHEMA } },
          max_output_tokens: 3000,
          store: false,
          stream: true
        }),
        signal,
        cache: "no-store"
      });
      if (!upstream.ok || !upstream.body) throw new Error(`openai_http_${upstream.status}`);
      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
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
          let parsed: { type?: string; delta?: string } | null = null;
          try {
            parsed = JSON.parse(data);
          } catch {
            continue;
          }
          if (parsed?.type === "response.output_text.delta" && typeof parsed.delta === "string") yield parsed.delta;
          else if (parsed?.type === "response.failed" || parsed?.type === "error") throw new Error("openai_stream_failed");
        }
      }
    }
  };
}

function anthropicProvider(apiKey: string): Provider {
  const modelo = process.env.DEMO_MODEL_ANTHROPIC || "claude-opus-5-5";
  const client = new Anthropic({ apiKey, maxRetries: 1 });
  return {
    id: "anthropic",
    nome: "Anthropic",
    modelo,
    async *stream(pedido, signal) {
      // Esforço baixo: a demonstração vale pela velocidade. Fallback automático do servidor
      // se o modelo recusar o pedido.
      const stream = client.beta.messages.stream({
        model: modelo,
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: DEMO_INSTRUCTIONS,
        output_config: { effort: "low", format: { type: "json_schema", schema: DEMO_SCHEMA } },
        messages: [{ role: "user", content: pedido }]
      }, { signal });
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") throw new Error("anthropic_refusal");
    }
  };
}

function googleProvider(apiKey: string): Provider {
  const modelo = process.env.DEMO_MODEL_GOOGLE || "gemini-3.8-flash";
  const baseUrl = process.env.GEMINI_BASE_URL;
  const client = new GoogleGenAI({ apiKey, ...(baseUrl ? { httpOptions: { baseUrl } } : {}) });
  return {
    id: "google",
    nome: "Google",
    modelo,
    async *stream(pedido, signal) {
      const stream = await client.interactions.create({
        model: modelo,
        system_instruction: DEMO_INSTRUCTIONS,
        input: pedido,
        response_format: { type: "text", mime_type: "application/json", schema: DEMO_SCHEMA },
        stream: true
      }, { signal });
      for await (const event of stream) {
        if (event.event_type === "step.delta" && event.delta.type === "text") yield event.delta.text;
        else if (event.event_type === "error") throw new Error("google_stream_failed");
      }
    }
  };
}

export function availableProviders(): Provider[] {
  const list: Provider[] = [];
  if (process.env.OPENAI_API_KEY) list.push(openaiProvider(process.env.OPENAI_API_KEY));
  if (process.env.ANTHROPIC_API_KEY) list.push(anthropicProvider(process.env.ANTHROPIC_API_KEY));
  if (process.env.GEMINI_API_KEY) list.push(googleProvider(process.env.GEMINI_API_KEY));
  return list;
}

export function publicInfo(provider: Provider): ProviderInfo {
  return { id: provider.id, nome: provider.nome, modelo: provider.modelo };
}
