import test from "node:test";
import assert from "node:assert/strict";
import { isBot, visitSource } from "../../src/lib/visits.js";

test("classifica a origem da visita", () => {
  const source = (referrer) => visitSource(referrer, "octopusia.org");
  assert.equal(source(""), "direto");
  assert.equal(source("https://www.google.com.br/"), "google");
  assert.equal(source("https://gemini.google.com/app"), "ia");
  assert.equal(source("https://www.linkedin.com/feed/"), "linkedin");
  assert.equal(source("android-app://com.linkedin.android/"), "linkedin");
  assert.equal(source("https://l.instagram.com/?u=x"), "instagram");
  assert.equal(source("https://exemplo.com.br/pagina"), "outros");
  assert.equal(source("https://naogoogle.com/"), "outros");
  assert.equal(source("https://www.octopusia.org/privacidade"), null);
});

test("robô não conta como visita", () => {
  assert.equal(isBot(""), true);
  assert.equal(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
  assert.equal(isBot("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0"), true);
  assert.equal(isBot("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Safari/604.1"), false);
});
