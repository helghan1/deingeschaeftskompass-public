import React from "react";
import { Info, TrendingUp, AlertTriangle } from "lucide-react";

interface PricingPowerInfoProps {
  indexValue: number;
  industryElasticity: number;
}

export const PricingPowerInfo: React.FC<PricingPowerInfoProps> = ({ indexValue, industryElasticity }) => {
  const isPositive = indexValue > 0;

  return (
    <div className="bg-bg-dark border border-white/10 rounded-[2rem] p-6 text-white shadow-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-primary/20 rounded-lg text-primary">
          <Info size={24} />
        </div>
        <h3 className="text-xl font-bold">Was bedeutet deine Preismacht?</h3>
      </div>

      <p className="text-gray-300 mb-6 leading-relaxed">
        Der Preismacht-Index simuliert, wie sich eine{" "}
        <span className="text-white font-semibold">Preiserhöhung von 1%</span> auf deinen tatsächlichen Gewinn auswirkt,
        indem er die branchenübliche Preiselastizität von <span className="text-primary">{industryElasticity}</span>{" "}
        berücksichtigt.
      </p>

      <div
        className={`p-4 rounded-xl border ${isPositive ? "border-emerald-500/30 bg-emerald-500/10" : "border-amber-500/30 bg-amber-500/10"} mb-4`}
      >
        <div className="flex gap-3">
          {isPositive ? <TrendingUp className="text-emerald-500" /> : <AlertTriangle className="text-amber-500" />}
          <div>
            <p className="font-bold mb-1">{isPositive ? "Strategische Chance" : "Achtung: Preis-Sensitivität"}</p>
            <p className="text-sm opacity-90">
              {isPositive
                ? `Trotz des Mengenrückgangs würde dein Deckungsbeitrag um ${indexValue.toFixed(2)}% steigen. Du hast Spielraum für Preisanpassungen.`
                : `Eine Preiserhöhung würde deinen Gewinn aktuell reduzieren, da Kunden zu stark abwandern würden. Optimiere erst die Kosten oder den Wert deines Angebots.`}
            </p>
          </div>
        </div>
      </div>

      <div className="text-xs text-gray-500 italic">
        Hinweis: Dieser Wert ist eine statistische Prognose. Reale Marktreaktionen können durch Marketing,
        Markenloyalität oder Wettbewerbsdruck variieren.
      </div>
    </div>
  );
};

export default PricingPowerInfo;
