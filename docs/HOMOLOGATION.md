# Homologação automatizada

Fluxo: `homologacao` → CI → gatilho EasyPanel → `/health` valida o `GIT_SHA` exato → smoke/regressão → relatórios sanitizados em `homologacao-reports`.

## Configuração externa única

GitHub Actions Secret: `EASYPANEL_DEPLOY_URL`.

GitHub Actions Variable: `HOMOLOG_BASE_URL` (URL pública da homologação, sem barra final).

EasyPanel: repository `rogeriodk/octopusia_site`, branch `homologacao`, Build Path `/`, Dockerfile `Dockerfile`, porta `3000`, environment `APP_ENV=homologacao`.

O EasyPanel fornece `GIT_SHA` em deployments de repositório; o Dockerfile preserva o valor para que `/health` confirme a revisão realmente implantada.

## Formulário de contato (leads)

`POST /api/lead` grava cada contato em `LEADS_DIR/leads.jsonl` (padrão `/tmp/octopus-leads`, que se perde a cada deploy).
No EasyPanel, crie um volume montado em `/app/data` e defina `LEADS_DIR=/app/data/leads`.
`LEAD_WEBHOOK_URL` (opcional) recebe cada lead em JSON. Canais públicos (e-mail, WhatsApp, CNPJ) ficam em `src/lib/contact.ts`.

## Chat do site (Assistente Octopus)

O chat do site conversa com o Assistente Octopus (`rogeriodk/assistente-octopus`, Web Chat do Núcleo Octopus). `/api/ai` repassa cada mensagem para `ASSISTENTE_URL` (padrão `https://assistente.octopusia.org`) e espera a resposta. O histórico, a base de conhecimento, a coleta do contato e a marcação do diagnóstico ficam no assistente; as conversas e os diagnósticos aparecem no console dele (`/console/octopus`, aba Casos). O site não precisa mais de `OPENAI_API_KEY` nem de `CHAT_LOG_DIR`.

## Demonstração ao vivo

A seção `#demo` da home monta, na hora, uma simulação da automação que o visitante descrever. `/api/demo` chama a OpenAI (Responses API, saída estruturada em fluxo) com `OPENAI_API_KEY`; o modelo é `DEMO_MODEL`, ou `OPENAI_MODEL`, ou `gpt-5.6`. Limite de 8 demonstrações a cada 10 minutos por IP. Nada é gravado.
