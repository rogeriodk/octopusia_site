"use client";

import { useEffect, useState } from "react";
import { andamento, CORES, opacidades, paleta, PARADO_MS, TROCA_MS } from "../lib/camuflagem.js";
import { USO_EVENT } from "../lib/chat-events";
import { Polvo } from "./BrandLogo";

const PASSO_MS = 250;
/** Depois de uma troca, espera este tempo antes de reagir a outra parte da página. */
const DESCANSO_MS = 4000;
/** A pessoa precisa parar na seção: rolar direto por ela não troca a cor. */
const CHEGOU_MS = 500;
/** A frase só aparece depois de duas trocas e de a pessoa ter tempo de ler o resultado. */
const FRASE_APOS_TROCAS = 2;
const FRASE_APOS_USO_MS = 8000;

function secaoNoMeio() {
  const meio = window.innerHeight / 2;
  return [...document.querySelectorAll("main > section")].findIndex((secao) => {
    const { top, bottom } = secao.getBoundingClientRect();
    return top <= meio && bottom > meio;
  });
}

export default function Camuflagem() {
  const [frase, setFrase] = useState(false);

  useEffect(() => {
    // Navegador antigo, sem OKLCH: o site fica em vermelho.
    if (!window.CSS?.supports?.("color", "oklch(0.5 0.1 20)")) return;
    const raiz = document.documentElement;
    let cor = 0;
    let trocas = 0;
    let parado = 0; // ms na cor atual, só com a aba visível
    let inicioTroca = -1;
    let quadro = 0;
    let usou = -1;
    let revelou = false;
    let antes = performance.now();
    let secao = secaoNoMeio(); // seção em que a cor atual "se camuflou"
    let secaoVista = secao;
    let vistaDesde = antes;

    const pintar = (k = inicioTroca < 0 ? 0 : andamento(performance.now() - inicioTroca)) => {
      const cores = paleta(cor, k, raiz.dataset.theme === "dark");
      for (const nome of ["--surface", "--surface-2"]) if (!(nome in cores)) raiz.style.removeProperty(nome);
      for (const [nome, valor] of Object.entries(cores)) raiz.style.setProperty(nome, valor);
      opacidades(cor, k).forEach((o, n) => raiz.style.setProperty(`--polvo-${n}`, o.toFixed(3)));
    };
    const animar = () => {
      if (performance.now() - inicioTroca >= TROCA_MS) {
        cor = (cor + 1) % CORES.length;
        inicioTroca = -1;
        parado = 0;
        trocas += 1;
        pintar();
        return;
      }
      pintar();
      quadro = requestAnimationFrame(animar);
    };
    const passo = () => {
      const agora = performance.now();
      const dt = Math.min(1000, agora - antes);
      antes = agora;
      if (document.hidden) return; // aba escondida: nem gasta bateria nem avança a cor

      if (inicioTroca < 0) {
        parado += dt;
        const vista = secaoNoMeio();
        if (vista !== secaoVista) {
          secaoVista = vista;
          vistaDesde = agora;
        }
        const chegouEmOutra = vista !== secao && agora - vistaDesde >= CHEGOU_MS && parado >= DESCANSO_MS;
        if (parado >= PARADO_MS || chegouEmOutra) {
          secao = vista;
          inicioTroca = agora;
          quadro = requestAnimationFrame(animar);
        }
      }

      if (raiz.classList.contains("chatOpen")) setFrase(false);
      else if (!revelou && usou >= 0 && inicioTroca < 0 && cor !== 0 && trocas >= FRASE_APOS_TROCAS && agora - usou > FRASE_APOS_USO_MS) {
        revelou = true;
        setFrase(true);
      }
    };
    const aoUsar = () => { usou = performance.now(); };

    raiz.classList.add("camuflando");
    pintar();
    const relogio = setInterval(passo, PASSO_MS);
    const tema = new MutationObserver(() => pintar());
    tema.observe(raiz, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener(USO_EVENT, aoUsar);
    return () => {
      clearInterval(relogio);
      cancelAnimationFrame(quadro);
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
