"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { avisarUso, CHAT_EVENT, type ChatRequest } from "../lib/chat-events";
import { QUICK_PROMPTS } from "../lib/octopus-knowledge";

type Message = { role: "user" | "assistant"; content: string };
type AiStatus = { configured: boolean; model?: string };

// Identificador da conversa: o Assistente Octopus guarda o histórico por ele.
function newSessionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Mostra o markdown simples que a IA usa (negrito, listas e títulos) sem HTML cru.
function renderRich(text: string) {
  return text.split("\n").map((rawLine, lineIndex, lines) => {
    let line = rawLine.replace(/^#{1,4}\s+/, "");
    const heading = line !== rawLine;
    line = line.replace(/^(\s*)[-*]\s+/, "$1• ");
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4
        ? <strong key={partIndex}>{part.slice(2, -2)}</strong>
        : part
    );
    return (
      <span key={lineIndex}>
        {heading ? <strong>{parts}</strong> : parts}
        {lineIndex < lines.length - 1 ? "\n" : null}
      </span>
    );
  });
}

const initialMessage: Message = {
  role: "assistant",
  content: "Olá! Sou o assistente da OCTOPUS IA. Posso explicar o que fazemos, conversar sobre um processo da sua empresa e marcar um diagnóstico gratuito com a equipe."
};

const OPEN_DELAY_MS = 420;

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [context, setContext] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiStatus>({ configured: false });
  const conversationRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<string | null>(null);
  const sendRef = useRef<(value: string) => void>(() => undefined);

  useEffect(() => {
    fetch("/api/ai", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: AiStatus) => setAiStatus(data))
      .catch(() => setAiStatus({ configured: false }));
    const timer = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const node = conversationRef.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, busy, open]);

  const openWith = useCallback((request: ChatRequest = {}) => {
    document.querySelectorAll("details.mobileNav[open]").forEach((menu) => menu.removeAttribute("open"));
    setOpen(true);
    if (request.context) setContext(request.context);
    const text = request.message?.trim();
    // Espera a animação de abertura para a mensagem "entrar" já com o chat na tela.
    if (text) setTimeout(() => sendRef.current(text), OPEN_DELAY_MS);
    else setTimeout(() => inputRef.current?.focus({ preventScroll: true }), OPEN_DELAY_MS);
  }, []);

  useEffect(() => {
    const onRequest = (event: Event) => openWith((event as CustomEvent<ChatRequest>).detail || {});
    const onHash = () => {
      if (window.location.hash === "#ia") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
        openWith();
      }
    };
    window.addEventListener(CHAT_EVENT, onRequest);
    window.addEventListener("hashchange", onHash);
    onHash();
    return () => {
      window.removeEventListener(CHAT_EVENT, onRequest);
      window.removeEventListener("hashchange", onHash);
    };
  }, [openWith]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.classList.add("chatOpen");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("chatOpen");
    };
  }, [open]);

  async function sendMessage(value: string) {
    const message = value.trim();
    if (!message || busy) return;

    if (!sessionRef.current) sessionRef.current = newSessionId();
    setInput("");
    setBusy(true);
    setMessages((current) => [...current, { role: "user", content: message }, { role: "assistant", content: "" }]);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, session: sessionRef.current })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(data?.error || "A IA não conseguiu responder agora.");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("A resposta da IA não pôde ser transmitida.");

      const decoder = new TextDecoder();
      let receivedText = false;
      while (true) {
        const { value: chunk, done } = await reader.read();
        if (done) break;
        const delta = decoder.decode(chunk, { stream: true });
        if (!delta) continue;
        receivedText = true;
        setMessages((current) => {
          const next = [...current];
          const last = next[next.length - 1];
          next[next.length - 1] = { role: "assistant", content: `${last?.content || ""}${delta}` };
          return next;
        });
      }
      if (!receivedText) throw new Error("A IA concluiu o processamento, mas não retornou texto. Tente novamente.");
    } catch (error) {
      const messageText = error instanceof Error ? error.message : "Não foi possível concluir a conversa.";
      setMessages((current) => {
        const next = [...current];
        next[next.length - 1] = { role: "assistant", content: messageText };
        return next;
      });
    } finally {
      avisarUso();
      setBusy(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  }

  useEffect(() => {
    sendRef.current = (value: string) => void sendMessage(value);
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  const started = messages.some((message) => message.role === "user");

  return (
    <>
      <button
        type="button"
        className={`chatLauncher${ready ? " isReady" : ""}${open ? " isHidden" : ""}`}
        onClick={() => openWith()}
        aria-label="Conversar com a OCTOPUS IA"
        aria-expanded={open}
        aria-controls="ia"
        data-testid="chat-launcher"
      >
        <span className="orb" aria-hidden="true" />
        <span className="chatLauncherText">Fale com a Octopus</span>
      </button>

      <div className={`chatBackdrop${open ? " isOpen" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <section
        className={`chatPanel${open ? " isOpen" : ""}`}
        id="ia"
        role="dialog"
        aria-label="Conversa com a OCTOPUS IA"
        aria-modal="false"
        inert={!open}
        data-testid="ai-interactive"
      >
        <header className="chatHeader">
          <span className="orb orbLarge" aria-hidden="true" />
          <div>
            <strong>Octopus IA</strong>
            <small className={`onlineBadge ${aiStatus.configured ? "isOnline" : "isPending"}`}>
              <i /> {busy ? "digitando..." : aiStatus.configured ? "Assistente online" : "Conectando..."}
            </small>
          </div>
          <button type="button" className="chatClose" onClick={() => setOpen(false)} aria-label="Fechar conversa">×</button>
        </header>

        {context && (
          <div className="chatContext">
            <span>Sobre a demonstração</span>
            <strong>{context}</strong>
          </div>
        )}

        <div className="chatConversation" ref={conversationRef} aria-live="polite" aria-busy={busy}>
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`message ${message.role}`}>
              {message.content ? (
                <p>{message.role === "assistant" ? renderRich(message.content) : message.content}</p>
              ) : (
                <p className="typing" aria-label="Digitando"><i /><i /><i /></p>
              )}
            </div>
          ))}
        </div>

        {!started && (
          <div className="chatPrompts" aria-label="Sugestões de perguntas" data-testid="ai-quick-prompts">
            {QUICK_PROMPTS.map((prompt) => (
              <button key={prompt} type="button" onClick={() => void sendMessage(prompt)} disabled={busy}>{prompt}</button>
            ))}
          </div>
        )}

        <form className="chatInput" onSubmit={onSubmit} data-testid="ai-input-form">
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Escreva sua mensagem..."
            maxLength={3000}
            aria-label="Mensagem para a IA da OCTOPUS"
          />
          <button type="submit" aria-label="Enviar mensagem" disabled={busy || !input.trim()}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        </form>

        <p className="chatPrivacy">Não envie senhas ou dados sensíveis. Veja a <Link href="/privacidade">política de privacidade</Link>.</p>
      </section>
    </>
  );
}
