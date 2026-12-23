// Ponte entre as partes da página e o chat flutuante do Assistente Octopus.
export const CHAT_EVENT = "octopus:chat";

/** Avisa que a pessoa usou a IA do site (demonstração ou chat). */
export const USO_EVENT = "octopus:uso";

export function avisarUso() {
  window.dispatchEvent(new Event(USO_EVENT));
}

export type ChatRequest = {
  /** Mensagem enviada assim que o chat abre. */
  message?: string;
  /** Rótulo curto mostrado no topo do chat (ex.: a demonstração que a pessoa viu). */
  context?: string;
};

export function openChat(request: ChatRequest = {}) {
  window.dispatchEvent(new CustomEvent<ChatRequest>(CHAT_EVENT, { detail: request }));
}
