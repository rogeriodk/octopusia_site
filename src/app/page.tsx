import AIInteractive from "../components/ai-interactive";
import { icons } from "../components/Icons";
import LeadForm from "../components/LeadForm";
import LiveDemo from "../components/LiveDemo";
import { CONTACT, whatsappLink } from "../lib/contact";

const solutions = [
  { icon: icons.scale, title: "IA Jurídica", text: "Converse com contratos, peças e a base do escritório, com respostas apoiadas em evidências.", color: "green" },
  { icon: icons.truck, title: "E-commerce & Entregas", text: "Copiloto que responde compradores sobre pedidos e entregas com os dados reais da loja e do rastreio.", color: "coral" },
  { icon: icons.chat, title: "Atendimento Inteligente", text: "Assistentes que entendem contexto, consultam conhecimento e ajudam a resolver solicitações.", color: "violet" },
  { icon: icons.blueprint, title: "Documentos & Engenharia", text: "Do projeto em DWG à lista de materiais em planilha, com a origem de cada quantidade.", color: "teal" },
  { icon: icons.trophy, title: "Esporte & Equipes", text: "Ranking, agenda e um assistente que responde atletas e pais, para academias e clubes.", color: "indigo" },
  { icon: icons.flow, title: "Automação", text: "Automatize tarefas repetitivas e conecte sistemas, dados e Inteligência Artificial.", color: "blue" }
];

const projects = [
  { tag: "DOCUMENTOS + IA", title: "IA Jurídica", text: "Experiência de conversa com documentos, contexto processual e pesquisa orientada por evidências.", caps: ["RAG", "Documentos", "Contexto"] },
  { tag: "E-COMMERCE", title: "Copiloto de Entregas", text: "Responde \"cadê meu pedido?\" no WhatsApp e nos marketplaces, conecta operadores logísticos e avisa a equipe sobre atrasos antes da reclamação.", caps: ["Marketplaces", "Logística", "WhatsApp"] },
  { tag: "CONHECIMENTO", title: "Central de Conhecimento Escolar", text: "Assistente contextual que transforma documentos institucionais em respostas úteis para as famílias, com console para a central.", caps: ["Busca semântica", "Sessão", "Auditoria"] },
  { tag: "ENGENHARIA", title: "Engenharia Documental", text: "Lê projetos em DWG ou DXF de qualquer disciplina e gera a lista de materiais em planilha. Cada quantidade mostra se veio de tabela do desenho, medição ou inferência, e divergências viram alerta.", caps: ["DWG/DXF", "Lista de materiais", "Rastreabilidade"] },
  { tag: "ESPORTE", title: "Central do Atleta", text: "Ranking automático de simples e duplas, agenda, avisos e um assistente que responde atletas e pais da equipe.", caps: ["Ranking", "Agenda", "Assistente"] },
  { tag: "PRODUTO DIGITAL", title: "Aproxima Fidelização", text: "Produto digital para relacionamento, cartão de fidelidade, campanhas e experiências do cliente.", caps: ["SaaS", "PWA", "Automação"] }
];

const capabilities = [
  "Conversar com documentos",
  "Automatizar processos",
  "Integrar sistemas e APIs",
  "Criar agentes com contexto",
  "Interpretar dados e evidências"
];

export default function Home() {
  const whatsapp = whatsappLink();
  return (
    <main>
      <section className="hero" id="inicio">
        <div className="wrap heroGrid">
          <div className="heroCopy">
            <span className="eyebrow">AUTOMAÇÃO COM INTELIGÊNCIA ARTIFICIAL</span>
            <h1>Coloque a IA para trabalhar na sua <em>empresa.</em></h1>
            <p className="lead">Automação com IA conectada aos sistemas que você já usa, do primeiro processo até a operação inteira. Descreva um processo e veja a solução funcionando agora.</p>
            <div className="actions">
              <a className="btn primary" href="#demo">Ver a IA funcionando <span>→</span></a>
              <a className="btn light" href="#solucoes">Ver Soluções</a>
            </div>
            <div className="miniTrust">
              <span><i className="greenDot" /> Tecnologia aplicada</span>
              <span><i className="shieldMark">{icons.shield}</i> Segurança por desenho</span>
              <span><i className="chartMark">{icons.trend}</i> Foco em resultado</span>
            </div>
          </div>
          <AIInteractive />
        </div>
      </section>

      <LiveDemo />

      <section className="section solutionsSection" id="solucoes">
        <div className="wrap">
          <div className="sectionIntro">
            <div><span className="eyebrow">NOSSAS SOLUÇÕES</span><h2>Soluções inteligentes para desafios reais</h2></div>
            <p>Da análise de documentos à automação completa de processos, combinamos IA, segurança e engenharia para criar soluções que se encaixam na operação real.</p>
          </div>
          <div className="solutionGrid">
            {solutions.map((solution) => (
              <article className={`solutionCard ${solution.color}`} key={solution.title}>
                <span className="solutionIcon">{solution.icon}</span>
                <h3>{solution.title}</h3>
                <p>{solution.text}</p>
                <a href="#ia">Explorar com a IA <span>→</span></a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section projectsSection" id="projetos">
        <div className="wrap">
          <div className="sectionIntro compact">
            <div><span className="eyebrow">PROJETOS & EXPERIÊNCIAS</span><h2>IA em ação, não apenas em apresentação</h2></div>
            <p>O portfólio mostra classes de problema que já estamos transformando em produtos, motores e experiências demonstráveis.</p>
          </div>
          <div className="projectGrid">
            {projects.map((project, index) => (
              <article className="projectCard" key={project.title}>
                <div className={`projectVisual projectVisual${index + 1}`} aria-hidden="true"><span>{index + 1}</span><i /></div>
                <div className="projectContent">
                  <span className="projectTag">{project.tag}</span>
                  <h3>{project.title}</h3>
                  <p>{project.text}</p>
                  <div className="capRow">{project.caps.map((cap) => <span key={cap}>{cap}</span>)}</div>
                  <a href="#ia">Quero entender este caso <span>→</span></a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="capabilitiesBand" id="capacidades">
        <div className="wrap">
          <span className="eyebrow">CAPACIDADES OCTOPUS</span>
          <div className="capabilityGrid">
            {capabilities.map((capability, index) => <div key={capability}><span>0{index + 1}</span><strong>{capability}</strong></div>)}
          </div>
        </div>
      </section>

      <section className="section processSection" id="como-funciona">
        <div className="wrap processGrid">
          <div className="processCopy">
            <span className="eyebrow">COMO TRABALHAMOS</span>
            <h2>Do problema real à solução funcionando</h2>
            <p>A tecnologia entra depois do entendimento do processo. O objetivo é resolver a classe do problema, integrar o que já existe e medir o comportamento da solução.</p>
            <a className="textLink" href="#ia">Conte seu problema para a IA <span>→</span></a>
          </div>
          <div className="processSteps">
            <article><span>01</span><div><strong>Entender</strong><p>Mapeamos processo, contexto, dados e objetivo.</p></div></article>
            <article><span>02</span><div><strong>Projetar</strong><p>Definimos capacidades, integrações e controles necessários.</p></div></article>
            <article><span>03</span><div><strong>Construir</strong><p>Implementamos software, IA, automações e observabilidade.</p></div></article>
            <article><span>04</span><div><strong>Homologar</strong><p>Testamos, medimos, corrigimos e evoluímos antes de produção.</p></div></article>
          </div>
        </div>
      </section>

      <section className="diagnosticSection" id="diagnostico">
        <div className="wrap diagnosticBox">
          <div>
            <span className="eyebrow">DIAGNÓSTICO OCTOPUS</span>
            <h2>Tem um problema que ainda não sabe como automatizar?</h2>
            <p>Converse com o assistente do site. Ele entende o seu cenário, aponta onde a automação com IA pode ajudar e marca o diagnóstico com a equipe, que termina em uma proposta.</p>
          </div>
          <a className="btn primary" href="#ia">Iniciar diagnóstico <span>→</span></a>
        </div>
      </section>

      <section className="section aboutSection" id="sobre">
        <div className="wrap aboutGrid">
          <div><span className="eyebrow">SOBRE A OCTOPUS IA</span><h2>Uma inteligência central conectada a várias capacidades.</h2></div>
          <div><p>Construímos soluções sob medida combinando Inteligência Artificial, desenvolvimento de software, documentos, dados, integrações e automação.</p><p>O site foi pensado para demonstrar essa abordagem na prática: você pode conhecer o portfólio e, ao mesmo tempo, conversar com uma IA sobre o seu próprio negócio.</p></div>
        </div>
      </section>

      <section className="contactSection" id="contato">
        <div className="wrap contactBox">
          <div className="contactCopy">
            <span className="eyebrow inverted">VAMOS CRIAR ALGO</span>
            <h2>O próximo projeto pode começar com uma conversa.</h2>
            <p>Conte o processo, o problema ou a ideia. Respondemos em até 1 dia útil, ou você pode conversar agora com a IA do site.</p>
            <div className="contactChannels">
              {whatsapp && <a className="channel" href={whatsapp} target="_blank" rel="noopener noreferrer">{icons.whatsapp}<span><strong>WhatsApp</strong><small>Fale direto com a equipe</small></span></a>}
              <a className="channel" href={`mailto:${CONTACT.email}`}>{icons.mail}<span><strong>E-mail</strong><small>{CONTACT.email}</small></span></a>
              <a className="channel" href="#ia">{icons.spark}<span><strong>IA ao vivo</strong><small>Converse e marque o diagnóstico</small></span></a>
            </div>
          </div>
          <LeadForm />
        </div>
      </section>
    </main>
  );
}
