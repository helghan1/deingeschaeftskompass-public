import { useEffect, useState, useMemo, lazy, Suspense } from "react";
import { useStore } from "./shared/store/useStore";
import { DashboardLayout } from "./layers/ui/layout/DashboardLayout";
import { TrendingUp, Pencil, Check } from "lucide-react";
import { SimulationEngine } from "./layers/domain/simulation/engine";
import { initIndustryEngines } from "./layers/domain/industries/registry-init";
import { DashboardFeature } from "./DashboardFeature";
import { SimulationFeature } from "./SimulationFeature";
import { LiquidityFeature } from "./LiquidityFeature";
import { PricingFeature } from "./PricingFeature";
import { HistoryFeature } from "./HistoryFeature";
import { EmptyStateHint } from "./layers/ui/components/EmptyStateHint";
import { Toast, ToastType } from "./Toast";
import { ThankYouModal } from "./layers/ui/components/ThankYouModal";

// Lazy Loading für Tab-Komponenten (Code-Splitting)
const DataEntryWizard = lazy(() =>
  import("./layers/ui/components/DataEntryWizard").then((m) => ({ default: m.DataEntryWizard })),
);
const ScalingAnalysis = lazy(() =>
  import("./layers/ui/components/ScalingAnalysis").then((m) => ({ default: m.ScalingAnalysis })),
);
const AnleitungTab = lazy(() =>
  import("./layers/ui/components/AnleitungTab").then((m) => ({ default: m.AnleitungTab })),
);

// Lade-Indikator für gesplittete Komponenten
const LoadingFallback = () => (
  <div className="p-8 text-slate-500 animate-pulse font-black tracking-widest text-[10px] uppercase">Lade Modul...</div>
);

// Simple alternative to clsx if not available
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const generateMonthLabels = (count: number) => {
  const months = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const startDate = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
    return months[d.getMonth()];
  });
};

const VALID_TABS = [
  "dashboard",
  "liquidity",
  "efficiency",
  "preisstrategie",
  "simulation",
  "history",
  "settings",
  "anleitung",
];

function App() {
  const [simulationView, setSimulationView] = useState<"live" | "comparison">("live");
  const [churnRate, setChurnRate] = useState(5);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");

  // Selektoren verhindern unnötige Re-Renders, wenn sich andere State-Teile ändern
  const activeProject = useStore((s) => s.activeProject);
  const projects = useStore((s) => s.projects);
  const loadProjects = useStore((s) => s.loadProjects);
  const createProject = useStore((s) => s.createProject);
  const setActiveProject = useStore((s) => s.setActiveProject);
  const updateBaseMetrics = useStore((s) => s.updateBaseMetrics);
  const updateProject = useStore((s) => s.updateProject);
  const getYearlyProjection = useStore((s) => s.getYearlyProjection);
  const getYearlyDevelopment = useStore((s) => s.getYearlyDevelopment);
  const getLiquidityProjection = useStore((s) => s.getLiquidityProjection);
  const resetSimulation = useStore((s) => s.resetSimulation);
  const updateSimulationParams = useStore((s) => s.updateSimulationParams);
  const activeSimulationParams = useStore((s) => s.activeSimulationParams);
  const saveSimulationAsScenario = useStore((s) => s.saveSimulationAsScenario);
  const viewType = useStore((s) => s.viewType);
  const setViewType = useStore((s) => s.setViewType);
  const isExpertMode = useStore((s) => s.isExpertMode);
  const setIsExpertMode = useStore((s) => s.setIsExpertMode);
  // Toast-Zustand aus dem globalen Store beziehen
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const toast = useStore((s) => s.toast);
  const showToast = useStore((s) => s.showToast);
  const hideToast = useStore((s) => s.hideToast);
  const thankYouModal = useStore((s) => s.thankYouModal);
  const hideThankYou = useStore((s) => s.hideThankYou);
  // Explicitly subscribe to subProjects so all memos re-run when projects change
  const subProjects = useStore((s) => s.activeProject?.subProjects);

  const handleNameSave = () => {
    const trimmedName = editedName.trim();
    if (activeProject && trimmedName !== "" && trimmedName !== activeProject.name) {
      updateProject({ name: editedName.trim() });
      showToast("Name aktualisiert", "Der Projektname wurde erfolgreich gespeichert.", "success");
    }
    setIsEditingName(false);
  };

  const isProjectEmpty = useMemo(() => {
    if (!activeProject?.baseMetrics["Current"]) return true;
    // Wir werten das Projekt als "leer", wenn kein Umsatz und keine Fixkosten eingetragen sind
    return activeProject.baseMetrics["Current"].revenue === 0 && activeProject.baseMetrics["Current"].fixedCosts === 0;
  }, [activeProject]);

  // Redirect, wenn ein eingeschränkter Tab im einfachen Modus aktiv ist
  useEffect(() => {
    const restrictedTabs = ["simulation", "history"];
    if (!isExpertMode && restrictedTabs.includes(activeTab)) {
      setActiveTab("dashboard");
      window.history.pushState(null, "", "/");
      showToast(
        "Experten-Modus erforderlich",
        "Aktiviere den Experten-Modus rechts oben, um auf diese Funktion zuzugreifen.",
        "expert",
      );
    }
  }, [isExpertMode, activeTab]);

  // Initial load
  useEffect(() => {
    const init = async () => {
      try {
        initIndustryEngines(); // WICHTIG: Branchen-Logik starten
        await loadProjects();
        const currentProjects = useStore.getState().projects;

        // Willkommens-Modus: Prüfe auf allerersten Besuch
        const hasVisited = localStorage.getItem("dgk_has_visited");

        if (currentProjects.length === 0) {
          await createProject("Mein Unternehmen", "SERVICE_OFFLINE");
        } else {
          setActiveProject(currentProjects[0]);
        }

        if (!hasVisited) {
          setActiveTab("anleitung");
          localStorage.setItem("dgk_has_visited", "true");
        } else {
          // URL Pfad hat beim Initialen Laden Priorität über dem persistierten Tab
          const path = window.location.pathname.replace("/", "");
          if (path && VALID_TABS.includes(path)) setActiveTab(path);
        }
      } catch (err) {
        console.error("Fehler beim Starten der App:", err);
      }
    };
    init();
  }, []);

  // Browser-Navigation (Zurück/Vor) synchronisieren
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace("/", "") || "dashboard";
      if (VALID_TABS.includes(path)) {
        setActiveTab(path as any);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Google Tag Manager: Tracking von virtuellen Seitenaufrufen bei Tab-Wechseln
  useEffect(() => {
    const dataLayer = (window as any).dataLayer;
    if (dataLayer) {
      const tabTitles: Record<string, string> = {
        dashboard: "Dashboard",
        liquidity: "Liquidität",
        efficiency: "Skalierung & Effizienz",
        preisstrategie: "Preisstrategie",
        simulation: "Simulation",
        history: "Historie",
        settings: isProjectEmpty ? "Projekt-Setup" : "Unternehmens-Basis",
        anleitung: "Anleitung",
      };

      dataLayer.push({
        event: "virtual_pageview",
        page_path: activeTab === "dashboard" ? "/" : `/${activeTab}`,
        page_title: tabTitles[activeTab] || activeTab,
      });
    }
  }, [activeTab]);

  // Tracker für die automatische Anleitung: Erkennt wenn das Dashboard besucht wurde
  useEffect(() => {
    if (activeTab === "dashboard" && !isProjectEmpty) {
      localStorage.setItem("dgk_dashboard_viewed", "true");
    }
  }, [activeTab, isProjectEmpty]);

  // Update active project if projects change and none is active
  useEffect(() => {
    if (projects.length > 0 && !activeProject) {
      setActiveProject(projects[0]);
    }
  }, [projects, activeProject, setActiveProject]);

  const liquidityData = useMemo(() => {
    const rawData = getLiquidityProjection();
    const labels = generateMonthLabels(rawData.length);
    return rawData.map((item, i) => ({ ...item, name: labels[i] }));
  }, [getLiquidityProjection, activeProject, activeSimulationParams, subProjects]);

  const metrics = useMemo(() => {
    const yearly = getYearlyProjection();
    if (!yearly) return null;
    if (viewType === "yearly") return yearly;

    return SimulationEngine.getMonthlyAverage(yearly);
  }, [getYearlyProjection, viewType, subProjects, activeSimulationParams, activeProject]);
  const baseMetrics = activeProject?.baseMetrics["Current"];

  const baseProfit = useMemo(() => {
    if (!baseMetrics) return 0;
    return baseMetrics.revenue - (baseMetrics.fixedCosts + baseMetrics.variableCosts);
  }, [baseMetrics]);

  // Basis-Werte passend zur aktuellen Ansicht (Monat/Jahr) skalieren
  const displayBaseMetrics = useMemo(() => {
    if (!baseMetrics) return undefined;
    if (viewType === "monthly") return baseMetrics;
    return {
      ...baseMetrics,
      revenue: baseMetrics.revenue * 12,
      fixedCosts: baseMetrics.fixedCosts * 12,
      variableCosts: baseMetrics.variableCosts * 12,
      personnelCosts: baseMetrics.personnelCosts * 12,
      freelancerCosts: (baseMetrics.freelancerCosts || 0) * 12,
      rentCosts: baseMetrics.rentCosts * 12,
      marketingCosts: baseMetrics.marketingCosts * 12,
      otherCosts: baseMetrics.otherCosts * 12,
      depreciation: baseMetrics.depreciation * 12,
      financingCosts: baseMetrics.financingCosts * 12,
      hoursWorked: baseMetrics.hoursWorked * 12,
      officeSuppliesCosts: (baseMetrics.officeSuppliesCosts || 0) * 12,
      softwareCosts: (baseMetrics.softwareCosts || 0) * 12,
      insuranceCosts: (baseMetrics.insuranceCosts || 0) * 12,
      carCosts: (baseMetrics.carCosts || 0) * 12,
      travelCosts: (baseMetrics.travelCosts || 0) * 12,
      legalConsultingCosts: (baseMetrics.legalConsultingCosts || 0) * 12,
      billableHours: baseMetrics.billableHours * 12,
    };
  }, [baseMetrics, viewType]);

  const displayBaseProfit = useMemo(() => {
    if (typeof baseProfit !== "number") return 0;
    return viewType === "yearly" ? baseProfit * 12 : baseProfit;
  }, [baseProfit, viewType]);

  const kpis = useMemo(() => {
    if (!metrics || !activeProject) return null;
    try {
      return SimulationEngine.calculateKPIs(metrics, activeProject.industry, viewType === "yearly");
    } catch (error) {
      console.error("Kritischer Fehler bei der KPI-Berechnung:", error);
      return null;
    }
  }, [metrics, activeProject, viewType]);

  const profit = useMemo(() => {
    if (!metrics) return 0;
    return metrics.revenue - (metrics.fixedCosts + metrics.variableCosts);
  }, [metrics, subProjects]);

  const profitTrend = useMemo(() => {
    if (!metrics || displayBaseProfit === undefined) return 0;
    return displayBaseProfit === 0
      ? 0
      : Math.round(((profit - displayBaseProfit) / Math.max(1, Math.abs(displayBaseProfit))) * 100);
  }, [profit, displayBaseProfit, metrics]);

  const chartData = useMemo(() => {
    if (!baseMetrics || !metrics) return [];
    if (viewType === "yearly") return getYearlyDevelopment();
    return [
      { name: "Umsatz", Basis: displayBaseMetrics?.revenue || 0, Simuliert: metrics.revenue },
      { name: "Gewinn", Basis: displayBaseProfit, Simuliert: profit },
      {
        name: "Kosten",
        Basis: (displayBaseMetrics?.fixedCosts || 0) + (displayBaseMetrics?.variableCosts || 0),
        Simuliert: metrics.fixedCosts + metrics.variableCosts,
      },
    ];
  }, [
    displayBaseMetrics,
    metrics,
    viewType,
    profit,
    displayBaseProfit,
    getYearlyDevelopment,
    subProjects,
    activeSimulationParams,
    activeProject,
  ]);

  if (!activeProject) {
    return (
      <div className="min-h-screen bg-bg-dark flex flex-col items-center justify-center gap-6 p-8 text-center">
        <div className="w-16 h-16 bg-primary/20 rounded-3xl flex items-center justify-center animate-pulse mb-4">
          <TrendingUp className="text-primary w-8 h-8" />
        </div>
        <h2 className="text-xl font-black mb-2 text-white">Initialisiere Strategie-Navigator...</h2>
        <p className="text-slate-500 text-sm max-w-xs">
          Lade Projektdaten. Bitte stelle sicher, dass `npm install` ausgeführt wurde.
        </p>
      </div>
    );
  }

  const handleTabChange = (tab: string) => {
    setActiveTab(tab as typeof activeTab);
    if (tab === "simulation") {
      setViewType("yearly");
    }
    // URL synchronisieren ohne die Seite neu zu laden
    const newPath = tab === "dashboard" ? "/" : `/${tab}`;
    window.history.pushState(null, "", newPath);
  };

  return (
    <DashboardLayout
      activeTab={activeTab}
      onTabChange={handleTabChange}
      isExpertMode={isExpertMode}
      isProjectEmpty={isProjectEmpty}
    >
      <div className="space-y-8 pb-12">
        {/* Header Section */}
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              {activeTab === "settings" ? (
                <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight break-words">
                  {isProjectEmpty ? "Projekt-Setup" : "Unternehmens-Basis"}
                </h1>
              ) : isEditingName ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleNameSave()}
                    onBlur={handleNameSave}
                    autoFocus
                    className="bg-white/5 border border-[#008cba]/50 rounded-xl px-3 py-1 text-2xl font-black text-white outline-none focus:border-[#008cba]"
                  />
                  <button
                    onClick={handleNameSave}
                    className="p-2 text-emerald-400 hover:bg-emerald-400/10 rounded-lg transition-all"
                  >
                    <Check size={20} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 group">
                  <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight break-words">
                    {activeProject.name}
                  </h1>
                  <button
                    onClick={() => {
                      setEditedName(activeProject.name);
                      setIsEditingName(true);
                    }}
                    className="p-2 text-slate-500 hover:text-[#008cba] opacity-0 group-hover:opacity-100 transition-all"
                    title="Name bearbeiten"
                  >
                    <Pencil size={18} />
                  </button>
                </div>
              )}
            </div>
            <p className="mt-1 text-slate-500 text-sm">Status: {activeProject.industry.replace("_", " ")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {/* Globaler Expertenmodus Toggle */}
            <button
              onClick={() => setIsExpertMode(!isExpertMode)}
              className={cn(
                "px-4 py-2 sm:px-6 sm:py-2 rounded-xl text-[9px] sm:text-[10px] font-black border transition-all tracking-[0.2em] whitespace-nowrap",
                isExpertMode
                  ? "bg-purple-500/20 border-purple-500/50 text-purple-400 shadow-lg shadow-purple-500/10"
                  : "bg-white/5 border-white/10 text-slate-500 hover:text-white",
              )}
            >
              {isExpertMode ? "EXPERTE: AN" : "EXPERTE: AUS"}
            </button>

            {activeTab !== "settings" && (
              <div className="bg-bg-card p-1 rounded-2xl border border-white/5 flex flex-wrap">
                <button
                  onClick={() => setViewType("monthly")}
                  className={cn(
                    "px-4 py-2 sm:px-6 sm:py-2 rounded-xl text-xs font-black transition-all",
                    viewType === "monthly" ? "bg-primary text-white" : "text-slate-500",
                  )}
                >
                  MONATLICH
                </button>
                <button
                  onClick={() => setViewType("yearly")}
                  className={cn(
                    "px-4 py-2 sm:px-6 sm:py-2 rounded-xl text-xs font-black transition-all",
                    viewType === "yearly" ? "bg-primary text-white" : "text-slate-500",
                  )}
                >
                  JÄHRLICH
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Content */}
        <Suspense fallback={<LoadingFallback />}>
          {activeTab === "dashboard" && (
            <DashboardFeature
              metrics={metrics}
              kpis={kpis}
              activeProject={activeProject}
              onNavigate={handleTabChange}
              isProjectEmpty={isProjectEmpty}
              liquidityData={liquidityData}
              isExpertMode={isExpertMode}
            />
          )}
          {activeTab === "liquidity" &&
            (isProjectEmpty ? (
              <EmptyStateHint onNavigate={handleTabChange} title="Dein Navigator wartet auf Input!" />
            ) : (
              <LiquidityFeature
                metrics={metrics}
                activeProject={activeProject}
                activeSimulationParams={activeSimulationParams}
                updateSimulationParams={updateSimulationParams}
                isExpertMode={isExpertMode}
                liquidityData={liquidityData}
                updateBaseMetrics={updateBaseMetrics}
                onNavigate={handleTabChange}
              />
            ))}
          {activeTab === "efficiency" &&
            (isProjectEmpty ? <EmptyStateHint onNavigate={handleTabChange} /> : <ScalingAnalysis />)}
          {activeTab === "preisstrategie" && (
            <PricingFeature
              metrics={metrics}
              baseMetrics={displayBaseMetrics}
              activeSimulationParams={activeSimulationParams}
              updateSimulationParams={updateSimulationParams}
              isProjectEmpty={isProjectEmpty}
              profit={profit}
              baseProfit={displayBaseProfit}
              profitTrend={profitTrend}
              onNavigate={handleTabChange}
              isExpertMode={isExpertMode}
            />
          )}
          {activeTab === "simulation" && isExpertMode && (
            <SimulationFeature
              metrics={metrics}
              baseMetrics={displayBaseMetrics}
              activeProject={activeProject}
              activeSimulationParams={activeSimulationParams}
              updateSimulationParams={updateSimulationParams}
              resetSimulation={resetSimulation}
              saveSimulationAsScenario={saveSimulationAsScenario}
              onNavigate={handleTabChange}
              isProjectEmpty={isProjectEmpty}
              profit={profit}
              baseProfit={displayBaseProfit}
              profitTrend={profitTrend}
            />
          )}
          {activeTab === "history" && isExpertMode && <HistoryFeature activeProject={activeProject} />}
          {activeTab === "anleitung" && <AnleitungTab onNavigate={handleTabChange} />}
          {activeTab === "settings" && <DataEntryWizard />}
        </Suspense>
      </div>

      {/* Unified Toast Notification System */}
      <Toast
        isVisible={toast.isVisible}
        onClose={hideToast}
        title={toast.title}
        description={toast.description}
        type={toast.type}
        onUndo={toast.onUndo}
      />

      {/* Emotionales Dankeschön-Modal */}
      <ThankYouModal isOpen={thankYouModal.isVisible} onClose={hideThankYou} />
    </DashboardLayout>
  );
}

export default App;
