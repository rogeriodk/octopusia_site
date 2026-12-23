"use client";

import { useEffect, useState } from "react";
import { opacidades, paleta } from "../lib/camuflagem.js";
import { USO_EVENT } from "../lib/chat-events";
import { Polvo } from "./BrandLogo";

const PASSO_MS = 500;
/** A frase só aparece quando a cor já mudou de verdade e a pessoa teve tempo de ler o resultado. */
const FRASE_APOS_S = 90;
const FRASE_APOS_USO_S = 8;

export default function Camuflagem() {
  const [frase, setFrase] = useState(false);

  useEffect(() => {
    // Navegador antigo, sem OKLCH: o site fica em vermelho.
    if (!window.CSS?.supports?.("color", "oklch(0.5 0.1 20)")) return;
    const raiz = document.documentElement;
    // ?camuflagem=rapida mostra a volta completa em meio minuto, para demonstrar e testar.
    const velocidade = new URLSearchParams(window.location.search).get("camuflagem") === "rapida" ? 10 : 1;
    let t = 0;
    let usou = -1;
    let revelou = false;
    let antes = performance.now();

    const pintar = () => {
      const cores = paleta(t, raiz.dataset.theme === "dark");
      for (const nome of ["--surface", "--surface-2"]) if (!(nome in cores)) raiz.style.removeProperty(nome);
      for (const [nome, valor] of Object.entries(cores)) raiz.style.setProperty(nome, valor);
      opacidades(t).forEach((o, n) => raiz.style.setProperty(`--polvo-${n}`, o.toFixed(3)));
    };
    const passo = () => {
      const agora = performance.now();
      const dt = Math.min(1, (agora - antes) / 1000);
      antes = agora;
      if (document.hidden) return; // aba escondida: nem gasta bateria nem avança a cor
      t += dt * velocidade;
      pintar();
      if (raiz.classList.contains("chatOpen")) setFrase(false);
      else if (!revelou && usou >= 0 && t > FRASE_APOS_S && agora - usou > FRASE_APOS_USO_S * 1000) {
        revelou = true;
        setFrase(true);
      }
    };
    const aoUsar = () => { usou = performance.now(); };

    raiz.classList.add("camuflando");
    pintar();
    const relogio = setInterval(passo, PASSO_MS);
    const tema = new MutationObserver(pintar);
    tema.observe(raiz, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener(USO_EVENT, aoUsar);
    return () => {
      clearInterval(relogio);
      tema.disconnect();
      window.removeEventListener(USO_EVENT, aoUsar);
    };
  }, []);

  return (
    <aside className={`revelacao${frase ? " isOn" : ""}`} inert={!frase} data-testid="camuflagem-frase">
      <button type="button" className="revelacaoFechar" onClick={() => setFrase(false)} aria-label="Fechar">×</button>
      <div className="antesDepois" aria-hidden="true">
        <Polvo size={64} fixo />
        <span>→</span>
        <Polvo size={64} />
      </div>
      <p role="status">{frase && <><b>Percebeu?</b> O site mudou de cor enquanto você usava. Polvos fazem isso.</>}</p>
    </aside>
  );
}
