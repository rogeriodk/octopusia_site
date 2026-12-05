// Demonstração ao vivo: o visitante descreve qualquer processo e a IA monta, na hora,
// uma simulação da solução com dados de exemplo. Tipos e prompt compartilhados.

export type DemoStep = { titulo: string; detalhe: string; sistema: string };
export type DemoResult = {
  formato: "tabela" | "mensagem" | "documento";
  titulo: string;
  colunas: string[];
  linhas: string[][];
  texto: string;
};
export type Demo = {
  titulo: string;
  resumo: string;
  entrada: { canal: string; titulo: string; conteudo: string };
  passos: DemoStep[];
  resultado: DemoResult;
  ganhos: string[];
  integracoes: string[];
};

export const DEMO_EXAMPLES = [
  "Recebo pedidos por e-mail e digito tudo no sistema",
  "Conferir notas fiscais contra os pedidos de compra",
  "Responder pacientes que querem remarcar consulta",
  "Montar o relatório semanal de vendas a partir da planilha",
  "Analisar currículos para uma vaga de vendedor",
  "Cobrar clientes com boleto atrasado"
] as const;

export const DEMO_INSTRUCTIONS = `Você monta demonstrações ao vivo para o site da OCTOPUS IA, empresa brasileira que cria automações com IA conectadas aos sistemas que a empresa já usa.

O visitante descreve um processo, um problema ou uma ideia, de qualquer área. Monte na hora uma simulação concreta de como uma automação com IA resolveria isso, rodando com dados de exemplo realistas, como se a solução já estivesse funcionando na empresa dele.

Regras:
- Responda em português do Brasil, com linguagem simples, de quem explica para o dono do negócio.
- "entrada" é o material real que chega para a automação: um e-mail, uma mensagem de WhatsApp, um PDF, uma planilha, um formulário. Escreva o conteúdo de exemplo de forma crível e específica (com datas, quantidades, códigos), em até 600 caracteres.
- "passos" são de 4 a 6 ações que a automação executa, na ordem, cada uma curta (título até 40 caracteres, detalhe até 110). "sistema" é onde a ação acontece (IA, ERP, WhatsApp, E-mail, Planilha, CRM, Agenda, Banco etc.).
- "resultado" é o que a automação entrega pronto. Use "tabela" para dados extraídos ou comparados (até 5 colunas e 6 linhas, colunas e linhas preenchidas, texto vazio), "mensagem" para uma resposta enviada a alguém e "documento" para relatório ou parecer (nesses dois, texto preenchido com até 700 caracteres, colunas e linhas vazias). O resultado precisa ser coerente com a entrada.
- "ganhos" são de 2 a 3 frases curtas e qualitativas sobre o que melhora. Nunca invente números, percentuais, prazos ou preços.
- "integracoes" são de 2 a 4 tipos de sistema que a solução conectaria (por exemplo "ERP", "WhatsApp Business", "Google Planilhas"); não cite marcas de clientes.
- Use somente nomes de pessoas e empresas fictícios. Nunca cite clientes reais da OCTOPUS IA.
- Não peça dados pessoais e não use CPF, senhas ou dados sensíveis, mesmo que fictícios.
- Se o pedido for vago, escolha a interpretação mais comum para uma empresa pequena ou média. Se for ilegal, ofensivo ou sem relação com processos de empresa, monte uma demonstração de atendimento ao cliente com IA e diga no resumo que esse é um exemplo.
- "titulo" é o nome da automação em até 60 caracteres; "resumo" diz em uma frase o que ela faz.`;

export const DEMO_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["titulo", "resumo", "entrada", "passos", "resultado", "ganhos", "integracoes"],
  properties: {
    titulo: { type: "string" },
    resumo: { type: "string" },
    entrada: {
      type: "object",
      additionalProperties: false,
      required: ["canal", "titulo", "conteudo"],
      properties: { canal: { type: "string" }, titulo: { type: "string" }, conteudo: { type: "string" } }
    },
    passos: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["titulo", "detalhe", "sistema"],
        properties: { titulo: { type: "string" }, detalhe: { type: "string" }, sistema: { type: "string" } }
      }
    },
    resultado: {
      type: "object",
      additionalProperties: false,
      required: ["formato", "titulo", "colunas", "linhas", "texto"],
      properties: {
        formato: { type: "string", enum: ["tabela", "mensagem", "documento"] },
        titulo: { type: "string" },
        colunas: { type: "array", items: { type: "string" } },
        linhas: { type: "array", items: { type: "array", items: { type: "string" } } },
        texto: { type: "string" }
      }
    },
    ganhos: { type: "array", items: { type: "string" } },
    integracoes: { type: "array", items: { type: "string" } }
  }
} as const;

// Lê um JSON ainda incompleto (vindo em fluxo), fechando aspas, objetos e listas abertos.
// Devolve null enquanto não houver nada aproveitável.
export function parsePartialJson(source: string): unknown {
  const text = source.trim();
  if (!text.startsWith("{")) return null;
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  let lastSafe = -1;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{" || char === "[") stack.push(char === "{" ? "}" : "]");
    else if (char === "}" || char === "]") stack.pop();
    if (char === "," || char === "{" || char === "[" || char === "}" || char === "]") lastSafe = i;
  }
  const attempts: string[] = [];
  const closers = (pending: string[]) => pending.slice().reverse().join("");
  if (inString && !escaped) attempts.push(`${text}"${closers(stack)}`);
  attempts.push(`${text}${closers(stack)}`);
  if (lastSafe >= 0) {
    const cut = text.slice(0, lastSafe + 1).replace(/,\s*$/, "");
    const reopened: string[] = [];
    let str = false;
    let esc = false;
    for (const char of cut) {
      if (str) {
        if (esc) esc = false;
        else if (char === "\\") esc = true;
        else if (char === '"') str = false;
        continue;
      }
      if (char === '"') str = true;
      else if (char === "{" || char === "[") reopened.push(char === "{" ? "}" : "]");
      else if (char === "}" || char === "]") reopened.pop();
    }
    attempts.push(`${cut}${closers(reopened)}`);
  }
  for (const attempt of attempts) {
    try {
      return JSON.parse(attempt);
    } catch {
      // tenta a próxima forma de fechar
    }
  }
  return null;
}
