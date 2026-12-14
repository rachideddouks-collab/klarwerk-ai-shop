# Tag 56 – Ein CMS für deinen Shop: Lösung

Stand: 14.12.2026. Bezug: `Tag56_Aufgabe_CMS_fuer_deinen_Shop.pdf`. Gearbeitet auf `develop`, nach `main` gemerged.

## Aufgabe · CMS im Admin-Bereich

### Schritt 1 · Planen

Ausgewählt: **FAQ** und **Aktionsbanner** (beide aus den Vorschlägen des Aufgabenblatts). Produkte und Preise sind seit
Tag 54 schon datenbankgetrieben, kamen also nicht erneut infrage. Geplant und zuerst in `docs/datenmodell.md`
eingetragen, bevor etwas gebaut wurde:

- `faq`: Frage, Antwort (reiner Text, keine Formatierung – Sicherheit vor Markdown-Risiken), Reihenfolge, Status
  (Entwurf/veröffentlicht), und `ist_kondition` als eigene Markierung für die drei Fragen, die der bestehende Anker
  `service/faq.html#konditionen` von den Produktseiten aus öffnet.
- `aktionsbanner`: Text, optionaler Link, Gültigkeitszeitraum (`sichtbar_von`/`sichtbar_bis`), Status.
- Pflege nur durch die Rolle `admin`; es gibt noch keine eigene Rolle „Redaktion“ (offene Frage, nicht gebaut, weil
  nicht gefordert).

### Schritt 2 · Einbinden

**Datenbank** (`supabase/cms.sql`): Tabellen mit Row Level Security – Besucher lesen nur `veroeffentlicht`
(beim Banner zusätzlich nur im Gültigkeitszeitraum), Admin darf alles. Im SQL Editor ausgeführt.
`supabase/cms_seed.sql` legt Beispielinhalte an (die sieben bisherigen FAQ-Texte, ein Beispiel-Banner).

**Admin-Oberfläche** (`website/admin.html`, `website/js/admin.js`): neuer Tab „Inhalte“ mit je einer Tabelle für FAQ
und Aktionsbanner (anlegen, bearbeiten, löschen, Status umschalten) – nach demselben Muster wie der bestehende
Tab „Produkte“. Mit echtem Admin-Login lokal durchgeklickt: Anlegen, Ändern und Löschen funktionieren, Änderungen
erscheinen sofort im Shop.

**Anbindung im Shop** (`website/js/app.js`, Abschnitt 6): `service/faq.html` zeigt die Fragen jetzt aus der
Datenbank statt fest im HTML; die Startseite zeigt den Aktionsbanner, wenn einer veröffentlicht und gültig ist.
Der bestehende Anker `#konditionen` bleibt erhalten, weil die Fragen mit `ist_kondition` das Attribut
`data-konditionen` bekommen.

**Dabei gefunden und behoben:** Die erste Fassung der Regel für `aktionsbanner.link` verlangte ein führendes „/“.
Auf GitHub Pages hätte das am Domain-Root statt im Projektordner `/klarwerk-ai-shop/` gelandet (dasselbe Problem,
das `website/404.html` mit vollen Pfaden umgeht). Vor dem ersten echten Einsatz korrigiert.

**So erkennt man, dass es geklappt hat:** Eine FAQ-Frage im Admin-Tab geändert, ohne Code – die Änderung
erscheint sofort auf `service/faq.html`. Ebenso für den Aktionsbanner auf der Startseite.

## Bonus · SEO und Performance

### Schritt 3 · SEO

Geprüft und bestätigt: Alle 18 Seiten haben einen eigenen `<title>` und eine eigene Meta-Beschreibung, jede Seite
hat ein `<h1>`, kein `<img>` ist ohne `alt`. Neu: `website/sitemap.xml` mit den 14 öffentlichen Inhaltsseiten (ohne
`konto.html`, `admin.html`, `warenkorb.html`, `404.html`). Keine `robots.txt`, weil sie auf GitHub-Projektseiten nur
am Domain-Root gilt und damit wirkungslos wäre (Regel aus `CLAUDE.md`).

**Bewusste Einschränkung:** Jede Seite trägt `<meta name="robots" content="noindex">`, weil der Shop nur ein
Übungsprojekt ist. Das steht nicht im Widerspruch zur Sitemap – sie hilft Suchmaschinen nur beim *Auffinden*,
das `noindex` verhindert weiterhin die *Indexierung*.

### Schritt 4 · Check

PageSpeed Insights, live geprüft (Mobil, `https://rachideddouks-collab.github.io/klarwerk-ai-shop/`):

| Kategorie | Erster Check | Nach dem CLS-Fix |
|---|---|---|
| Leistung | 83 | 99 |
| Barrierefreiheit | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 63 (beabsichtigt, wegen `noindex`) | 63 |
| Cumulative Layout Shift | 0,34 | 0,03 |

**Cumulative Layout Shift gefunden und behoben – in zwei Versuchen:**

1. Erste Vermutung: der Aktionsbanner erscheint erst nach der Datenbankabfrage und schiebt den Seiteninhalt nach
   unten. Ein sanfter CSS-Übergang hat den Messwert nicht verbessert (Lighthouse zählt die tatsächliche
   Verschiebung, nicht wie sanft sie animiert ist) und brachte eine neue Meldung („nicht zusammengesetzte
   Animation“) – deshalb zurückgenommen. Danach dauerhaft Platz für die Banner-Zeile reserviert (auch leer, wenn
   kein Banner läuft): der Wert sank kaum (0,34 → 0,33).
2. PageSpeed zeigt unter „Verursacher von Layout Shifts“ genau, welches Element wie viel beiträgt – das zeigte den
   wahren Verursacher: die Webschrift Source Sans 3 (`font-display: swap`). Der Browser rendert zuerst mit einer
   Ersatzschrift und tauscht sie nach dem Laden gegen die echte Schrift aus; weil beide Schriften unterschiedlich
   breit sind, verschiebt der Tausch Überschrift und Fließtext. Behoben, indem jede der 18 Seiten die Schriftdatei
   vorab lädt (`<link rel="preload" as="font">` vor dem Stylesheet), sodass sie meist schon vor dem ersten Rendern
   bereitsteht. Live geprüft: CLS 0,34 → 0,03, Leistung 83 → 99 (Desktop: CLS 0, Leistung 99).

Lehre für die Fehlersuche: Die erste plausible Erklärung (neues Feature = neue Ursache) war hier falsch. Erst der
Blick in die von PageSpeed selbst gelieferte Verursacher-Liste zeigte das tatsächliche Element.

**Nicht umgesetzt:** CSS/JS komprimieren, ungenutztes JavaScript reduzieren (Einsparung jeweils im einstelligen
bis niedrigen zweistelligen KB-Bereich). Das bräuchte einen Build-Schritt (Minifizieren/Bundler), den dieses
Projekt bewusst nicht hat – für einen Demo-Shop dieser Größe nicht sinnvoll.

Ein Platz 1 in den Suchergebnissen ist damit weiterhin nicht das Ziel (und wegen `noindex` auch nicht zu erwarten) –
der Check hat seinen Zweck erfüllt: die technischen Grundlagen sind geprüft und die sinnvollen Hinweise umgesetzt.

## Dateien dieser Lösung

`docs/datenmodell.md`, `supabase/cms.sql`, `supabase/cms_seed.sql`, `website/admin.html`, `website/js/admin.js`,
`website/js/app.js`, `website/service/faq.html`, `website/index.html`, `website/css/klarwerk.css`,
`website/sitemap.xml`, `CLAUDE.md`, `docs/Abnahme-Checkliste.md`. Für den CLS-Fix zusätzlich: `website/css/klarwerk.css`
(reservierter Platz für den Aktionsbanner), alle 18 HTML-Seiten (Font-Preload).
