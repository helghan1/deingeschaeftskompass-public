# Responsive QA Checklist

Zweck: Kurze, reproduzierbare Prüfliste für Lesbarkeit, Überlagerung und responsive Probleme.

1. Viewports zum Testen

- Mobil (klein): 320x480 (iPhone SE)
- Mobil (typisch): 360x640 (Android)
- Mobil (hoch): 375x812 (iPhone X/11)
- Tablet: 768x1024 (iPad portrait)
- Desktop klein: 1024x1366
- Desktop groß: 1440x900

2. Schnell-Checks

- Keine horizontale Scrollbar bei Standard-Breite
- Textzeilen umbrechen sauber (keine abgeschnittenen Wörter)
- Keine Überlagerung von Header/Content/Modals
- Buttons/Inputs vollständig sichtbar und anklickbar
- Formulare scrollen korrekt in kleinen Viewports
- Popups/Tooltips nicht außerhalb des Viewports

3. Detaillierte Tests (Schritte)

- Schritt 1: Dev-Server starten (`npm run dev` oder `npm start`).
- Schritt 2: Seite im Browser öffnen, Device-Toolbar aktivieren.
- Schritt 3: Jeden Viewport oben testen: Screenshot Desktop + Mobile.
- Schritt 4: Navigation testen (öffnen/schließen), Menü-Punkte prüfen.
- Schritt 5: Formulareingaben, modale Dialoge, Bilder, Tabellen prüfen.
- Schritt 6: Bei Überlappung: Notiere das Element (CSS-Selektor), Viewport und Screenshot.

4. Häufige Ursachen & schnelle Fixes

- `position: absolute|fixed` auf Layout-Containern → ersetze durch `display:flex` / `grid` oder verwende media queries, damit Positionierung bei kleinen Viewports entfällt.
- Feste `width: 400px` / `min-width` → ersetze durch `max-width:100%` oder relative Einheiten.
- Große `font-size` in px → nutze `clamp()` oder responsive Units (`rem`, `vw`) bzw. Tailwind-Responsives (`sm:`, `md:`).
- Flex-Item overflow: setze `min-width: 0` auf flex-children, sonst brechen Inhalte nicht um.
- `overflow: hidden` abschalten, wenn Inhalte abgeschnitten werden; erwäge `overflow:auto`.
- `!important` entfernen, da es responsive Media Queries blockiert.

5. Beispiel-Breakpoints (Empfehlung)

- Mobile-first CSS: Basis = mobile styles, dann `@media (min-width: 640px)` (sm), `@media (min-width: 768px)` (md), `@media (min-width: 1024px)` (lg), `@media (min-width: 1280px)` (xl).

6. Praktische CSS-Snippets

- Responsive font-size mit `clamp()`:

```css
h1 {
  font-size: clamp(1.5rem, 2.5vw, 3rem);
}
```

- Flex item mit Umbruch:

```css
.card {
  display: flex;
  gap: 1rem;
}
.card > * {
  min-width: 0;
}
```

- Bilder:

```css
img,
iframe {
  max-width: 100%;
  height: auto;
}
```

- Vermeide feste Pixelbreiten:

```css
.container {
  width: 100%;
  max-width: 1200px;
  padding: 1rem;
  box-sizing: border-box;
}
```

7. Dokumentation eines Bugs

- Screenshot (Desktop + Mobile)
- URL / Route
- Schritte zur Reproduktion
- Erwartetes Verhalten
- Betroffene Selektoren / Dateien
- Vorschlag für Fix (kurz)

8. Tools

- Chrome DevTools Device Toolbar
- Lighthouse (Performance / Accessibility)
- Responsinator / BrowserStack (optional)

---

Nutze diese Checkliste als PR-Checklist vor dem Merge: erstelle Screenshots für die wichtigsten Viewports und verlinke sie im PR-Text.
