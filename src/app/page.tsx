import ChatButton from "../components/ChatButton";
import LiveDemo from "../components/LiveDemo";
import { CONTACT, whatsappLink } from "../lib/contact";

const steps = [
  { n: "01", title: "Descreva o processo", text: "Qualquer rotina que toma tempo da equipe: pedidos, documentos, atendimento, conferências, relatórios." },
  { n: "02", title: "Veja a IA trabalhando", text: "Em segundos a solução aparece rodando com dados de exemplo: o que chega, o que a IA faz e o resultado pronto." },
  { n: "03", title: "Coloque na operação", text: "Um diagnóstico com a equipe mapeia o processo e termina em uma proposta. Depois, implantamos conectado aos seus sistemas." }
];

const areas = [
  { title: "Atendimento", text: "Assistentes que respondem clientes com os dados reais da empresa, no site e no WhatsApp." },
  { title: "Documentos", text: "Leitura, conferência e extração de contratos, notas, projetos e planilhas, com a origem de cada dado." },
  { title: "Operações", text: "Pedidos, cadastros e conferências que hoje alguém digita, feitos pela IA e revisados por quem decide." },
  { title: "Vendas e e-commerce", text: "Pedidos, entregas e marketplaces acompanhados de perto, com aviso antes da reclamação." },
  { title: "Conhecimento interno", text: "A base da empresa respondendo a equipe em segundos, com a fonte de cada resposta." },
  { title: "Seus sistemas", text: "IA dentro do ERP, CRM ou sistema próprio, conectada por API ao que você já usa." }
];

const cases = [
  { tag: "Jurídico", title: "IA Jurídica", text: "Conversa com contratos, peças e a base do escritório, com respostas apoiadas em evidências." },
  { tag: "E-commerce", title: "Copiloto de Entregas", text: "Responde \"cadê meu pedido?\" no WhatsApp e nos marketplaces e avisa a equipe sobre atrasos." },
  { tag: "Engenharia", title: "Engenharia Documental", text: "Lê projetos em DWG ou DXF e gera a lista de materiais em planilha, com a origem de cada quantidade." },
  { tag: "Educação", title: "Central de Conhecimento Escolar", text: "Documentos institucionais viram respostas úteis para as famílias, com console para a equipe." },
  { tag: "Esporte", title: "Central do Atleta", text: "Ranking automático, agenda, avisos e um assistente que responde atletas e pais." },
  { tag: "Produto digital", title: "Aproxima Fidelização", text: "Cartão de fidelidade, campanhas e relacionamento com o cliente em um só produto." }
];

const principles = [
  { title: "Profissional e segura", text: "Dados tratados conforme a LGPD, acesso só ao necessário e política de privacidade clara." },
  { title: "Pessoas no controle", text: "A IA prepara, a equipe aprova. Cada decisão importante tem revisão humana." },
  { title: "Conectada ao que existe", text: "Nada de trocar de sistema: a IA trabalha com o e-mail, a planilha e o ERP de hoje." },
  { title: "Medida antes de produção", text: "Testamos com casos reais da operação e só ligamos quando o resultado aparece." }
];

export default function Home() {
  const whatsapp = whatsappLink();
  return (
    <main>
      <section className="hero" id="demo" aria-label="Demonstração ao vivo">
        <div className="heroGlow" aria-hidden="true" />
        <div className="wrap heroInner">
          <span className="eyebrow"><i className="liveDot" /> DEMONSTRAÇÃO AO VIVO</span>
          <h1>Coloque a IA para trabalhar na sua empresa.</h1>
          <p className="lead">Descreva um processo da sua empresa. Em segundos, a IA monta a solução funcionando, com dados de exemplo.</p>
          <LiveDemo />
        </div>
      </section>

      <section className="section" id="como-funciona">
        <div className="wrap">
          <div className="sectionHead">
            <span className="eyebrow">COMO FUNCIONA</span>
            <h2>Do primeiro processo à operação inteira.</h2>
          </div>
          <div className="steps">
            {steps.map((step) => (
              <article key={step.n}>
                <span>{step.n}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section sectionAlt" id="solucoes">
        <div className="wrap">
          <div className="sectionHead">
            <span className="eyebrow">ONDE A IA ENTRA</span>
            <h2>Em qualquer área que vive de rotina.</h2>
            <p>Começamos pelo processo que mais pesa e escalamos a IA para o resto da empresa.</p>
          </div>
          <div className="areas">
            {areas.map((area) => (
              <article key={area.title}>
                <h3>{area.title}</h3>
                <p>{area.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="projetos">
        <div className="wrap">
          <div className="sectionHead">
            <span className="eyebrow">O QUE JÁ CONSTRUÍMOS</span>
            <h2>IA em ação, não em apresentação.</h2>
          </div>
          <div className="cases">
            {cases.map((item) => (
              <article key={item.title}>
                <span>{item.tag}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section sectionAlt" id="seguranca">
        <div className="wrap">
          <div className="sectionHead">
            <span className="eyebrow">COMO TRABALHAMOS</span>
            <h2>Automação com IA, do jeito certo.</h2>
          </div>
          <div className="principles">
            {principles.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="finalCta" id="contato">
        <div className="wrap finalInner">
          <h2>Pronto para colocar a IA para trabalhar?</h2>
          <p>Converse com o assistente agora e marque o diagnóstico com a equipe. Ou fale com a gente pelo canal que preferir.</p>
          <div className="finalActions">
            <ChatButton className="btn btnPrimary">Conversar agora <span aria-hidden="true">→</span></ChatButton>
            {whatsapp && <a className="btn btnGhost" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            <a className="btn btnGhost" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </div>
        </div>
      </section>
    </main>
  );
}
