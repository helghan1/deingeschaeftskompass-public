import { FAQ } from "./types";

export const faqs: FAQ[] = [
  {
    question: "Wo werden meine Daten gespeichert?",
    answer:
      "Deine Daten werden ausschließlich lokal in deinem Browser (LocalStorage/IndexedDB) gespeichert. Es findet keine Übertragung an externe Server statt.",
  },
  {
    question: "Was bedeutet der Business Health Score?",
    answer:
      "Dieser Score gewichtet Liquidität, Rentabilität und Effizienz. Ein Wert über 70% gilt als sehr gesundes Fundament.",
  },
  {
    question: "Kann ich meine Analysen exportieren?",
    answer:
      "Ja, im Projekt-Setup findest du Export-Funktionen für PDF-Reports und CSV-Dateien (perfekt für den Steuerberater).",
  },
  {
    question: "Wie berechnet sich der 'Unsichtbare Verlust'?",
    answer:
      "Das ist die Differenz zwischen deinem aktuellen Gewinn und deinem Wunsch-Netto-Einkommen, inklusive Steuern und Puffer.",
  },
  {
    question: "Was sind 'Globale Hebel'?",
    answer:
      "Das sind Parameter wie Preisänderungen oder Marketing-Effizienz, die den größten Einfluss auf dein Gesamtergebnis haben.",
  },
  {
    question: "Was kostet die Nutzung des Strategie-Navigators?",
    answer:
      "Die Nutzung des Strategie-Navigators ist in der aktuellen Version komplett kostenlos und werbefrei. Unser Ziel ist es, Unternehmern ein mächtiges Werkzeug für ihre Finanzplanung an die Hand zu geben.",
  },
  {
    question: "Benötige ich einen Account oder eine Registrierung?",
    answer:
      "Nein, du musst dich weder registrieren noch ein Konto anlegen. Du kannst direkt im Browser starten, ohne persönliche Daten wie E-Mail oder Name angeben zu müssen.",
  },
  {
    question: "Kann ich die App auf verschiedenen Geräten gleichzeitig nutzen?",
    answer:
      "Da die Daten lokal in deinem Browser gespeichert werden, sind sie zunächst an das jeweilige Gerät gebunden. Du kannst jedoch deine Projekte exportieren und auf einem anderen Gerät wieder importieren.",
  },
  {
    question: "Was passiert, wenn ich meinen Browser-Cache lösche?",
    answer:
      "Vorsicht: Wenn du die 'Website-Daten' löschst, werden auch deine lokal gespeicherten Projekte entfernt. Wir empfehlen, wichtige Stände regelmäßig über die Export-Funktion im Projekt-Setup als Datei zu sichern.",
  },
  {
    question: "Wie verlässlich sind die berechneten Prognosen?",
    answer:
      "Die App nutzt betriebswirtschaftliche Standard-Formeln. Die Genauigkeit hängt stark von der Qualität deiner Dateneingabe ab. Sie dient als strategische Planungshilfe, ersetzt jedoch keine professionelle Finanzberatung.",
  },
  {
    question: "Berücksichtigt der Navigator auch saisonale Schwankungen?",
    answer:
      "Ja, im Expertenmodus des Projekt-Setups kannst du individuelle Saisonalitätsfaktoren für jeden Monat festlegen, um beispielsweise ein Sommerloch oder das Weihnachtsgeschäft abzubilden.",
  },
  {
    question: "Gibt es eine Begrenzung für die Anzahl der Szenarien?",
    answer:
      "Nein, du kannst beliebig viele Szenarien speichern. Dies ist besonders hilfreich, um verschiedene Strategien (z.B. Preiserhöhung vs. Kostensenkung) direkt miteinander zu vergleichen.",
  },
  {
    question: "Kann ich meine Daten vor unbefugtem Zugriff schützen?",
    answer:
      "Da die Daten ausschließlich auf deinem eigenen Rechner liegen, sind sie so sicher wie dein Gerät selbst. Es findet kein Cloud-Synchronisationsprozess statt, was maximale Diskretion garantiert.",
  },
];
