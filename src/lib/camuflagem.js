// Camuflagem: o site muda de cor bem devagar, como um polvo. Sempre começa em vermelho, a cor da marca.
// Matiz, croma e luz em OKLCH. A ordem segue o círculo de cores, para nenhuma passagem ficar acinzentada.
export const CORES = [
  { nome: "vermelho", h: 25.6, c: 0.205, l: 0.556 },
  { nome: "laranja", h: 48, c: 0.16, l: 0.565 },
  { nome: "ambar", h: 80, c: 0.115, l: 0.55 },
  { nome: "verde", h: 155, c: 0.12, l: 0.52 },
  { nome: "azul", h: 255, c: 0.17, l: 0.53 },
  { nome: "roxo", h: 295, c: 0.21, l: 0.53 }
];

/** Segundos parado no vermelho inicial, de cada passagem e de descanso em cada cor nova. */
export const INICIO_S = 20;
export const TROCA_S = 40;
export const PAUSA_S = 10;
export const VOLTA_S = CORES.length * (TROCA_S + PAUSA_S);

/** @param {number} t segundos desde que a pessoa chegou */
export function estado(t) {
  if (t < INICIO_S) return { de: 0, para: 0, k: 0 };
  const etapa = TROCA_S + PAUSA_S;
  const u = t - INICIO_S;
  const n = Math.floor(u / etapa);
  const p = Math.min(1, (u % etapa) / TROCA_S);
  return { de: n % CORES.length, para: (n + 1) % CORES.length, k: p * p * (3 - 2 * p) };
}

/**
 * Opacidade de cada polvo colorido sobre o vermelho, que fica por baixo.
 * @param {number} t
 */
export function opacidades(t) {
  const { de, para, k } = estado(t);
  return CORES.map((_, n) => {
    if (n === 0) return de === 0 || para === 0 ? 1 : 0;
    if (n === para) return k;
    // A cor antiga segue inteira por baixo da nova; só na volta ao vermelho é ela que some.
    if (n === de) return para === 0 ? 1 - k : 1;
    return 0;
  });
}

/**
 * Variáveis de cor do site no segundo t.
 * @param {number} t
 * @param {boolean} escuro
 * @returns {Record<string, string>}
 */
export function paleta(t, escuro) {
  const { de, para, k } = estado(t);
  const a = CORES[de];
  const b = CORES[para];
  const entre = (/** @type {number} */ x, /** @type {number} */ y) => x + (y - x) * k;
  const h = entre(a.h, b.h < a.h ? b.h + 360 : b.h);
  const c = entre(a.c, b.c);
  const l = entre(a.l, b.l);
  const fundo = Math.min(1, t / 50); // o fundo ganha cor aos poucos
  const cor = (/** @type {number} */ L, /** @type {number} */ C, matiz = h) => `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${(matiz % 360).toFixed(2)})`;
  if (escuro) {
    return {
      "--accent": cor(l + 0.18, c * 0.77),
      "--accent-2": cor(0.8, 0.12, h + 20),
      "--accent-soft": cor(0.25, 0.05),
      "--accent-text": cor(0.83, c * 0.48),
      "--bg": cor(0.145 + 0.02 * fundo, 0.004 + 0.018 * fundo),
      "--surface": cor(0.182 + 0.013 * fundo, 0.004 + 0.014 * fundo)
    };
  }
  return {
    "--accent": cor(l, c),
    "--accent-2": cor(0.73, 0.15, h + 15),
    "--accent-soft": cor(0.95, 0.024),
    "--accent-text": cor(l - 0.06, c * 0.92),
    "--bg": cor(0.985 - 0.007 * fundo, 0.002 + 0.012 * fundo),
    "--surface-2": cor(0.963 - 0.008 * fundo, 0.003 + 0.012 * fundo)
  };
}
