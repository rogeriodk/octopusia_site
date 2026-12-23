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

A seção `#demo` da home monta, na hora, uma simulação da automação que o visitante descrever. O visitante escolhe o modelo de IA ou compara três lado a lado, cada um com o seu cronômetro. Aparecem só os fornecedores com chave no serviço: `OPENAI_API_KEY` (OpenAI, Responses API), `ANTHROPIC_API_KEY` (Claude, SDK oficial, com fallback automático se o modelo recusar) e `GEMINI_API_KEY` (Google, Interactions API). Todos usam saída estruturada em fluxo e esforço baixo, porque a demonstração vale pela velocidade. Os modelos se trocam por `DEMO_MODEL_OPENAI`, `DEMO_MODEL_ANTHROPIC` e `DEMO_MODEL_GOOGLE`, sem mudar código. Limite de 12 execuções a cada 10 minutos por IP (comparar conta três). Nada é gravado.

## Contagem de visitas

`VisitCounter` avisa `/api/visita` uma vez por entrada no site (recarregar, voltar, robôs e testes automáticos não contam). A rota repassa ao agente comercial (`VISITAS_URL`) só a página e o tipo de origem; o IP, o navegador e o endereço completo de origem não são repassados nem gravados. Não usa cookies. Os totais saem no resumo diário das 8h. `VISITAS_URL` vazia desliga.
