import React, { useMemo, useState } from "react";
import { useStore } from "./shared/store/useStore";
import { Project, BusinessMetrics } from "./layers/domain/core/types";
import { BIChart } from "./layers/ui/components/BIChart";
import { MetricCard } from "./layers/ui/components/MetricCard";
import {
  History,
  TrendingUp,
  Calendar,
  Trash2,
  Plus,
  Camera,
  Download,
  MessageSquare,
  Scale,
  X,
  ArrowRight,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface HistoryFeatureProps {
  activeProject: Project;
}

export const HistoryFeature: React.FC<HistoryFeatureProps> = ({ activeProject }) => {
  const updateProject = useStore((s) => s.updateProject);
  const showToast = useStore((s) => s.showToast);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const history = activeProject?.history || [];

  const chartData = useMemo(() => {
    return history.map((entry) => {
      const date = new Date(entry.date);
      return {
        name: date.toLocaleDateString("de-DE", { month: "short", year: "2-digit" }),
        Umsatz: entry.metrics?.revenue || 0,
        Gewinn:
          (entry.metrics?.revenue || 0) - ((entry.metrics?.fixedCosts || 0) + (entry.metrics?.variableCosts || 0)),
        Kontostand: entry.metrics?.bankBalance || 0,
        Kosten: (entry.metrics?.fixedCosts || 0) + (entry.metrics?.variableCosts || 0),
      };
    });
  }, [history]);

  if (!activeProject || history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center bg-[#191818] border border-white/5 rounded-[3rem] px-6">
        <div className="w-24 h-24 bg-[#008cba]/10 rounded-[2rem] flex items-center justify-center mb-8 group">
          <History className="text-[#008cba] w-12 h-12 group-hover:rotate-[-360deg] transition-transform duration-700" />
        </div>
        <h3 className="text-3xl font-black mb-4 tracking-tighter text-white">Deine Erfolgs-Chronik</h3>
        <p className="text-slate-400 max-w-lg mx-auto mb-12 text-lg leading-relaxed font-medium">
          Noch keine Daten vorhanden. In diesem Tab verfolgst du die reale Entwicklung deines Unternehmens über die
          Zeit, unabhängig von Simulationen.
        </p>
        <div className="p-4 bg-[#008cba]/5 border border-[#008cba]/20 rounded-2xl text-[10px] font-bold text-[#008cba] uppercase tracking-widest">
          Tipp: Erstelle Snapshots im Projekt-Setup oder Dashboard
        </div>
      </div>
    );
  }

  const latest = history[history.length - 1];
  const previous = history.length > 1 ? history[history.length - 2] : null;

  const calculateTrend = (key: keyof BusinessMetrics) => {
    if (!previous || !latest) return undefined;
    const currentVal = (latest.metrics?.[key] as number) || 0;
    const prevVal = (previous.metrics?.[key] as number) || 0;
    if (prevVal === 0) return 0;
    return Math.round(((currentVal - prevVal) / Math.abs(prevVal)) * 100);
  };

  const handleCsvExport = () => {
    if (history.length === 0) return;

    // BOM für UTF-8 (hilft Excel bei der korrekten Darstellung von Umlauten)
    let csv = "\ufeff";
    csv += "Zeitpunkt;Umsatz;Fixkosten;Variable Kosten;Gewinn;Marge (%);Liquidität;Mitarbeiter (FTE)\n";

    history.forEach((entry) => {
      const date = new Date(entry.date).toLocaleString("de-DE");
      const m = entry.metrics;
      const profit = m.revenue - (m.fixedCosts + m.variableCosts);
      const margin = m.revenue > 0 ? (profit / m.revenue) * 100 : 0;

      csv += `${date};${m.revenue.toFixed(0)};${m.fixedCosts.toFixed(0)};${m.variableCosts.toFixed(0)};${profit.toFixed(0)};${margin.toFixed(1)};${m.bankBalance.toFixed(0)};${m.employees}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Unternehmenshistorie_${activeProject.name.replace(/\s+/g, "_")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateNote = async (date: string, note: string) => {
    try {
      const updatedHistory = history.map((entry) => (entry.date === date ? { ...entry, note } : entry));
      await updateProject({ history: updatedHistory });
      showToast("Notiz gespeichert", "Deine Anmerkung wurde erfolgreich im Protokoll hinterlegt.", "success");
    } catch (error) {
      console.error("Fehler beim Speichern der Notiz:", error);
      showToast("Fehler", "Die Notiz konnte nicht gespeichert werden.", "error");
    }
  };

  const handleDeleteSnapshot = async (date: string) => {
    if (!confirm("Möchtest du diesen Snapshot wirklich dauerhaft löschen?")) return;
    const backup = [...history];

    // Auto-Save: Status vor dem Löschen lokal persistent zwischenspeichern
    localStorage.setItem(`dgk_deleted_history_${activeProject.id}`, JSON.stringify(backup));

    const updatedHistory = history.filter((entry) => entry.date !== date);
    await updateProject({ history: updatedHistory });

    showToast("Snapshot gelöscht", "Der Eintrag wurde dauerhaft aus deiner Historie entfernt.", "info", () => {
      // Restore aus dem Memory (Closure) und Cleanup LocalStorage
      updateProject({ history: backup });
      localStorage.removeItem(`dgk_deleted_history_${activeProject.id}`);
    });
  };

  const handleDeleteAllSnapshots = async () => {
    if (
      !confirm(
        "Möchtest du wirklich die gesamte Historie unwiderruflich löschen? Basisdaten und Simulationen bleiben erhalten.",
      )
    )
      return;
    const backup = [...history];

    // Auto-Save: Status vor dem Löschen lokal persistent zwischenspeichern
    localStorage.setItem(`dgk_deleted_history_${activeProject.id}`, JSON.stringify(backup));

    await updateProject({ history: [] });

    showToast("Historie geleert", "Alle Snapshots wurden erfolgreich gelöscht.", "warning", () => {
      // Restore aus dem Memory (Closure) und Cleanup LocalStorage
      updateProject({ history: backup });
      localStorage.removeItem(`dgk_deleted_history_${activeProject.id}`);
    });
  };

  const toggleSelection = (date: string) => {
    setSelectedDates((prev) => {
      if (prev.includes(date)) return prev.filter((d) => d !== date);
      if (prev.length >= 2) return [prev[1], date];
      return [...prev, date];
    });
  };

  const comparisonData = useMemo(() => {
    if (selectedDates.length !== 2) return null;
    const entry1 = history.find((h) => h.date === selectedDates[0]);
    const entry2 = history.find((h) => h.date === selectedDates[1]);
    if (!entry1 || !entry2) return null;

    const [older, newer] = [entry1, entry2].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const calculateDelta = (key: keyof BusinessMetrics) => {
      const v1 = (older.metrics[key] as number) || 0;
      const v2 = (newer.metrics[key] as number) || 0;
      return {
        older: v1,
        newer: v2,
        diff: v2 - v1,
        percent: v1 !== 0 ? ((v2 - v1) / Math.abs(v1)) * 100 : 0,
      };
    };

    return {
      olderDate: older.date,
      newerDate: newer.date,
      metrics: {
        revenue: calculateDelta("revenue"),
        fixedCosts: calculateDelta("fixedCosts"),
        variableCosts: calculateDelta("variableCosts"),
        bankBalance: calculateDelta("bankBalance"),
      },
    };
  }, [selectedDates, history]);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Snapshot Vergleich Panel */}
      <AnimatePresence>
        {comparisonData && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed inset-x-0 bottom-8 z-[100] flex justify-center px-4 pointer-events-none"
          >
            <div className="bg-[#1c1c1c] border border-[#008cba]/30 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] max-w-3xl w-full overflow-hidden pointer-events-auto backdrop-blur-xl">
              <div className="bg-[#008cba]/10 p-5 flex justify-between items-center border-b border-white/5">
                <div className="flex items-center gap-3">
                  <Scale className="text-[#008cba] w-5 h-5" />
                  <h4 className="text-lg font-black text-white uppercase tracking-tighter">Snapshot Vergleich</h4>
                </div>
                <button
                  onClick={() => setSelectedDates([])}
                  className="p-2 hover:bg-white/5 rounded-full transition-all"
                >
                  <X className="text-slate-500 w-4 h-4" />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">VON</div>
                    <div className="text-xs font-bold text-white">
                      {new Date(comparisonData.olderDate).toLocaleDateString("de-DE")}
                    </div>
                  </div>
                  <div className="flex items-center justify-center">
                    <ArrowRight className="text-[#008cba] w-4 h-4" />
                  </div>
                  <div className="text-center">
                    <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">ZU</div>
                    <div className="text-xs font-bold text-white">
                      {new Date(comparisonData.newerDate).toLocaleDateString("de-DE")}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                  {[
                    { label: "Umsatz", data: comparisonData.metrics.revenue, isCurrency: true },
                    { label: "Fixkosten", data: comparisonData.metrics.fixedCosts, isCurrency: true, inverse: true },
                    {
                      label: "Variable Kosten",
                      data: comparisonData.metrics.variableCosts,
                      isCurrency: true,
                      inverse: true,
                    },
                    { label: "Liquidität", data: comparisonData.metrics.bankBalance, isCurrency: true },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-[10px] font-black text-slate-500 uppercase">{row.label}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-black text-white">
                          {row.isCurrency
                            ? new Intl.NumberFormat("de-DE", {
                                style: "currency",
                                currency: "EUR",
                                maximumFractionDigits: 0,
                              }).format(row.data.newer)
                            : row.data.newer}
                        </span>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            (row.inverse ? row.data.diff <= 0 : row.data.diff >= 0)
                              ? "text-emerald-400 bg-emerald-500/10"
                              : "text-rose-400 bg-rose-500/10"
                          }`}
                        >
                          {row.data.diff > 0 ? "+" : ""}
                          {row.data.percent.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reale Entwicklung Chart */}
      <div className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <div>
            <h3 className="text-2xl font-black flex items-center gap-4 text-white">
              <TrendingUp className="text-[#008cba] w-8 h-8" />
              Unternehmens-Verlauf
            </h3>
            <p className="text-slate-500 text-sm mt-1 font-medium">
              Historische Performance basierend auf deinen Snapshots
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
            <Camera size={14} className="text-slate-400" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              {history.length} Einträge
            </span>
          </div>
        </div>

        <div className="space-y-12">
          {/* Umsatz Chart */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <div className="w-2 h-2 rounded-full bg-[#008cba]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Umsatzverlauf (€)</span>
            </div>
            <div className="h-[250px]">
              <BIChart type="bar" data={chartData} metrics={[{ key: "Umsatz", color: "#008cba", label: "Umsatz" }]} />
            </div>
          </div>

          {/* Gewinn Chart */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <div className="w-2 h-2 rounded-full bg-[#10b981]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Gewinnentwicklung (€)
              </span>
            </div>
            <div className="h-[250px]">
              <BIChart type="bar" data={chartData} metrics={[{ key: "Gewinn", color: "#10b981", label: "Gewinn" }]} />
            </div>
          </div>

          {/* Kosten Chart */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <div className="w-2 h-2 rounded-full bg-[#f43f5e]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Kostenverlauf (€)</span>
            </div>
            <div className="h-[250px]">
              <BIChart type="bar" data={chartData} metrics={[{ key: "Kosten", color: "#f43f5e", label: "Kosten" }]} />
            </div>
          </div>

          {/* Kontostand Chart */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <div className="w-2 h-2 rounded-full bg-[#f59e0b]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Kontostand / Liquidität (€)
              </span>
            </div>
            <div className="h-[250px]">
              <BIChart
                type="bar"
                data={chartData}
                metrics={[{ key: "Kontostand", color: "#f59e0b", label: "Kontostand" }]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Trend Karten */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          label="Letzter Umsatz"
          value={new Intl.NumberFormat("de-DE", {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 0,
          }).format(latest?.metrics?.revenue || 0)}
          trend={calculateTrend("revenue")}
          description="Vergleich zum Vormonat"
          className="min-h-[100px]"
        />
        <MetricCard
          label="Fixkosten-Trend"
          value={new Intl.NumberFormat("de-DE", {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 0,
          }).format(latest?.metrics?.fixedCosts || 0)}
          trend={calculateTrend("fixedCosts")}
          status={calculateTrend("fixedCosts")! > 0 ? "warning" : "good"}
          description="Strukturelle Kosten"
          className="min-h-[100px]"
        />
        <MetricCard
          label="Team-Größe"
          value={latest?.metrics?.employees || 0}
          trend={calculateTrend("employees")}
          description="Mitarbeiter (Ist)"
          className="min-h-[100px]"
        />
        <MetricCard
          label="Liquidität"
          value={new Intl.NumberFormat("de-DE", {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 0,
          }).format(latest?.metrics?.bankBalance || 0)}
          trend={calculateTrend("bankBalance")}
          status="info"
          description="Kassenbestand"
          className="min-h-[100px]"
        />
      </div>

      {/* Snapshot Log-Tabelle */}
      <div className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div className="flex items-center gap-4">
            <Calendar className="text-indigo-500 w-8 h-8" />
            <h3 className="text-2xl font-black text-white">Snapshot-Protokoll</h3>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={handleCsvExport}
              className="flex items-center gap-3 px-6 py-3 bg-white/5 text-slate-400 hover:text-white border border-white/10 rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest hover:bg-white/10"
            >
              <Download size={14} />
              Daten exportieren (CSV)
            </button>
            <button
              onClick={handleDeleteAllSnapshots}
              className="flex items-center gap-3 px-6 py-3 bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-black border border-rose-500/20 rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest"
            >
              <Trash2 size={14} />
              Alle löschen
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10">
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-2">
                  Vergleich
                </th>
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-2">
                  Zeitpunkt
                </th>
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-2">Notiz</th>
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right px-2">
                  Umsatz
                </th>
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right px-2">
                  Marge
                </th>
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right px-2">
                  Gewinn
                </th>
                <th className="pb-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right px-2">
                  Aktion
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[...history].reverse().map((entry) => {
                const profit = entry.metrics.revenue - (entry.metrics.fixedCosts + entry.metrics.variableCosts);
                const margin = entry.metrics.revenue > 0 ? (profit / entry.metrics.revenue) * 100 : 0;
                const isSelected = selectedDates.includes(entry.date);

                return (
                  <tr
                    key={entry.date}
                    className={`group hover:bg-white/[0.02] transition-colors ${isSelected ? "bg-[#008cba]/5" : ""}`}
                  >
                    <td className="py-6 px-2">
                      <button
                        onClick={() => toggleSelection(entry.date)}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${
                          isSelected
                            ? "bg-[#008cba] border-[#008cba] text-black shadow-[0_0_15px_rgba(0,140,186,0.3)]"
                            : "border-white/10 text-transparent group-hover:border-[#008cba]/50 group-hover:text-slate-500"
                        }`}
                        title="Für Vergleich auswählen"
                      >
                        <Check size={12} className={isSelected ? "stroke-[4px]" : ""} />
                      </button>
                    </td>
                    <td className="py-6 px-2">
                      <div className="text-white font-black">
                        {new Date(entry.date).toLocaleDateString("de-DE", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
                        {new Date(entry.date).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr
                      </div>
                    </td>
                    <td className="py-6 px-2 max-w-[200px]">
                      <div className="flex items-center gap-2 group/note">
                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                          {entry.note || <span className="opacity-20 italic">Notiz hinzufügen...</span>}
                        </p>
                        <button
                          onClick={() => {
                            const n = prompt("Hinterlasse eine Notiz zu diesem Snapshot:", entry.note || "");
                            if (n !== null) handleUpdateNote(entry.date, n);
                          }}
                          className="p-1.5 text-slate-600 hover:text-[#008cba] transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                          title="Notiz bearbeiten"
                        >
                          <MessageSquare size={12} />
                        </button>
                      </div>
                    </td>
                    <td className="py-6 px-2 text-right font-black text-slate-300">
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(entry.metrics.revenue)}
                    </td>
                    <td className="py-6 px-2 text-right">
                      <span
                        className={`px-2 py-1 rounded-lg text-[10px] font-black ${margin >= 15 ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}
                      >
                        {margin.toFixed(1)}%
                      </span>
                    </td>
                    <td
                      className={`py-6 px-2 text-right font-black ${profit >= 0 ? "text-emerald-500" : "text-rose-500"}`}
                    >
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(profit)}
                    </td>
                    <td className="py-6 px-2 text-right">
                      <button
                        onClick={() => handleDeleteSnapshot(entry.date)}
                        className="p-2 text-slate-600 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
