import React, { useState } from "react";
import { SubProject } from "../../domain/core/types";
import { useStore, INITIAL_SIM_PARAMS } from "../../../shared/store/useStore";
import {
  Plus,
  Power,
  Calendar,
  Trash2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Car,
  Settings as MachineIcon,
  Package,
  Monitor,
  AlertCircle,
  HelpCircle,
  Archive,
} from "lucide-react";
import { Tooltip } from "./Tooltip";

// Simple alternative to clsx if not available
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const DEFAULT_DEPRECIATION_YEARS: Record<string, number> = {
  VEHICLE: 6,
  MACHINERY: 8,
  GOODS: 3,
  IT: 3,
};

const MONTH_NAMES = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

export const SubProjectList: React.FC = () => {
  const { activeProject, addSubProject, toggleSubProject, removeSubProject, updateSubProject, archiveSubProject } =
    useStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleAdd = () => {
    const newSub: SubProject = {
      id: crypto.randomUUID(),
      name: "Neues Projekt",
      startMonth: 0,
      durationMonths: 12,
      isActive: true,
      params: { ...INITIAL_SIM_PARAMS },
    };
    addSubProject(newSub);
    setExpandedId(newSub.id);
  };

  const handleUpdate = (id: string, field: keyof SubProject, value: any) => {
    updateSubProject(id, { [field]: value });
  };

  const handleParamUpdate = (id: string, sub: SubProject, paramKey: keyof typeof sub.params, value: number) => {
    updateSubProject(id, { params: { ...sub.params, [paramKey]: value } });
  };

  const handleAddInvestment = (subId: string, sub: SubProject) => {
    const newInv = {
      id: crypto.randomUUID(),
      name: "Neue Investition",

      type: "VEHICLE" as "VEHICLE" | "MACHINE" | "IT", // Default type
      acquisitionCosts: 0,
      subsidyAmount: 0,
      usageDurationYears: DEFAULT_DEPRECIATION_YEARS["VEHICLE"], // Default based on type
      interestRatePercent: 4,
      isLeasing: false,
      leasingRateMonthly: 0,
      kmPerYear: 0,
      costPerKm: 0,
      // New field for subsidy treatment
      subsidyAsCashInflow: false,
      // Existing fields
      operatingHoursPerYear: 0,
      costPerHour: 0,
    };
    updateSubProject(subId, { params: { ...sub.params, investments: [...(sub.params.investments || []), newInv] } });
  };

  // Projektlogik nur für Dienstleistung und Handwerk (nicht für Handel/E-Commerce)
  const isProjectLogicSupported = activeProject && activeProject.industry !== "TRADE";

  if (!activeProject || !isProjectLogicSupported) return null;

  return (
    <div className="bg-[#191818] border border-white/5 p-8 rounded-[2.5rem]">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#008cba]/20 text-[#008cba] rounded-xl">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white">Zusatz-Projekte</h3>
            <p className="text-xs text-slate-400">
              Plane temporäre Initiativen (z.B. Marketing-Kampagne, Produkt-Launch)
            </p>
          </div>
        </div>
        <button
          onClick={handleAdd}
          className="p-3 bg-[#008cba]/10 hover:bg-[#008cba]/20 text-[#008cba] rounded-xl transition-all font-bold flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" /> Neues Projekt
        </button>
      </div>

      <div className="space-y-4">
        {activeProject.subProjects.length === 0 && (
          <p className="text-slate-500 text-sm italic text-center py-8 border border-dashed border-white/10 rounded-2xl">
            Noch keine Zusatz-Projekte geplant. Klicke auf "Neues Projekt".
          </p>
        )}

        {activeProject.subProjects.map((sub) => {
          const isExpanded = expandedId === sub.id;
          const totalRevenue = (sub.params.newProductRevenue || 0) * sub.durationMonths;
          const totalCosts = (sub.params.newProductCosts || 0) * sub.durationMonths;
          const profit = totalRevenue - totalCosts;

          return (
            <div
              key={sub.id}
              className={cn(
                "rounded-2xl border transition-all overflow-hidden",
                sub.isActive ? "bg-white/5 border-white/10" : "bg-transparent border-white/5 opacity-50",
              )}
            >
              <div
                className="p-5 flex justify-between items-center cursor-pointer hover:bg-white/5"
                onClick={() => setExpandedId(isExpanded ? null : sub.id)}
              >
                <div className="flex items-center gap-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSubProject(sub.id);
                    }}
                    title={sub.isActive ? "Projekt deaktivieren (von Simulation ausschließen)" : "Projekt aktivieren"}
                    className={cn(
                      "p-3 rounded-xl transition-all shadow-lg",
                      sub.isActive
                        ? "bg-emerald-500/20 text-emerald-400 shadow-emerald-500/10"
                        : "bg-slate-800 text-slate-500",
                    )}
                  >
                    <Power className="w-5 h-5" />
                  </button>
                  <div>
                    <h4 className="font-bold text-lg text-white mb-1">{sub.name}</h4>
                    <div className="flex items-center gap-4 text-[10px] text-slate-400 font-black uppercase tracking-widest">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {sub.durationMonths} Monate
                      </span>
                      <span>Start: {MONTH_NAMES[sub.startMonth]}</span>
                      <span
                        className={cn(
                          "ml-2 px-2 py-0.5 rounded-full border",
                          profit >= 0
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                            : "bg-rose-500/10 border-rose-500/20 text-rose-400",
                        )}
                      >
                        {profit >= 0 ? "+" : ""}
                        {profit.toLocaleString("de-DE")} € Gesamt
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (
                        confirm(
                          `Möchtest du "${sub.name}" abschließen? Es wird aus der Liste entfernt und ein Snapshot in deiner Historie gespeichert.`,
                        )
                      )
                        archiveSubProject(sub.id);
                    }}
                    className="p-2 text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-all"
                    title="Projekt abschließen (in Historie verschieben)"
                  >
                    <Archive size={18} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeSubProject(sub.id);
                    }}
                    className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                    title="Projekt löschen"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <div className="p-2 text-slate-400">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="p-5 bg-black/20 border-t border-white/5 space-y-6" onClick={(e) => e.stopPropagation()}>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                        Projekt Name
                      </label>
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) => handleUpdate(sub.id, "name", e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-[#008cba]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                        Start-Monat
                      </label>
                      <select
                        value={sub.startMonth}
                        onChange={(e) => handleUpdate(sub.id, "startMonth", parseInt(e.target.value))}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-[#008cba] appearance-none"
                      >
                        {MONTH_NAMES.map((m, i) => (
                          <option key={i} value={i} className="bg-slate-900">
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                        Laufzeit (Monate)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="1"
                          max="24"
                          value={sub.durationMonths}
                          onChange={(e) => handleUpdate(sub.id, "durationMonths", parseInt(e.target.value))}
                          className="flex-1 accent-[#008cba]"
                        />
                        <span className="text-white font-bold min-w-[3rem]">{sub.durationMonths} M</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/5">
                    <div>
                      <label className="text-[10px] font-black text-emerald-500/70 uppercase tracking-widest mb-2 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" /> Zusatz-Umsatz / Monat
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={
                          !sub.params.newProductRevenue ? "" : sub.params.newProductRevenue.toLocaleString("de-DE")
                        }
                        onChange={(e) =>
                          handleParamUpdate(
                            sub.id,
                            sub,
                            "newProductRevenue",
                            parseFloat(e.target.value.replace(/\./g, "")) || 0,
                          )
                        }
                        placeholder="0"
                        className="w-full bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-4 py-3 text-emerald-400 font-bold outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-rose-500/70 uppercase tracking-widest mb-2 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" /> Zusatz-Kosten / Monat
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={!sub.params.newProductCosts ? "" : sub.params.newProductCosts.toLocaleString("de-DE")}
                        onChange={(e) =>
                          handleParamUpdate(
                            sub.id,
                            sub,
                            "newProductCosts",
                            parseFloat(e.target.value.replace(/\./g, "")) || 0,
                          )
                        }
                        placeholder="0"
                        className="w-full bg-rose-500/5 border border-rose-500/20 rounded-xl px-4 py-3 text-rose-400 font-bold outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  {/* Sektion: Investitionen & Assets */}
                  <div className="pt-6 border-t border-white/5 space-y-6">
                    <div className="flex justify-between items-center">
                      <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        Investitionen & Assets
                      </h5>
                      <button
                        onClick={() => handleAddInvestment(sub.id, sub)}
                        className="text-[10px] font-black text-[#008cba] hover:text-white flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Asset hinzufügen
                      </button>
                    </div>

                    <div className="space-y-4">
                      {(sub.params.investments || []).map((inv: any, idx: number) => (
                        <div key={inv.id} className="bg-white/5 border border-white/5 rounded-2xl p-6 space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="md:col-span-2">
                              <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2 block">
                                Bezeichnung
                              </label>
                              <input
                                type="text"
                                value={inv.name}
                                onChange={(e) => {
                                  const newInvs = [...(sub.params.investments || [])];
                                  newInvs[idx] = { ...inv, name: e.target.value };
                                  updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                }}
                                className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#008cba]"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2 block">
                                Typ
                              </label>
                              <select
                                value={inv.type}
                                onChange={(e) => {
                                  const newInvs = [...(sub.params.investments || [])];
                                  newInvs[idx] = {
                                    ...inv,
                                    type: e.target.value,
                                    usageDurationYears: DEFAULT_DEPRECIATION_YEARS[e.target.value] || 5, // Update duration based on new type
                                  };
                                  updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                }}
                                className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#008cba]"
                              >
                                <option value="VEHICLE">KFZ / Fuhrpark</option>
                                <option value="MACHINERY">Maschine / Anlage</option>
                                <option value="GOODS">Waren / Inventar</option>
                                <option value="IT">Software / IT</option>
                              </select>
                            </div>
                            <div className="flex items-end justify-end">
                              <button
                                onClick={() => {
                                  const newInvs = (sub.params.investments || []).filter(
                                    (_: any, i: number) => i !== idx,
                                  );
                                  updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                }}
                                className="p-2 text-slate-600 hover:text-rose-400 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="flex gap-4 p-1 bg-black/20 rounded-xl border border-white/5 w-fit h-fit">
                              <button
                                onClick={() => {
                                  const newInvs = [...(sub.params.investments || [])];
                                  newInvs[idx] = { ...inv, isLeasing: false };
                                  updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                }}
                                className={cn(
                                  "px-4 py-1.5 rounded-lg text-[10px] font-black transition-all",
                                  !inv.isLeasing
                                    ? "bg-[#008cba] text-white shadow-lg shadow-[#008cba]/20"
                                    : "text-slate-500 hover:text-white",
                                )}
                              >
                                Kauf
                              </button>
                              <button
                                onClick={() => {
                                  const newInvs = [...(sub.params.investments || [])];
                                  newInvs[idx] = { ...inv, isLeasing: true };
                                  updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                }}
                                className={cn(
                                  "px-4 py-1.5 rounded-lg text-[10px] font-black transition-all",
                                  inv.isLeasing
                                    ? "bg-[#008cba] text-white shadow-lg shadow-[#008cba]/20"
                                    : "text-slate-500 hover:text-white",
                                )}
                              >
                                Leasing
                              </button>
                            </div>

                            {!inv.isLeasing ? (
                              <>
                                <div>
                                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2 block">
                                    Preis (€)
                                  </label>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={
                                      inv.acquisitionCosts === 0 ? "" : inv.acquisitionCosts.toLocaleString("de-DE")
                                    }
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value.replace(/\./g, "")) || 0;
                                      const newInvs = [...(sub.params.investments || [])];
                                      newInvs[idx] = {
                                        ...inv,
                                        acquisitionCosts: val, // Update acquisition costs
                                        // If subsidy is not a cash inflow, cap it at new acquisition costs
                                        // If it is a cash inflow, it can exceed acquisition costs
                                        subsidyAmount: Math.min(inv.subsidyAmount || 0, val),
                                      };
                                      updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                    }}
                                    className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-white text-sm"
                                  />
                                </div>
                                <div className="relative">
                                  <div className="flex items-center gap-1 mb-2">
                                    <label className="text-[9px] font-black uppercase tracking-widest block text-indigo-400">
                                      Zuschuss (€)
                                    </label>
                                    <Tooltip content="Fördermittel oder Zuschüsse reduzieren die Anschaffungskosten und damit die Basis für die monatliche Abschreibung und Zinslast.">
                                      <HelpCircle className="w-3 h-3 text-indigo-400/50 hover:text-indigo-400 cursor-help transition-colors" />
                                    </Tooltip>
                                  </div>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={inv.subsidyAmount === 0 ? "" : inv.subsidyAmount.toLocaleString("de-DE")}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value.replace(/\./g, "")) || 0;
                                      const newInvs = [...(sub.params.investments || [])];
                                      newInvs[idx] = {
                                        ...inv,
                                        // Cap subsidy at acquisition costs if it's NOT a cash inflow
                                        subsidyAmount: inv.subsidyAsCashInflow
                                          ? val
                                          : Math.min(val, inv.acquisitionCosts),
                                      };
                                      updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                    }}
                                    className="w-full bg-indigo-500/5 border border-indigo-500/20 rounded-lg px-3 py-2 text-indigo-400 text-sm font-bold transition-all"
                                  />
                                </div>
                                <div className="relative">
                                  <div className="flex items-center gap-2 mb-2">
                                    <input
                                      type="checkbox"
                                      checked={inv.subsidyAsCashInflow || false}
                                      onChange={(e) => {
                                        const newInvs = [...(sub.params.investments || [])];
                                        newInvs[idx] = {
                                          ...inv,
                                          subsidyAsCashInflow: e.target.checked,
                                          // If switching to non-cash-inflow, cap subsidy at acquisition costs
                                          subsidyAmount: e.target.checked
                                            ? inv.subsidyAmount
                                            : Math.min(inv.subsidyAmount || 0, inv.acquisitionCosts),
                                        };
                                        updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                      }}
                                      id={`subsidy-cash-inflow-${inv.id}`}
                                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                                    />
                                    <label
                                      htmlFor={`subsidy-cash-inflow-${inv.id}`}
                                      className="text-[9px] font-black text-slate-500 uppercase tracking-widest"
                                    >
                                      Zuschuss als Liquiditätszufluss
                                    </label>
                                    <Tooltip content="Wenn aktiviert, wird der Zuschuss als einmaliger Liquiditätszufluss im Startmonat des Projekts verbucht und mindert nicht die Abschreibungsbasis.">
                                      <HelpCircle className="w-3 h-3 text-slate-600 hover:text-slate-400 cursor-help transition-colors" />
                                    </Tooltip>
                                  </div>
                                  <label
                                    className={cn(
                                      "text-[9px] font-black uppercase tracking-widest mb-2 block",
                                      inv.type === "VEHICLE" && inv.usageDurationYears > 15
                                        ? "text-rose-400"
                                        : "text-slate-600",
                                    )}
                                  >
                                    Dauer (Jahre)
                                  </label>
                                  <input
                                    type="number"
                                    value={inv.usageDurationYears}
                                    onChange={(e) => {
                                      const newInvs = [...(sub.params.investments || [])];
                                      newInvs[idx] = { ...inv, usageDurationYears: parseInt(e.target.value) || 0 };
                                      updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                    }}
                                    className={cn(
                                      "w-full bg-black/20 border rounded-lg px-3 py-2 text-sm transition-all",
                                      inv.type === "VEHICLE" && inv.usageDurationYears > 15
                                        ? "border-rose-500/50 text-rose-400"
                                        : "border-white/5 text-white",
                                    )}
                                  />
                                  {inv.type === "VEHICLE" && inv.usageDurationYears > 15 && (
                                    <div className="absolute -bottom-5 left-0 flex items-center gap-1 text-[8px] font-black text-rose-400 uppercase tracking-tighter animate-pulse">
                                      <AlertCircle className="w-2.5 h-2.5" /> unrealistische Dauer
                                    </div>
                                  )}
                                </div>
                              </>
                            ) : (
                              <div className="md:col-span-3">
                                <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2 block">
                                  Leasingrate / Monat (€)
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={
                                    inv.leasingRateMonthly === 0 ? "" : inv.leasingRateMonthly.toLocaleString("de-DE")
                                  }
                                  onChange={(e) => {
                                    const newInvs = [...(sub.params.investments || [])] as any[];
                                    newInvs[idx] = { ...inv, leasingRateMonthly: parseFloat(e.target.value) || 0 };
                                    updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                  }}
                                  className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-white text-sm"
                                />
                              </div>
                            )}
                          </div>

                          {(inv.type === "VEHICLE" || inv.type === "MACHINERY") && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/5">
                              <div>
                                <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2 block">
                                  {inv.type === "VEHICLE" ? "Fahrleistung (km / Jahr)" : "Nutzung (Std / Jahr)"}
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={
                                    (inv.type === "VEHICLE" ? inv.kmPerYear : inv.operatingHoursPerYear) === 0
                                      ? ""
                                      : (inv.type === "VEHICLE"
                                          ? inv.kmPerYear
                                          : inv.operatingHoursPerYear
                                        ).toLocaleString("de-DE")
                                  }
                                  onChange={(e) => {
                                    const newInvs = [...(sub.params.investments || [])];
                                    newInvs[idx] = {
                                      ...inv,
                                      [inv.type === "VEHICLE" ? "kmPerYear" : "operatingHoursPerYear"]:
                                        parseFloat(e.target.value.replace(/\./g, "")) || 0,
                                    };
                                    updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                  }}
                                  className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-white text-sm"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2 block">
                                  {inv.type === "VEHICLE" ? "Kosten pro km (€)" : "Kosten pro Stunde (€)"}
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={inv.type === "VEHICLE" ? inv.costPerKm : inv.costPerHour}
                                  onChange={(e) => {
                                    const newInvs = [...(sub.params.investments || [])];
                                    newInvs[idx] = {
                                      ...inv,
                                      [inv.type === "VEHICLE" ? "costPerKm" : "costPerHour"]:
                                        parseFloat(e.target.value) || 0,
                                    };
                                    updateSubProject(sub.id, { params: { ...sub.params, investments: newInvs } });
                                  }}
                                  className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-white text-sm"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#008cba]/10 p-4 rounded-xl border border-[#008cba]/20">
                    <p className="text-sm text-[#008cba]/70">
                      <strong className="text-[#008cba]">Ergebnis:</strong> Dieses Projekt bringt über die Laufzeit von{" "}
                      {sub.durationMonths} Monaten einen
                      <strong className={profit >= 0 ? "text-emerald-400" : "text-rose-400"}>
                        {profit >= 0 ? " Gesamt-Gewinn von " : " Gesamt-Verlust von "}
                        {Math.abs(profit).toLocaleString("de-DE")} €
                      </strong>
                      .
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-slate-500 mt-6 leading-relaxed">
        <strong className="text-slate-400">Tipp:</strong> Schalte Projekte über den Power-Button links an oder aus, um
        die direkten Auswirkungen auf deinen Business Health Score und deine Liquidität oben im Dashboard zu beobachten.
      </p>
    </div>
  );
};
