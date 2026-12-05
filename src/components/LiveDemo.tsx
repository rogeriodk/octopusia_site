"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { DEMO_EXAMPLES, parsePartialJson, type Demo } from "../lib/demo";
import styles from "./LiveDemo.module.css";

type Phase = "idle" | "running" | "done" | "error";
type PartialDemo = Partial<Omit<Demo, "entrada" | "resultado">> & {
  entrada?: Partial<Demo["entrada"]>;
  resultado?: Partial<Demo["resultado"]>;
};

export const CHAT_EVENT = "octopus:chat";

function seconds(ms: number) {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

export default function LiveDemo() {
  const [pedido, setPedido] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [demo, setDemo] = useState<PartialDemo | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [asked, setAsked] = useState("");
  const startedAt = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => setElapsed(Date.now() - startedAt.current), 100);
    return () => clearInterval(timer);
  }, [phase]);

  async function run(value: string) {
    const text = value.trim();
    if (text.length < 8 || phase === "running") return;
    setAsked(text);
    setPedido(text);
    setDemo(null);
    setError("");
    setElapsed(0);
    startedAt.current = Date.now();
    setPhase("running");
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));

    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedido: text })
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(data?.error || "Não foi possível montar a demonstração agora.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let raw = "";
      for (;;) {
        const { value: chunk, done } = await reader.read();
        if (done) break;
        raw += decoder.decode(chunk, { stream: true });
        const partial = parsePartialJson(raw);
        if (partial && typeof partial === "object") setDemo(partial as PartialDemo);
      }
      const final = parsePartialJson(raw) as PartialDemo | null;
      if (!final?.resultado?.titulo) throw new Error("A demonstração veio incompleta. Tente de novo.");
      setDemo(final);
      setElapsed(Date.now() - startedAt.current);
      setPhase("done");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível montar a demonstração agora.");
      setElapsed(Date.now() - startedAt.current);
      setPhase("error");
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(pedido);
  }

  function wantIt() {
    const title = demo?.titulo || asked;
    window.dispatchEvent(new CustomEvent(CHAT_EVENT, {
      detail: `Vi a demonstração "${title}" no site e quero entender como fica na minha empresa.`
    }));
    document.getElementById("ia")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const steps = demo?.passos?.filter((step) => step?.titulo) || [];
  const result = demo?.resultado;
  const resultReady = phase === "done" && result?.titulo;
  const running = phase === "running";

  return (
    <section className={styles.section} id="demo" aria-label="Demonstração ao vivo" data-testid="live-demo">
      <div className={`wrap ${styles.inner}`}>
        <div className={styles.intro}>
          <span className="eyebrow">DEMONSTRAÇÃO AO VIVO</span>
          <h2>Descreva qualquer processo. A IA monta a solução funcionando, agora.</h2>
          <p>Conte o que toma tempo na sua empresa. Em segundos você vê a automação rodando com dados de exemplo: o que chega, o que a IA faz e o resultado pronto.</p>
        </div>

        <form className={styles.form} onSubmit={onSubmit}>
          <textarea
            value={pedido}
            onChange={(event) => setPedido(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void run(pedido);
              }
            }}
            placeholder="Ex.: recebo pedidos por e-mail e alguém digita tudo no sistema"
            maxLength={600}
            rows={2}
            aria-label="Descreva o processo que você quer automatizar"
          />
          <button type="submit" disabled={running || pedido.trim().length < 8}>
            {running ? "Montando..." : "Ver funcionando"} <span>→</span>
          </button>
        </form>

        <div className={styles.examples} aria-label="Exemplos">
          {DEMO_EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => void run(example)} disabled={running}>{example}</button>
          ))}
        </div>

        <div ref={resultRef} aria-live="polite">
          {phase !== "idle" && (
            <div className={styles.stage} data-testid="live-demo-stage">
              <header className={styles.stageHeader}>
                <div>
                  <small>Simulação com dados fictícios</small>
                  <strong>{demo?.titulo || "Entendendo o seu processo..."}</strong>
                  {demo?.resumo && <p>{demo.resumo}</p>}
                </div>
                <span className={`${styles.timer} ${phase === "done" ? styles.timerDone : ""}`}>
                  {phase === "done" ? `Pronto em ${seconds(elapsed)}` : phase === "error" ? "Interrompido" : seconds(elapsed)}
                </span>
              </header>

              {phase === "error" ? (
                <p className={styles.error} role="alert">{error}</p>
              ) : (
                <div className={styles.grid}>
                  <article className={styles.card}>
                    <h3><span>1</span> O que chega</h3>
                    {demo?.entrada?.conteudo ? (
                      <div className={styles.input}>
                        <small>{demo.entrada.canal}{demo.entrada.titulo ? ` · ${demo.entrada.titulo}` : ""}</small>
                        <p>{demo.entrada.conteudo}</p>
                      </div>
                    ) : <div className={styles.skeleton} />}
                  </article>

                  <article className={styles.card}>
                    <h3><span>2</span> O que a IA faz</h3>
                    <ol className={styles.steps}>
                      {steps.map((step, index) => {
                        const active = running && index === steps.length - 1 && !result?.titulo;
                        return (
                          <li key={index} className={active ? styles.stepActive : styles.stepDone}>
                            <i aria-hidden="true">{active ? "" : "✓"}</i>
                            <div>
                              <strong>{step.titulo}</strong>
                              {step.detalhe && <p>{step.detalhe}</p>}
                            </div>
                            {step.sistema && <em>{step.sistema}</em>}
                          </li>
                        );
                      })}
                      {!steps.length && <li className={styles.stepActive}><i aria-hidden="true" /><div><strong>Desenhando o fluxo...</strong></div></li>}
                    </ol>
                  </article>

                  <article className={`${styles.card} ${styles.resultCard}`}>
                    <h3><span>3</span> Resultado pronto</h3>
                    {result?.titulo ? (
                      <div className={styles.result}>
                        <small>{result.titulo}</small>
                        {result.formato === "tabela" && result.colunas?.length ? (
                          <div className={styles.tableWrap}>
                            <table>
                              <thead><tr>{result.colunas.map((col, i) => <th key={i}>{col}</th>)}</tr></thead>
                              <tbody>
                                {(result.linhas || []).filter(Array.isArray).map((row, r) => (
                                  <tr key={r}>{row.map((cell, c) => <td key={c}>{cell}</td>)}</tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className={result.formato === "mensagem" ? styles.bubble : styles.doc}>{result.texto}</p>
                        )}
                      </div>
                    ) : <div className={styles.skeleton} />}
                  </article>
                </div>
              )}

              {resultReady && (
                <footer className={styles.stageFooter}>
                  <div>
                    {!!demo?.ganhos?.length && (
                      <ul>{demo.ganhos.map((gain, i) => <li key={i}>{gain}</li>)}</ul>
                    )}
                    {!!demo?.integracoes?.length && (
                      <p className={styles.tags}>{demo.integracoes.map((item, i) => <span key={i}>{item}</span>)}</p>
                    )}
                  </div>
                  <div className={styles.actions}>
                    <button type="button" className={styles.primary} onClick={wantIt}>Quero isso na minha empresa <span>→</span></button>
                    <button type="button" className={styles.ghost} onClick={() => { setPhase("idle"); setDemo(null); setPedido(""); }}>Testar outro processo</button>
                  </div>
                </footer>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
