# Strategie-Navigator: Projektdokumentation

## 1. Projekt-Vision & Zielsetzung

Der **Strategie-Navigator** ist eine hochspezialisierte Single-Page-Application (SPA) für Selbstständige und Kleinstunternehmen (KMU). Das Ziel ist „Steuern statt Verwalten“: Komplexe betriebswirtschaftliche Controlling-Methoden werden in eine intuitive, lokal laufende Anwendung übersetzt.

### Kernversprechen

- **Local-First**: Alle Daten verbleiben im Browser des Nutzers (LocalStorage/IndexedDB).
- **Echtzeit-Simulation**: Sofortiges Feedback über die Auswirkungen von Hebeln (Preise, Kosten, Volumen).
- **Professionelle Logik**: Berücksichtigung von Saisonalität, Steuer-Rhythmen, Investitionen und Branchen-Benchmarks.

## 2. Technische Architektur (Layered Model)

Die Anwendung folgt einer strikten Schichtarchitektur, um die Geschäftslogik von der Benutzeroberfläche zu trennen:

### A. Domain Layer (`/src/layers/domain/`)

Hier liegt das „Gehirn“ der App. Diese Schicht ist völlig unabhängig vom UI-Framework.

- **Core Types** (`core/types.ts`): Definitionen für `BusinessMetrics`, `KPIs` und `SubProjects`.
- **Simulation Engine** (`simulation/engine.ts`):
  - Reiner funktionaler Code (Pure Functions) für maximale Testbarkeit.
  - Verarbeitet Rohdaten zu komplexen betriebswirtschaftlichen Kennzahlen.
  - Implementiert die Projektions-Logik für 12 Monate.
  - `calculateKPIs()`: Berechnet Break-Even, Runway, Health Score und den „Unsichtbaren Verlust“.
  - `simulate()`: Berechnet Was-wäre-wenn-Szenarien unter Berücksichtigung von Preis-Elastizität.
  - `projectLiquidity()`: 12-Monats-Cashflow-Prognose inklusive Saisonalität und Steuern. Inkludiert `minReserve` in jedem Datenpunkt für die Schwellenwert-Visualisierung.

### B. UI Layer (`/src/layers/ui/`)

Zuständig für die Visualisierung und Nutzerinteraktion.

- **Layouts** (`layout/DashboardLayout.tsx`): Zentrales Rahmen-System mit Sidebar-Navigation und Branding-Integration.
- **Feature Components**:
  - `DashboardFeature.tsx`: Aggregierte Sicht auf die wichtigsten KPIs und proaktive Handlungsempfehlungen.
  - `SimulationFeature.tsx`: Interaktive Spielwiese für Wachstumshebel mit Live-GuV-Vergleich.
  - `DataEntryWizard.tsx`: Komplexes Formular-System mit Echtzeit-Validierung und Auto-Snapshot-Logik.
- **Shared UI Components** (`/src/layers/ui/components/`):
  - `DataEntryWizard.tsx`: Komplexes Formular-System mit Echtzeit-Validierung und Snapshot-Logik.
  - `BIChart.tsx`: Recharts-Wrapper für Bar-, Area- und Pie-Charts.
    - **Visualisierung "Tolerierbarer Verlust"**: Implementierung einer `ReferenceArea` (Opacity 0.1, Farbe: `--dl-color-theme-accent2`) für die Zone unterhalb der Mindestreserve (`Fixkosten * Ziel-Runway`) und einer `ReferenceLine` als Warnschwelle.

### C. Shared Layer (`/src/shared/`)

- **State Management** (`store/useStore.ts`): Zentraler Zustand via **Zustand**.
  - **Persistence Middleware**: UI-Einstellungen (Tab, Expertenmodus) landen im LocalStorage.
  - **IndexedDB**: Projektdaten und Historie werden via `Dexie.js` browser-seitig persistent gespeichert.

| Pfad                                      | Zweck                                            |
| :---------------------------------------- | :----------------------------------------------- |
| `/src/layers/domain/simulation/engine.ts` | Mathematische Korrektheit & Simulationslogik.    |
| `/src/shared/store/useStore.ts`           | Globaler App-State & LocalStorage-Persistenz.    |
| `/src/layers/ui/components/`              | Wiederverwendbare UI-Elemente (Tailwind/Lucide). |
| `/strategie-navigator-app/src/faqs.ts`    | Fachliche Wissensbasis & Hilfe-Texte.            |
| `/index.css` & `/style.css`               | Design-System, CSS-Variablen & Animationen.      |

## 4. Fachliche Kernfunktionen

### A. Simulation & Preispsychologie

Die App berechnet nicht nur einfache lineare Steigerungen, sondern nutzt ein Modell für **Preis-Elastizität**:

- **Formel**: `Neuer Umsatz = (Volumen * (1 + Volumenänderung % + (Preisänderung % * Elastizität))) * (Preis * (1 + Preisänderung %))`
- **Preispsychologie**: Erkennt automatisch kritische Preisschwellen (z.B. 99,90 € vs. 100,10 €) und warnt vor überproportionalem Kundenverlust.
- **Globale Hebel**: Ermöglicht die Simulation von Personalanpassungen, Marketing-Effizienz und Raumkosten-Szenarien in Echtzeit.

### B. Liquiditäts-Prognose (12-Monats-Cashflow)

Im Gegensatz zu einer statischen BWA simuliert der Navigator den tatsächlichen **Geldfluss**:

- **Saisonalität**: Monatliche Multiplikatoren (z.B. Weihnachtsgeschäft 2.0x, Sommerloch 0.7x) für Umsatz UND Kosten.
- **Steuerrhythmen**: Berücksichtigung von monatlichen oder quartalsweisen Vorauszahlungen basierend auf dem simulierten Gewinn.
- **Investitions-Logik**: Unterscheidung zwischen **Kauf** (AfA mindert nur Gewinn) und **Leasing/Abo** (mindert Gewinn und Liquidität sofort).
- **Runway-Berechnung**: `Aktueller Cash-Bestand / Monatliche Fixkosten`. Gibt an, wie viele Monate das Unternehmen ohne Umsatz überlebt.

### C. Kennzahlen & Strategie

#### Business Health Score (0-100%)

Ein gewichteter Index, der die Zukunftsfähigkeit bewertet:

1.  **Liquidität (40%)**: Fokus auf den Runway. Volle Punktzahl ab 6 Monaten Reserve.
2.  **Rentabilität (40%)**: Vergleich der operativen Marge mit Branchen-Benchmarks.
3.  **Effizienz (20%)**: Verhältnis von abrechenbaren Stunden zu Gesamtarbeitszeit.

#### Der „Unsichtbare Verlust“ (Strategische Lücke)

Diese Kennzahl zeigt die Differenz zwischen dem aktuellen Ist-Gewinn und dem **Wunsch-Netto**:

- **Berechnung**: `Ziel-Netto + (Ziel-Netto * Steuersatz) + Risiko-Puffer - Aktueller Gewinn`.
- Hilft dabei, die notwendigen Hebel (Preise oder Volumen) zu identifizieren, um persönliche finanzielle Freiheit zu erreichen.

#### Break-Even Analyse

- **Point of Sale**: Berechnet den exakten Mindestumsatz, um alle Fixkosten zu decken.
- **Formel**: `Fixkosten / Deckungsbeitragsmarge %`.

####. Tabellarische Übersicht der KPIs und Berechnungen

| KPI                       | Beschreibung                                                    | Formel / Logik                                                  |
| :------------------------ | :-------------------------------------------------------------- | :-------------------------------------------------------------- |
| **Business Health Score** | Ganzheitliche Bewertung der Unternehmensgesundheit (0-100%).    | `(Liquidität * 0,4) + (Rentabilität * 0,4) + (Effizienz * 0,2)` |
| **Strategische Lücke**    | Differenz zwischen aktuellem Gewinn und Wunsch-Einkommen.       | `Ziel-Netto + Steuern + Risiko-Puffer - Ist-Gewinn`             |
| **Break-Even Point**      | Notwendiger Mindestumsatz zur Deckung aller Fixkosten.          | `Fixkosten / Deckungsbeitragsmarge %`                           |
| **Runway (Monate)**       | Zeitspanne, die der Cash-Bestand ohne neuen Umsatz ausreicht.   | `Aktueller Cash-Bestand / Monatliche Fixkosten`                 |
| **Deckungsbeitrag I**     | Profitabilität nach Abzug der direkten variablen Kosten (COGS). | `Umsatz - Variable Kosten`                                      |
| **Umsatzrendite**         | Operative Effizienz (Verhältnis von Gewinn zu Umsatz).          | `(EBIT / Umsatz) * 100`                                         |
| **Abrechnungsquote**      | Anteil der abrechenbaren Stunden an der Gesamtarbeitszeit.      | `(Abrechenbare Stunden / Gesamtarbeitszeit) * 100`              |
| **Fixkostenquote**        | Anteil der Fixkosten am Gesamtumsatz.                           | `(Fixkosten / Umsatz) * 100`                                    |
| **Tolerierbarer Verlust** | Budget für Investitionen ohne Gefährdung der Mindestreserve.    | `Cash-Bestand - (Monatliche Fixkosten * Ziel-Runway)`           |
| **Gewinn-Hebel**          | Sensitivität: Auswirkung einer 1% Änderung auf das EBT.         | `(Simuliertes EBT - Basis EBT) / Basis EBT`                     |
| **Zahlungsfähigkeit**     | Deckungsgrad der monatlichen Ausgaben durch liquide Mittel.     | `Aktueller Cash-Bestand / Monatliche Gesamtauszahlungen`        |
| **Steuerrückstellung**    | Proaktive Reservenbildung für die nächste Steuerzahlung.        | `Simulierter Jahresgewinn * Effektiver Steuersatz / 12`         |

### D. Investitionen & Sub-Projekte

- **Sub-Projekte**: Ermöglichen die zeitlich begrenzte Planung von Initiativen (z.B. ein 6-monatiger Produkt-Launch) mit eigenen Umsätzen, Kosten und Investitionen.
- **Asset-Management**: Automatisierte Berechnung von linearen Abschreibungen (AfA) über die Nutzungsdauer pro Wirtschaftsgut.

### E. Branchen-Benchmarks & Markt-Kontext

Der Navigator nutzt eine integrierte Benchmark-Datenbank (`IndustryRegistry`), um die individuellen KPIs in einen marktüblichen Kontext zu setzen. Die Benchmarks unterscheiden sich nach Branche und Unternehmensgröße (Solo vs. Team).

#### 1. Zentraler Kern: Die Branchenlogik

Die Branchenlogik im Strategie-Navigator ist kein statischer Infotext, sondern ein **aktiver Steuerungsparameter**. Bei der Auswahl einer Branche werden spezifische betriebswirtschaftliche Konstanten geladen, die definieren, was für diesen Unternehmenstyp als „gesund“ oder „marktüblich“ gilt.

| Branche               | Ziel-Runway | Ziel-Marge | Elastizität   | Fokus-Quote                   |
| :-------------------- | :---------- | :--------- | :------------ | :---------------------------- |
| **Handwerk (CRAFT)**  | 4 Monate    | 12%        | 0.8 (niedrig) | Material- & Personaleffizienz |
| **Handel (TRADE)**    | 3 Monate    | 8%         | 2.0 (hoch)    | Umschlagshäufigkeit & COGS    |
| **Service (ONLINE)**  | 6 Monate    | 25%        | 1.2 (mittel)  | Skalierbarkeit & Marketing    |
| **Service (OFFLINE)** | 5 Monate    | 20%        | 1.5 (mittel)  | Kapazitätsauslastung          |

#### 2. Strategische Auswirkungen der Branchenwahl

Die Wahl der Branche hat kaskadierende Auswirkungen auf fast alle Berechnungsmodule der Anwendung:

- **Relative Bewertung (Health Score)**: Der Business Health Score ist ein _relativer_ Wert. Ein Handwerksbetrieb mit 15% Marge erhält eine bessere Bewertung als eine Online-Agentur mit 15% Marge, da er seinen branchenspezifischen Zielwert (12%) bereits übertrifft, während die Agentur unter ihrem Ziel (25%) liegt.
- **Simulation der Preismacht**: In der Simulation-Engine steuert die `defaultElasticity` das Kundenverhalten.
  - _Auswirkung_: Im **Handel** (Elastizität 2.0) führt eine Preiserhöhung von 5% zu einem simulierten Volumenverlust von 10%. Im **Handwerk** (0.8) führt dieselbe Erhöhung nur zu einem Verlust von 4%. Dies spiegelt die höhere Preismacht durch individuelle Facharbeit wider.
- **Liquiditäts-Schwellenwerte**: Die Visualisierung des „Tolerierbaren Verlusts“ im Cashflow-Chart berechnet die Sicherheitsreserve (`Fixkosten * Ziel-Runway`). Da der Ziel-Runway für Service-Unternehmen (6 Monate) höher ist als für den Handel (3 Monate), wird bei Dienstleistern eine deutlich größere „No-Go-Area“ im Chart markiert.
- **Plausibilitäts-Validierung (Reality Checks)**:
  - **Personal**: Die Engine prüft, ob die eingegebenen Personalkosten pro FTE (Full-Time Equivalent) plausibel sind. Im Handwerk liegen diese Schwellenwerte höher als bei reinen Online-Diensten.
  - **Fokus-Metriken**: Je nach Branche priorisiert das Dashboard unterschiedliche „Insights“. Während im Handel der Fokus auf dem Wareneinsatz liegt, liegt er bei Service-Betrieben auf der Abrechnungsquote.

#### 3. Dynamischer Kontext (Solo vs. Team)

Zusätzlich zur Branche unterscheidet die Logik zwischen Einzelunternehmern und Betrieben mit Angestellten:

- **Solo-Logik**: Fokus auf den persönlichen „Unsichtbaren Verlust“ und die eigene Stunden-Effizienz.
- **Team-Logik**: Fokus auf Skalierungseffekte, Deckungsbeitrag pro Mitarbeiter und die Delegations-Ratio.
- _Auswirkung_: Die textuellen Handlungsempfehlungen im Dashboard passen sich dynamisch an, um z. B. einem Solo-Selbstständigen eher zur Preissteigerung und einem Team-Inhaber eher zur Prozess-Optimierung zu raten.

## 5. Design, UI & UX

### Architektur des Wizard-Systems (`DataEntryWizard.tsx`)

Der Wizard implementiert ein hochmodernes Daten-Eingabe-Konzept:

- **Auto-Save & Snapshots**: Änderungen werden nach 30 Sekunden Inaktivität automatisch als historischer Snapshot gespeichert.
- **Echtzeit-Validierung (Reality Checks)**:
  - Warnt bei unrealistisch niedrigen Personalkosten pro Mitarbeiter.
  - Erkennt gefährliche Fixkosten-Quoten (> 85% vom Umsatz).
  - Markiert implausible Nutzungsdauern bei Investitionen.
- **Progressive Disclosure**: Komplexität (wie AfA, Zinsen, detaillierte Fixkosten) wird standardmäßig im „Einfachen Modus“ verborgen und ist nur für Experten zuschaltbar.

### Visualisierungskonzept

- **Trend-Indikatoren**: Jede Änderung an einem Schieberegler aktualisiert sofort die Trends (∆ %) im Vergleich zum Basis-Zustand.
- **Sankey-Diagramm-Logik**: Visualisierung des Zeit-Hebel-Effekts (KI-Automatisierung vs. Delegation) und wohin die gewonnene Zeit reinvestiert wird (Umsatz, Strategie oder Freizeit).

### Visuelles System

- **Farbpalette**: Dark-Mode Primärfarben (`#141414` Hintergrund, `#008cba` Corporate Blue).
- **Typografie**: Noto Sans für Lesbarkeit, STIX Two Text für markante Überschriften.
- **Formensprache**: Organische, weiche Radien (`rounded-[3rem]`) vermitteln Modernität und Zugänglichkeit.

## 6. Datenhoheit & Sicherheit

- **Keine Cloud**: Es gibt keine Registrierung und keinen externen API-Sync für Nutzerdaten.
- **Backup-System**: Nutzer können den kompletten Projektstand als verschlüsselte JSON-Datei exportieren und importieren.
- **Reporting**: Professioneller Export als CSV (für Steuerberater) oder PDF-Report (für Banken/Investoren).

---

_Dokumentationsstand: Mai 2026_
