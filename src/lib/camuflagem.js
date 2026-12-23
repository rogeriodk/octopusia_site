// Camuflagem: o site muda de cor como um polvo. Sempre começa em vermelho, a cor da marca.
// Matiz, croma e luz em OKLCH. A ordem segue o círculo de cores, para nenhuma passagem ficar
// acinzentada, e do vermelho vai ao roxo porque a primeira troca precisa ser notada.
export const CORES = [
  { nome: "vermelho", h: 25.6, c: 0.205, l: 0.556 },
  { nome: "roxo", h: 295, c: 0.21, l: 0.53 },
  { nome: "azul", h: 255, c: 0.17, l: 0.53 },
  { nome: "verde", h: 155, c: 0.12, l: 0.52 },
  { nome: "ambar", h: 80, c: 0.115, l: 0.55 },
  { nome: "laranja", h: 48, c: 0.16, l: 0.565 }
];

/** Tempo parado em cada cor e duração da troca: o polvo fica quieto e, de repente, muda. */
export const PARADO_MS = 12000;
export const TROCA_MS = 3000;

/**
 * Curva da troca: começa e termina suave.
 * @param {number} ms tempo desde o começo da troca
 */
export function andamento(ms) {
  const p = Math.min(1, Math.max(0, ms / TROCA_MS));
  return p * p * (3 - 2 * p);
}

/**
 * Opacidade de cada polvo colorido sobre o vermelho, que fica por baixo.
 * @param {number} de cor atual
 * @param {number} k quanto já passou para a próxima, de 0 a 1
 */
export function opacidades(de, k) {
  const para = (de + 1) % CORES.length;
  return CORES.map((_, n) => {
    if (n === 0) return de === 0 || (para === 0 && k > 0) ? 1 : 0;
    if (n === para) return k;
    // A cor antiga segue inteira por baixo da nova; só na volta ao vermelho é ela que some.
    if (n === de) return para === 0 ? 1 - k : 1;
    return 0;
  });
}

/**
 * Variáveis de cor do site no meio da troca da cor `de` para a próxima.
 * @param {number} de
 * @param {number} k
 * @param {boolean} escuro
 * @returns {Record<string, string>}
 */
export function paleta(de, k, escuro) {
  const para = (de + 1) % CORES.length;
  const a = CORES[de];
  const b = CORES[para];
  const entre = (/** @type {number} */ x, /** @type {number} */ y) => x + (y - x) * k;
  const h = entre(a.h, b.h > a.h ? b.h - 360 : b.h);
  const c = entre(a.c, b.c);
  const l = entre(a.l, b.l);
  const fundo = entre(de === 0 ? 0 : 1, para === 0 ? 0 : 1); // no vermelho da marca o fundo fica neutro
  const cor = (/** @type {number} */ L, /** @type {number} */ C, matiz = h) => `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${((matiz + 360) % 360).toFixed(2)})`;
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
