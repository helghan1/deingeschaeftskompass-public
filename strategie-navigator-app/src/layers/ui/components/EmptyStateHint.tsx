import React from "react";
import { Settings, HelpCircle } from "lucide-react";

export const EmptyStateHint: React.FC<{ onNavigate: (tab: any) => void; title?: string }> = ({
  onNavigate,
  title = "Dein Navigator wartet auf Input!",
}) => (
  <div className="flex flex-col items-center justify-center py-24 bg-[#191818] border border-white/5 rounded-[3rem] text-center px-6">
    <div className="w-24 h-24 bg-[#008cba]/10 rounded-[2rem] flex items-center justify-center mb-8 group">
      <Settings className="text-[#008cba] w-12 h-12 group-hover:rotate-90 transition-transform duration-700" />
    </div>
    <h3 className="text-3xl font-black mb-4 tracking-tighter">{title}</h3>
    <p className="text-slate-400 max-w-lg mx-auto mb-12 text-lg leading-relaxed font-medium">
      Um deine individuelle Analyse zu starten, benötigen wir ein paar Basis-Daten. Gehe kurz ins Projekt-Setup.
    </p>
    <div className="flex flex-col sm:flex-row gap-6">
      <button
        onClick={() => onNavigate("settings")}
        className="px-12 py-5 bg-[#008cba] text-black rounded-2xl font-black transition-all flex items-center gap-4"
      >
        <Settings className="w-5 h-5" /> PROJEKT-SETUP
      </button>
    </div>
  </div>
);
