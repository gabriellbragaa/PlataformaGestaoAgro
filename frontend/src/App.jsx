import React, { useState } from "react";
import {
  ArrowRight,
  LayoutDashboard,
  Users,
  Sprout,
  Beef,
  Building2,
  UserRound,
  BriefcaseBusiness,
  Package,
  Handshake,
  Warehouse,
  ShoppingBasket,
  Search,
  FileSpreadsheet,
  Zap,
  ShieldCheck,
  Menu,
  X,
  Leaf,
  ChevronRight,
  ChevronDown, // MENU SUPERIOR
  Lock, // AUTH
  LogOut, // AUTH
  // Ícones das novas funcionalidades
  Wheat,
  Boxes,
  Tractor,
  Droplets,
  Scale,
} from "lucide-react";


import { useAuth } from "./contexts/AuthContext"; // AUTH

import Home from "./pages/Home";
import Acesso from "./pages/Acesso";
import Dashboard from "./pages/Dashboard";
import Produtores from "./pages/Produtores";
import Produtos from "./pages/Produtos";
import Agricultores from "./pages/Agricultores";
import Pecuaristas from "./pages/Pecuaristas";
import Empresas from "./pages/Empresas";
import Cooperativas from "./pages/Cooperativas";
import Funcionarios from "./pages/Funcionarios";
import Clientes from "./pages/Clientes";
import Recursos from "./pages/Recursos";
import Parcerias from "./pages/Parcerias";
import BusinessIntelligence from "./pages/BusinessIntelligence";

import Insumos from "./pages/Insumos";
import Maquinas from "./pages/Maquinas";
import Safras from "./pages/Safras";
import Recebimentos from "./pages/Recebimentos"; // CORRIGIDO: componente precisa ser maiúsculo
import Irrigacao from "./pages/Irrigacao";

import "./App.css";
import "./agro.css"; // estilos globais do sistema

// AUTH: abas que qualquer visitante pode abrir
const PUBLIC_TABS = [
  "home",
  "business-intelligence",
  "dashboard",
  "acesso",
  "pecuaristas",
  "produtores",
  "produtos",
  "agricultores",
  "empresas",
  "cooperativas",
  "funcionarios",
  "clientes",
  "recursos",
  "parcerias",
  "insumos",
  "maquinas",
  "safras",
  "recebimentos",
  "irrigacao",
];

const pages = [
  {
    id: "dashboard",
    name: "Dashboard",
    desc: "Indicadores e visão geral da operação.",
    icon: LayoutDashboard,
  },
  {
    id: "business-intelligence",
    name: "Business Intelligence",
    desc: "Análises estratégicas e indicadores para apoiar decisões.",
    icon: LayoutDashboard,
  },
  {
    id: "produtores",
    name: "Produtores",
    desc: "Cadastro e organização dos produtores rurais.",
    icon: Users,
  },
  {
    id: "agricultores",
    name: "Agricultores",
    desc: "Gestão de agricultores e atividades agrícolas.",
    icon: Sprout,
  },
  {
    id: "pecuaristas",
    name: "Pecuaristas",
    desc: "Informações e cadastro de criadores e rebanhos.",
    icon: Beef,
  },
  {
    id: "cooperativas",
    name: "Cooperativas",
    desc: "Cooperados, capacidade produtiva e dados cadastrais.",
    icon: Warehouse,
  },
  {
    id: "empresas",
    name: "Empresas",
    desc: "Cadastro e integração de empresas parceiras.",
    icon: Building2,
  },
  {
    id: "clientes",
    name: "Clientes",
    desc: "Organização dos clientes e seus dados.",
    icon: UserRound,
  },
  {
    id: "funcionarios",
    name: "Funcionários",
    desc: "Cadastro e gestão da equipe.",
    icon: BriefcaseBusiness,
  },
  {
    id: "recursos",
    name: "Recursos",
    desc: "Controle de insumos, máquinas e recursos.",
    icon: Package,
  },
  {
    id: "produtos",
    name: "Produtos",
    desc: "Catálogo de produtos e informações de produção.",
    icon: ShoppingBasket,
  },
  {
    id: "parcerias",
    name: "Parcerias",
    desc: "Conexões e acordos entre participantes do agro.",
    icon: Handshake,
  },
  {
    id: "safras",
    name: "Safras",
    desc: "Plantio, manejo, colheita e produtividade.",
    icon: Wheat,
  },
  {
    id: "insumos",
    name: "Insumos",
    desc: "Estoque de sementes, adubos e defensivos, com lotes.",
    icon: Boxes,
  },
  {
    id: "maquinas",
    name: "Máquinas",
    desc: "Uso, agendamento e manutenção de equipamentos.",
    icon: Tractor,
  },
  {
    id: "irrigacao",
    name: "Irrigação",
    desc: "Controle do uso de água e irrigação.",
    icon: Droplets,
  },
  {
    id: "recebimentos",
    name: "Recebimentos",
    desc: "Pesagem, classificação e nota de recebimento.",
    icon: Scale,
  },
];

// MENU SUPERIOR: acesso rápido por id e agrupamento dos itens
const pagesById = Object.fromEntries(pages.map((p) => [p.id, p]));

const menuGroups = [
  { label: "Análise", ids: ["dashboard", "business-intelligence"] },
  {
    label: "Cadastros",
    ids: [
      "produtores",
      "agricultores",
      "pecuaristas",
      "clientes",
      "funcionarios",
      "empresas",
    ],
  },
  { label: "Mercado", ids: ["cooperativas", "produtos", "parcerias"] },
  {
    label: "Operação",
    ids: [
      "safras",
      "insumos",
      "maquinas",
      "irrigacao",
      "recebimentos",
      "recursos",
    ],
  },
];

const features = [
  {
    icon: Search,
    title: "Gestão centralizada",
    desc: "Informações organizadas para facilitar a consulta e o acompanhamento.",
  },
  {
    icon: FileSpreadsheet,
    title: "Importação de planilhas",
    desc: "Facilite o cadastro de dados utilizando arquivos compatíveis.",
  },
  {
    icon: Zap,
    title: "Decisões baseadas em dados",
    desc: "Indicadores para apoiar o planejamento e a gestão das atividades.",
  },
];

function App() {
  // AUTH
  const { autenticado, user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState("home");
  const [pendingTab, setPendingTab] = useState(null); // AUTH: destino desejado antes do login
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null); // MENU SUPERIOR: dropdown aberto

  // AUTH: sem login, qualquer aba privada vira "acesso".
  // Cobre também logout e sessão expirada.
  const currentTab =
    !autenticado && !PUBLIC_TABS.includes(activeTab) ? "acesso" : activeTab;

  const navigate = (id) => {
    // AUTH: bloqueia áreas privadas e lembra para onde o usuário queria ir
    if (!autenticado && !PUBLIC_TABS.includes(id)) {
      setPendingTab(id);
      setActiveTab("acesso");
    } else {
      setActiveTab(id);
    }

    setMenuOpen(false);
    setOpenGroup(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // AUTH: chamado pelo Acesso após login bem-sucedido
  const handleLoginSucesso = () => {
    setActiveTab(pendingTab || "dashboard");
    setPendingTab(null);
  };

  // AUTH
  const handleSair = () => {
    logout();
    setPendingTab(null);
    setActiveTab("home");
    setMenuOpen(false);
    setOpenGroup(null);
  };

  const renderContent = () => {
    switch (currentTab) {
      case "home":
        return <Home />;

      case "acesso":
        return (
          <Acesso
            onVoltar={() => {
              setPendingTab(null);
              navigate("home");
            }}
            onSucesso={handleLoginSucesso}
          />
        );

      case "dashboard":
        return <Dashboard />;

      case "business-intelligence":
        return <BusinessIntelligence />;

      case "produtores":
        return <Produtores />;

      case "produtos":
        return <Produtos />;

      case "agricultores":
        return <Agricultores />;

      case "pecuaristas":
        return <Pecuaristas />;

      case "empresas":
        return <Empresas />;

      case "cooperativas":
        return <Cooperativas />;

      case "funcionarios":
        return <Funcionarios />;

      case "clientes":
        return <Clientes />;

      case "recursos":
        return <Recursos />;

      case "parcerias":
        return <Parcerias />;

      case "insumos":
        return <Insumos />;

      case "maquinas":
        return <Maquinas />;

      case "safras":
        return <Safras />;

      case "recebimentos":
        return <Recebimentos />;

      case "irrigacao":
        return <Irrigacao />;

      default:
        return <Home />;
    }
  };

  // AUTH: a tela de acesso ocupa a página toda, sem menu
  if (currentTab === "acesso") {
    return renderContent();
  }


  // A página Home continua sendo o ponto de entrada do sistema.
  // As demais áreas usam o layout com menu superior.
  if (currentTab !== "home") {
    return (
      <div className="app-container app-container--top">
        {/* Fecha o dropdown ao clicar fora */}
        {openGroup && (
          <div
            className="topbar-backdrop"
            onClick={() => setOpenGroup(null)}
          />
        )}

        <header className="topbar">
          <button className="topbar-brand" onClick={() => navigate("home")}>
            <span className="brand-icon">
              <Sprout size={22} />
            </span>
            <span>
              AutoAgro<span className="brand-accent">Nordeste</span>
            </span>
          </button>

          <button
            className="topbar-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <nav className={`topbar-nav ${menuOpen ? "open" : ""}`}>
            <button className="topbar-link" onClick={() => navigate("home")}>
              <Leaf size={16} />
              Início
            </button>

            {menuGroups.map((group) => {
              const isOpen = openGroup === group.label;
              const isActive = group.ids.includes(currentTab);

              return (
                <div className="topbar-group" key={group.label}>
                  <button
                    className={`topbar-link ${isActive ? "active" : ""}`}
                    aria-expanded={isOpen}
                    onClick={() => setOpenGroup(isOpen ? null : group.label)}
                  >
                    {group.label}
                    <ChevronDown
                      size={14}
                      className={`chevron ${isOpen ? "rotated" : ""}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="topbar-dropdown">
                      {group.ids.map((id) => {
                        const item = pagesById[id];
                        const Icon = item.icon;
                        // AUTH: cadeado para visitantes nas áreas privadas
                        const bloqueado =
                          !autenticado && !PUBLIC_TABS.includes(id);

                        return (
                          <button
                            key={id}
                            className={`dropdown-item ${currentTab === id ? "active" : ""
                              }`}
                            onClick={() => navigate(id)}
                          >
                            <Icon size={17} />
                            <span>{item.name}</span>
                            {bloqueado && (
                              <Lock size={13} className="dropdown-lock" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* AUTH: Entrar / Sair */}
          <div className="topbar-user">
            {autenticado ? (
              <>
                <span className="topbar-hello">Olá, {user?.nome}</span>
                <button className="topbar-link" onClick={handleSair}>
                  <LogOut size={16} />
                  Sair
                </button>
              </>
            ) : (
              <button
                className="topbar-link"
                onClick={() => navigate("acesso")}
              >
                <ArrowRight size={16} />
                Entrar
              </button>
            )}
          </div>
        </header>

        <main className="main-content main-content--top">
          {renderContent()}
        </main>
      </div>
    );
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <a
          href="#inicio"
          className="landing-brand"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-icon">
            <Sprout size={27} />
          </span>
          <span>
            AutoAgro<span className="brand-accent">Nordeste</span>
          </span>
        </a>

        <nav className={`landing-nav ${menuOpen ? "nav-open" : ""}`}>
          <a href="#inicio" onClick={() => setMenuOpen(false)}>
            Início
          </a>
          <a href="#telas" onClick={() => setMenuOpen(false)}>
            Plataforma
          </a>
          <a href="#recursos" onClick={() => setMenuOpen(false)}>
            Recursos
          </a>

          {/* AUTH: botão muda conforme o estado de login */}
          {autenticado ? (
            <button className="header-cta" onClick={handleSair}>
              Sair <LogOut size={16} />
            </button>
          ) : (
            <button className="header-cta" onClick={() => navigate("acesso")}>
              Acessar sistema <ArrowRight size={16} />
            </button>
          )}
        </nav>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-background" />

          <div className="hero-overlay" />

          <div className="hero-content">
            <div className="hero-eyebrow">
              <span className="eyebrow-line" />
              TECNOLOGIA PARA O AGRONEGÓCIO
            </div>

            <h1>
              Do campo à cooperativa,
              <br />
              <span>tudo em um só lugar.</span>
            </h1>

            <p className="hero-description">
              Conecte produtores, cooperativas e empresas em uma plataforma
              desenvolvida para simplificar a gestão e fortalecer o
              agronegócio nordestino.
            </p>

            <div className="hero-actions">
              <a className="primary-button" href="#telas">
                Explorar plataforma <ArrowRight size={18} />
              </a>

              <a className="secondary-button" href="#recursos">
                Conhecer recursos
              </a>
            </div>

            <div className="hero-bottom-note">
              <span className="hero-note-icon">
                <Leaf size={18} />
              </span>
              <span>
                <strong>Gestão integrada</strong>
                <small>Informação para melhores decisões</small>
              </span>
            </div>
          </div>

          <div className="hero-side-label">
            AGRICULTURA · TECNOLOGIA · CONEXÃO
          </div>
        </section>

        <section className="platform-section" id="telas">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">
                <span className="section-eyebrow-dot" />
                UM ECOSSISTEMA CONECTADO
              </span>
              <h2>
                Tudo o que você precisa
                <br />
                <span>para gerir o agro.</span>
              </h2>
            </div>

            <p>
              Explore as áreas da plataforma e encontre em um só ambiente as
              ferramentas para organizar sua operação.
            </p>
          </div>

          <div className="platform-grid">
            {pages.map((page, index) => {
              const Icon = page.icon;
              // AUTH: indica áreas que exigem login
              const bloqueado =
                !autenticado && !PUBLIC_TABS.includes(page.id);

              return (
                <button
                  key={page.id}
                  className="platform-card"
                  onClick={() => navigate(page.id)}
                >
                  <div className="card-top">
                    <span className="card-icon">
                      <Icon size={23} />
                    </span>
                    <span className="card-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3>{page.name}</h3>
                  <p>{page.desc}</p>

                  <span className="card-link">
                    {bloqueado ? (
                      <>
                        Entrar para acessar <Lock size={15} />
                      </>
                    ) : (
                      <>
                        Acessar área <ChevronRight size={17} />
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="features-section" id="recursos">
          <div className="features-intro">
            <span className="section-eyebrow light-eyebrow">
              <span className="section-eyebrow-dot" />
              TECNOLOGIA A SERVIÇO DO CAMPO
            </span>

            <h2>
              Menos burocracia.
              <br />
              <span>Mais inteligência.</span>
            </h2>

            <p>
              Ferramentas para organizar informações, integrar participantes
              e apoiar decisões mais estratégicas.
            </p>

            {/* AUTH: logado vai direto ao dashboard */}
            <button
              className="features-button"
              onClick={() => navigate(autenticado ? "dashboard" : "acesso")}
            >
              {autenticado ? "Abrir dashboard" : "Acessar plataforma"}{" "}
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="features-list">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article className="feature-item" key={feature.title}>
                  <span className="feature-icon">
                    <Icon size={23} />
                  </span>

                  <div>
                    <h3>{feature.title}</h3>
                    <p>{feature.desc}</p>
                  </div>

                  <ArrowRight className="feature-arrow" size={19} />
                </article>
              );
            })}
          </div>
        </section>

        <section className="closing-section">
          <div className="closing-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <h2>Um agro mais conectado começa com informação.</h2>
            <p>
              Organize seus cadastros e acompanhe sua operação em uma
              plataforma centralizada.
            </p>
          </div>

          {/* AUTH */}
          <button
            className="closing-button"
            onClick={() => navigate(autenticado ? "dashboard" : "acesso")}
          >
            {autenticado ? "Ir para o dashboard" : "Entrar no sistema"}{" "}
            <ArrowRight size={17} />
          </button>
        </section>
      </main>

      <footer className="landing-footer">
        <a href="#inicio" className="footer-brand">
          <Sprout size={20} />
          AutoAgroNordeste
        </a>
        <p>Gestão inteligente para o agronegócio nordestino.</p>
        <span>© {new Date().getFullYear()} AutoAgroNordeste</span>
      </footer>
    </div>
  );
}

export default App;