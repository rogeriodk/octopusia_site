"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { QUICK_PROMPTS } from "../lib/octopus-knowledge";
import { CHAT_EVENT } from "./LiveDemo";
import { icons } from "./Icons";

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
  content: "Olá! Sou o assistente da OCTOPUS IA. Posso explicar o que fazemos, conversar sobre um processo que você quer automatizar e marcar um diagnóstico com a equipe."
};

export default function AIInteractive() {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Pronta para conversar");
  const [aiStatus, setAiStatus] = useState<AiStatus>({ configured: false });
  const conversationRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<string | null>(null);

  useEffect(() => {
    fetch("/api/ai", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: AiStatus) => setAiStatus(data))
      .catch(() => setAiStatus({ configured: false }));
  }, []);

  useEffect(() => {
    const node = conversationRef.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, busy]);

  const sendRef = useRef<(value: string) => void>(() => undefined);
  useEffect(() => {
    // A demonstração ao vivo pede para continuar a conversa aqui ("Quero isso na minha empresa").
    const onDemo = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (typeof text === "string") sendRef.current(text);
    };
    window.addEventListener(CHAT_EVENT, onDemo);
    return () => window.removeEventListener(CHAT_EVENT, onDemo);
  }, []);

  async function sendMessage(value: string) {
    const message = value.trim();
    if (!message || busy) return;

    if (!sessionRef.current) {
      sessionRef.current = newSessionId();
    }
    setInput("");
    setBusy(true);
    setStatus("Entendendo sua pergunta...");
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
      setStatus("Respondendo...");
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

      if (!receivedText) {
        throw new Error("A IA concluiu o processamento, mas não retornou texto. Tente novamente.");
      }

      setStatus("Pronta para continuar");
    } catch (error) {
      const messageText = error instanceof Error ? error.message : "Não foi possível concluir a conversa.";
      setMessages((current) => {
        const next = [...current];
        next[next.length - 1] = { role: "assistant", content: messageText };
        return next;
      });
      setStatus("Tente novamente");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    sendRef.current = (value: string) => void sendMessage(value);
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <section className="aiPanel" id="ia" aria-label="Área de IA Interativa" data-testid="ai-interactive">
      <div className="aiPanelHeader">
        <div>
          <span className="aiSpark">{icons.spark}</span>
          <div><strong>Área de IA Interativa</strong><small>{status}</small></div>
        </div>
        <span className={`onlineBadge ${aiStatus.configured ? "isOnline" : "isPending"}`}>
          <i /> {aiStatus.configured ? "IA ao vivo" : "Pronta para ativação"}
        </span>
      </div>

      <div className="aiConversation" ref={conversationRef} aria-live="polite" aria-busy={busy}>
        {messages.slice(-5).map((message, index) => (
          <div key={`${message.role}-${index}`} className={`message ${message.role}`}>
            <span className="messageAvatar">{message.role === "assistant" ? "O" : "Você"}</span>
            <p>{message.content ? (message.role === "assistant" ? renderRich(message.content) : message.content) : (busy ? "Pensando..." : "")}</p>
          </div>
        ))}
      </div>

      <div className="quickPrompts" aria-label="Sugestões de perguntas" data-testid="ai-quick-prompts">
        {QUICK_PROMPTS.map((prompt, index) => (
          <button key={prompt} type="button" onClick={() => void sendMessage(prompt)} disabled={busy}>
            <span>{index === 0 ? "↗" : index === 1 ? "▤" : "⌘"}</span>{prompt}
          </button>
        ))}
      </div>

      <form className="aiInput" onSubmit={onSubmit} data-testid="ai-input-form">
        <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Descreva seu problema ou ideia..." maxLength={3000} aria-label="Mensagem para a IA da OCTOPUS" />
        <button type="submit" aria-label="Enviar mensagem" disabled={busy || !input.trim()}>➤</button>
      </form>

      <p className="aiPrivacy">Não envie senhas, documentos pessoais ou dados sensíveis. A conversa fica com a equipe da OCTOPUS para te atender, conforme a <Link href="/privacidade">política de privacidade</Link>.</p>
    </section>
  );
}
