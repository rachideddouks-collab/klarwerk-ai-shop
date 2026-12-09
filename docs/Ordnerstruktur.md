# Ordnerstruktur

```
Klarwerk-AI/
├── README.md
├── CLAUDE.md (Regeln für Claude, Kurzfassung aus docs/)
├── .claude/ (launch.json, vorschau-server.js: lokale Vorschau unter http://127.0.0.1:8000)
├── docs/
│   ├── Konzept_Klarwerk-AI.md
│   ├── Projektanweisungen_Klarwerk-AI.md
│   ├── Designsystem_Stil-C.md
│   ├── Entscheidungsprotokoll.md
│   ├── Abnahme-Checkliste.md
│   ├── Bildnachweise_und_Lizenzen.md
│   ├── Bildliste.md (Angaben je Foto; seit 30.11.2026)
│   ├── datenmodell.md (Tabellen, Schlüssel, ER-Diagramm als Mermaid, offene Fragen; seit 01.12.2026)
│   └── Ordnerstruktur.md
├── datenmodell/ (index.html: Datenmodell als Seite fürs Onboarding und externe Entwickler; nicht Teil der Website; seit 01.12.2026)
├── supabase/ (schema.sql: Tabellen, Prüfregeln, Trigger, RLS und Rechte; seed.sql: Produkte und Bundle-Inhalte; im SQL Editor in dieser Reihenfolge ausführen, beide mehrfach ausführbar; rls-test.sql: prüft die Rechte als Besucher, Kunde und Admin und nimmt alle Testdaten wieder zurück; seit 02.12.2026; chat_protokoll.sql: Tabelle für das Chat-Protokoll mit Löschfristen; functions/chat/index.ts: Funktion chat für den Chat-Assistenten, Original für den Editor im Dashboard; seit 09.12.2026)
├── website/
│   ├── index.html
│   ├── warenkorb.html (Warenkorb-Seite, Inhalt baut js/app.js auf; seit 26.11.2026)
│   ├── konto.html (Anmelden, Registrieren, Mein Konto; js/konto.js; seit 02.12.2026)
│   ├── admin.html (Verwaltung für die Rolle admin, nicht im Menü; js/admin.js; seit 02.12.2026)
│   ├── impressum.html, datenschutz.html (seit 26.11.2026; vollständige Texte seit 08.12.2026, Angaben zur verantwortlichen Person noch in eckigen Klammern)
│   ├── bildnachweis.html (Herkunft und Lizenz aller Bilder; seit 30.11.2026)
│   ├── 404.html („Seite nicht gefunden“)
│   ├── css/klarwerk.css
│   ├── js/ (app.js: Handy-Menü, Produktliste mit Preisen, Warenkorb und Warenkorb-Seite, alle Seiten; lädt Preise aus Supabase · chat.js: Chat-Assistent, alle Seiten außer admin.html, seit 09.12.2026 · reifegrad-test.js · potenzial-check.js · konto.js · admin.js · supabase-config.js: Project URL und Publishable Key · vendor/: supabase-2.120.0.js und LICENSE-supabase.txt; seit 02.12.2026)
│   ├── fonts/ (SourceSans3.ttf, OFL.txt)
│   ├── images/ (sechs Pexels-Fotos als .webp, team-1..4.svg, favicon.svg, BILDNACHWEIS.txt; frühere start.svg und produkt-1..5.svg seit 08.12.2026 in archiv/svg-bilder-bis-2026-11-30/)
│   ├── orientierung/ (reifegrad-test.html, potenzial-check.html)
│   ├── leistungen/ (index.html: Übersicht mit Links auf die Produktseiten und Zusatzleistungen)
│   ├── produkte/ (strategie.html, governance.html, automatisierung.html, agenten-bi.html, head-of-ai.html; seit 26.11.2026)
│   └── service/ (index.html, faq.html)
├── vorschau/ (48 ganzseitige Screenshots: 16 Seiten x 1440, 768, 390 px, Stand 30.11.2026; Namen seite_geraet-breite.jpg, Produktseiten als produkt-…)
└── archiv/ (hero-entwuerfe/: verworfene SVG-Entwürfe; startbild-fertigungshalle/: früheres Titelfoto)
```
Im Projekt, aber nicht im Repository (`.gitignore`): `bilder-original/` (Original-Fotos von Pexels und Lizenz-Nachweise als PDF in `nachweise/`).
Außerhalb des Projekts: `C:\projekte\klarwerk_ai_privat\` (Pixabay-Original und früheres Titelfoto, nicht im Repository).

Regel: Jede Information gehört in genau einen Bereich (Orientierung, Leistungen, Service). Der Leistungsumfang je Paket steht nur auf der jeweiligen Produktseite. Das gemeinsame Design liegt in `website/css/klarwerk.css`, das JavaScript in `website/js/` (eingebunden im `<head>` mit `defer`). CSS und JS tragen eine Versionsmarke `?v=JJJJ-MM-TT`, die nach jeder Änderung auf allen Seiten erneuert wird. In den HTML-Seiten stehen weder `<style>`, `style="…"` noch `<script>`-Code.