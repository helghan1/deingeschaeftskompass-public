import React from "react";
import {
  Info,
  TrendingUp,
  DollarSign,
  Users,
  Briefcase,
  Trash2,
  Plus,
  Camera,
  HelpCircle,
  AlertCircle,
  Check,
  Activity,
  Download,
  FileDown,
  FileText,
  Zap,
  Calendar,
  Rocket,
  Layers,
  X,
} from "lucide-react";
import { Tooltip } from "./Tooltip";
import { useStore } from "../../../shared/store/useStore";
import { motion, AnimatePresence, useCycle } from "framer-motion";
import { SimulationEngine } from "../../../layers/domain/simulation/engine";
import { BIChart } from "./BIChart";
import { SubProjectList } from "./SubProjectList";
import { getOperationalCosts } from "../../../shared/store/useStore";
import { calculateGermanTaxEstimate } from "../../../shared/utils/taxCalculation";

// Hilfsfunktion für bedingte Klassen
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

const DEFAULT_METRICS = {
  revenue: 0,
  fixedCosts: 0,
  variableCosts: 0,
  personnelCosts: 0,
  freelancerCosts: 0,
  marketingCosts: 0,
  rentCosts: 0,
  otherCosts: 0,
  depreciation: 0,
  // Detaillierte Sonstige Fixkosten (Expertenmodus)
  softwareCosts: 0,
  insuranceCosts: 0,
  carCosts: 0,
  travelCosts: 0,
  legalConsultingCosts: 0,
  financingCosts: 0,
  bankBalance: 0,
  hoursWorked: 0,
  billableHours: 0,
  taxRate: 30,
  revenueBufferPercent: 10,
  targetNetIncome: 5000,
  employees: 0,
  officeSuppliesCosts: 0,
  seasonality: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // Faktoren für Jan-Dez
  costSeasonality: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // Kosten-Verteilung
};

const SEASONALITY_PRESETS = {
  STABLE: { label: "Gleichbleibend", values: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  RETAIL: { label: "Einzelhandel", values: [0.8, 0.7, 0.9, 1, 1, 0.9, 0.8, 0.7, 1.1, 1.2, 1.8, 2.2] },
  GARDENING: { label: "Gartenbau / Bau", values: [0.3, 0.4, 1.2, 1.5, 1.4, 1.3, 1.2, 1.1, 1.3, 1.2, 0.8, 0.3] },
  AGENCY: { label: "Agentur / B2B", values: [1, 1.1, 1.1, 1, 1, 0.9, 0.8, 0.7, 1.1, 1.2, 1.2, 0.9] },
};

export const DataEntryWizard: React.FC = () => {
  const {
    activeProject,
    updateBaseMetrics,
    getLiquidityProjection,
    updateProject,
    loadSampleData,
    isExpertMode,
    setIsExpertMode,
    setActiveTab,
    activeSimulationParams,
    showToast,
    resetProject,
  } = useStore((state) => ({
    activeProject: state.activeProject,
    updateBaseMetrics: state.updateBaseMetrics,
    resetProject: state.resetProject,
    setActiveTab: state.setActiveTab,
    getLiquidityProjection: state.getLiquidityProjection,
    updateProject: state.updateProject,
    loadSampleData: state.loadSampleData,
    isExpertMode: state.isExpertMode,
    setIsExpertMode: state.setIsExpertMode,
    activeSimulationParams: state.activeSimulationParams,
    showToast: state.showToast,
  }));
  const [showOtherCostsDetails, setShowOtherCostsDetails] = React.useState(false);
  const [revenueMode, setRevenueMode] = React.useState<"fixed" | "projects">("fixed");
  const [includeChurchTax, setIncludeChurchTax] = React.useState(false);
  const [municipalMultiplier, setMunicipalMultiplier] = React.useState(400);
  const [isReportingInfoVisible, setIsReportingInfoVisible] = React.useState(true);
  const chartRef = React.useRef<HTMLDivElement>(null);

  // States & Refs für Auto-Snapshot Logik
  const [secondsLeft, setSecondsLeft] = React.useState<number | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  // Lokaler Puffer-State für Echtzeit-Feedback ohne Snapshot-Flut
  const [metrics, setMetrics] = React.useState(activeProject?.baseMetrics["Current"] || DEFAULT_METRICS);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);

  const industryBenchmarks = React.useMemo(
    () =>
      SimulationEngine.getIndustryBenchmarks(
        activeProject?.industry || "SERVICE_OFFLINE",
        metrics.employees,
        metrics.revenue,
      ),
    [activeProject?.industry, metrics.employees, metrics.revenue],
  );

  // Synchronisierung bei Projektwechsel oder externen Updates
  React.useEffect(() => {
    if (activeProject?.baseMetrics["Current"]) {
      setMetrics(activeProject.baseMetrics["Current"]);
      setHasUnsavedChanges(false);
    }
  }, [activeProject?.id, activeProject?.baseMetrics]);

  // Auto-Save & Snapshot Logik
  const triggerSnapshot = React.useCallback(
    async (silent: boolean = false) => {
      if (!activeProject) return;
      try {
        // Berechne die kumulierten Fixkosten für das Speichern
        const finalizedMetrics = {
          ...metrics,
          fixedCosts: liveTotalFixed,
        };

        await updateBaseMetrics("Current", finalizedMetrics);
        setHasUnsavedChanges(false);
        setSecondsLeft(null);
        if (timerRef.current) clearTimeout(timerRef.current);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

        if (!silent) {
          showToast(
            "Snapshot gespeichert",
            "Der aktuelle Stand wurde erfolgreich in deine Historie aufgenommen.",
            "success",
          );
        }
      } catch (error) {
        console.error("Fehler beim Erstellen des Snapshots:", error);
        if (!silent) {
          showToast("Fehler", "Der Snapshot konnte nicht gespeichert werden.", "error");
        }
      }
    },
    [activeProject, metrics, updateBaseMetrics, showToast],
  );

  React.useEffect(() => {
    if (hasUnsavedChanges) {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

      setSecondsLeft(30);
      countdownIntervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : null));
      }, 1000);

      timerRef.current = setTimeout(() => triggerSnapshot(true), 30000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [hasUnsavedChanges, metrics, triggerSnapshot]);

  // Summe des Projekt-Umsatzes für den aktuellen Monat berechnen
  const projectRevenueTotal = React.useMemo(() => {
    return (activeProject?.subProjects || [])
      .filter((p) => p.isActive)
      .reduce((sum, p) => sum + (p.params.newProductRevenue || 0), 0);
  }, [activeProject?.subProjects]);

  // Experten-Kennzahlen für das Live-Cockpit berechnen
  const kpis = React.useMemo(() => {
    if (!metrics || !activeProject) return null;
    return SimulationEngine.calculateKPIs(metrics, activeProject.industry);
  }, [metrics, activeProject]);

  const taxEstimate = React.useMemo(() => {
    if (!kpis || !metrics) return null;

    return calculateGermanTaxEstimate({
      annualProfit: kpis.monthlyProfit * 12,
      annualRevenue: metrics.revenue * 12,
      municipalMultiplier,
      includeChurchTax,
    });
  }, [kpis, metrics, municipalMultiplier, includeChurchTax]);

  // Calculate total other costs from detailed fields
  const totalDetailedOtherCosts = React.useMemo(() => {
    // Sum only the 'other' detailed costs, excluding personnel, rent, marketing, freelancer
    // This is used for the drill-down display of 'Sonst. Fixkosten'
    return (
      metrics.softwareCosts +
      metrics.insuranceCosts +
      metrics.carCosts +
      metrics.travelCosts +
      metrics.legalConsultingCosts +
      metrics.officeSuppliesCosts
    );
  }, [
    metrics.softwareCosts,
    metrics.insuranceCosts,
    metrics.carCosts,
    metrics.travelCosts,
    metrics.legalConsultingCosts,
    metrics.officeSuppliesCosts,
  ]);

  // Echtzeit-Summierung der Fixkosten für das visuelle Feedback
  const liveTotalFixed = React.useMemo(() => {
    // Total fixed costs = Operational Costs (excluding D&A, interest) + Financing Costs + Depreciation
    return getOperationalCosts(metrics) + metrics.financingCosts + metrics.depreciation;
  }, [metrics, isExpertMode, showOtherCostsDetails, totalDetailedOtherCosts]);

  // Plausibilitäts-Check für Fixkosten (Validierung)
  const isFixedCostsHigh = metrics.revenue > 0 && metrics.fixedCosts > metrics.revenue * 0.85;
  const isFixedCostsCritical = metrics.revenue > 0 && metrics.fixedCosts > metrics.revenue;

  // Check für Personalkosten pro FTE (implausibel niedrig)
  const costPerFte = (metrics.employees || 0) > 0 ? metrics.personnelCosts / (metrics.employees || 1) : 0;
  const isPersonnelCostsLow = (metrics.employees || 0) > 0 && costPerFte < 1500;

  // Check für Freelancer-Kosten im Verhältnis zum Umsatz (hoch > 40%)
  const isFreelancerCostsHigh = metrics.revenue > 0 && metrics.freelancerCosts > metrics.revenue * 0.4;

  // Kostenstruktur für das Diagramm aufbereiten
  const costStructureData = React.useMemo(
    () => [
      {
        name: "Ist-Zustand",
        Personal: metrics.personnelCosts,
        Freelancer: metrics.freelancerCosts,
        Miete: metrics.rentCosts,
        Marketing: metrics.marketingCosts,
        Variabel: metrics.variableCosts,
        // Sonstiges wird dynamisch aufgeteilt oder als Summe dargestellt
        Sonstiges: isExpertMode && showOtherCostsDetails ? totalDetailedOtherCosts : metrics.otherCosts,
        Software: isExpertMode && showOtherCostsDetails ? metrics.softwareCosts : 0,
        Versicherungen: isExpertMode && showOtherCostsDetails ? metrics.insuranceCosts : 0,
        KFZ: isExpertMode && showOtherCostsDetails ? metrics.carCosts : 0,
        Reise: isExpertMode && showOtherCostsDetails ? metrics.travelCosts : 0,
        Rechtsberatung: isExpertMode && showOtherCostsDetails ? metrics.legalConsultingCosts : 0,
        Büromaterial: isExpertMode && showOtherCostsDetails ? metrics.officeSuppliesCosts : 0,
        Finanzierung: isExpertMode ? metrics.financingCosts : 0,
        Abschreibung: isExpertMode ? metrics.depreciation : 0,
      },
    ],
    [metrics, isExpertMode, showOtherCostsDetails, totalDetailedOtherCosts],
  );

  const costMetrics = React.useMemo(() => {
    const base = [
      { key: "Personal", color: "#008cba", label: "Personalkosten" },
      { key: "Freelancer", color: "#10b981", label: "Freelancer / Outsourcing" },
      { key: "Miete", color: "#6366f1", label: "Raumkosten" },
      { key: "Marketing", color: "#f59e0b", label: "Marketing" },
      { key: "Variabel", color: "#ec4899", label: "Wareneinsatz (COGS)" },
    ];

    if (isExpertMode && showOtherCostsDetails) {
      base.push(
        { key: "Software", color: "#a855f7", label: "Software" },
        { key: "Versicherungen", color: "#8b5cf6", label: "Versicherungen" },
        { key: "KFZ", color: "#c084fc", label: "KFZ" },
        { key: "Reise", color: "#e879f9", label: "Reise" },
        { key: "Rechtsberatung", color: "#f472b6", label: "Rechtsberatung" },
        { key: "Büromaterial", color: "#fb7185", label: "Büromaterial" },
      );
      base.push(
        { key: "Finanzierung", color: "#8b5cf6", label: "Kredite / Zinsen" },
        { key: "Abschreibung", color: "#a855f7", label: "Abschreibungen" },
      );
    } else {
      base.push({ key: "Sonstiges", color: "#94a3b8", label: "Sonst. Fixkosten" });
      if (isExpertMode) {
        // Add financing and depreciation only if expert mode is on, even without drill-down
        base.push(
          { key: "Finanzierung", color: "#8b5cf6", label: "Kredite / Zinsen" },
          { key: "Abschreibung", color: "#a855f7", label: "Abschreibungen" },
        );
      }
    }
    return base.filter((m) => (costStructureData[0] as Record<string, any>)[m.key] > 0); // Filter out 0 values for cleaner chart
  }, [isExpertMode, showOtherCostsDetails, costStructureData]);

  if (!activeProject) return null;

  const handleNumberChange = (key: keyof typeof metrics, value: string) => {
    setHasUnsavedChanges(true);
    // Erlaubt leere Eingaben während des Tippens, konvertiert aber für den Store
    if (value === "") {
      // If otherCosts is being directly edited (not in drill-down mode), reset detailed costs
      if (key === "otherCosts" && (!isExpertMode || !showOtherCostsDetails)) {
        setMetrics({
          ...metrics,
          otherCosts: 0,
          softwareCosts: 0,
          insuranceCosts: 0,
          carCosts: 0,
          travelCosts: 0,
          legalConsultingCosts: 0,
          officeSuppliesCosts: 0,
        });
      } else {
        setMetrics({ ...metrics, [key]: 0 });
      }
      return;
    }
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      // If otherCosts is being directly edited (not in drill-down mode), reset detailed costs
      if (key === "otherCosts" && (!isExpertMode || !showOtherCostsDetails)) {
        setMetrics({
          ...metrics,
          otherCosts: numValue,
          softwareCosts: 0,
          insuranceCosts: 0,
          carCosts: 0,
          travelCosts: 0,
          legalConsultingCosts: 0,
          officeSuppliesCosts: 0,
        });
      } else {
        setMetrics({ ...metrics, [key]: numValue });
      }
    }
  };

  const handleTaxExport = () => {
    const projection = getLiquidityProjection();

    // CSV Header & Meta Info
    let csv = "Strategie-Navigator Export;Bericht fuer Steuerberater\n";
    csv += `Projekt;${activeProject.name}\n`;
    csv += `Export-Datum;${new Date().toLocaleDateString("de-DE")}\n`;
    csv += `Branche;${activeProject.industry}\n\n`;

    // Sektion 1: Basis-Kennzahlen
    csv += "1. BASIS-DATEN (MONATLICH)\n";
    csv += `Umsatz (Schnitt);${metrics.revenue.toFixed(0)} EUR\n`;
    csv += `Variable Kosten (COGS);${metrics.variableCosts.toFixed(0)} EUR\n`;
    csv += `Fixkosten (Total);${metrics.fixedCosts.toFixed(0)} EUR\n`;
    csv += `davon Personalkosten;${metrics.personnelCosts.toFixed(0)} EUR\n`;
    csv += `davon Freelancer/Outsourcing;${metrics.freelancerCosts.toFixed(0)} EUR\n`;
    csv += `davon Raumkosten;${metrics.rentCosts.toFixed(0)} EUR\n`;
    csv += `Zinsen/Tilgung;${metrics.financingCosts.toFixed(0)} EUR\n`;
    csv += `Abschreibungen (AfA);${metrics.depreciation.toFixed(0)} EUR\n`;
    csv += `Anzahl Mitarbeiter (FTE);${metrics.employees}\n\n`;

    // Sektion 2: 12-Monats-Prognose
    csv += "2. 12-MONATS-PROGNOSE (LIQUIDITAETSFOLGE)\n";
    csv += "Monat;Umsatz (progn.);Kosten (progn.);Cash-Bestand (Ende)\n";

    projection.forEach((p: any, i: number) => {
      csv += `Monat ${i + 1};${p.revenue?.toFixed(0) || 0};${p.costs?.toFixed(0) || 0};${p.liquidity?.toFixed(0) || 0}\n`;
    });

    // Download auslösen
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Steuerberater_Export_${activeProject.name.replace(/\s+/g, "_")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePdfExport = async () => {
    if (!activeProject || !metrics || !kpis) return;

    // Dynamically load heavy libraries only when the user triggers export
    const [{ jsPDF }, html2canvas] = await Promise.all([import("jspdf"), import("html2canvas").then((m) => m.default)]);

    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const corporateBlue: [number, number, number] = [0, 140, 186];
    const format = (v: number) =>
      new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })
        .format(v)
        .replace("€", "EUR");

    // 1. Header & Branding
    doc.setFillColor(25, 24, 24);
    doc.rect(0, 0, pageWidth, 45, "F");
    doc.setTextColor(...corporateBlue);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.text("Strategie-Navigator Report", 15, 25);
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text("CONTROLLING-BERICHT FÜR STEUERBERATER & BANKEN", 15, 34);

    // 2. Projekt Stammdaten
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.text(`Unternehmen: ${activeProject.name}`, 15, 60);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Erstellungsdatum: ${new Date().toLocaleDateString("de-DE")}`, 15, 67);
    doc.text(`Branche: ${activeProject.industry.replace("_", " ")}`, 15, 72);

    // 3. Wirtschaftliche Zusammenfassung (Tabelle)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("I. BETRIEBSWIRTSCHAFTLICHE BASIS (MONATLICH)", 15, 85);
    doc.setDrawColor(...corporateBlue);
    doc.line(15, 87, 110, 87);

    const summaryRows: [string, string][] = [
      ["Geplanter Monatsumsatz", format(metrics.revenue)],
      ["Variable Kosten (COGS)", format(metrics.variableCosts)],
      ["Deckungsbeitrag I", format(metrics.revenue - metrics.variableCosts)],
      ["Personalkosten", format(metrics.personnelCosts)],
      ["Freelancer / Outsourcing", format(metrics.freelancerCosts)],
      ["Raumkosten (Miete/Energie)", format(metrics.rentCosts)],
      ["Marketingbudget", format(metrics.marketingCosts)],
      ["Finanzierungskosten (Zinsen)", format(metrics.financingCosts)],
      ["Abschreibungen (AfA)", format(metrics.depreciation)],
      [
        "Sonstige Fixkosten",
        format(isExpertMode && showOtherCostsDetails ? totalDetailedOtherCosts : metrics.otherCosts),
      ],
      ["Operatives Ergebnis (EBIT)", format(kpis.monthlyProfit)],
    ];

    let y = 97;
    summaryRows.forEach(([label, value]) => {
      doc.setFont("helvetica", "normal");
      doc.text(label, 20, y);
      doc.setFont("helvetica", "bold");
      doc.text(value, pageWidth - 20, y, { align: "right" });
      y += 8;
    });

    // 4. Diagramm: Kostenverteilung
    if (chartRef.current) {
      doc.addPage();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("II. ANALYSE DER KOSTENSTRUKTUR", 15, 20);

      const canvas = await html2canvas(chartRef.current, {
        scale: 2,
        backgroundColor: "#191818",
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");
      const imgWidth = pageWidth - 30;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      doc.addImage(imgData, "PNG", 15, 30, imgWidth, imgHeight);
    }

    // 5. Liquiditätstabelle (12 Monate)
    doc.addPage();
    doc.setFont("helvetica", "bold");
    doc.text("III. 12-MONATS LIQUIDITÄTSPROGNOSE", 15, 20);

    const projection = getLiquidityProjection();

    y = 35;
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("Zeitraum", 15, y);
    doc.text("Umsatz (prog.)", 55, y);
    doc.text("Kosten (prog.)", 100, y);
    doc.text("Cash-Endstand", pageWidth - 15, y, { align: "right" });
    doc.line(15, y + 2, pageWidth - 15, y + 2);

    doc.setTextColor(0, 0, 0);
    y += 10;
    projection.forEach((p: any, i: number) => {
      doc.setFont("helvetica", "normal");
      doc.text(`Monat ${i + 1}`, 15, y);
      doc.text(format(p.revenue), 55, y);
      doc.text(format(p.costs), 100, y);
      doc.setFont("helvetica", "bold");
      doc.text(format(p.liquidity), pageWidth - 15, y, { align: "right" });
      y += 8;
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
    });

    doc.save(`Finanz_Report_${activeProject.name.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div
      className={`space-y-8 transition-all duration-700 max-w-5xl mx-auto p-1 rounded-[3rem] ${
        isExpertMode
          ? "bg-gradient-to-b from-purple-500/10 to-transparent shadow-[0_0_50px_-12px_rgba(168,85,247,0.2)]"
          : ""
      }`}
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            {isExpertMode && <Activity className="w-5 h-5 text-purple-400 animate-pulse" />}
            <h2 className="text-4xl font-black tracking-tighter">Strategisches Setup</h2>
          </div>
          <p className="text-slate-400 text-lg">
            {isExpertMode
              ? "Erweiterte Konfiguration für tiefgreifende Unternehmensanalyse."
              : "Definiere deine betriebswirtschaftliche Basis."}
          </p>
        </div>
      </div>

      {/* Unternehmens-Branche moved here */}
      <div className="bg-[#191818] border border-white/5 p-10 rounded-[2.5rem] space-y-8 relative group">
        <div className="flex items-center gap-4 mb-2">
          <div className="p-3 bg-[#008cba]/10 text-[#008cba] rounded-2xl border border-[#008cba]/20">
            <Briefcase className="w-6 h-6" />
          </div>
          <h3 className="text-2xl font-black tracking-tight text-white">Unternehmens-Branche</h3>
          <Tooltip content="Wähle deine Branche, damit der Navigator deine Kennzahlen (z.B. Gewinn und Puffer) mit den korrekten Zielwerten deiner Branche vergleichen kann.">
            <HelpCircle className="w-5 h-5 text-slate-600 hover:text-slate-400 cursor-help" />
          </Tooltip>
        </div>
        <p className="text-slate-400 text-lg leading-relaxed mb-6">
          Wähle die Branche deines Unternehmens, um relevante Benchmarks und Analysen zu erhalten.
        </p>
        <div className="relative">
          <select
            value={activeProject?.industry || "SERVICE_OFFLINE"}
            onChange={(e) => updateProject({ industry: e.target.value as any })}
            className="w-full bg-[#008cba]/[0.05] border border-[#008cba]/20 rounded-2xl px-6 py-4 focus:border-[#008cba] outline-none transition-all font-bold text-white appearance-none cursor-pointer"
          >
            <optgroup label="Dienstleistungen" className="bg-[#191818] text-slate-500 font-black text-[10px] uppercase">
              <option value="SERVICE_OFFLINE" className="bg-[#191818] text-white">
                Dienstleistung (Stationär/Offline)
              </option>
              <option value="SERVICE_ONLINE" className="bg-[#191818] text-white">
                Dienstleistung (Digital/Agentur/SaaS)
              </option>
            </optgroup>
            <optgroup
              label="Handwerk & Produktion"
              className="bg-[#191818] text-slate-500 font-black text-[10px] uppercase"
            >
              <option value="CRAFT" className="bg-[#191818] text-white">
                Handwerk / Fertigung
              </option>
            </optgroup>
            <optgroup label="Handel" className="bg-[#191818] text-slate-500 font-black text-[10px] uppercase">
              <option value="TRADE" className="bg-[#191818] text-white">
                Handel / E-Commerce
              </option>
            </optgroup>
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
            <TrendingUp className="w-4 h-4 rotate-90" />
          </div>
        </div>
      </div>

      {/* Live Expert Cockpit - Nur im Expertenmodus sichtbar */}
      <AnimatePresence>
        {isExpertMode && kpis && (
          <motion.div
            key="expert-cockpit"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-12"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-purple-500/5 border border-purple-500/20 rounded-[2rem]">
              <div className="space-y-1">
                <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Deckungsbeitrag</span>
                <div className="text-xl font-bold text-white">
                  {new Intl.NumberFormat("de-DE", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  }).format(metrics.revenue - metrics.variableCosts)}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Kostenquote</span>
                <div className="text-xl font-bold text-white">
                  {metrics.revenue > 0
                    ? (((metrics.fixedCosts + metrics.variableCosts) / metrics.revenue) * 100).toFixed(1)
                    : 0}
                  %
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">
                  Break-Even Point
                </span>
                <div className="text-xl font-bold text-white">
                  {new Intl.NumberFormat("de-DE", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  }).format(
                    metrics.fixedCosts /
                      (metrics.revenue > 0 ? (metrics.revenue - metrics.variableCosts) / metrics.revenue : 1),
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end">
                <Activity className="text-purple-500/50 w-8 h-8" />
              </div>
            </div>
          </motion.div>
        )}

        {/* Branchen-Benchmark Visualisierung */}
        {kpis && (
          <motion.div
            key="industry-benchmark"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 bg-[#008cba]/5 border border-[#008cba]/20 rounded-[2.5rem] flex flex-col md:flex-row justify-between items-center gap-6"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-[#008cba]/10 rounded-xl">
                <Activity className="w-6 h-6 text-[#008cba]" />
              </div>
              <div>
                <h4 className="text-sm font-black text-[#008cba] uppercase tracking-widest">Markt-Positionierung</h4>
                <p className="text-slate-400 text-xs font-medium">
                  Vergleich mit Branchenschnitt ({industryBenchmarks.marketContext})
                </p>
                <p className="text-[10px] text-slate-400 mt-1">
                  Vorlage geladen für {industryBenchmarks.companySizeLabel}.
                </p>
              </div>
            </div>
            <div className="flex gap-8">
              <div className="text-center">
                <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                  Rendite vs. Ziel
                </div>
                <div
                  className={`text-lg font-black ${kpis.profitMargin >= industryBenchmarks.targetMargin ? "text-emerald-500" : "text-amber-500"}`}
                >
                  {kpis.profitMargin.toFixed(1)}%{" "}
                  <span className="text-[10px] text-slate-500">/ Ziel: {industryBenchmarks.targetMargin}%</span>
                </div>
              </div>
              <div className="text-center">
                <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                  Liquidität (Runway)
                </div>
                <div
                  className={`text-lg font-black ${kpis.runwayMonths >= industryBenchmarks.targetRunway ? "text-emerald-500" : "text-rose-500"}`}
                >
                  {kpis.runwayMonths.toFixed(1)} Mon.{" "}
                  <span className="text-[10px] text-slate-500">/ Ziel: {industryBenchmarks.targetRunway}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Sektion 1: Einkommen & Steuern */}
        <div className="bg-[#191818] border border-white/5 p-10 rounded-[2.5rem] space-y-8 relative group">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-emerald-500/5 blur-[4rem] group-hover:bg-emerald-500/10 transition-all" />

          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl border border-emerald-500/20">
              <DollarSign className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-black tracking-tight text-white">Einkommen & Ziele</h3>
          </div>

          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  Wunsch-Netto / Monat
                </label>
                <Tooltip content="Dein angestrebtes monatliches Netto-Einkommen (Privatentnahme) nach allen betrieblichen Abzügen und Steuern.">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                </Tooltip>
              </div>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={metrics.targetNetIncome === 0 ? "" : metrics.targetNetIncome.toLocaleString("de-DE")}
                  onChange={(e) => handleNumberChange("targetNetIncome", e.target.value.replace(/\./g, ""))}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-8 py-5 focus:border-emerald-500 outline-none transition-all font-black text-2xl text-emerald-500"
                />
                <span className="absolute right-6 top-1/2 -translate-y-1/2 text-emerald-500/30 font-black text-xl">
                  €
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Steuersatz</label>
                  <Tooltip content="Dein geschätzter Einkommensteuersatz. Standardmäßig 30%. Beeinflusst die Berechnung deines verfügbaren Nettos.">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                  </Tooltip>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    value={metrics.taxRate}
                    onChange={(e) => handleNumberChange("taxRate", e.target.value)}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 focus:border-emerald-500 outline-none transition-all font-bold text-xl"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 font-bold">%</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                    Risiko-Puffer
                  </label>
                  <Tooltip content="Zusätzliche Sicherheitsmarge auf deine Kosten (z.B. 10%), um Unvorhergesehenes abzufangen.">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                  </Tooltip>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    value={metrics.revenueBufferPercent}
                    onChange={(e) => handleNumberChange("revenueBufferPercent", e.target.value)}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 focus:border-emerald-500 outline-none transition-all font-bold text-xl"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 font-bold">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sektion 2: Operative Kapazität */}
        <div className="bg-[#191818] border border-white/5 p-10 rounded-[2.5rem] space-y-8 relative group">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#008cba]/5 blur-[4rem] group-hover:bg-[#008cba]/10 transition-all" />

          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-[#008cba]/10 text-[#008cba] rounded-2xl border border-[#008cba]/20">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-black tracking-tight text-white">Zeit & Kapazität</h3>
          </div>

          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  Wochenstunden (Total)
                </label>
                <Tooltip content="Wie viele Stunden du insgesamt pro Woche für dein Unternehmen arbeitest (inkl. Verwaltung, Marketing etc.).">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                </Tooltip>
              </div>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={metrics.hoursWorked === 0 ? "" : metrics.hoursWorked.toLocaleString("de-DE")}
                  onChange={(e) => handleNumberChange("hoursWorked", e.target.value.replace(/\./g, ""))}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-8 py-5 focus:border-[#008cba] outline-none transition-all font-black text-2xl"
                />
                <span className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-700 font-black text-xl">h</span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  Abrechenbare Stunden / Monat
                </label>
                <Tooltip content="Die Anzahl der Stunden, die du tatsächlich direkt an Kunden fakturieren kannst. Entscheidend für den Ziel-Stundensatz.">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                </Tooltip>
              </div>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={metrics.billableHours === 0 ? "" : metrics.billableHours.toLocaleString("de-DE")}
                  onChange={(e) => handleNumberChange("billableHours", e.target.value.replace(/\./g, ""))}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-8 py-5 focus:border-[#008cba] outline-none transition-all font-black text-2xl text-[#008cba]"
                />
                <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[#008cba]/30 font-black text-xl">
                  h
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sektion 3: Finanzstatus */}
        <div className="md:col-span-2 bg-[#191818] border border-white/5 p-10 rounded-[2.5rem] space-y-8 relative group">
          <div className="absolute -right-20 -top-20 w-60 h-60 bg-amber-500/5 blur-[5rem] group-hover:bg-amber-500/10 transition-all pointer-events-none" />

          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl border border-amber-500/20">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white">Ist-Finanzstatus</h3>
            </div>
          </div>

          {/* Plausibilitäts-Warnung */}
          <AnimatePresence>
            {(isFixedCostsHigh || isFixedCostsCritical) && (
              <motion.div
                key="plaus-check-fixed"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`p-6 rounded-[2rem] border flex items-start gap-4 overflow-hidden ${
                  isFixedCostsCritical
                    ? "bg-rose-500/10 border-rose-500/20 text-rose-400"
                    : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                }`}
              >
                <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
                <div className="space-y-1">
                  <h4 className="font-black uppercase tracking-widest text-[10px]">Plausibilitäts-Check</h4>
                  <p className="text-sm font-medium leading-relaxed">
                    {isFixedCostsCritical
                      ? "Deine Fixkosten übersteigen deinen monatlichen Umsatz. Das Unternehmen ist im aktuellen Zustand nicht profitabel (EBIT < 0). Bitte prüfe deine Eingaben."
                      : "Deine Fixkostenquote liegt bei über 85% des Umsatzes. Dies ist ungewöhnlich hoch und lässt kaum Raum für variable Kosten oder Gewinn."}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Plausibilitäts-Warnung Personalkosten */}
          <AnimatePresence>
            {isPersonnelCostsLow && (
              <motion.div
                key="plaus-check-personnel"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-6 rounded-[2rem] border bg-amber-500/10 border-amber-500/20 text-amber-400 flex items-start gap-4 overflow-hidden"
              >
                <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
                <div className="space-y-1">
                  <h4 className="font-black uppercase tracking-widest text-[10px]">Plausibilitäts-Check: Personal</h4>
                  <p className="text-sm font-medium leading-relaxed">
                    Deine Personalkosten pro Mitarbeiter (FTE) liegen bei nur{" "}
                    {new Intl.NumberFormat("de-DE", {
                      style: "currency",
                      currency: "EUR",
                      maximumFractionDigits: 0,
                    }).format(costPerFte)}
                    . Das erscheint für eine Vollzeitstelle (inkl. Lohnnebenkosten) sehr niedrig. Bitte prüfe, ob alle
                    Gehälter und Sozialabgaben korrekt erfasst sind.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Plausibilitäts-Warnung Freelancer */}
          <AnimatePresence>
            {isFreelancerCostsHigh && (
              <motion.div
                key="plaus-check-freelancer"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-6 rounded-[2rem] border bg-amber-500/10 border-amber-500/20 text-amber-400 flex items-start gap-4 overflow-hidden"
              >
                <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
                <div className="space-y-1">
                  <h4 className="font-black uppercase tracking-widest text-[10px]">Plausibilitäts-Check: Freelancer</h4>
                  <p className="text-sm font-medium leading-relaxed">
                    Deine Freelancer-Ausgaben entsprechen{" "}
                    {((metrics.freelancerCosts / metrics.revenue) * 100).toFixed(1)}% deines Umsatzes. Bei einer Quote
                    über 40% solltest du prüfen, ob eine Festanstellung langfristig wirtschaftlicher wäre oder ob die
                    Marge ausreichend hoch bleibt.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  Monatsumsatz (Ist)
                </label>
                <Tooltip content="Dein aktueller durchschnittlicher Brutto-Umsatz pro Monat (ohne USt).">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                </Tooltip>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={metrics.revenue === 0 ? "" : metrics.revenue.toLocaleString("de-DE")}
                onChange={(e) => handleNumberChange("revenue", e.target.value.replace(/\./g, ""))}
                className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 focus:border-amber-500 outline-none transition-all font-black text-xl"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Cash-Bestand</label>
                <Tooltip content="Deine aktuelle Liquidität auf dem Geschäftskonto. Basis für die Runway-Berechnung.">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                </Tooltip>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={metrics.bankBalance === 0 ? "" : metrics.bankBalance.toLocaleString("de-DE")}
                onChange={(e) => handleNumberChange("bankBalance", e.target.value.replace(/\./g, ""))}
                className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 focus:border-amber-500 outline-none transition-all font-black text-xl"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  Wareneinsatz (COGS)
                </label>
                <Tooltip content="Direkte projektbezogene Kosten oder Wareneinkauf pro Monat.">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
                </Tooltip>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={metrics.variableCosts === 0 ? "" : metrics.variableCosts.toLocaleString("de-DE")}
                onChange={(e) => handleNumberChange("variableCosts", e.target.value.replace(/\./g, ""))}
                className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 focus:border-amber-500 outline-none transition-all font-black text-xl"
              />
            </div>
          </div>

          {/* Projektliste im Setup einblenden, wenn Projektmodus aktiv */}
          {revenueMode === "projects" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="pt-8 border-t border-white/5"
            >
              <SubProjectList />
            </motion.div>
          )}
        </div>

        {/* Live-Summen Anzeige */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-white/5">
          <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 block">
              Summe Fixkosten (Live)
            </span>
            <div className="text-2xl font-black text-white">
              {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
                liveTotalFixed,
              )}
            </div>
          </div>
          <div className="p-6 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
            <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-1 block">
              Proj. Monatsgewinn (Live)
            </span>
            <div
              className={`text-2xl font-black ${
                metrics.revenue - metrics.variableCosts - liveTotalFixed < 0 ? "text-rose-500" : "text-emerald-500"
              }`}
            >
              {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
                metrics.revenue - metrics.variableCosts - liveTotalFixed,
              )}
            </div>
          </div>
        </div>

        {/* Detaillierte Kosten (Immer sichtbar, aber im Experten-Modus feingliedriger) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                Personalkosten (€)
              </label>
              <Tooltip content="Gehälter, Lohnnebenkosten und SV-Beiträge für deine Angestellten (ohne dein eigenes GF-Gehalt).">
                <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
              </Tooltip>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={metrics.personnelCosts === 0 ? "" : metrics.personnelCosts.toLocaleString("de-DE")}
              onChange={(e) => handleNumberChange("personnelCosts", e.target.value.replace(/\./g, ""))}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 focus:border-[#008cba] outline-none transition-all font-bold"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                Freelancer / Outsourcing (€)
              </label>
              <Tooltip content="Regelmäßige Kosten für externe Dienstleister, Freelancer oder Agenturen (z.B. VA, IT-Support, Buchhaltung).">
                <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
              </Tooltip>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={metrics.freelancerCosts === 0 ? "" : metrics.freelancerCosts.toLocaleString("de-DE")}
              onChange={(e) => handleNumberChange("freelancerCosts", e.target.value.replace(/\./g, ""))}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 focus:border-[#008cba] outline-none transition-all font-bold"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Raumkosten (€)</label>
              <Tooltip content="Miete, Nebenkosten, Reinigung und Instandhaltung für Geschäftsräume.">
                <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
              </Tooltip>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={metrics.rentCosts === 0 ? "" : metrics.rentCosts.toLocaleString("de-DE")}
              onChange={(e) => handleNumberChange("rentCosts", e.target.value.replace(/\./g, ""))}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 focus:border-[#008cba] outline-none transition-all font-bold"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Marketing (€)</label>
              <Tooltip content="Monatliches Budget für Werbung, Akquise und PR.">
                <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
              </Tooltip>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={metrics.marketingCosts === 0 ? "" : metrics.marketingCosts.toLocaleString("de-DE")}
              onChange={(e) => handleNumberChange("marketingCosts", e.target.value.replace(/\./g, ""))}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 focus:border-[#008cba] outline-none transition-all font-bold"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                Sonst. Fixkosten (€)
              </label>
              <Tooltip content="Versicherungen, Software-Abos, Leasing, KFZ und Marketing-Budgets.">
                <HelpCircle className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 cursor-help" />
              </Tooltip>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={
                (isExpertMode && showOtherCostsDetails ? totalDetailedOtherCosts : metrics.otherCosts) === 0
                  ? ""
                  : (isExpertMode && showOtherCostsDetails
                      ? totalDetailedOtherCosts
                      : metrics.otherCosts
                    ).toLocaleString("de-DE")
              }
              onChange={(e) => handleNumberChange("otherCosts", e.target.value.replace(/\./g, ""))}
              disabled={isExpertMode && showOtherCostsDetails}
              className={`w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 outline-none transition-all font-bold ${
                isExpertMode && showOtherCostsDetails ? "text-slate-500 cursor-not-allowed" : "focus:border-[#008cba]"
              }`}
            />
            {isExpertMode && (
              <button
                onClick={() => setShowOtherCostsDetails(!showOtherCostsDetails)}
                className="ml-2 p-1 rounded-full bg-white/5 hover:bg-white/10 transition-all"
              >
                {showOtherCostsDetails ? (
                  <Zap className="w-4 h-4 text-purple-400" />
                ) : (
                  <Plus className="w-4 h-4 text-slate-500" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Live Kosten-Visualisierung */}
        <div className="mt-8 pt-8 border-t border-white/5 space-y-6">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-amber-500/40" />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
              Kostenverteilung (Live)
            </h4>
          </div>
          <div ref={chartRef} className="bg-black/20 rounded-3xl p-6 border border-white/5 h-[300px]">
            <BIChart type="pie" data={costStructureData} metrics={costMetrics} height={250} />
          </div>
        </div>

        <AnimatePresence>
          {isExpertMode && (
            <motion.div
              key="expert-grid"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-purple-500/20"
            >
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <label className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em]">
                    Anzahl Mitarbeiter
                  </label>
                  <Tooltip content="Mitarbeiter in Vollzeit-Äquivalenten (FTE). Relevante Kennzahl für Benchmarks und Effizienz-KPIs.">
                    <HelpCircle className="w-3.5 h-3.5 text-purple-400/50 hover:text-purple-400 cursor-help" />
                  </Tooltip>
                </div>
                <input
                  type="number"
                  value={metrics.employees}
                  onChange={(e) => handleNumberChange("employees", e.target.value)}
                  className="w-full bg-purple-500/[0.05] border border-purple-500/20 rounded-xl px-4 py-3 focus:border-purple-500 outline-none transition-all font-bold"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <label className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em]">
                    Kredite / Zinsen (€)
                  </label>
                  <Tooltip content="Monatliche Belastung durch Finanzierungskosten (Tilgung + Zins). Wichtig für den tatsächlichen Cashflow.">
                    <HelpCircle className="w-3.5 h-3.5 text-purple-400/50 hover:text-purple-400 cursor-help" />
                  </Tooltip>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={metrics.financingCosts === 0 ? "" : metrics.financingCosts.toLocaleString("de-DE")}
                  onChange={(e) => handleNumberChange("financingCosts", e.target.value.replace(/\./g, ""))}
                  className="w-full bg-purple-500/[0.05] border border-purple-500/20 rounded-xl px-4 py-3 focus:border-purple-500 outline-none transition-all font-bold"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <label className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em]">
                    Abschreibungen (€)
                  </label>
                  <Tooltip content="Monatliche AfA (Absetzung für Abnutzung). Reduziert zwar den bilanziellen Gewinn, hat aber keinen direkten Liquiditätsabfluss.">
                    <HelpCircle className="w-3.5 h-3.5 text-purple-400/50 hover:text-purple-400 cursor-help" />
                  </Tooltip>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={metrics.depreciation === 0 ? "" : metrics.depreciation.toLocaleString("de-DE")}
                  onChange={(e) => handleNumberChange("depreciation", e.target.value.replace(/\./g, ""))}
                  className="w-full bg-purple-500/[0.05] border border-purple-500/20 rounded-xl px-4 py-3 focus:border-purple-500 outline-none transition-all font-bold"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Reporting Sektion */}
      <div className="bg-indigo-500/5 border border-indigo-500/20 p-10 rounded-[2.5rem] mt-12 relative overflow-hidden group">
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-500/10 blur-[4rem]" />

        <div className="flex flex-col gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white italic">Reporting & Steuer-Export</h3>
            </div>
            {isReportingInfoVisible ? (
              <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 max-w-xl">
                <p className="text-slate-400 text-sm leading-relaxed">
                  Bereite deine Daten für das Gespräch mit deinem Steuerberater vor. Der Export enthält alle
                  betriebswirtschaftlichen Details inklusive AfA, Zinskosten und der monatlichen Liquiditätsprognose.
                </p>
                <button
                  type="button"
                  onClick={() => setIsReportingInfoVisible(false)}
                  className="shrink-0 rounded-full p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-white"
                  aria-label="Hinweis schließen"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsReportingInfoVisible(true)}
                className="w-fit rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                Hinweis wieder zeigen
              </button>
            )}

            {taxEstimate && (
              <div className="mt-6 rounded-[2rem] border border-indigo-500/20 bg-black/20 p-6 space-y-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black uppercase tracking-[0.2em] text-indigo-400">
                        Steuerbelastung aus dem simulierten Jahresgewinn
                      </h4>
                      <Tooltip content="Diese Schätzung zieht das simulierte Jahresgewinn aus dem Modell heran und verrechnet daraus grob Einkommensteuer, Solidaritätszuschlag, Gewerbesteuer, optionale Kirchensteuer, Krankenversicherungsbeitrag und Umsatzsteuer-Vorauszahlungen.">
                        <HelpCircle className="w-4 h-4 text-indigo-400/60 hover:text-indigo-400 cursor-help" />
                      </Tooltip>
                    </div>
                    <div className="mt-2 flex items-start justify-between gap-3">
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Die Rechnung basiert auf einem realistischen, progressiven Einkommensteuersatz und zeigt, was du
                        tatsächlich für das Jahr zahlen musst, was du monatlich zurücklegen solltest und was als echtes
                        Netto übrig bleibt.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsReportingInfoVisible(false)}
                        className="shrink-0 rounded-full p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-white"
                        aria-label="Erklärung schließen"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <input
                        type="checkbox"
                        checked={includeChurchTax}
                        onChange={(e) => setIncludeChurchTax(e.target.checked)}
                        className="h-4 w-4 rounded border-white/10 bg-white/5 accent-indigo-500"
                      />
                      Kirchensteuer (optional)
                    </label>
                    <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <span>Hebesatz</span>
                      <input
                        type="number"
                        min="300"
                        max="700"
                        value={municipalMultiplier}
                        onChange={(e) => setMunicipalMultiplier(Number(e.target.value))}
                        className="w-20 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-white outline-none"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      Was zahle ich dieses Jahr
                    </div>
                    <div className="mt-1 text-xl font-black text-white">
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(taxEstimate.taxPayableThisYear)}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      ESt + GewSt + SolZ{includeChurchTax ? " + Kirchensteuer" : ""}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      Monatlich zurücklegen
                    </div>
                    <div className="mt-1 text-xl font-black text-amber-400">
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(taxEstimate.monthlyReserve)}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">Rücklage für Steuern, KV und Vorauszahlungen</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Echtes Netto</div>
                    <div className="mt-1 text-xl font-black text-emerald-400">
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(taxEstimate.estimatedNetAfterTax / 12)}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">Netto pro Monat nach echten Steuerlasten</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Detailposten</div>
                    <ul className="mt-1 space-y-0.5 text-[10px] text-slate-400">
                      <li>• ESt: {formatCurrency(taxEstimate.incomeTaxAfterCredit)}</li>
                      <li>• GewSt: {formatCurrency(taxEstimate.tradeTax)}</li>
                      <li>• SolZ: {formatCurrency(taxEstimate.solidaritySurcharge)}</li>
                      {includeChurchTax && <li>• Kirchensteuer: {formatCurrency(taxEstimate.churchTax)}</li>}
                      <li>• KV-Beitrag: {formatCurrency(taxEstimate.annualHealthInsurance)}</li>
                      <li>• USt-Vorauszahlungen: {formatCurrency(taxEstimate.annualVatPrepayments)}</li>
                    </ul>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200/80 leading-relaxed">
                  Der Unterschied zwischen Gewinn und echtem Netto ist der eigentliche „unsichtbare Verlust“: Wenn du
                  nur den Bruttogewinn siehst, unterschätzt du schnell die reale Belastung durch Steuern, KV und
                  Umsatzsteuer-Vorauszahlungen.
                </div>
              </div>
            )}

            {/* Schnelle Info-Tags für den Expertenmodus */}
            {isExpertMode && (
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  FTE: {metrics.employees}
                </div>
                <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  AfA:{" "}
                  {new Intl.NumberFormat("de-DE", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  }).format(metrics.depreciation)}
                </div>
                <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  Zinsen:{" "}
                  {new Intl.NumberFormat("de-DE", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  }).format(metrics.financingCosts)}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:justify-end">
            <button
              onClick={handleTaxExport}
              className="flex items-center gap-4 px-8 py-5 bg-white/5 text-slate-300 hover:bg-white/10 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] border border-white/10 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              CSV-Export
            </button>
            <button
              onClick={handlePdfExport}
              className="flex items-center justify-center gap-4 px-10 py-6 bg-indigo-500 text-white hover:bg-indigo-400 rounded-[2rem] transition-all font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-500/20 whitespace-nowrap"
            >
              <FileDown className="w-5 h-5" />
              PDF-Report generieren
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-6 mt-12 pt-12 border-t border-white/5">
        {hasUnsavedChanges && (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => triggerSnapshot(false)}
              className="flex items-center gap-4 px-12 py-6 bg-emerald-500 text-black rounded-[2rem] transition-all font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-500/20"
            >
              <Check className="w-5 h-5" />
              Jetzt speichern
            </button>
            {secondsLeft !== null && (
              <div className="flex items-center justify-center gap-2 text-[10px] font-black text-emerald-500/50 uppercase tracking-widest">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Auto-Save in {secondsLeft}s
              </div>
            )}
          </div>
        )}

        <button
          onClick={() => triggerSnapshot(false)}
          className="flex items-center gap-4 px-10 py-6 bg-white/5 hover:bg-white/10 text-slate-300 rounded-[2rem] transition-all font-black uppercase tracking-widest text-xs border border-white/10"
          title="Erstellt sofort einen Snapshot des aktuellen Stands"
        >
          <Camera className="w-5 h-5" />
          Manueller Snapshot
        </button>

        <button
          onClick={async () => {
            if (confirm("Möchtest du Beispieldaten laden? Deine aktuellen Eingaben werden überschrieben.")) {
              // Backup als Option: "Abbrechen" überspringt nur den Download, lädt aber trotzdem die Beispieldaten
              if (
                confirm(
                  "Empfehlung: Möchtest du vor dem Überschreiben ein Backup (CSV-Export) deiner aktuellen Daten herunterladen?",
                )
              ) {
                handleTaxExport();
              }
              await loadSampleData();
              showToast("Beispieldaten geladen", "Das Projekt wurde mit Beispieldaten gefüllt.", "success");
            }
          }}
          className="flex items-center gap-4 px-10 py-6 bg-[#008cba]/10 hover:bg-[#008cba] text-[#008cba] hover:text-black rounded-[2rem] transition-all font-black uppercase tracking-widest text-xs border border-[#008cba]/20"
        >
          <Rocket className="w-5 h-5" />
          Beispieldaten laden
        </button>

        <button
          onClick={async () => {
            const confirmReset = confirm(
              "Möchtest du wirklich alle Daten (Basis-Werte, Simulationen und Historie) dieses Projekts unwiderruflich zurücksetzen?",
            );
            if (confirmReset) {
              const confirmDownload = confirm(
                "Möchtest du vor dem Löschen ein Backup (CSV-Export) deiner Daten herunterladen?",
              );
              if (confirmDownload) {
                handleTaxExport();
              }
              await resetProject();
              showToast(
                "Daten zurückgesetzt",
                "Alle Basis-Werte, Simulationen und die Historie wurden erfolgreich auf Null gesetzt.",
                "info",
              );
            }
          }}
          className="flex items-center gap-4 px-10 py-6 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-black rounded-[2rem] transition-all font-black uppercase tracking-widest text-xs border border-rose-500/20"
        >
          <Trash2 size={18} />
          Alle Werte auf Null setzen
        </button>
      </div>

      <div className="bg-[#008cba]/5 border border-[#008cba]/20 p-8 rounded-[2.5rem] flex items-start gap-6">
        <div className="p-3 bg-[#008cba]/10 rounded-2xl text-[#008cba]">
          <Info className="w-6 h-6 shrink-0" />
        </div>
        <div>
          <h4 className="font-black text-[#008cba] mb-1 uppercase tracking-widest text-sm">Datenschutz-Hinweis</h4>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            Alle hier eingegebenen Werte werden lokal in deinem Browser gespeichert.
          </p>
        </div>
      </div>
    </div>
  );
};
