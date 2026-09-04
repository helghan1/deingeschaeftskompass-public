import { Settings, BarChart3, Zap, Files } from "lucide-react";
import { ProcessStep } from "./types";

export const processSteps: ProcessStep[] = [
  {
    id: 1,
    title: "Basis-Setup",
    description:
      "Trage im Projekt-Setup deine aktuellen Unternehmensdaten ein (Umsatz, Kosten, Zeit). Dies bildet das Fundament für alle Analysen.",
    icon: Settings,
    color: "text-blue-500",
  },
  {
    id: 2,
    title: "Ist-Analyse",
    description:
      "Prüfe dein Dashboard. Der Health Score und die Benchmarks zeigen dir sofort, wo dein Unternehmen im Branchenvergleich steht.",
    icon: BarChart3,
    color: "text-emerald-500",
  },
  {
    id: 3,
    title: "Simulation & Hebel",
    description:
      "Nutze den Simulations-Tab, um 'Was-wäre-wenn'-Szenarien zu testen. Verändere Preise oder Kosten und sieh die Live-Auswirkung auf deinen Gewinn.",
    icon: Zap,
    color: "text-amber-500",
  },
  {
    id: 4,
    title: "Szenarien vergleichen",
    description:
      "Speichere verschiedene Simulationen als Szenarien ab und vergleiche sie im Benchmark-Vergleich, um die beste Strategie zu finden.",
    icon: Files,
    color: "text-purple-500",
  },
];
