# [RESPONSIVE] Kurze Beschreibung

**Kurzsummary:**
- Was wurde geändert und warum (1–2 Sätze)

**Betroffene Seiten / Komponenten**
- Liste der betroffenen Dateien / Pfade

**Screenshots / GIFs**
- Desktop (1440x900):
- Tablet (768x1024):
- Mobile (375x812):

**Reproduktionsschritte (Tester)**
1. Dev-Server starten: 

```bash
npm install
npm run dev
```

2. Seite öffnen (URL)
3. Device-Toolbar nutzen und folgende Viewports testen:
   - 320x480, 360x640, 375x812, 768x1024, 1024x1366
4. Erwartetes Verhalten: (kurz)

**Checkliste (vor Merge)**
- [ ] Keine horizontale Scrollbar
- [ ] Keine sichtbare Überlagerung von Text/Buttons
- [ ] Navigation / Menu funktioniert mobil
- [ ] Bilder und iframes `max-width:100%`
- [ ] Touch Targets >= 44px
- [ ] `min-width: 0` gesetzt für flex-children falls nötig
- [ ] Keine Verwendung von `!important` zur Überschreibung responsiver Regeln
- [ ] Screenshots für alle Viewports angehängt

**Technische Details / Vorschlag zum Fix**
- Kurze Erläuterung der Änderungen (z.B. ersetzt `position:absolute` durch `grid`, hinzugefügt `clamp()` für Headlines, etc.)

**Testing commands (optional)**
- Dev-Server: `npm run dev`
- Lighthouse (CLI):

```bash
npx lighthouse http://localhost:5173/ --view --only-categories=performance,accessibility --chrome-flags="--headless"
```

**Notizen**
- Falls relevant: Browser/OS-Version, besondere Einschränkungen, bekannte Nebenwirkungen.

Danke! Bitte Screenshots anhängen und kurz beschreiben, welche Viewports getestet wurden.