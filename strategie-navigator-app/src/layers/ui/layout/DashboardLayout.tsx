import React, { useState } from "react";
import "./DashboardLayout.css";
import {
  LayoutDashboard,
  Download,
  Upload,
  Trash2,
  Activity,
  Target,
  Zap,
  Cpu,
  History,
  TrendingUp,
  HelpCircle,
  Settings,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useStore } from "../../../shared/store/useStore";

// Hilfsfunktion für bedingte Klassen
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  isExpertMode: boolean;
  isProjectEmpty: boolean;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  activeTab,
  onTabChange,
  isExpertMode,
  isProjectEmpty,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBrandingMenuOpen, setIsBrandingMenuOpen] = useState(false);
  const [isMobileLinksOpen, setIsMobileLinksOpen] = useState(false);
  const activeProject = useStore((s) => s.activeProject);
  const importProject = useStore((s) => s.importProject);
  const resetProject = useStore((s) => s.resetProject);
  const showToast = useStore((s) => s.showToast);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleExportJson = () => {
    if (!activeProject) return;
    const dataStr = JSON.stringify(activeProject, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Strategie_Backup_${(activeProject.name || "Export").replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);

        // Struktur-Validierung: Prüfe ob es ein gültiges Projekt-Objekt ist
        const isValid =
          json &&
          typeof json === "object" &&
          typeof json.id === "string" &&
          typeof json.name === "string" &&
          json.baseMetrics?.Current &&
          Array.isArray(json.scenarios) &&
          Array.isArray(json.subProjects);

        if (!isValid) {
          throw new Error("Ungültiges Dateiformat");
        }

        await importProject(json);
        showToast("Projekt importiert", "Deine Daten wurden erfolgreich geladen.", "success");
      } catch (err) {
        console.error("Import Fehler:", err);
        showToast("Import fehlgeschlagen", "Die Datei ist beschädigt oder kein gültiges Backup dieser App.", "error");
      }
    };
    reader.readAsText(file);
  };

  const handleResetProject = async () => {
    if (!activeProject) return;
    const confirmReset = confirm(
      "Möchtest du wirklich alle Daten (Basis-Werte, Simulationen und Historie) dieses Projekts unwiderruflich zurücksetzen?",
    );
    if (!confirmReset) return;

    if (confirm("Empfehlung: Möchtest du vor dem Löschen eine Sicherheitskopie (.json) deiner Daten herunterladen?")) {
      handleExportJson();
    }
    await resetProject();
    onTabChange("settings");
    setIsBrandingMenuOpen(false);
    showToast("Daten zurückgesetzt", "Alle Projektwerte wurden erfolgreich auf Null gesetzt.", "info");
  };

  // Social Share Logic
  const getShareUrl = (platform: string) => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(document.title);
    const description = encodeURIComponent(
      (document.querySelector('meta[name="description"]') as HTMLMetaElement)?.content || "",
    );

    switch (platform) {
      case "facebook":
        return `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${title}`;
      case "youtube":
        return `https://www.youtube.com/@deingeschaeftskompass`;
      case "reddit":
        return `https://www.reddit.com/submit?url=${url}&title=${title}`;
      case "whatsapp":
        return `https://wa.me/?text=${title}%20${url}`;
      case "tumblr":
        return `https://www.tumblr.com/widgets/share/tool?posttype=link&canonicalUrl=${url}&title=${title}&content=${description}`;
      case "instagram":
        return `https://www.instagram.com/deingeschaeftskompass/`;
      case "wordpress":
        return `https://wordpress.com/create/post?url=${url}&title=${title}`;
      default:
        return "#";
    }
  };

  const sharePage = () => {
    if (navigator.share) {
      navigator
        .share({
          title: document.title,
          text: "Schau dir diese Seite an: " + document.title,
          url: window.location.href,
        })
        .catch((error) => console.log("Fehler beim Teilen:", error));
    } else {
      alert(
        "Ihr Browser unterstützt die native Share-Funktion nicht direkt. Bitte kopieren Sie den Link manuell: " +
          window.location.href,
      );
    }
  };

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "liquidity", label: "Liquidität", icon: Activity },
    { id: "efficiency", label: "Skalierung & Effizienz", icon: Target },
    { id: "preisstrategie", label: "Preisstrategie", icon: Zap },
    { id: "simulation", label: "Simulation", icon: Cpu, expertOnly: true },
    { id: "history", label: "Historie", icon: History, expertOnly: true },
    { id: "anleitung", label: "Anleitung", icon: HelpCircle },
    { id: "settings", label: isProjectEmpty ? "Projekt-Setup" : "Unternehmens-Basis", icon: Settings },
  ];

  // Logik zum Ausblenden von Experten-Links
  const visibleMenuItems = menuItems.filter((item) => !item.expertOnly || isExpertMode);

  const NavItem = ({ item }: { item: (typeof menuItems)[0] }) => {
    const isActive = activeTab === item.id;
    return (
      <button
        onClick={() => {
          onTabChange(item.id);
          setIsSidebarOpen(false);
          setIsBrandingMenuOpen(false);
        }}
        className={`w-full flex items-center gap-4 px-6 py-3 rounded-2xl transition-all group ${
          isActive
            ? "bg-[#008cba] text-white shadow-lg shadow-[#008cba]/20"
            : "text-slate-500 hover:text-white hover:bg-white/5"
        }`}
      >
        <item.icon size={20} className={isActive ? "text-white" : "text-slate-500 group-hover:text-[#008cba]"} />
        <span className="font-bold text-sm tracking-tight">{item.label}</span>
        {isActive && <ChevronRight size={14} className="ml-auto opacity-50" />}
      </button>
    );
  };

  return (
    <div className="navigator-shell min-h-screen bg-[#141414] text-white flex flex-col">
      {/* Standard Kopfzeile Dein Geschäftskompass */}
      <header
        className={`navigator-header kopfzeile-rest-container kopfzeile-restroot-class-name relative ${
          isBrandingMenuOpen ? "menu-open" : ""
        }`}
      >
        <div className="kopfzeile-rest-navbar-interactive">
          <a href="/index.html" className="kopfzeile-rest-navlink">
            <img
              alt="Dein Geschäftskompass – zurück zur Startseite."
              src={`${import.meta.env.BASE_URL}Logo-1.webp`}
              className="kopfzeile-rest-image1"
            />
          </a>
          <div className="kopfzeile-rest-desktop-menu">
            <nav className="kopfzeile-rest-links">
              <a href="/index.html" className="kopfzeile-rest-link1 thq-body-small thq-link">
                {" "}
                Startseite{" "}
              </a>
              <div className="kopfzeile-start-buttons">
                <a href="/gut-zu-wissen.html" className="kopfzeile-rest-action1 thq-button-animated thq-button-outline">
                  <span> Gut zu Wissen </span>
                </a>
              </div>

              <div className="kopfzeile-start-buttons">
                <a href="/preise.html" className="kopfzeile-rest-action1 thq-button-animated thq-button-outline">
                  <span> Preise </span>
                </a>
              </div>
            </nav>
            <div className="kopfzeile-rest-buttons">
              <a
                href="/mehr-erfahren.html"
                title="Über Uns"
                className="kopfzeile-rest-action1 thq-button-filled thq-button-animated"
              >
                <span> mehr Erfahren </span>
              </a>
              <a href="/kontakt.html" className="kopfzeile-rest-action1 thq-button-filled thq-button-animated">
                <span> Kontakt </span>
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextState = !isBrandingMenuOpen;
              setIsBrandingMenuOpen(nextState);
              if (!nextState) {
                setIsSidebarOpen(false);
                setIsMobileLinksOpen(false);
              }
            }}
            className="kopfzeile-rest-mobile-toggle lg:hidden"
            aria-label="Menü öffnen"
            aria-expanded={isBrandingMenuOpen}
          >
            {isBrandingMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Burger-Menü mit zusammenklappbarem Seiten-Panel */}
        {isBrandingMenuOpen && (
          <div className="branding-mobile-menu lg:hidden" role="dialog" aria-label="Mobilmenü">
            <div className="branding-mobile-panel">
              <div className="branding-mobile-quick-actions">
                <a href="/mehr-erfahren.html" onClick={() => setIsBrandingMenuOpen(false)}>
                  Mehr erfahren
                </a>
                <a href="/kontakt.html" onClick={() => setIsBrandingMenuOpen(false)}>
                  Kontakt
                </a>
              </div>

              <button
                type="button"
                className="branding-mobile-panel-toggle"
                onClick={() => setIsMobileLinksOpen(!isMobileLinksOpen)}
                aria-expanded={isMobileLinksOpen}
              >
                <div className="branding-mobile-panel-label">
                  <div className="branding-mobile-panel-icon">
                    <LayoutDashboard size={14} />
                  </div>
                  <span>Weitere Seiten</span>
                </div>
                <ChevronRight size={15} className={`transition-transform ${isMobileLinksOpen ? "rotate-90" : ""}`} />
              </button>

              {isMobileLinksOpen && (
                <div className="branding-links-grid">
                  <a href="/index.html" onClick={() => setIsBrandingMenuOpen(false)}>
                    Startseite
                  </a>
                  <a href="/gut-zu-wissen.html" onClick={() => setIsBrandingMenuOpen(false)}>
                    Gut zu Wissen
                  </a>
                  <a href="/preise.html" onClick={() => setIsBrandingMenuOpen(false)}>
                    Preise
                  </a>
                  <a href="/mehr-erfahren.html" onClick={() => setIsBrandingMenuOpen(false)}>
                    Mehr Erfahren
                  </a>
                  <a href="/kontakt.html" onClick={() => setIsBrandingMenuOpen(false)}>
                    Kontakt
                  </a>
                </div>
              )}
            </div>

            <div className="branding-nav-items">
              {visibleMenuItems.map((item) => (
                <NavItem key={item.id} item={item} />
              ))}
            </div>

            <div className="branding-mobile-data-actions">
              <input type="file" ref={fileInputRef} onChange={handleImportJson} accept=".json" className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()}>
                <Upload size={18} />
                <span>Backup einspielen</span>
              </button>
              <button type="button" onClick={handleExportJson}>
                <Download size={18} />
                <span>Backup erstellen</span>
              </button>
              <button type="button" onClick={handleResetProject} className="text-rose-400">
                <Trash2 size={18} />
                <span>Daten zurücksetzen</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <div className="navigator-main-row flex flex-1 min-h-0">
        {/* Sidebar Desktop */}
        <aside className="navigator-sidebar hidden lg:flex w-72 shrink-0 flex-col border-r border-white/5 bg-[#191818] p-5">
          <nav className="navigator-sidebar-nav space-y-2">
            {visibleMenuItems.map((item) => (
              <NavItem key={item.id} item={item} />
            ))}
          </nav>

          {isExpertMode && (
            <div className="mt-auto p-3 bg-purple-500/5 border border-purple-500/20 rounded-2xl">
              <div className="flex items-center gap-2 text-purple-400 mb-1">
                <Cpu size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">Experten-Modus</span>
              </div>
            </div>
          )}

          <div className="navigator-sidebar-actions mt-6 pt-6 border-t border-white/5 px-2 space-y-2">
            <input type="file" ref={fileInputRef} onChange={handleImportJson} accept=".json" className="hidden" />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center gap-4 text-slate-400 hover:text-white transition-colors py-2 group/import"
            >
              <Upload size={18} className="group-hover/import:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Backup einspielen</span>
            </button>

            <button
              onClick={handleExportJson}
              className="w-full flex items-center gap-4 text-slate-400 hover:text-white transition-colors py-2 group/export"
            >
              <Download size={18} className="group-hover/export:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Backup erstellen</span>
            </button>

            <button
              onClick={handleResetProject}
              className="flex items-center gap-4 text-rose-500/50 hover:text-rose-500 transition-colors py-2 group/trash"
            >
              <Trash2 size={18} className="group-hover/trash:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Daten zurücksetzen</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="navigator-main flex-1 p-6 lg:p-12 overflow-x-hidden">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Standard Fußzeile Dein Geschäftskompass */}
      <footer className="fuzeile-wrapper">
        <div className="thq-divider-horizontal"></div>
        <div className="fuzeile-footer7 thq-section-padding">
          <div className="fuzeile-max-width thq-section-max-width">
            <div className="fuzeile-content">
              <div className="fuzeile-social-buttons">
                Folge Uns auf:
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open(getShareUrl("instagram"), "_blank");
                  }}
                  className="fuzeile-social-button"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}instagram.webp`}
                    alt="Instagram"
                    className="fuzeile-social-icon"
                  />
                </a>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open(getShareUrl("youtube"), "_blank");
                  }}
                  className="fuzeile-social-button"
                >
                  <img src={`${import.meta.env.BASE_URL}youtube.webp`} alt="YouTube" className="fuzeile-social-icon" />
                </a>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open(getShareUrl("reddit"), "_blank");
                  }}
                  className="fuzeile-social-button"
                >
                  <img src={`${import.meta.env.BASE_URL}reddit.webp`} alt="Reddit" className="fuzeile-social-icon" />
                </a>
                <button className="fuzeile-share-button ml-2" onClick={sharePage}>
                  <img src={`${import.meta.env.BASE_URL}share.webp`} alt="Teilen" className="fuzeile-social-icon" />
                </button>
              </div>
            </div>

            <div className="fuzeile-credits">
              <div className="fuzeile-row">
                <div className="fuzeile-container"></div>
                <div className="fuzeile-footer-links">
                  <span className="thq-link">
                    <span className="impressum-fragment7">
                      <a href="gut-zu-wissen.html" className="thq-link">
                        <span>Blog</span>
                      </a>
                    </span>
                  </span>
                  <span className="thq-link">
                    <span className="impressum-fragment7">
                      <a href="blog/Tools.html" className="thq-link">
                        <span>Tools</span>
                      </a>
                    </span>
                  </span>

                  <span className="thq-link">
                    <span className="impressum-fragment7">
                      <a href="Widerrufsrecht.html" className="thq-link">
                        <span>Widerrufsrecht</span>
                      </a>
                    </span>
                  </span>
                  <span className="thq-link">
                    <span className="impressum-fragment7">
                      <a href="datenschutz.html" className="thq-link">
                        <span>Datenschutz</span>
                      </a>
                    </span>
                  </span>
                  <span className="thq-link">
                    <span className="impressum-fragment7">
                      <a href="impressum.html" className="thq-link">
                        <span>Impressum</span>
                      </a>
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
