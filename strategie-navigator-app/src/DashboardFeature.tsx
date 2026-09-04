import React from "react";
import { useStore, getOperationalCosts } from "./shared/store/useStore";
import { Project, BusinessMetrics, BusinessKPIs } from "./layers/domain/core/types";
import { MetricCard } from "./layers/ui/components/MetricCard";
import { EmptyStateHint } from "./layers/ui/components/EmptyStateHint";
import { SimulationEngine } from "./layers/domain/simulation/engine";
import { getAmountTextColor } from "./formatters";
import { BIChart } from "./layers/ui/components/BIChart";
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Camera,
  ArrowRight,
  DollarSign,
  Zap,
  Target,
  BarChart3,
  Layers, // Added Layers icon import
  Users,
} from "lucide-react";

// Hilfsfunktion für bedingte Klassen
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export interface DashboardFeatureProps {
  metrics: BusinessMetrics | null;
  kpis: BusinessKPIs | null;
  activeProject: Project;
  onNavigate: (tab: string) => void;
  isProjectEmpty: boolean;
  liquidityData: { name: string; liquidity: number; profit: number }[];
  isExpertMode: boolean;
}

export const DashboardFeature: React.FC<DashboardFeatureProps> = ({
  metrics,
  kpis,
  activeProject,
  onNavigate,
  isProjectEmpty,
  liquidityData,
  isExpertMode,
}) => {
  const addHistorySnapshot = useStore((s) => s.addHistorySnapshot);
  const showToast = useStore((s) => s.showToast);
  const showThankYou = useStore((s) => s.showThankYou);
  const viewType = useStore((s) => s.viewType);

  const handleManualSnapshot = async () => {
    if (!metrics) return;
    const note = prompt("Notiz für diesen Snapshot (optional):", "Manueller IST-Stand");
    if (note !== null) {
      try {
        await addHistorySnapshot(activeProject.id, metrics, note);
        showToast(
          "Snapshot gespeichert",
          "Der aktuelle Stand wurde erfolgreich in deine Historie aufgenommen.",
          "success",
        );

        // Prüfe ob es das erste erfolgreiche Monats-Update ist
        if (!localStorage.getItem("dgk_first_update_done")) {
          showThankYou();
          localStorage.setItem("dgk_first_update_done", "true");
        }
      } catch (error) {
        console.error("Fehler beim Erstellen des Snapshots:", error);
        showToast("Fehler", "Der Snapshot konnte nicht gespeichert werden.", "error");
      }
    }
  };

  if (isProjectEmpty || !metrics || !kpis) {
    return <EmptyStateHint onNavigate={onNavigate} />;
  }

  // Automatische Plausibilitäts-Checks
  const realityIssues = SimulationEngine.checkPlausibility(metrics, activeProject.industry);

  // Datenaufbereitung für Kosten-Pie-Chart
  const costData = [
    {
      name: "Kosten",
      Personal: metrics.personnelCosts,
      Freelancer: metrics.freelancerCosts || 0,
      Miete: metrics.rentCosts,
      Marketing: metrics.marketingCosts,
      Variabel: metrics.variableCosts,
      Software: metrics.softwareCosts,
      Versicherung: metrics.insuranceCosts,
      KFZ: metrics.carCosts,
      Reise: metrics.travelCosts,
      Recht: metrics.legalConsultingCosts,
      Büro: metrics.officeSuppliesCosts,
      Finanzierung: metrics.financingCosts,
      AfA: metrics.depreciation,
      Sonstiges: metrics.otherCosts,
    },
  ];

  const benchmarks = SimulationEngine.getIndustryBenchmarks(activeProject.industry, metrics.employees, metrics.revenue);
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

  const costMetrics = [
    { key: "Personal", color: "#008cba", label: "Personal" },
    { key: "Freelancer", color: "#10b981", label: "Freelancer" },
    { key: "Miete", color: "#6366f1", label: "Raumkosten" },
    { key: "Marketing", color: "#f59e0b", label: "Marketing" },
    { key: "Variabel", color: "#ec4899", label: "Wareneinsatz" },
    { key: "Software", color: "#a855f7", label: "Software" },
    { key: "Versicherung", color: "#8b5cf6", label: "Versicherung" },
    { key: "KFZ", color: "#c084fc", label: "KFZ" },
    { key: "Reise", color: "#e879f9", label: "Reise" },
    { key: "Recht", color: "#f472b6", label: "Beratung" },
    { key: "Büro", color: "#fb7185", label: "Büro" },
    { key: "Finanzierung", color: "#8b5cf6", label: "Zinsen" },
    { key: "AfA", color: "#a855f7", label: "AfA" },
    { key: "Sonstiges", color: "#94a3b8", label: "Sonstiges" },
  ].filter((m) => (costData[0] as any)[m.key] > 0);

  // GuV Zeilen-Komponente
  const GuVRow = ({
    label,
    value,
    indent = false,
    bold = false,
    positive,
    negative,
    margin,
  }: {
    label: string;
    value: number;
    indent?: boolean;
    bold?: boolean;
    positive?: boolean;
    negative?: boolean;
    margin?: number;
  }) => {
    let valueClass = "text-white";
    if (bold) {
      if (positive !== undefined) {
        valueClass = positive ? "text-emerald-400" : negative ? "text-rose-400" : "text-white";
      } else {
        valueClass = value < 0 ? "text-rose-400" : "text-white";
      }
    } else {
      valueClass = value < 0 ? "text-rose-400" : "text-slate-200";
    }

    return (
      <div
        className={cn(
          "flex flex-col gap-2 rounded-2xl border border-white/5 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:py-3",
          bold && "sm:mt-2 sm:pt-5 sm:border-t sm:border-white/10",
        )}
      >
        <span
          className={cn(
            "text-sm leading-relaxed break-words",
            bold ? "font-black text-white" : indent ? "text-slate-400 sm:pl-6" : "text-slate-300 font-bold",
          )}
        >
          {label}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-6">
          {margin !== undefined && (
            <span
              className={cn(
                "text-[10px] sm:text-xs font-black px-2 py-1 rounded-lg",
                margin >= 0 ? "text-emerald-400 bg-emerald-400/10" : "text-rose-400 bg-rose-400/10",
              )}
            >
              {margin.toFixed(1)}%
            </span>
          )}
          <span className={cn("text-sm font-black min-w-[96px] sm:min-w-[120px] text-right", valueClass)}>
            {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
              value,
            )}
          </span>
        </div>
      </div>
    );
  };

  // Use the shared getOperationalCosts function
  const totalOpCosts = getOperationalCosts(metrics);
  const totalOtherCosts =
    totalOpCosts -
    ((metrics.personnelCosts || 0) +
      (metrics.freelancerCosts || 0) +
      (metrics.rentCosts || 0) +
      (metrics.marketingCosts || 0));
  const ebitda = metrics.revenue - metrics.variableCosts - totalOpCosts;
  const ebit = ebitda - metrics.depreciation;
  const ebt = ebit - metrics.financingCosts;

  // Automatisierte Handlungsempfehlungen
  const recommendations = React.useMemo(() => {
    const list = [];
    if (kpis.runwayMonths < 4) {
      list.push({
        title: "Liquidität sichern",
        desc: "Deine Cash-Reserve ist knapp. Plane Ausgaben im Liquiditäts-Planer.",
        tab: "liquidity",
        icon: Activity,
        color: "text-rose-400",
      });
    }
    const utilization = metrics.hoursWorked > 0 ? (metrics.billableHours / (metrics.hoursWorked * 4.33)) * 100 : 0;
    if (utilization > 80) {
      list.push({
        title: "Zeit zurückkaufen",
        desc: "Deine Auslastung ist am Limit. Prüfe Outsourcing oder KI-Support.",
        tab: "efficiency",
        icon: Zap,
        color: "text-amber-400",
      });
    } else if (kpis.ownerDependency > 70) {
      list.push({
        title: "Abhängigkeit senken",
        desc: "Dein Business hängt stark an deiner Zeit. Nutze SOPs und Delegation für mehr Freiheit.",
        tab: "efficiency",
        icon: Users,
        color: "text-indigo-400",
      });
    } else if (kpis.monthlyProfit < activeProject.baseMetrics["Current"].targetNetIncome) {
      list.push({
        title: "Gewinn-Hebel finden",
        desc: "Simuliere eine moderate Preisanpassung, um dein Wunsch-Netto zu erreichen.",
        tab: "preisstrategie",
        icon: Target,
        color: "text-[#008cba]",
      });
    }

    if (metrics.revenue === 0 && activeProject.subProjects.length === 0 && activeProject.industry !== "TRADE") {
      list.push({
        title: "Projektbasiert arbeiten?",
        desc: "Du hast keinen fixen Umsatz? Erfasse deine Aufträge als Projekte im Setup.",
        tab: "settings",
        icon: Layers,
        color: "text-indigo-400",
      });
    }

    // Automatischer Hinweis zur Datenaktualisierung nach 30 Tagen Inaktivität
    const lastUpdateDate = new Date(activeProject.updatedAt).getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const isDataOld = Date.now() - lastUpdateDate > thirtyDaysMs;

    if (isDataOld) {
      list.push({
        title: "Monats-Abschluss fällig",
        desc: "Deine Zahlen sind über 30 Tage alt. Aktualisiere Kontostand und Umsatz für präzise Prognosen.",
        tab: "settings",
        icon: DollarSign,
        color: "text-amber-400",
      });
    } else if (metrics.revenue > 0) {
      // Positive Verstärkung für aktive Nutzer
      list.push({
        title: "Ist-Stand sichern",
        desc: "Deine Daten sind aktuell. Erstelle jetzt einen Snapshot für den Langzeit-Vergleich.",
        tab: "settings",
        icon: DollarSign,
        color: "text-amber-400",
      });
    }

    // Immer ein Standard-Vorschlag für die Simulation
    if (list.length < 2) {
      list.push({
        title: "Wachstum simulieren",
        desc: "Teste verschiedene Szenarien für das nächste Quartal.",
        tab: "simulation",
        icon: BarChart3,
        color: "text-purple-400",
      });
    }
    return list;
  }, [kpis, metrics, activeProject]);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Dashboard Actions */}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <MetricCard
          label={viewType === "yearly" ? "Jahresgewinn" : "Monatsgewinn"}
          value={formatCurrency(kpis.monthlyProfit)}
          valueClassName={getAmountTextColor(kpis.monthlyProfit)}
          status={kpis.monthlyProfit > 0 ? "good" : "critical"}
          description={viewType === "yearly" ? "Gesamtjahr vor Steuern" : "Vor Steuern"}
          visualization={{
            type: "progress",
            label: "Ziel-Netto",
            values: [kpis.monthlyProfit],
            targetValue: activeProject.baseMetrics["Current"].targetNetIncome,
          }}
          backTitle="Gewinn-Setup"
          backDescription="Diese Werte bestimmen dein Nettoergebnis und zeigen, was du im Hintergrund benötigst."
          backDetails={[
            {
              label: viewType === "yearly" ? "Jahresgewinn" : "Monatsgewinn",
              value: formatCurrency(kpis.monthlyProfit),
              valueClassName: getAmountTextColor(kpis.monthlyProfit),
              hint: "Dieses Nettoergebnis entspricht dem Wert auf der Vorderseite.",
            },
            {
              label: "Umsatz",
              value: formatCurrency(metrics.revenue),
              valueClassName: getAmountTextColor(metrics.revenue),
              hint: "Basis für deine Gewinnspanne.",
            },
            {
              label: "Gesamtkosten",
              value: formatCurrency(kpis.totalCosts),
              valueClassName: getAmountTextColor(kpis.totalCosts),
              hint: "Fixe und variable Kosten zusammen.",
            },
            { label: "Steuersatz", value: `${metrics.taxRate}%`, hint: "Einfluss auf den Nettogewinn." },
          ]}
        />
        <MetricCard
          label="Runway (Monate)"
          value={`${kpis.runwayMonths.toFixed(0)} Mon.`}
          status={kpis.runwayMonths >= 6 ? "good" : kpis.runwayMonths >= 3 ? "warning" : "critical"}
          description="Liquiditäts-Reichweite"
          tooltip="Gibt an, wie viele Monate dein Unternehmen bei gleichbleibenden Kosten ohne weiteren Umsatz überleben kann."
          visualization={{
            type: "progress",
            label: "Runway vs Benchmark",
            values: [kpis.runwayMonths],
            targetValue: benchmarks.targetRunway,
          }}
          backTitle="Liquiditäts-Setup"
          backDescription="Diese Werte müssen im Hintergrund stimmen, damit dein Runway stabil bleibt."
          backDetails={[
            {
              label: "Bankguthaben",
              value: formatCurrency(metrics.bankBalance),
              valueClassName: getAmountTextColor(metrics.bankBalance),
              hint: "Verfügbare Cash-Reserve.",
            },
            {
              label: viewType === "yearly" ? "Jährliche Fixkosten" : "Monatliche Fixkosten",
              value: formatCurrency(metrics.fixedCosts),
              valueClassName: getAmountTextColor(metrics.fixedCosts),
              hint: "Fixe Belastung ohne Umsatz.",
            },
            {
              label: "Branchenzieldauer",
              value: `${benchmarks.targetRunway} Monate`,
              hint: "Benchmark für sichere Planung.",
            },
          ]}
        />
        {isExpertMode && (
          <>
            <MetricCard
              label="Aktueller Brutto-Stundensatz"
              value={formatCurrency(kpis.actualBillableRate)}
              status={kpis.actualBillableRate > 50 ? "good" : "warning"}
              description="Umsatz pro fakturierbarer Stunde"
              tooltip="Dein aktueller Fakturierungswert pro Stunde, bevor Kosten und Steuern abgezogen werden."
              visualization={{
                type: "progress",
                label: "Abdeckung vs Ziel",
                values: [kpis.actualBillableRate],
                targetValue: kpis.targetHourlyRate,
              }}
              backTitle="Soll-Stundensatz"
              backDescription="Das ist der Zielwert, den du fakturieren musst, um deine Kosten und dein Netto-Ziel zu erreichen."
              backDetails={[
                {
                  label: "Soll-Stundensatz",
                  value: formatCurrency(kpis.targetHourlyRate),
                  valueClassName: getAmountTextColor(kpis.targetHourlyRate),
                  hint: "Benötigte Fakturierungsrate pro Stunde für dein Ziel-Netto.",
                },
                {
                  label: "Fakturierbare Stunden",
                  value: `${metrics.billableHours} h`,
                  hint: "Die Stunden, die du dem Kunden direkt in Rechnung stellen kannst.",
                },
              ]}
            />
            <MetricCard
              label="Break-Even"
              value={`${kpis.breakEvenProgress.toFixed(1)}%`}
              status={kpis.breakEvenProgress >= 100 ? "good" : "warning"}
              description="Kostendeckung"
              visualization={{
                type: "progress",
                label: "Break-Even",
                values: [kpis.breakEvenProgress],
                targetValue: 100,
              }}
              backTitle="Break-Even-Setup"
              backDescription="Die folgenden Werte bestimmen, ob dein Umsatz die Kosten deckt."
              backDetails={[
                {
                  label: "Umsatz",
                  value: formatCurrency(metrics.revenue),
                  valueClassName: getAmountTextColor(metrics.revenue),
                  hint: "Erzielter Verkaufserlös.",
                },
                {
                  label: "Gesamtkosten",
                  value: formatCurrency(kpis.totalCosts),
                  valueClassName: getAmountTextColor(kpis.totalCosts),
                  hint: "Summe aus Fix- und variablen Kosten.",
                },
                {
                  label: "Deckungsgrad",
                  value: `${kpis.breakEvenProgress.toFixed(1)}%`,
                  hint: "Verhältnis von Umsatz zu Kosten.",
                },
              ]}
            />
            <MetricCard
              label={viewType === "yearly" ? "Strategische Lücke (Jahr)" : "Strategische Lücke"}
              value={formatCurrency(kpis.invisibleLoss)}
              status={kpis.invisibleLoss > 0 ? "warning" : "good"}
              description="Potential zum Ziel"
              visualization={{
                type: "progress",
                label: "Deckung",
                values: [metrics.revenue],
                targetValue: metrics.revenue + kpis.invisibleLoss,
              }}
              backTitle="Ziel-Deckung"
              backDescription="Diese Werte zeigen, was du zusätzlich brauchst, um deinen Ziel-Netto zu erreichen."
              backDetails={[
                {
                  label: "Ziel-Netto",
                  value: formatCurrency(activeProject.baseMetrics["Current"].targetNetIncome),
                  hint: "Gewünschter Nettogewinn pro Monat.",
                },
                {
                  label: "Erforderlicher Umsatz",
                  value: formatCurrency(metrics.revenue + kpis.invisibleLoss),
                  valueClassName: getAmountTextColor(metrics.revenue + kpis.invisibleLoss),
                  hint: "Umsatz, der das Ziel möglich macht.",
                },
                {
                  label: "Aktuelle Lücke",
                  value: formatCurrency(kpis.invisibleLoss),
                  valueClassName: getAmountTextColor(kpis.invisibleLoss),
                  hint: "Differenz zum Ziel-Netto.",
                },
              ]}
            />
            <MetricCard
              label="Profit Marge"
              value={`${kpis.profitMargin.toFixed(1)}%`}
              status={kpis.profitMargin > 15 ? "good" : "warning"}
              description="Umsatzrendite"
              visualization={{
                type: "progress",
                label: "Marge vs Benchmark",
                values: [kpis.profitMargin],
                targetValue: benchmarks.targetMargin,
              }}
              backTitle="Marge-Setup"
              backDescription="Diese Werte erklären, wie profitabel dein Umsatz aktuell ist und was du dafür brauchst."
              backDetails={[
                {
                  label: "Rohertrag",
                  value: formatCurrency(metrics.revenue - metrics.variableCosts),
                  valueClassName: getAmountTextColor(metrics.revenue - metrics.variableCosts),
                  hint: "Umsatz minus variable Kosten.",
                },
                {
                  label: "Ziel-Marge",
                  value: `${benchmarks.targetMargin}%`,
                  hint: "Benchmark-Wert für gesunde Rentabilität.",
                },
                {
                  label: "Deckungsbeitrag",
                  value: formatCurrency(kpis.totalCosts),
                  valueClassName: getAmountTextColor(kpis.totalCosts),
                  hint: "Notwendige Kostenbasis.",
                },
              ]}
            />
          </>
        )}
      </div>

      {/* Charts Section */}
      <div className={cn("grid grid-cols-1 gap-8", isExpertMode ? "lg:grid-cols-2" : "")}>
        <div className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl">
          <h3 className="text-xl font-black mb-8 flex items-center gap-3">
            <Activity className="text-indigo-500 w-6 h-6" />
            Liquiditätsprognose
          </h3>
          <BIChart
            type="area"
            data={liquidityData}
            metrics={[{ key: "liquidity", color: "#6366f1", label: "Cash-Bestand" }]}
            threshold={kpis.monthlyMinReserve}
          />
        </div>

        {isExpertMode && (
          <div className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl">
            <h3 className="text-xl font-black mb-8 flex items-center gap-3">
              <Activity className="text-amber-500 w-6 h-6" />
              Kostenverteilung
            </h3>
            <BIChart type="pie" data={costData} metrics={costMetrics} />
          </div>
        )}
      </div>

      {/* Reality Checks */}
      {isExpertMode && realityIssues.length > 0 && (
        <div className="p-8 rounded-[2.5rem] bg-amber-500/10 border-2 border-amber-500/20 space-y-4">
          <div className="flex items-center gap-3 text-amber-500 font-black uppercase tracking-widest text-sm">
            <AlertTriangle className="w-5 h-5" />
            Reality Check: Sind deine Eingaben realistisch?
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {realityIssues.map((issue, idx) => (
              <li key={idx} className="text-amber-200/70 text-sm flex items-start gap-3">
                <span className={cn("mt-1", issue.level === "critical" ? "text-rose-500" : "text-amber-500")}>•</span>
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Business Health Score Banner */}
      <div className="p-7 rounded-[2.25rem] bg-gradient-to-br from-[#1c1c1c] to-[#141414] border border-white/5 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="flex-1 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3 mb-3">
            <div
              className={cn(
                "p-2 rounded-xl border",
                kpis.healthScore > 70
                  ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                  : kpis.healthScore > 40
                    ? "text-amber-500 bg-amber-500/10 border-amber-500/20"
                    : "text-rose-500 bg-rose-500/10 border-rose-500/20",
              )}
            >
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-black tracking-tight">Business Health Score</h3>
          </div>
          <p className="text-slate-400 text-base leading-relaxed max-w-xl">
            Dein aggregierter Statusbericht basierend auf Liquidität, Rendite, Effizienz und strategischen Potenzialen.
          </p>
        </div>

        <div className="flex items-center gap-8 px-6 py-5 bg-black/40 rounded-[2rem] border border-white/5">
          <div className="text-center">
            <div
              className={cn(
                "text-5xl font-black mb-1 tracking-tighter",
                kpis.healthScore > 70 ? "text-emerald-500" : kpis.healthScore > 40 ? "text-amber-500" : "text-rose-500",
              )}
            >
              {kpis.healthScore.toFixed(1)}%
            </div>
            <div className="text-slate-500 font-black uppercase tracking-[0.2em] text-[10px]">Gesamtstatus</div>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-white/5 flex items-center justify-center relative overflow-hidden bg-slate-900/50">
            <div
              className={cn(
                "absolute bottom-0 w-full transition-all duration-1000 opacity-20",
                kpis.healthScore > 70 ? "bg-emerald-500" : kpis.healthScore > 40 ? "bg-amber-500" : "bg-rose-500",
              )}
              style={{ height: `${kpis.healthScore}%` }}
            />
            {kpis.healthScore > 70 ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            ) : (
              <AlertCircle className="w-8 h-8 text-amber-500" />
            )}
          </div>
        </div>
      </div>

      {/* Proaktive Empfehlungen */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {recommendations.map((rec, idx) => (
          <button
            key={idx}
            onClick={() => onNavigate(rec.tab)}
            className="flex items-center gap-6 p-6 bg-[#1c1c1c] border border-white/5 rounded-[2.5rem] hover:border-[#008cba]/30 transition-all text-left group"
          >
            <div className={cn("p-4 rounded-2xl bg-white/5", rec.color)}>
              <rec.icon className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h4 className="text-white font-black text-sm uppercase tracking-tight mb-1">{rec.title}</h4>
              <p className="text-slate-500 text-xs leading-relaxed">{rec.desc}</p>
            </div>
            <div className="p-2 text-slate-700 group-hover:text-white transition-colors">
              <ArrowRight className="w-5 h-5" />
            </div>
          </button>
        ))}
      </div>
      {/* Erfolgsrechnung (GuV) */}
      {isExpertMode && (
        <div className="bg-[#191818] border border-white/5 p-4 sm:p-10 rounded-[2rem] sm:rounded-[3rem] shadow-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-8">
            <h3 className="text-xl sm:text-2xl font-black flex items-center gap-3 sm:gap-4">
              <TrendingUp className="text-emerald-500 w-6 h-6 sm:w-7 sm:h-7" />
              Erfolgsrechnung (GuV)
            </h3>
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-slate-500 px-3 py-2 sm:px-4 sm:py-2 bg-white/5 rounded-xl self-start sm:self-auto">
              {viewType === "yearly" ? "Jahreswerte" : "Ø Monatswerte"}
            </span>
          </div>

          <div className="space-y-0">
            <GuVRow label="Umsatz (Netto)" value={metrics.revenue} bold />
            <GuVRow label="− Wareneinsatz / Variable Kosten" value={-metrics.variableCosts} indent />
            <GuVRow
              label="= Bruttogewinn (Rohertrag)"
              value={metrics.revenue - metrics.variableCosts}
              bold
              positive
              margin={metrics.revenue > 0 ? ((metrics.revenue - metrics.variableCosts) / metrics.revenue) * 100 : 0}
            />

            <div className="pt-4">
              {metrics.personnelCosts > 0 && <GuVRow label="− Personalkosten" value={-metrics.personnelCosts} indent />}
              {metrics.freelancerCosts > 0 && (
                <GuVRow label="− Freelancer / Outsourcing" value={-metrics.freelancerCosts} indent />
              )}
              {metrics.rentCosts > 0 && <GuVRow label="− Raumkosten / Miete" value={-metrics.rentCosts} indent />}
              {metrics.marketingCosts > 0 && (
                <GuVRow label="− Marketingkosten" value={-metrics.marketingCosts} indent />
              )}
              {totalOtherCosts > 0 && <GuVRow label="− Sonstige Fixkosten" value={-totalOtherCosts} indent />}
            </div>

            <GuVRow label="= EBITDA" value={ebitda} bold positive={ebitda >= 0} negative={ebitda < 0} />
            <GuVRow label="− Abschreibungen (AfA)" value={-metrics.depreciation} indent />
            <GuVRow
              label="= EBIT (Betriebsergebnis)"
              value={ebit}
              bold
              positive={ebit >= 0}
              negative={ebit < 0}
              margin={metrics.revenue > 0 ? (ebit / metrics.revenue) * 100 : 0}
            />
            <GuVRow label="− Zinsen / Finanzierung" value={-metrics.financingCosts} indent />
            <GuVRow label="= EBT (Ergebnis vor Steuern)" value={ebt} bold positive={ebt >= 0} negative={ebt < 0} />
            <GuVRow label={`− Steuern (${metrics.taxRate}%)`} value={-kpis.estimatedTax} indent />
            <GuVRow
              label="= Nettogewinn"
              value={kpis.netProfit}
              bold
              positive={kpis.netProfit >= 0}
              negative={kpis.netProfit < 0}
              margin={metrics.revenue > 0 ? (kpis.netProfit / metrics.revenue) * 100 : 0}
            />
          </div>
        </div>
      )}
    </div>
  );
};
