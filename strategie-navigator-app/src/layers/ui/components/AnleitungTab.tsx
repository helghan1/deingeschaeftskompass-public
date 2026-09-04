import React, { useState, useMemo, useEffect } from "react";
import { processSteps } from "../../../process-steps";
import { faqs } from "../../../faqs";
import { ProcessStep, FAQ } from "../../../types";
import {
  HelpCircle,
  ChevronRight,
  BookOpen,
  MessageCircleQuestion,
  CheckCircle2,
  Circle,
  Rocket,
  Camera,
  Search,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "../../../shared/store/useStore";

interface AnleitungTabProps {
  onNavigate: (tab: any) => void;
}

export const AnleitungTab: React.FC<AnleitungTabProps> = ({ onNavigate }) => {
  const { activeProject, activeSimulationParams } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  // Automatische Ermittlung der abgeschlossenen Schritte basierend auf Echtdaten
  const completedSteps = useMemo(() => {
    const steps = [];
    const metrics = activeProject?.baseMetrics["Current"];

    // Schritt 1: Basis-Setup (Daten vorhanden)
    if (metrics && metrics.revenue > 0) steps.push(1);

    // Schritt 2: Ist-Analyse (Dashboard wurde mindestens einmal besucht)
    if (localStorage.getItem("dgk_dashboard_viewed") === "true" && metrics && metrics.revenue > 0) steps.push(2);

    // Schritt 3: Simulation (Mindestens ein Hebel wurde bewegt)
    if (activeSimulationParams && Object.values(activeSimulationParams).some((v) => typeof v === "number" && v !== 0))
      steps.push(3);

    // Schritt 4: Szenarien (Mindestens ein eigenes Szenario gespeichert)
    if (activeProject && activeProject.scenarios.some((s) => s.type === "custom")) steps.push(4);

    return steps;
  }, [activeProject, activeSimulationParams]);

  const progress = Math.round((completedSteps.length / processSteps.length) * 100);

  // Effekt für die Konfetti-Feier bei 100% Fortschritt
  useEffect(() => {
    if (progress === 100) {
      import("canvas-confetti").then((confetti) => {
        confetti.default({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#008cba", "#10b981", "#6366f1", "#f59e0b"],
        });
      });
    }
  }, [progress]);

  const stepToTabMap: Record<number, string> = {
    1: "settings",
    2: "dashboard",
    3: "simulation",
    4: "history",
  };

  const filteredFaqs = faqs.filter(
    (faq: FAQ) =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Hero Section */}
      <div className="p-10 rounded-[3rem] bg-gradient-to-br from-[#008cba]/20 to-transparent border border-[#008cba]/20">
        <div className="flex items-center gap-6 mb-6">
          <div className="p-4 bg-[#008cba] rounded-3xl text-black">
            <BookOpen className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-3xl font-black tracking-tighter">Anleitung</h2>
            <p className="text-slate-400 font-medium">So nutzt du den Strategie-Navigator für maximalen Erfolg.</p>
          </div>
        </div>
      </div>

      {/* Tab-Guide */}
      <section className="bg-[#191818] border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden">
        <div className="mb-8">
          <h3 className="text-xl font-black mb-2">Was kann jeder Tab?</h3>
          <p className="text-sm text-slate-400 font-medium">
            Jede Ansicht des Strategie-Navigators hat einen klaren Zweck. Diese Übersicht hilft dir, schnell zu
            erkennen, welches Tool du gerade brauchst.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Dashboard</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Zeigt den aktuellen Zustand deines Unternehmens in einer kompakten Übersicht. Hier siehst du Liquidität,
              Rentabilität, Effizienz und Benchmarks auf einen Blick.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Liquidität</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Plant deinen Cashflow und deine finanzielle Reichweite. Ideal, um zu prüfen, wie lange dein Unternehmen
              bei aktuellen Kosten ohne neuen Umsatz überlebt.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Skalierung &amp; Effizienz</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Analysiert deine Wertschöpfung pro Stunde und pro Mitarbeiter. Zeigt dir, wo du produktiver wirst und wo
              Standards verbessert werden sollten.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Preisstrategie</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Testet verschiedene Preis- und Absatz-Szenarien, um die Wirkung auf Umsatz und Gewinn besser zu verstehen.
              Perfekt für kalkulierte Preiserhöhungen.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Simulation</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Nutzt Was-wäre-wenn-Rechnungen für Umsatz, Kosten und Personal. Hier kannst du Hebel testen, bevor du
              Entscheidungen triffst.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Historie</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Dokumentiert deine echten Snapshots und erlaubt dir Vergleiche über Zeit. Damit erkennst du, wie sich
              Maßnahmen tatsächlich auswirken.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Unternehmens-Basis</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Hier trägst du deine Basisdaten ein: Branche, Umsatz, Kosten, Mitarbeiter und Ziele. Diese Werte sind die
              Grundlage für alle Auswertungen.
            </p>
          </article>
          <article className="rounded-2xl p-5 bg-white/5 border border-white/10">
            <h4 className="text-lg font-black mb-2">Anleitung</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Diese Seite erklärt dir Schritt für Schritt, wie du den Navigator effizient nutzt und welche Funktionen
              wann den größten Mehrwert liefern.
            </p>
          </article>
        </div>
      </section>

      {/* Prozess/Ablauf */}
      <section className="space-y-8">
        <h3 className="text-xl font-black flex items-center gap-3 px-2">
          <ChevronRight className="text-[#008cba]" />
          Der ideale Workflow
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {processSteps.map((step: ProcessStep, idx: number) => (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-[#191818] border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden group hover:border-[#008cba]/30 transition-all"
            >
              <div className={`mb-6 p-3 rounded-2xl bg-white/5 w-fit ${step.color}`}>
                <step.icon className="w-6 h-6" />
              </div>
              <div className="text-4xl font-black text-white/5 absolute top-6 right-8 group-hover:text-[#008cba]/10 transition-colors">
                0{step.id}
              </div>
              <h4 className="text-lg font-black mb-3">{step.title}</h4>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Quick Start CTA */}
      <section className="p-8 rounded-[2.5rem] bg-gradient-to-r from-emerald-500/10 to-[#008cba]/10 border border-emerald-500/20 flex flex-col md:flex-row items-center justify-between gap-8 group">
        <div className="flex items-center gap-6">
          <div className="p-4 bg-emerald-500 rounded-2xl text-black group-hover:rotate-12 transition-transform">
            <Rocket className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black">Bereit für den Start?</h3>
            <p className="text-slate-400 text-sm font-medium">
              Springe direkt ins Projekt-Setup, um deine eigenen Daten einzutragen.
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate("settings")}
          className="px-8 py-4 bg-[#008cba] hover:bg-[#60e5ff] text-black rounded-2xl font-black transition-all shadow-lg shadow-[#008cba]/20 flex items-center gap-3 whitespace-nowrap"
        >
          JETZT LOSLEGEN
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      {/* Setup Fortschritt */}
      <section className="bg-[#191818] border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div>
            <h3 className="text-xl font-black mb-1">Dein Setup-Fortschritt</h3>
            <p className="text-sm text-slate-500 font-medium">
              Hake erledigte Schritte ab, um den Überblick zu behalten.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-black text-[#008cba]">{progress}%</div>
              <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Abgeschlossen</div>
            </div>
            <div className="w-16 h-16 rounded-full border-4 border-white/5 flex items-center justify-center relative bg-slate-900/50">
              <div
                className="absolute bottom-0 w-full bg-[#008cba] opacity-20 transition-all duration-1000"
                style={{ height: `${progress}%` }}
              />
              <CheckCircle2 className={`w-8 h-8 ${progress === 100 ? "text-[#008cba]" : "text-slate-700"}`} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {processSteps.map((step: ProcessStep) => (
            <button
              key={step.id}
              onClick={() => onNavigate(stepToTabMap[step.id])}
              className={`flex items-center gap-4 p-5 rounded-2xl border transition-all text-left group/step ${
                completedSteps.includes(step.id)
                  ? "bg-[#008cba]/10 border-[#008cba]/30 text-white"
                  : "bg-white/5 border-white/5 text-slate-400 hover:border-[#008cba]/40"
              }`}
            >
              {completedSteps.includes(step.id) ? (
                <CheckCircle2 className="w-6 h-6 text-[#008cba] shrink-0" />
              ) : (
                <Circle className="w-6 h-6 text-slate-700 shrink-0" />
              )}
              <div>
                <div
                  className={`font-bold text-sm ${completedSteps.includes(step.id) ? "line-through opacity-50" : ""}`}
                >
                  {step.title}
                </div>
                <div className="text-[10px] font-black uppercase tracking-widest opacity-40">Schritt 0{step.id}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Snapshot Erklärung */}
      <section className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl overflow-hidden relative">
        <div className="absolute right-0 top-0 p-12 opacity-5 pointer-events-none">
          <Camera className="w-48 h-48 text-[#008cba]" />
        </div>
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-[#008cba]/10 text-[#008cba] rounded-2xl">
            <Camera className="w-6 h-6" />
          </div>
          <h3 className="text-2xl font-black tracking-tight">Wie funktionieren Snapshots?</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10">
          <div className="space-y-4">
            <p className="text-slate-300 font-medium leading-relaxed">
              Ein **Snapshot** ist ein dauerhaft gespeichertes Abbild deiner aktuellen Geschäftsdaten. Er dient dazu,
              die reale Entwicklung deines Unternehmens über Monate hinweg zu dokumentieren.
            </p>
            <ul className="space-y-3 text-sm text-slate-500">
              <li className="flex items-start gap-3">
                <span className="text-[#008cba] font-bold">•</span> **Manueller Snapshot:** Erstelle jederzeit im
                Dashboard ein Backup deines IST-Zustands.
              </li>
              <li className="flex items-start gap-3">
                <span className="text-[#008cba] font-bold">•</span> **Auto-Save:** Im Projekt-Setup wird nach 30
                Sekunden Inaktivität automatisch ein Snapshot erstellt, wenn du Werte geändert hast.
              </li>
              <li className="flex items-start gap-3">
                <span className="text-[#008cba] font-bold">•</span> **Vergleich:** Im Tab "Historie" kannst du zwei
                beliebige Snapshots auswählen und deren Differenz analysieren.
              </li>
            </ul>
          </div>
          <div className="bg-white/5 rounded-2xl p-6 border border-white/5 flex flex-col justify-center">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Experten-Tipp</div>
            <p className="text-xs text-slate-400 italic">
              "Nutze Snapshots am Ende jedes Monats. So siehst du in der 'Historie' sofort, ob deine realen Kosten
              sinken oder ob deine Marge durch Preiserhöhungen wirklich gestiegen ist."
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Sektion */}
      <section className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl">
              <MessageCircleQuestion className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-black tracking-tight">Häufig gestellte Fragen (FAQ)</h3>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-11 pr-4 focus:border-[#008cba] outline-none transition-all font-medium text-sm"
            />
          </div>
        </div>

        {filteredFaqs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredFaqs.map((faq: FAQ) => {
              const isOpen = expandedFaq === faq.question;
              return (
                <motion.div
                  key={faq.question}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-[2.5rem] bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedFaq(isOpen ? null : faq.question)}
                    className="w-full p-6 text-left flex items-start justify-between gap-4 group"
                  >
                    <div className="flex items-start gap-3">
                      <HelpCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#008cba] opacity-50" />
                      <h4 className="font-bold text-[#008cba]">{faq.question}</h4>
                    </div>
                    <ChevronRight
                      className={`w-5 h-5 shrink-0 mt-0.5 text-slate-500 transition-transform duration-300 ${isOpen ? "rotate-90" : ""}`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                      >
                        <div className="px-6 pb-6 pt-0">
                          <p className="text-sm text-slate-400 leading-relaxed pl-8 border-l border-white/10 ml-2.5">
                            {faq.answer}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500 font-medium">
            Keine passenden FAQ-Einträge für "{searchTerm}" gefunden.
          </div>
        )}
      </section>
    </div>
  );
};
