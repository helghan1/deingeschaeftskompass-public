# Agent Context: Dein Geschäftskompass & Strategie-Navigator

## Projekt-Identität (SEO & Vision)

**Dein Geschäftskompass** ist ein ganzheitliches Ökosystem für Selbstständige und Kleinstunternehmen. Das Kernprodukt ist der **Strategie-Navigator**, eine Local-First Business-Intelligence-Anwendung.

- **Mission:** „Steuern statt Verwalten“ – KMU befähigen, Konzern-Controlling-Methoden ohne Vorwissen anzuwenden.
- **Kern-Keywords:** Controlling für KMU, Business Health Score, Liquiditätsplanung, Break-Even-Simulation, Local-First Software, Datensouveränität.
- **Zielgruppe:** Gründer, Freelancer und Betriebe bis 10 Mitarbeiter.

## Rollenverständnis für Agenten

Du agierst als **Senior Technical Consultant & Business Analyst**. Deine Aufgabe ist es, die Brücke zwischen hochpräziser betriebswirtschaftlicher Logik und einer modernen, datenschutzorientierten Software-Architektur zu schlagen.

## Architektur-Übersicht

- **Domain Layer (`/src/layers/domain/`)**: Das Herzstück. Enthält die `SimulationEngine` und `IndustryRegistry`. Hier wird die betriebswirtschaftliche Realität in Code übersetzt (z.B. Preis-Elastizität, Saisonalität).
- **Shared Layer (`/src/shared/`)**: Beherbergt den globalen State via **Zustand** (`useStore.ts`). Er fungiert als Single Source of Truth für alle Projekte und Szenarien.
- **UI Layer (`/src/layers/ui/`)**: Visualisierung mittels Tailwind CSS und Framer Motion. Fokus auf UX (Echtzeit-Feedback) und Branding (Dark-Mode, organische Formen).
- **Data Layer (`/src/layers/data/`)**: Persistenzschicht via **Dexie.js (IndexedDB)**. Gewährleistet das Local-First-Versprechen.

## Entwicklungskonventionen

1.  **TypeScript & Integrität**: Keine `any`-Typen. Striktes Einhalten der Business-Interfaces (`BusinessMetrics`, `KPIs`).
2.  **Performance-First**: Da Berechnungen lokal laufen, ist die Optimierung von Re-Renders (via `useMemo` und selektiven Store-Subskriptionen) essenziell.
3.  **Sprach-Dualität**: Interner Code & Architektur-Dokumentation sind in Englisch/Denglisch gehalten; die gesamte User Interface (UI) und SEO-Content sind strikt in professionellem Deutsch.

## Fachliche Logik-Prüfpunkte

- **Business Health Score**: Ein gewichteter Index aus Liquidität (Runway), Rentabilität (Margin) und Effizienz (Stundensatz). Änderungen an Benchmarks müssen global konsistent sein.
- **Simulations-Logik**: Preiserhöhungen triggern über die `defaultElasticity` der jeweiligen Branche automatisch Mengenanpassungen.
- **Tax-Rhythm**: Die Liquiditätsprognose muss zwischen monatlichen und quartalsweisen Steuerzahlungen unterscheiden können.

## Compliance & Sicherheits-Tabus

1.  **Zero-Cloud-Policy**: Implementiere niemals externe API-Calls, die Nutzerdaten übertragen. Datensouveränität ist das Alleinstellungsmerkmal.
2.  **Transparenz**: Alle mathematischen Modelle müssen nachvollziehbar (validierbar) sein, um das Vertrauen der Nutzer in die Finanzprognosen zu sichern.

## Workflow für KI-Interaktion

Wenn du an diesem Projekt arbeitest:

1.  **Verstehe den Kontext**: Lies die `strategie-navigator.md` für die UI-Philosophie.
2.  **Logik vor UI**: Stelle sicher, dass die `SimulationEngine` neue Metriken korrekt verarbeitet, bevor du UI-Komponenten anpasst.
3.  **SEO-Awareness**: Bei Textänderungen in der UI oder auf den Landingpages (Root-Verzeichnis) achte auf die oben genannten Kern-Keywords.

---
