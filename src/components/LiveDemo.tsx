"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { DEMO_EXAMPLES, parsePartialJson, type Demo } from "../lib/demo";
import styles from "./LiveDemo.module.css";

type Phase = "running" | "done" | "error";
type PartialDemo = Partial<Omit<Demo, "entrada" | "resultado">> & {
  entrada?: Partial<Demo["entrada"]>;
  resultado?: Partial<Demo["resultado"]>;
};
type Modelo = { id: string; nome: string; modelo: string };
type Lane = { modelo: Modelo; phase: Phase; demo: PartialDemo | null; start: number; end: number | null; error: string };

export const CHAT_EVENT = "octopus:chat";
const COMPARE = "comparar";

function seconds(ms: number) {
  return `${(Math.max(ms, 0) / 1000).toFixed(1).replace(".", ",")} s`;
}

function DemoView({ lane, now, compact, fastest }: { lane: Lane; now: number; compact: boolean; fastest: boolean }) {
  const { demo, phase } = lane;
  const elapsed = (lane.end ?? now) - lane.start;
  const steps = demo?.passos?.filter((step) => step?.titulo) || [];
  const result = demo?.resultado;
  const running = phase === "running";

  return (
    <div className={`${styles.stage} ${compact ? styles.compact : ""}`} data-testid="live-demo-stage">
      <header className={styles.stageHeader}>
        <div>
          <small>{compact ? `${lane.modelo.nome} · ${lane.modelo.modelo}` : "Simulação com dados fictícios"}</small>
          <strong>{demo?.titulo || "Entendendo o seu processo..."}</strong>
          {demo?.resumo && <p>{demo.resumo}</p>}
        </div>
        <span className={`${styles.timer} ${phase === "done" ? styles.timerDone : ""}`}>
          {phase === "done" ? `${fastest ? "⚡ " : ""}Pronto em ${seconds(elapsed)}` : phase === "error" ? "Interrompido" : seconds(elapsed)}
        </span>
      </header>

      {phase === "error" ? (
        <p className={styles.error} role="alert">{lane.error}</p>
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
    </div>
  );
}

export default function LiveDemo() {
  const [pedido, setPedido] = useState("");
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [escolha, setEscolha] = useState<string>("");
  const [lanes, setLanes] = useState<Lane[]>([]);
  const [asked, setAsked] = useState("");
  const [now, setNow] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  const running = lanes.some((lane) => lane.phase === "running");
  const allDone = lanes.length > 0 && lanes.every((lane) => lane.phase !== "running");

  useEffect(() => {
    fetch("/api/demo", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { modelos?: Modelo[] }) => {
        const list = Array.isArray(data.modelos) ? data.modelos : [];
        setModelos(list);
        if (list[0]) setEscolha(list[0].id);
      })
      .catch(() => setModelos([]));
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [running]);

  function patch(index: number, change: Partial<Lane>) {
    setLanes((current) => current.map((lane, i) => (i === index ? { ...lane, ...change } : lane)));
  }

  async function runLane(index: number, modelo: Modelo, text: string) {
    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedido: text, provedor: modelo.id })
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
        if (partial && typeof partial === "object") patch(index, { demo: partial as PartialDemo });
      }
      const final = parsePartialJson(raw) as PartialDemo | null;
      if (!final?.resultado?.titulo) throw new Error("A demonstração veio incompleta. Tente de novo.");
      patch(index, { demo: final, phase: "done", end: Date.now() });
    } catch (caught) {
      patch(index, {
        phase: "error",
        end: Date.now(),
        error: caught instanceof Error ? caught.message : "Não foi possível montar a demonstração agora."
      });
    }
  }

  function run(value: string) {
    const text = value.trim();
    if (text.length < 8 || running) return;
    const chosen = escolha === COMPARE ? modelos.slice(0, 3) : modelos.filter((m) => m.id === escolha);
    const targets = chosen.length ? chosen : [{ id: "", nome: "IA", modelo: "" }];
    const start = Date.now();
    setAsked(text);
    setPedido(text);
    setNow(start);
    setLanes(targets.map((modelo) => ({ modelo, phase: "running", demo: null, start, end: null, error: "" })));
    requestAnimationFrame(() => stageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    targets.forEach((modelo, index) => void runLane(index, modelo, text));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(pedido);
  }

  function wantIt() {
    const title = lanes.find((lane) => lane.demo?.titulo)?.demo?.titulo || asked;
    window.dispatchEvent(new CustomEvent(CHAT_EVENT, {
      detail: `Vi a demonstração "${title}" no site e quero entender como fica na minha empresa.`
    }));
    document.getElementById("ia")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const comparing = lanes.length > 1;
  const finished = lanes.filter((lane) => lane.phase === "done" && lane.end);
  const fastestIndex = comparing && allDone && finished.length > 1
    ? lanes.indexOf(finished.reduce((best, lane) => ((lane.end! - lane.start) < (best.end! - best.start) ? lane : best)))
    : -1;
  const main = lanes.find((lane) => lane.phase === "done");

  return (
    <section className={styles.section} id="demo" aria-label="Demonstração ao vivo" data-testid="live-demo">
      <div className={`wrap ${styles.inner}`}>
        <div className={styles.intro}>
          <span className="eyebrow">DEMONSTRAÇÃO AO VIVO</span>
          <h2>Descreva qualquer processo. A IA monta a solução funcionando, agora.</h2>
          <p>Conte o que toma tempo na sua empresa. Em segundos você vê a automação rodando com dados de exemplo: o que chega, o que a IA faz e o resultado pronto. Escolha o modelo de IA ou compare três lado a lado.</p>
        </div>

        <form className={styles.form} onSubmit={onSubmit}>
          <textarea
            value={pedido}
            onChange={(event) => setPedido(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                run(pedido);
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

        {modelos.length > 0 && (
          <div className={styles.models} role="radiogroup" aria-label="Modelo de IA">
            <span>Modelo de IA:</span>
            {modelos.map((modelo) => (
              <button
                key={modelo.id}
                type="button"
                role="radio"
                aria-checked={escolha === modelo.id}
                className={escolha === modelo.id ? styles.modelOn : ""}
                onClick={() => setEscolha(modelo.id)}
                disabled={running}
              >
                <strong>{modelo.nome}</strong><small>{modelo.modelo}</small>
              </button>
            ))}
            {modelos.length > 1 && (
              <button
                type="button"
                role="radio"
                aria-checked={escolha === COMPARE}
                className={`${styles.compareBtn} ${escolha === COMPARE ? styles.modelOn : ""}`}
                onClick={() => setEscolha(COMPARE)}
                disabled={running}
              >
                <strong>Comparar {Math.min(modelos.length, 3)}</strong><small>lado a lado</small>
              </button>
            )}
          </div>
        )}

        <div className={styles.examples} aria-label="Exemplos">
          {DEMO_EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => run(example)} disabled={running}>{example}</button>
          ))}
        </div>

        <div ref={stageRef} aria-live="polite">
          {lanes.length > 0 && (
            <>
              <div className={comparing ? styles.lanes : undefined}>
                {lanes.map((lane, index) => (
                  <DemoView key={`${lane.modelo.id}-${index}`} lane={lane} now={now} compact={comparing} fastest={index === fastestIndex} />
                ))}
              </div>

              {allDone && main && (
                <footer className={`${styles.stageFooter} ${styles.footerStandalone}`}>
                  <div>
                    {comparing && <p className={styles.note}>Mesmo pedido, três modelos diferentes. A OCTOPUS escolhe o modelo certo para cada etapa do seu processo.</p>}
                    {!comparing && !!main.demo?.ganhos?.length && (
                      <ul>{main.demo.ganhos.map((gain, i) => <li key={i}>{gain}</li>)}</ul>
                    )}
                    {!comparing && !!main.demo?.integracoes?.length && (
                      <p className={styles.tags}>{main.demo.integracoes.map((item, i) => <span key={i}>{item}</span>)}</p>
                    )}
                  </div>
                  <div className={styles.actions}>
                    <button type="button" className={styles.primary} onClick={wantIt}>Quero isso na minha empresa <span>→</span></button>
                    <button type="button" className={styles.ghost} onClick={() => { setLanes([]); setPedido(""); }}>Testar outro processo</button>
                  </div>
                </footer>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
