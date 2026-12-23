import test from "node:test";
import assert from "node:assert/strict";
import { CORES, INICIO_S, VOLTA_S, estado, opacidades, paleta } from "../../src/lib/camuflagem.js";

const numeros = (cor) => cor.match(/[\d.]+/g).map(Number);
const giro = (a, b) => Math.abs(((b - a + 540) % 360) - 180);

test("começa em vermelho e volta ao vermelho", () => {
  assert.deepEqual(estado(0), { de: 0, para: 0, k: 0 });
  assert.deepEqual(opacidades(0), [1, 0, 0, 0, 0, 0]);
  assert.equal(numeros(paleta(INICIO_S + VOLTA_S, false)["--accent"])[2], CORES[0].h);
});

test("nunca dá salto de cor, nos dois temas", () => {
  for (const escuro of [false, true]) {
    for (let t = 0; t < INICIO_S + VOLTA_S * 2; t += 0.5) {
      const a = paleta(t, escuro);
      const b = paleta(t + 0.5, escuro);
      for (const nome of Object.keys(a)) {
        const [l1, c1, h1] = numeros(a[nome]);
        const [l2, c2, h2] = numeros(b[nome]);
        assert.ok(Math.abs(l2 - l1) < 0.005 && Math.abs(c2 - c1) < 0.005 && giro(h1, h2) < 2.5, `${nome} em ${t}s`);
      }
    }
  }
});

test("o polvo troca de tom sem ficar transparente", () => {
  for (let t = 0; t < INICIO_S + VOLTA_S * 2; t += 0.5) {
    const o = opacidades(t);
    assert.equal(Math.max(...o), 1, `em ${t}s`);
    opacidades(t + 0.5).forEach((v, n) => {
      // O tom de baixo pode sumir de uma vez, porque já está todo coberto pelo novo.
      const coberto = o.some((x, m) => m > n && x > 0.99);
      assert.ok(coberto || Math.abs(v - o[n]) < 0.03, `tom ${n} em ${t}s`);
    });
  }
});
