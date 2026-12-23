import test from "node:test";
import assert from "node:assert/strict";
import { CORES, TROCA_MS, andamento, opacidades, paleta } from "../../src/lib/camuflagem.js";

const QUADRO_MS = 1000 / 30;
const numeros = (cor) => cor.match(/[\d.]+/g).map(Number);
const giro = (a, b) => Math.abs(((b - a + 540) % 360) - 180);

test("começa em vermelho e a última cor volta ao vermelho", () => {
  assert.deepEqual(opacidades(0, 0), [1, 0, 0, 0, 0, 0]);
  assert.deepEqual(paleta(CORES.length - 1, 1, false), paleta(0, 0, false));
  assert.equal(andamento(0), 0);
  assert.equal(andamento(TROCA_MS), 1);
});

test("a troca é fluida: nenhum quadro dá salto, nos dois temas", () => {
  for (const escuro of [false, true]) {
    for (let de = 0; de < CORES.length; de += 1) {
      for (let ms = 0; ms < TROCA_MS; ms += QUADRO_MS) {
        const a = paleta(de, andamento(ms), escuro);
        const b = paleta(de, andamento(ms + QUADRO_MS), escuro);
        for (const nome of Object.keys(a)) {
          const [l1, c1, h1] = numeros(a[nome]);
          const [l2, c2, h2] = numeros(b[nome]);
          assert.ok(Math.abs(l2 - l1) < 0.005 && Math.abs(c2 - c1) < 0.005 && giro(h1, h2) < 2.5, `${nome}, cor ${de}, ${ms} ms`);
        }
      }
      // Fim de uma troca igual ao começo da próxima.
      assert.deepEqual(paleta(de, 1, escuro), paleta((de + 1) % CORES.length, 0, escuro));
    }
  }
});

test("o polvo nunca fica transparente durante a troca", () => {
  for (let de = 0; de < CORES.length; de += 1) {
    for (let k = 0; k <= 1; k += 0.05) assert.equal(Math.max(...opacidades(de, k)), 1, `cor ${de}, k ${k}`);
    assert.equal(opacidades(de, 1)[(de + 1) % CORES.length], 1);
  }
});
