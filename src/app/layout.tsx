import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import Camuflagem from "@/components/Camuflagem";
import ChatButton from "@/components/ChatButton";
import ChatWidget from "@/components/ChatWidget";
import ThemeToggle from "@/components/ThemeToggle";
import VisitCounter from "@/components/VisitCounter";
import { CONTACT, whatsappLink } from "@/lib/contact";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Sem isto, a imagem de compartilhamento sai com endereço localhost.
  metadataBase: new URL("https://octopusia.org"),
  title: "OCTOPUS IA | Coloque a IA para trabalhar na sua empresa",
  description: "Inteligência Artificial, automação e engenharia de software aplicadas a desafios reais de negócio.",
  // O Safari do iPad transforma e-mails e números dos dados fictícios em links.
  formatDetection: { email: false, telephone: false, address: false, date: false },
  openGraph: {
    title: "OCTOPUS IA",
    description: "Coloque a IA para trabalhar na sua empresa.",
    type: "website",
    images: [{ url: "/brand/octopus-ia-compartilhamento.png", width: 1200, height: 630, alt: "OCTOPUS IA" }]
  }
};

const navItems = [
  ["Demonstração", "/#demo"],
  ["Como funciona", "/#como-funciona"],
  ["Soluções", "/#solucoes"],
  ["Projetos", "/#projetos"]
] as const;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const whatsapp = whatsappLink();
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <header className="siteHeader">
          <div className="wrap headerInner">
            <Link className="brandLink" href="/#inicio" aria-label="OCTOPUS IA - início">
              <BrandLogo />
            </Link>

            <nav className="desktopNav" aria-label="Navegação principal">
              {navItems.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
            </nav>

            <div className="headerActions">
              <ThemeToggle />
              <ChatButton className="headerCta">Falar com a Octopus</ChatButton>
            </div>

            <details className="mobileNav">
              <summary aria-label="Abrir menu"><span /><span /><span /></summary>
              <div>
                {navItems.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
                <ChatButton className="mobileCta">Falar com a Octopus</ChatButton>
              </div>
            </details>
          </div>
        </header>

        {children}

        <footer className="siteFooter">
          <div className="wrap footerGrid">
            <div className="footerBrand">
              <BrandLogo compact />
              <p>Inteligência Artificial que conecta tecnologia, processos, conhecimento e resultados.</p>
            </div>
            <div><strong>Navegação</strong><Link href="/#demo">Demonstração</Link><Link href="/#como-funciona">Como funciona</Link><Link href="/#solucoes">Soluções</Link><Link href="/#projetos">Projetos</Link></div>
            <div>
              <strong>Contato</strong>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
              <ChatButton className="footerLinkButton">Conversar com a IA</ChatButton>
            </div>
            <div>
              <strong>Empresa</strong>
              <span>{CONTACT.legalName}</span>
              {CONTACT.cnpj && <span>CNPJ {CONTACT.cnpj}</span>}
              <span>{CONTACT.city}</span>
              <Link href="/privacidade">Política de privacidade</Link>
            </div>
          </div>
          <div className="wrap footerBottom"><span>© 2026 OCTOPUS IA. Todos os direitos reservados.</span><span>{CONTACT.site}</span></div>
        </footer>

        <ChatWidget />
        <Camuflagem />
        <VisitCounter />
      </body>
    </html>
  );
}
