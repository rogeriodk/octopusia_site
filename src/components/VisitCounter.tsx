"use client";

import { useEffect } from "react";

let sent = false;

/** Avisa uma visita por entrada no site. Não grava nada no navegador; recarregar ou voltar não conta de novo. */
export default function VisitCounter() {
  useEffect(() => {
    if (sent || navigator.webdriver) return;
    sent = true;
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (entry && entry.type !== "navigate") return;
    const page = window.location.pathname;
    void fetch("/api/visita", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page, referrer: document.referrer }),
      keepalive: true
    }).catch(() => undefined);
  }, []);
  return null;
}
