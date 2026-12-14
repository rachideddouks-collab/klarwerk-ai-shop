/* Klarwerk AI · gemeinsames Skript für alle Seiten
   1. Handy-Menü: Schaltfläche „Menü“ klappt die Hauptnavigation auf und zu (bis 860 px Breite).
   2. Warenkorb (alle Seiten): Produktliste mit Preisen, Speicher, Zähler im Kopf, „In den Warenkorb“.
   3. Warenkorb-Seite (warenkorb.html): Liste, Mengen, Summen, Demo-Bestellung. Es wird nichts bestellt.
   4. Produkte aus der Datenbank (Startseite, Produktseiten, Warenkorb): Preise, Laufzeiten, nur aktive Produkte.
   5. Statistik (alle Seiten): Banner zur Einwilligung, „Datenschutz-Einstellungen“ im Fuß, Ereignisse nur nach „Annehmen“.
   6. Inhalte aus der Datenbank: FAQ (service/faq.html) und Aktionsbanner (Startseite), nur veröffentlichte Einträge.
   Außerdem: Kopf-Link „Anmelden“ / „Mein Konto“ (alle Seiten).
   Jeder Teil läuft nur, wenn seine Elemente auf der Seite vorhanden sind. */
(function () {
  "use strict";

  /* 1 · Handy-Menü
     Ohne JavaScript bleibt die Schaltfläche versteckt (hidden) und die Navigation immer sichtbar.
     Mit JavaScript: Klasse "menue-js" am Kopf aktiviert das Zuklappen (siehe klarwerk.css, Abschnitt 8). */
  var kopf = document.querySelector("header.kopf");
  var knopf = document.querySelector(".menue-btn");
  var nav = knopf ? document.getElementById(knopf.getAttribute("aria-controls")) : null;

  if (kopf && knopf && nav) {
    var setzeMenue = function (offen) {
      knopf.setAttribute("aria-expanded", offen ? "true" : "false");
      kopf.classList.toggle("offen", offen);
    };
    var istOffen = function () { return knopf.getAttribute("aria-expanded") === "true"; };

    kopf.classList.add("menue-js");
    knopf.hidden = false;

    knopf.addEventListener("click", function () { setzeMenue(!istOffen()); });

    // Escape schließt das Menü und setzt den Fokus zurück auf die Schaltfläche
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && istOffen()) {
        setzeMenue(false);
        knopf.focus();
      }
    });

    // Klick auf einen Link schließt das Menü (wichtig für Sprungmarken auf der Startseite)
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setzeMenue(false);
    });
  }

  /* 2 · Warenkorb (Demo, alle Seiten)
     Produktliste: einzige Stelle mit Preisen (netto, in Cent). Links gelten ab dem Ordner website/.
     min: kleinste Menge. monate: Menge bedeutet Monate (Head of AI, Mindestlaufzeit 3 Monate).
     pakete: nur bei Bundles, die enthaltenen Pakete. dauer: Laufzeit in Wochen (nicht beim Head of AI). */
  var PRODUKTE = {
    "strategie":       { kurz: "Strategie", name: "Conversational AI & Digital Analytics Strategy", preis: 520000,  link: "produkte/strategie.html",       min: 1, dauer: 4 },
    "governance":      { kurz: "Governance", name: "Data Governance, Compliance & AI",               preis: 590000,  link: "produkte/governance.html",      min: 1, dauer: 4 },
    "automatisierung": { kurz: "Automatisierung", name: "AI Automation & LowCode Integration",            preis: 890000,  link: "produkte/automatisierung.html", min: 1, dauer: 5 },
    "agenten-bi":      { kurz: "Agenten & BI", name: "AI Agents & Generative Business Intelligence",   preis: 1190000, link: "produkte/agenten-bi.html",      min: 1, dauer: 6 },
    "head-of-ai":      { kurz: "Head of AI", name: "Strategic AI Business Management (Head of AI)",  preis: 690000,  link: "produkte/head-of-ai.html",      min: 3, monate: true },
    "startpaket":      { kurz: "Startpaket", name: "Startpaket: Strategie + Governance",             preis: 1060000, link: "index.html#bundles-titel",      min: 1, dauer: 8, pakete: ["strategie", "governance"] },
    "umsetzungspaket": { kurz: "Umsetzungspaket", name: "Umsetzungspaket: Automatisierung + Agenten & BI", preis: 1980000, link: "index.html#bundles-titel",     min: 1, dauer: 11, pakete: ["automatisierung", "agenten-bi"] },
    "komplettpaket":   { kurz: "Komplettpaket", name: "Komplettpaket: Strategie, Governance, Automatisierung, Agenten & BI", preis: 3000000, link: "index.html#bundles-titel", min: 1, dauer: 19, pakete: ["strategie", "governance", "automatisierung", "agenten-bi"] }
  };
  var MAX_MONATE = 99;
  // Pakete und Bundles liegen genau einmal im Warenkorb; nur beim Head of AI ist die Menge (Monate) wählbar
  var maxMenge = function (id) { return PRODUKTE[id].monate ? MAX_MONATE : 1; };
  var SCHLUESSEL = "klarwerk-warenkorb";
  var MWST_PROZENT = 19;
  var euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
  var formatiere = function (cent) { return euro.format(cent / 100); };
  // Ein Produkt, das in der Datenbank nicht aktiv ist (inaktiv: true, siehe Abschnitt 4), gilt als unbekannt
  var istProdukt = function (id) { return Object.prototype.hasOwnProperty.call(PRODUKTE, id) && !PRODUKTE[id].inaktiv; };

  /* Keine Leistung doppelt: Ein Bundle enthält seine Pakete und jedes kleinere Bundle daraus.
     (Die Bundles überschneiden sich nie nur teilweise: sie sind getrennt oder eines steckt ganz im anderen.) */
  var inhalt = function (id) { return PRODUKTE[id].pakete || [id]; };
  // true, wenn alle Leistungen von „teil“ in „ganz“ stecken (auch bei ganz === teil)
  var enthaelt = function (ganz, teil) { return inhalt(teil).every(function (p) { return inhalt(ganz).indexOf(p) !== -1; }); };
  var aufzaehlung = function (namen) { return namen.length > 1 ? namen.slice(0, -1).join(", ") + " und " + namen[namen.length - 1] : namen[0]; };
  var kurzNamen = function (artikel) { return aufzaehlung(artikel.map(function (a) { return PRODUKTE[a.id].kurz; })); };

  /* Speicher (localStorage): nur Kennung und Menge, z. B. [{"id":"strategie","menge":1}].
     Gesperrter oder kaputter Speicher: Warenkorb startet leer, ohne Fehlermeldung.
     Ungültige Einträge (unbekannte Kennung, doppelt, falsche Menge) werden verworfen. */
  var liesKorb = function () {
    try {
      var daten = JSON.parse(window.localStorage.getItem(SCHLUESSEL) || "[]");
      if (!Array.isArray(daten)) return [];
      var gesehen = {};
      var korb = [];
      daten.forEach(function (a) {
        if (!a || typeof a.id !== "string" || !istProdukt(a.id) || gesehen[a.id]) return;
        var m = a.menge;
        if (typeof m !== "number" || Math.floor(m) !== m || m < PRODUKTE[a.id].min) return;
        m = Math.min(m, maxMenge(a.id)); // ältere Warenkörbe mit Menge > 1 begrenzen
        gesehen[a.id] = true;
        korb.push({ id: a.id, menge: m });
      });
      // ältere Warenkörbe: Artikel verwerfen, die in einem anderen Artikel schon enthalten sind
      return korb.filter(function (a) {
        return !korb.some(function (b) { return b.id !== a.id && enthaelt(b.id, a.id); });
      });
    } catch (e) { return []; }
  };
  var speichereKorb = function (korb) {
    try { window.localStorage.setItem(SCHLUESSEL, JSON.stringify(korb)); } catch (e) { /* Speicher gesperrt: nichts tun */ }
  };
  // Zähler im Kopf: Summe der Mengen; Head of AI zählt unabhängig von den Monaten als 1 Artikel
  var zaehleArtikel = function (korb) {
    return korb.reduce(function (summe, a) { return summe + (PRODUKTE[a.id].monate ? 1 : a.menge); }, 0);
  };

  var korbLink = document.getElementById("warenkorb-link");
  var zaehler = document.getElementById("anzahl");
  var zeigeZahl = function (korb) {
    if (!korbLink || !zaehler) return;
    var n = zaehleArtikel(korb);
    zaehler.textContent = n;
    korbLink.setAttribute("aria-label", "Warenkorb, " + n + " Artikel");
  };
  zeigeZahl(liesKorb());

  /* Meldungsfläche: wird beim Laden angelegt (leer), damit Screenreader spätere Meldungen ansagen.
     Kurze Einblendung mit Link zum Warenkorb; sie bleibt stehen, solange Maus oder Fokus darauf liegen. */
  var toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  var timer;
  var starteTimer = function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { toast.textContent = ""; }, 5000);
  };
  var melde = function (text, mitLink) {
    toast.textContent = "";
    var s = document.createElement("span");
    s.textContent = text;
    toast.appendChild(s);
    if (mitLink && korbLink) {
      var a = document.createElement("a");
      a.href = korbLink.getAttribute("href");
      a.textContent = "Zum Warenkorb";
      toast.appendChild(a);
    }
    starteTimer();
  };
  ["mouseenter", "focusin"].forEach(function (t) { toast.addEventListener(t, function () { window.clearTimeout(timer); }); });
  ["mouseleave", "focusout"].forEach(function (t) { toast.addEventListener(t, starteTimer); });

  // Anfragen sind nur simuliert (Erstgespräch, Frage zum Paket): kurze Einblendung, nichts wird versendet
  document.addEventListener("click", function (e) {
    if (e.target.closest("button[data-demo]")) melde("Demo: Anfragen werden nicht versendet. Bestellen können Sie über den Warenkorb.");
  });

  /* Kaufsperre: Solange die Preise nicht aus der Datenbank kommen, sind „In den Warenkorb“ und
     „Demo-Bestellung absenden“ gesperrt (siehe Abschnitt 4). Nicht aktive Produkte bleiben immer gesperrt.
     Während des Ladens (kaufLaedt) sehen die Knöpfe normal aus (aria-disabled statt disabled); ein Klick zeigt
     dann eine Einblendung statt nichts zu tun. Erst wenn die Datenbank nicht antwortet, werden sie grau. */
  var kaufGesperrt = false;
  var kaufLaedt = false;
  var LADE_TEXT = "Einen Moment, die aktuellen Preise werden geladen.";
  var setzeLaden = function (an) {
    kaufLaedt = an;
    document.querySelectorAll('button[data-id], #korb [data-aktion="bestellen"]').forEach(function (b) {
      if (b.closest("#korb") && b.hasAttribute("data-id")) return; // Knöpfe im Warenkorb selbst bleiben bedienbar
      if (an) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
    });
  };
  var sperreKauf = function (an) {
    kaufGesperrt = an;
    document.querySelectorAll("button[data-id]").forEach(function (b) {
      if (b.closest("#korb")) return; // Knöpfe im Warenkorb selbst (Bundle übernehmen) bleiben bedienbar
      var id = b.getAttribute("data-id");
      b.disabled = an || (Object.prototype.hasOwnProperty.call(PRODUKTE, id) && !!PRODUKTE[id].inaktiv);
    });
    var bestellen = document.querySelector('#korb [data-aktion="bestellen"]');
    if (bestellen) bestellen.disabled = an;
  };

  // „In den Warenkorb“: Paket einmal hinzufügen (Head of AI mit 3 Monaten), Button bestätigt kurz.
  // Ein Bundle ersetzt enthaltene Artikel; was schon enthalten ist, wird nicht zusätzlich aufgenommen.
  document.querySelectorAll("button[data-id]").forEach(function (b) {
    var id = b.getAttribute("data-id");
    if (!istProdukt(id)) return;
    var beschriftung = b.textContent;
    var zurueck;
    b.addEventListener("click", function () {
      if (kaufLaedt) { melde(LADE_TEXT); return; } // Preise noch nicht da: erklären statt still nichts tun
      if (!istProdukt(id)) return; // inzwischen in der Datenbank deaktiviert
      var p = PRODUKTE[id];
      var korb = liesKorb();
      var deckung = korb.filter(function (a) { return enthaelt(a.id, id); })[0]; // gleicher Artikel oder Bundle, das ihn enthält
      var knopfText, meldung;
      if (deckung) {
        knopfText = deckung.id === id ? "✓ Im Warenkorb" : "✓ Enthalten";
        meldung = p.kurz + (deckung.id === id ? " ist schon im Warenkorb." : " ist schon im " + PRODUKTE[deckung.id].kurz + " enthalten.");
      } else {
        var ersetzt = korb.filter(function (a) { return enthaelt(id, a.id); });
        korb = korb.filter(function (a) { return !enthaelt(id, a.id); });
        korb.push({ id: id, menge: p.min });
        zaehle("add_to_cart", id); // nur wenn wirklich aufgenommen (nicht bei „✓ Enthalten“)
        knopfText = "✓ Hinzugefügt";
        meldung = p.kurz + " hinzugefügt" + (p.monate ? " (" + p.min + " Monate)" : "") + (ersetzt.length ? ", es ersetzt " + kurzNamen(ersetzt) : "") + ".";
      }
      speichereKorb(korb);
      zeigeZahl(korb);
      b.textContent = knopfText;
      window.clearTimeout(zurueck);
      zurueck = window.setTimeout(function () { b.textContent = beschriftung; }, 2000);
      melde(meldung, true);
    });
  });

  /* Kopf: „Anmelden“ oder „Mein Konto“. Hier ohne supabase-js: nur nachsehen, ob eine Anmeldung im Browser
     gespeichert ist (supabase-js legt sie als „sb-…-auth-token“ ab). Ob sie noch gilt, prüft konto.html. */
  try {
    var hatAnmeldung = Object.keys(window.localStorage).some(function (k) { return /^sb-.+-auth-token$/.test(k); });
    if (hatAnmeldung) document.querySelectorAll("[data-konto-text]").forEach(function (e) { e.textContent = "Mein Konto"; });
  } catch (e) { /* Speicher gesperrt: „Anmelden“ bleibt stehen */ }

  /* Link auf #konditionen (FAQ): die Abschnitte zu Zahlung, Rücktritt und Kündigung öffnen */
  var oeffneKonditionen = function () {
    if (window.location.hash !== "#konditionen") return;
    document.querySelectorAll("details[data-konditionen]").forEach(function (d) { d.open = true; });
  };
  oeffneKonditionen();
  window.addEventListener("hashchange", oeffneKonditionen);

  /* Aufklappbare Details: am Handy zugeklappt, darüber offen (ohne JavaScript bleiben die Karten offen) */
  var handy = window.matchMedia("(max-width: 560px)");
  var klappe = function () {
    document.querySelectorAll("details.mehr").forEach(function (d) { d.open = !handy.matches; });
  };
  klappe();
  if (handy.addEventListener) handy.addEventListener("change", klappe);
  window.addEventListener("beforeprint", function () { document.querySelectorAll("details.mehr").forEach(function (d) { d.open = true; }); });

  /* Startseite: aktuellen Bereich im Menü markieren */
  if (nav && document.getElementById("top")) {
    var ziele = [["orientierung", 'a[href="#orientierung"]'], ["produkte", 'a[href="#produkte"]'], ["service", 'a[href="#service"]'], ["ueber-uns", 'a[href="#ueber-uns"]'], ["kontakt", 'a[href="#kontakt"]']]
      .map(function (z) { return { bereich: document.getElementById(z[0]), link: nav.querySelector(z[1]) }; })
      .filter(function (z) { return z.bereich && z.link; });
    var markiere = function () {
      var aktiv = null;
      var grenze = (kopf ? kopf.offsetHeight : 0) + 120;
      ziele.forEach(function (z) { if (z.bereich.getBoundingClientRect().top <= grenze) aktiv = z; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) aktiv = ziele[ziele.length - 1];
      ziele.forEach(function (z) {
        if (z === aktiv) z.link.setAttribute("aria-current", "true");
        else z.link.removeAttribute("aria-current");
      });
    };
    window.addEventListener("scroll", markiere, { passive: true });
    window.addEventListener("resize", markiere);
    markiere();
  }

  /* 3 · Warenkorb-Seite (warenkorb.html)
     Baut die Liste aus dem Speicher; − und + ändern die Menge, „Entfernen“ löscht den Artikel.
     MwSt. in Cent gerechnet und kaufmännisch gerundet. Unter der Liste das Formular „Rechnungsangaben“.
     „Demo-Bestellung absenden“ speichert die Bestellung über die Datenbankfunktion bestellung_anlegen
     (auch als Gast; Preise rechnet die Datenbank selbst), zeigt die Bestellnummer und leert den Warenkorb.
     Seit 08.12.2026 öffentlich abgeschaltet, nur in der lokalen Vorschau an (BESTELLEN_AKTIV, docs/datenmodell.md „Bestellen“): Sonst statt Formular und
     Knopf steht ein Hinweis; die Datenbank nimmt ohnehin keine Bestellung mehr an. */
  // Öffentlich aus; nur in der lokalen Vorschau (127.0.0.1, localhost) an, für Vorführungen mit angemeldetem Konto.
  // Die Datenbank nimmt Bestellungen nur an, solange das Recht für authenticated freigegeben ist (supabase/schema.sql, Abschnitt 9).
  var BESTELLEN_AKTIV = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  var bereich = document.getElementById("korb");

  if (bereich) {
    var el = function (tag, attribute, text) {
      var e = document.createElement(tag);
      Object.keys(attribute || {}).forEach(function (k) { e.setAttribute(k, attribute[k]); });
      if (text !== undefined) e.textContent = text;
      return e;
    };
    var mengeText = function (p, menge) { return p.monate ? menge + " Monate" : String(menge); };

    /* Rechnungsangaben: Eingaben bleiben beim Neuaufbau der Liste (−, +, Entfernen) erhalten.
       Angemeldet: Name und E-Mail aus dem Konto (nur lesen), Firma und Adresse vorausgefüllt (Abschnitt 4). */
    var eingaben = {};
    var profil = null;
    var sendet = false;
    var FELDER = [
      { name: "firma", label: "Firma", typ: "text", max: 200, auto: "organization" },
      { name: "vorname", label: "Vorname", typ: "text", max: 200, auto: "given-name", reihe: "name" },
      { name: "nachname", label: "Nachname", typ: "text", max: 200, auto: "family-name", reihe: "name" },
      { name: "email", label: "E-Mail", typ: "email", max: 254, auto: "email" },
      { name: "strasse", label: "Straße und Hausnummer", typ: "text", max: 200, auto: "street-address" },
      { name: "plz", label: "PLZ", typ: "text", max: 20, auto: "postal-code", reihe: "ort" },
      { name: "ort", label: "Ort", typ: "text", max: 200, auto: "address-level2", reihe: "ort" }
    ];
    var LAENDER = [["DE", "Deutschland"], ["AT", "Österreich"], ["CH", "Schweiz"], ["LI", "Liechtenstein"], ["LU", "Luxemburg"]];

    var baueFormular = function () {
      var box = el("section", { "class": "konto-box korb-rechnung", "aria-labelledby": "rechnung-titel" });
      box.appendChild(el("h2", { id: "rechnung-titel" }, "Rechnungsangaben"));
      box.appendChild(el("p", { "class": "korb-demo-hinweis" }, "Bitte füllen Sie alle Felder aus und verwenden Sie nur erfundene Angaben. Es wird nichts geliefert oder berechnet."));
      box.appendChild(el("p", { "class": "feld-hilfe", id: "rechnung-konto" }));
      var form = el("form", { id: "rechnung-form", novalidate: "" });
      var reihen = {};
      FELDER.forEach(function (f) {
        var feld = el("div", { "class": "feld" });
        feld.appendChild(el("label", { "for": "re-" + f.name }, f.label));
        var eingabe = el("input", { type: f.typ, id: "re-" + f.name, name: f.name, required: "", maxlength: String(f.max), autocomplete: f.auto });
        if (f.name === "plz") eingabe.setAttribute("inputmode", "numeric");
        eingabe.value = eingaben[f.name] || "";
        feld.appendChild(eingabe);
        if (!f.reihe) { form.appendChild(feld); return; }
        if (!reihen[f.reihe]) {
          reihen[f.reihe] = el("div", { "class": f.reihe === "ort" ? "zeile zeile-plz" : "zeile" });
          form.appendChild(reihen[f.reihe]);
        }
        reihen[f.reihe].appendChild(feld);
      });
      var landFeld = el("div", { "class": "feld" });
      landFeld.appendChild(el("label", { "for": "re-land" }, "Land"));
      var land = el("select", { id: "re-land", name: "land", autocomplete: "country" });
      LAENDER.forEach(function (l) { land.appendChild(el("option", { value: l[0] }, l[1])); });
      if (eingaben.land) land.value = eingaben.land;
      landFeld.appendChild(land);
      form.appendChild(landFeld);
      // Honigtopf: für Menschen unsichtbar und nicht per Tab erreichbar; füllt ein Programm es aus, wird nichts gespeichert
      var honig = el("div", { "class": "honig", "aria-hidden": "true" });
      honig.appendChild(el("label", { "for": "re-webseite" }, "Bitte leer lassen"));
      honig.appendChild(el("input", { type: "text", id: "re-webseite", name: "webseite", tabindex: "-1", autocomplete: "off" }));
      form.appendChild(honig);
      box.appendChild(form);
      return box;
    };

    var fuelleFormular = function () {
      var form = document.getElementById("rechnung-form");
      var info = document.getElementById("rechnung-konto");
      if (!form || !info) return;
      info.textContent = "";
      if (!profil) {
        info.appendChild(document.createTextNode("Sie bestellen als Gast; die Angaben werden nach 30 Tagen gelöscht. Mit Konto: "));
        info.appendChild(el("a", { href: "konto.html" }, "Anmelden"));
        return;
      }
      info.textContent = "Sie bestellen mit Ihrem Konto. Name und E-Mail stammen aus „Mein Konto“.";
      ["vorname", "nachname", "email"].forEach(function (n) {
        if (profil[n]) { form.elements[n].value = profil[n]; form.elements[n].readOnly = true; }
      });
      ["firma", "strasse", "plz", "ort"].forEach(function (n) {
        if (!form.elements[n].value && profil[n]) form.elements[n].value = profil[n];
      });
      if (!eingaben.land && LAENDER.some(function (l) { return l[0] === profil.land; })) form.elements.land.value = profil.land;
    };
    var setzeProfil = function (p) { profil = p; fuelleFormular(); };

    var merke = function (e) {
      if (e.target.closest && e.target.closest("#rechnung-form") && e.target.name) eingaben[e.target.name] = e.target.value;
    };
    bereich.addEventListener("input", merke);
    bereich.addEventListener("change", merke);

    var zeigeUeberschrift = function (text) {
      var h = el("h2", { id: "korb-titel", tabindex: "-1" }, text);
      bereich.appendChild(h);
      return h;
    };
    var zeigeLinkZuPaketen = function () {
      var p = el("p");
      p.appendChild(el("a", { "class": "btn", href: "index.html#produkte" }, "Zu den Paketen"));
      bereich.appendChild(p);
    };

    // Günstigeres Bundle: Die Artikel decken es vollständig ab und kosten zusammen mehr. Es zählt die höchste Ersparnis.
    var angebot = function (korb) {
      var bestes = null;
      Object.keys(PRODUKTE).forEach(function (id) {
        if (!PRODUKTE[id].pakete) return;
        var teile = korb.filter(function (a) { return a.id !== id && enthaelt(id, a.id); });
        var gedeckt = inhalt(id).every(function (paket) { return teile.some(function (a) { return enthaelt(a.id, paket); }); });
        if (!gedeckt) return;
        var ersparnis = teile.reduce(function (summe, a) { return summe + PRODUKTE[a.id].preis * a.menge; }, 0) - PRODUKTE[id].preis;
        if (ersparnis > 0 && (!bestes || ersparnis > bestes.ersparnis)) bestes = { id: id, teile: teile, ersparnis: ersparnis };
      });
      return bestes;
    };
    var baueAngebot = function (a) {
      var p = PRODUKTE[a.id];
      var kasten = el("div", { "class": "korb-angebot" });
      kasten.appendChild(el("h3", {}, "Günstiger als " + p.kurz));
      kasten.appendChild(el("p", {}, kurzNamen(a.teile) + " gibt es zusammen für " + formatiere(p.preis) + ". Sie sparen " + formatiere(a.ersparnis) + "."));
      kasten.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-aktion": "uebernehmen", "data-id": a.id }, "Als " + p.kurz + " übernehmen"));
      return kasten;
    };

    var zeigeKorb = function (fokus) {
      var korb = liesKorb();
      bereich.textContent = "";

      if (korb.length === 0) {
        zeigeUeberschrift("Ihr Warenkorb ist leer");
        bereich.appendChild(el("p", {}, "Wählen Sie ein Paket oder ein Bundle aus."));
        zeigeLinkZuPaketen();
        return;
      }

      var layout = el("div", { "class": "korb-layout" });
      var haupt = el("div", { "class": "korb-haupt" });
      haupt.appendChild(el("h2", { id: "korb-titel", tabindex: "-1" }, "Ihre Auswahl"));
      var hinweis = angebot(korb);
      if (hinweis) haupt.appendChild(baueAngebot(hinweis));
      var liste = el("ul", { "class": "korb-liste" });
      var netto = 0;

      korb.forEach(function (a) {
        var p = PRODUKTE[a.id];
        var zeile = p.preis * a.menge;
        netto += zeile;

        var li = el("li", { "class": "korb-zeile" });

        var name = el("div", { "class": "korb-name" });
        name.appendChild(el("a", { href: p.link }, p.name));
        name.appendChild(el("span", { "class": "korb-einzel" }, p.monate
          ? mengeText(p, a.menge) + " × " + formatiere(p.preis) + " · mindestens " + p.min + " Monate"
          : "Festpreis · Laufzeit " + p.dauer + " Wochen"));
        li.appendChild(name);

        if (p.monate) {
          var menge = el("div", { "class": "korb-menge", role: "group", "aria-label": "Monate: " + p.name });
          var minus = el("button", { type: "button", "class": "menge-btn", "data-aktion": "minus", "data-id": a.id, "aria-label": "Monate verringern: " + p.name }, "−");
          var plus = el("button", { type: "button", "class": "menge-btn", "data-aktion": "plus", "data-id": a.id, "aria-label": "Monate erhöhen: " + p.name }, "+");
          minus.disabled = a.menge <= p.min;
          plus.disabled = a.menge >= maxMenge(a.id);
          menge.appendChild(minus);
          menge.appendChild(el("span", { "class": "menge-wert" }, mengeText(p, a.menge)));
          menge.appendChild(plus);
          li.appendChild(menge);
        }

        var summe = el("p", { "class": "korb-summe" });
        summe.appendChild(el("span", { "class": "sr-nur" }, "Summe: "));
        summe.appendChild(document.createTextNode(formatiere(zeile)));
        li.appendChild(summe);

        li.appendChild(el("button", { type: "button", "class": "korb-entfernen", "data-aktion": "entfernen", "data-id": a.id, "aria-label": "Entfernen: " + p.name }, "Entfernen"));

        liste.appendChild(li);
      });
      haupt.appendChild(liste);
      // Bis 960 px steht die Zusammenfassung unter dem Formular: Gesamtbetrag hier schon einmal zeigen (CSS blendet die Zeile darüber aus)
      var kurz = el("p", { "class": "korb-kurzsumme" });
      kurz.appendChild(el("span", {}, "Gesamtbetrag inkl. " + MWST_PROZENT + " % MwSt."));
      kurz.appendChild(el("strong", {}, formatiere(netto + Math.round(netto * MWST_PROZENT / 100))));
      if (BESTELLEN_AKTIV) {
        haupt.appendChild(kurz);
        haupt.appendChild(baueFormular());
      }
      var weiter = el("p");
      weiter.appendChild(el("a", { "class": "korb-weiter", href: "index.html#produkte" }, "← Weiter ansehen"));
      haupt.appendChild(weiter);
      layout.appendChild(haupt);

      var mwst = Math.round(netto * MWST_PROZENT / 100);
      var abschluss = el("div", { "class": "korb-abschluss" });
      abschluss.appendChild(el("h2", { "class": "korb-box-titel" }, "Zusammenfassung"));
      var summen = el("dl", { "class": "korb-summen" });
      var rechenzeilen = [["Zwischensumme netto", netto, ""], ["zzgl. " + MWST_PROZENT + " % MwSt.", mwst, ""], ["Gesamtbetrag", netto + mwst, "gesamt"]];
      // Pakete und Monatsleistung zusammen: Einmalbetrag und Monate zuerst getrennt ausweisen
      var monatlich = korb.filter(function (a) { return PRODUKTE[a.id].monate; });
      if (monatlich.length && monatlich.length < korb.length) {
        var summeMonate = monatlich.reduce(function (s, a) { return s + PRODUKTE[a.id].preis * a.menge; }, 0);
        rechenzeilen = [["Pakete (einmalig)", netto - summeMonate, ""]].concat(monatlich.map(function (a) {
          return [PRODUKTE[a.id].kurz + ", " + mengeText(PRODUKTE[a.id], a.menge), PRODUKTE[a.id].preis * a.menge, ""];
        }), rechenzeilen);
      }
      rechenzeilen.forEach(function (r) {
        var zeile = el("div", r[2] ? { "class": r[2] } : {});
        zeile.appendChild(el("dt", {}, r[0]));
        zeile.appendChild(el("dd", {}, formatiere(r[1])));
        summen.appendChild(zeile);
      });
      abschluss.appendChild(summen);
      abschluss.appendChild(el("p", { "class": "korb-hinweis" }, "Digitale Leistung, kein Versand. Angebot nur für Unternehmen."));
      var konditionen = el("p", { "class": "korb-konditionen" });
      konditionen.appendChild(el("a", { href: "service/faq.html#konditionen" }, "Zahlung, Rücktritt und Kündigung"));
      abschluss.appendChild(konditionen);
      if (BESTELLEN_AKTIV) {
        // Absende-Knopf gehört über form="…" zum Formular „Rechnungsangaben“ links
        var bestellen = el("button", { type: "submit", form: "rechnung-form", "class": "btn", "data-aktion": "bestellen" }, "Demo-Bestellung absenden");
        bestellen.disabled = kaufGesperrt || sendet;
        if (kaufLaedt) bestellen.setAttribute("aria-disabled", "true");
        abschluss.appendChild(bestellen);
        abschluss.appendChild(el("p", { "class": "form-meldung", id: "bestell-meldung", role: "status" }));
      } else {
        abschluss.appendChild(el("p", { "class": "korb-demo-hinweis" }, "Bestellen ist in dieser öffentlichen Vorführung abgeschaltet, damit keine persönlichen Daten gespeichert werden."));
      }
      layout.appendChild(abschluss);
      bereich.appendChild(layout);
      fuelleFormular();

      // Fokus nach dem Neuaufbau wiederherstellen (gesperrte Schaltfläche: die andere der Gruppe)
      if (fokus) {
        var ziel = bereich.querySelector('[data-aktion="' + fokus.aktion + '"][data-id="' + fokus.id + '"]');
        if (ziel && ziel.disabled) ziel = bereich.querySelector('[data-aktion="' + (fokus.aktion === "minus" ? "plus" : "minus") + '"][data-id="' + fokus.id + '"]');
        if (ziel) ziel.focus();
      }
    };

    bereich.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-aktion]");
      if (!b) return;
      var aktion = b.getAttribute("data-aktion");

      if (aktion === "bestellen") return; // Absenden läuft über das submit-Ereignis des Formulars

      var id = b.getAttribute("data-id");
      if (!istProdukt(id)) return;
      var p = PRODUKTE[id];
      var korb = liesKorb();

      if (aktion === "uebernehmen") {
        var a = angebot(korb);
        if (!a || a.id !== id) { zeigeKorb(); return; } // Warenkorb hat sich inzwischen geändert (z. B. zweiter Tab)
        korb = korb.filter(function (x) { return !enthaelt(id, x.id); });
        korb.push({ id: id, menge: p.min });
        zaehle("add_to_cart", id); // das Bundle kommt dazu; die ersetzten Artikel zählen nicht als entfernt
        speichereKorb(korb);
        zeigeZahl(korb);
        zeigeKorb();
        document.getElementById("korb-titel").focus();
        melde(p.kurz + " übernommen. Sie sparen " + formatiere(a.ersparnis) + ".");
        return;
      }

      var artikel = korb.filter(function (a) { return a.id === id; })[0];
      if (!artikel) { zeigeKorb(); return; }

      if (aktion === "entfernen") {
        korb = korb.filter(function (a) { return a.id !== id; });
        zaehle("remove_from_cart", id);
        speichereKorb(korb);
        zeigeZahl(korb);
        zeigeKorb();
        document.getElementById("korb-titel").focus();
        melde("„" + p.name + "“ entfernt.");
        return;
      }

      if (aktion === "minus") artikel.menge = Math.max(artikel.menge - 1, p.min);
      if (aktion === "plus") artikel.menge = Math.min(artikel.menge + 1, maxMenge(id));
      speichereKorb(korb);
      zeigeZahl(korb);
      zeigeKorb({ aktion: aktion, id: id });
      melde("Monate für " + p.kurz + ": " + artikel.menge + ".");
    });

    /* Demo-Bestellung absenden: Angaben prüfen, dann bestellung_anlegen aufrufen.
       Geschickt werden nur Kennung und Menge je Artikel; Preise und Summen rechnet die Datenbank. */
    var fehlerText = function (fehler) {
      var t = (fehler && fehler.message) || "";
      if (t.indexOf("Bestellgrenze") === 0) return "Gerade gehen zu viele Bestellungen ein. Bitte versuchen Sie es später noch einmal.";
      if (/^(Produkt nicht buchbar|Leistung doppelt|Menge ungültig|Warenkorb ungültig)/.test(t)) return "Der Warenkorb passt nicht mehr zum aktuellen Angebot. Bitte laden Sie die Seite neu.";
      if (t.indexOf("E-Mail") === 0) return "Bitte geben Sie eine gültige E-Mail-Adresse ein.";
      if (/^(Angaben|Land)/.test(t)) return "Bitte prüfen Sie die Rechnungsangaben.";
      return "Die Demo-Bestellung konnte nicht gespeichert werden. Bitte versuchen Sie es später noch einmal.";
    };
    var zeigeFehler = function (text, feld) {
      var m = document.getElementById("bestell-meldung");
      if (m) { m.textContent = text; m.classList.add("fehler"); }
      if (feld) { feld.setAttribute("aria-invalid", "true"); feld.focus(); }
    };
    var zeigeBestaetigung = function (nr) {
      speichereKorb([]);
      zeigeZahl([]);
      eingaben = {};
      bereich.textContent = "";
      var h = zeigeUeberschrift("Demo-Bestellung gespeichert");
      if (nr) {
        var p = el("p", {}, "Ihre Bestellnummer: ");
        p.appendChild(el("strong", {}, String(nr)));
        bereich.appendChild(p);
      }
      bereich.appendChild(el("p", {}, "Es wird nichts geliefert und nichts berechnet. Ihr Warenkorb ist jetzt leer." +
        (profil ? "" : " Gast-Bestellungen werden nach 30 Tagen gelöscht.")));
      zeigeLinkZuPaketen();
      h.focus();
      melde("Demo-Bestellung gespeichert" + (nr ? ", Nummer " + nr : "") + ". Es wird nichts geliefert und nichts berechnet.");
    };

    bereich.addEventListener("submit", function (e) {
      if (e.target.id !== "rechnung-form") return;
      e.preventDefault();
      if (kaufLaedt) { melde(LADE_TEXT); return; }
      if (kaufGesperrt || sendet || !db) return;
      var form = e.target;
      var meldung = document.getElementById("bestell-meldung");
      meldung.textContent = "";
      meldung.classList.remove("fehler");
      form.querySelectorAll("[aria-invalid]").forEach(function (f) { f.removeAttribute("aria-invalid"); });

      var kontakt = { land: form.elements.land.value };
      var leer = null;
      FELDER.forEach(function (f) {
        kontakt[f.name] = form.elements[f.name].value.trim();
        if (!kontakt[f.name] && !leer) leer = form.elements[f.name];
      });
      if (leer) { zeigeFehler("Bitte füllen Sie alle Rechnungsangaben aus.", leer); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(kontakt.email)) { zeigeFehler("Bitte geben Sie eine gültige E-Mail-Adresse ein.", form.elements.email); return; }

      var korb = liesKorb();
      if (!korb.length) { zeigeKorb(); return; }
      if (form.elements.webseite.value) { zeigeBestaetigung(null); return; } // Honigtopf gefüllt: nichts speichern

      sendet = true;
      var knopf = bereich.querySelector('[data-aktion="bestellen"]');
      if (knopf) knopf.disabled = true;
      meldung.textContent = "Demo-Bestellung wird gespeichert …";
      var fertig = function (text) {
        sendet = false;
        var k = bereich.querySelector('[data-aktion="bestellen"]');
        if (k) k.disabled = kaufGesperrt;
        zeigeFehler(text);
      };
      db.rpc("bestellung_anlegen", { artikel: korb, kontakt: kontakt }).then(function (antwort) {
        if (antwort.error || !Number.isInteger(antwort.data)) { fertig(fehlerText(antwort.error)); return; }
        sendet = false;
        zaehle("purchase"); // ohne Bestellnummer und Betrag
        zeigeBestaetigung(antwort.data);
      }, function () { fertig("Keine Verbindung zur Datenbank. Bitte versuchen Sie es später noch einmal."); });
    });

    zeigeKorb();
  }

  /* 4 · Produkte aus der Datenbank (Supabase)
     Läuft nur, wenn supabase-js und js/supabase-config.js eingebunden und Project URL und Publishable Key eingetragen sind.
     Die Werte im HTML und in PRODUKTE sind der Rückfall; die Datenbank überschreibt Preis, Laufzeit und Name (Warenkorb).
     Besucher sehen nur aktive Produkte (Regel in supabase/schema.sql): Was fehlt, ist nicht buchbar und verschwindet.
     Die Namen auf den Seiten bleiben aus dem HTML, weil sie dort teils kürzer formuliert sind.
     Gilt nur auf Seiten, die js/supabase-config.js einbinden. Dort ist Kaufen gesperrt, bis die Datenbank antwortet
     (währenddessen erklärt eine Einblendung den Klick); antwortet sie nicht (Fehler, kein Zugang eingetragen oder länger als 8 Sekunden), bleibt die Sperre und
     eine Einblendung erklärt es. Die Preise aus dem HTML bleiben dann zur Orientierung stehen. */
  var zugang = window.KLARWERK_SUPABASE;
  // Ein Zugang für alle Teile der Seite; konto.js und admin.js übernehmen ihn (window.KLARWERK_DB)
  var db = (zugang && window.supabase && zugang.url && zugang.key) ? window.supabase.createClient(zugang.url, zugang.key) : null;
  if (db) window.KLARWERK_DB = db;
  var nichtErreichbar = function () {
    setzeLaden(false);
    sperreKauf(true);
    melde("Die aktuellen Preise konnten nicht geladen werden. Buchen ist gerade nicht möglich, bitte laden Sie die Seite später neu.");
  };
  var brauchtPreise = !!(zugang && (bereich || document.querySelector("button[data-id]"))); // nicht auf konto.html und admin.html
  if (brauchtPreise && db) setzeLaden(true);
  if (brauchtPreise && !db) nichtErreichbar();
  if (brauchtPreise && db) {
    // Ganze Euro ohne Nachkommastellen, wie in den Texten „Sie sparen 500 €“ und „statt 11.100 €“
    var euroGanz = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
    var formatiereKurz = function (cent) { return cent % 100 === 0 ? euroGanz.format(cent / 100) : formatiere(cent); };

    // Zahlen in einem Element ersetzen, ohne die Auszeichnung (strong, span) anzutasten
    var ersetzeText = function (element, muster, neu) {
      if (!element) return;
      var gang = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (gang.nextNode()) gang.currentNode.nodeValue = gang.currentNode.nodeValue.replace(muster, neu);
    };

    var zeigeWerte = function () {
      document.querySelectorAll("button[data-id]").forEach(function (b) {
        var id = b.getAttribute("data-id");
        if (!Object.prototype.hasOwnProperty.call(PRODUKTE, id)) return;
        var box = b.closest(".karte, .kaufbox");
        if (!box) return;
        var p = PRODUKTE[id];

        if (p.inaktiv) {
          if (box.classList.contains("karte")) box.hidden = true; // Karte auf der Startseite ausblenden
          else { b.disabled = true; b.textContent = "Zurzeit nicht buchbar"; } // Produktseite
          return;
        }

        var preis = box.querySelector(".preis");
        if (preis && preis.firstChild && preis.firstChild.nodeType === 3) preis.firstChild.nodeValue = formatiere(p.preis);
        [".dauer", ".laufzeit", ".kat"].forEach(function (s) {
          var e = box.querySelector(s);
          if (p.dauer) ersetzeText(e, /\d+ Wochen/, p.dauer + " Wochen");
          if (p.monate) ersetzeText(e, /\d+ Monate/, p.min + " Monate");
        });

        if (p.pakete) {
          var einzeln = p.pakete.reduce(function (s, x) { return s + PRODUKTE[x].preis; }, 0);
          var ersparnis = box.querySelector(".ersparnis");
          if (ersparnis) {
            ersparnis.hidden = einzeln <= p.preis;
            ersparnis.textContent = "Sie sparen " + formatiereKurz(einzeln - p.preis);
          }
          ersetzeText(box.querySelector(".preis-hinweis"), /statt .*$/, "statt " + formatiereKurz(einzeln));
        }
      });
    };

    var abbruch = new AbortController();
    var frist = window.setTimeout(function () { abbruch.abort(); }, 8000);
    db.from("produkt")
      .select("produkt_id, name, preis_cent, laufzeit_wochen, min_menge")
      .eq("aktiv", true) // ausdrücklich: ein angemeldeter Admin darf auch inaktive Produkte lesen, der Shop zeigt sie nicht
      .abortSignal(abbruch.signal)
      .then(function (antwort) {
        window.clearTimeout(frist);
        if (antwort.error || !Array.isArray(antwort.data)) { nichtErreichbar(); return; }
        var aktiv = {};
        antwort.data.forEach(function (z) {
          var p = PRODUKTE[z.produkt_id];
          if (!p) return;
          aktiv[z.produkt_id] = true;
          if (typeof z.name === "string" && z.name) p.name = z.name;
          if (Number.isInteger(z.preis_cent) && z.preis_cent > 0) p.preis = z.preis_cent;
          if (Number.isInteger(z.laufzeit_wochen) && z.laufzeit_wochen > 0 && p.dauer) p.dauer = z.laufzeit_wochen;
          if (Number.isInteger(z.min_menge) && z.min_menge > 0 && p.monate) p.min = z.min_menge;
        });
        Object.keys(PRODUKTE).forEach(function (id) { PRODUKTE[id].inaktiv = !aktiv[id]; });
        zeigeWerte();
        var korb = liesKorb(); // nicht mehr buchbare Artikel fallen still heraus
        speichereKorb(korb);
        zeigeZahl(korb);
        setzeLaden(false);
        sperreKauf(false);
        if (bereich) {
          zeigeKorb();
          // Angemeldet? Dann Name, E-Mail, Firma und Adresse aus dem eigenen Profil ins Formular
          db.auth.getSession().then(function (s) {
            var sitzung = s.data && s.data.session;
            if (!sitzung) return;
            return db.from("profiles").select("vorname, nachname, email, strasse, plz, ort, land, firma(name)")
              .eq("id", sitzung.user.id).maybeSingle().then(function (a) {
                var d = (!a.error && a.data) || {};
                setzeProfil({ vorname: d.vorname, nachname: d.nachname, email: d.email, strasse: d.strasse, plz: d.plz,
                  ort: d.ort, land: d.land, firma: d.firma && d.firma.name });
              });
          }).catch(function () { /* ohne Profil: Formular bleibt leer */ });
        }
      }, function () { window.clearTimeout(frist); nichtErreichbar(); });
  }

  /* 5 · Statistik (alle Seiten, nur nach Einwilligung)
     Banner „Statistik erlauben?“ mit „Ablehnen“ und „Annehmen“, beide gleich groß und mit Rahmen (keine Lenkung).
     Die Wahl steht im localStorage („klarwerk-einwilligung“: ja oder nein). Vor dem Ja wird nichts gesendet.
     Nach dem Ja: je Besuch eine Zufallskennung im sessionStorage („klarwerk-besuch“, weg beim Schließen des Tabs),
     und die Ereignisse gehen über die Datenbankfunktion ereignis_erfassen an Supabase: nur Ereignisname, Pfad
     der Seite (ohne ?… und #…), Produktkennung und Besuchskennung. Keine Namen, E-Mail, Konto-ID oder Eingaben.
     „Datenschutz-Einstellungen“ im Fuß öffnet das Banner erneut; nach „Ablehnen“ wird die Kennung gelöscht.
     Admins zählt die Datenbank selbst nicht mit. Gesperrter Speicher: Die Wahl gilt nur für die aktuelle Seite.
     A/B-Test (docs/datenmodell.md): Erst nach dem Ja würfelt der Browser einmal 50 : 50 und merkt sich A oder B im
     localStorage („klarwerk-variante“); jedes Ereignis wird mit der Variante gesendet, bei B trägt body die Klasse
     „ab-b“ (die Änderung selbst steht in css/klarwerk.css). Ohne Ja, nach „Ablehnen“ oder bei AB_TEST_AKTIV = false
     gilt A und es wird keine Variante gesendet. */
  var EINWILLIGUNG = "klarwerk-einwilligung";
  var BESUCH = "klarwerk-besuch";
  var VARIANTE = "klarwerk-variante";
  var AB_TEST_AKTIV = true; // Test beenden: auf false setzen
  var wahl = null;
  try { wahl = window.localStorage.getItem(EINWILLIGUNG); } catch (e) { /* Speicher gesperrt */ }
  if (wahl !== "ja" && wahl !== "nein") wahl = null;
  var besuchImSpeicher = null; // Rückfall, wenn sessionStorage gesperrt ist
  var varianteImSpeicher = null; // Rückfall, wenn localStorage gesperrt ist

  var neueKennung = function () {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    var b = new Uint8Array(16);
    window.crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; // Version 4
    b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  };
  var besuchKennung = function () {
    var k = null;
    try { k = window.sessionStorage.getItem(BESUCH); } catch (e) { k = besuchImSpeicher; }
    if (!k || !/^[0-9a-f-]{36}$/.test(k)) {
      k = neueKennung();
      try { window.sessionStorage.setItem(BESUCH, k); } catch (e) { besuchImSpeicher = k; }
    }
    return k;
  };

  // Testvariante: nur mit Einwilligung und laufendem Test, sonst null (= A, nichts gesendet)
  var variante = function () {
    if (!AB_TEST_AKTIV || wahl !== "ja") return null;
    var v = varianteImSpeicher;
    try { v = window.localStorage.getItem(VARIANTE); } catch (e) { /* Speicher gesperrt: Rückfall */ }
    if (v !== "A" && v !== "B") {
      v = window.crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "A" : "B";
      varianteImSpeicher = v;
      try { window.localStorage.setItem(VARIANTE, v); } catch (e) { /* gilt nur für diese Seite */ }
    }
    return v;
  };
  var zeigeVariante = function () { document.body.classList.toggle("ab-b", variante() === "B"); };

  // Ein Ereignis senden; ohne Einwilligung oder ohne Datenbank passiert nichts. Fehler bleiben still.
  function zaehle(name, produktId) {
    if (wahl !== "ja" || !db) return;
    db.rpc("ereignis_erfassen", {
      name: name,
      pfad: window.location.pathname,
      produkt_id: produktId || null,
      besuch_id: besuchKennung(),
      variante: variante()
    }).then(function () {}, function () {});
  }

  // Ereignisse beim Aufruf der Seite
  var produktSeite = document.body.classList.contains("seite-produkt") ? document.querySelector(".kaufbox button[data-id]") : null;
  var zaehleAufruf = function () {
    zaehle("page_view");
    if (produktSeite) zaehle("view_item", produktSeite.getAttribute("data-id"));
    if (bereich) zaehle("view_cart");
  };

  var speichereWahl = function (neu) {
    wahl = neu;
    try { window.localStorage.setItem(EINWILLIGUNG, neu); } catch (e) { /* Speicher gesperrt: gilt nur für diese Seite */ }
    if (neu === "nein") {
      besuchImSpeicher = null;
      varianteImSpeicher = null;
      try { window.sessionStorage.removeItem(BESUCH); } catch (e) { /* nichts zu löschen */ }
      try { window.localStorage.removeItem(VARIANTE); } catch (e) { /* nichts zu löschen */ }
    }
  };

  var datenschutzLink = document.querySelector('footer a[href$="datenschutz.html"]');
  var banner = null;
  var ausloeser = null; // Knopf im Fuß, der das Banner geöffnet hat (Fokus kehrt dorthin zurück)

  var schliesseBanner = function () {
    if (banner) { banner.remove(); banner = null; }
    if (ausloeser) { ausloeser.focus(); ausloeser = null; }
  };
  var zeigeBanner = function (fokussieren) {
    if (banner) { if (fokussieren) banner.querySelector("button").focus(); return; }
    banner = document.createElement("section");
    banner.className = "einwilligung";
    banner.setAttribute("aria-labelledby", "einwilligung-titel");
    var innen = document.createElement("div");
    innen.className = "wrap";
    var titel = document.createElement("h2");
    titel.id = "einwilligung-titel";
    titel.textContent = "Statistik erlauben?";
    innen.appendChild(titel);
    var text = document.createElement("p");
    text.textContent = "Wir möchten zählen, welche Seiten und Pakete aufgerufen und in den Warenkorb gelegt werden. " +
      "Ohne Namen, E-Mail- oder IP-Adresse; gelöscht wird nach 30 Tagen. Ablehnen hat keine Nachteile. ";
    if (datenschutzLink) {
      var mehr = document.createElement("a");
      mehr.href = datenschutzLink.getAttribute("href") + "#statistik";
      mehr.textContent = "Mehr in der Datenschutzerklärung";
      text.appendChild(mehr);
    }
    innen.appendChild(text);
    if (wahl) {
      var stand = document.createElement("p");
      stand.className = "einwilligung-stand";
      stand.textContent = "Ihre aktuelle Wahl: " + (wahl === "ja" ? "angenommen" : "abgelehnt") + ".";
      innen.appendChild(stand);
    }
    var knoepfe = document.createElement("div");
    knoepfe.className = "einwilligung-knoepfe";
    [["nein", "Ablehnen"], ["ja", "Annehmen"]].forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-zweit";
      b.setAttribute("data-wahl", k[0]);
      b.textContent = k[1];
      knoepfe.appendChild(b);
    });
    innen.appendChild(knoepfe);
    banner.appendChild(innen);
    banner.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-wahl]");
      if (!b) return;
      var vorher = wahl;
      speichereWahl(b.getAttribute("data-wahl"));
      schliesseBanner();
      zeigeVariante();
      if (wahl === "ja" && vorher !== "ja") zaehleAufruf(); // erst jetzt zählt der aktuelle Aufruf
      melde(wahl === "ja" ? "Danke. Die Statistik ist eingeschaltet." : "Die Statistik bleibt ausgeschaltet.");
    });
    document.body.appendChild(banner);
    if (fokussieren) banner.querySelector("button").focus();
  };

  // „Datenschutz-Einstellungen“ im Fuß, direkt nach dem Link zur Datenschutzerklärung
  if (datenschutzLink && datenschutzLink.parentNode.tagName === "LI") {
    var li = document.createElement("li");
    var einstellungen = document.createElement("button");
    einstellungen.type = "button";
    einstellungen.className = "link-knopf";
    einstellungen.textContent = "Datenschutz-Einstellungen";
    einstellungen.addEventListener("click", function () { ausloeser = einstellungen; zeigeBanner(true); });
    li.appendChild(einstellungen);
    datenschutzLink.parentNode.after(li);
  }

  zeigeVariante();
  if (wahl === "ja") zaehleAufruf();
  else if (wahl === null) zeigeBanner(false);

  /* 6 · Inhalte aus der Datenbank (FAQ, Aktionsbanner), Tag 56
     Läuft nur, wenn die jeweiligen Container auf der Seite vorhanden sind und die Datenbank erreichbar ist (db, Abschnitt 4).
     Besucher sehen nur veröffentlichte Einträge (RLS in supabase/cms.sql). Das Feld ist_kondition markiert Fragen zu
     Zahlung, Rücktritt und Kündigung für den Anker #konditionen (siehe „Link auf #konditionen“ weiter oben). */
  var faqListe = document.getElementById("faq-liste");
  if (faqListe && db) {
    var faqHinweis = document.getElementById("faq-hinweis");
    db.from("faq").select("frage, antwort, ist_kondition").eq("status", "veroeffentlicht").order("reihenfolge", { ascending: true })
      .then(function (antwort) {
        if (antwort.error || !Array.isArray(antwort.data)) {
          if (faqHinweis) { faqHinweis.textContent = "Die Fragen konnten nicht geladen werden. Bitte laden Sie die Seite später erneut."; faqHinweis.classList.add("fehler"); }
          return;
        }
        var ersteKondition = true;
        antwort.data.forEach(function (f) {
          var details = document.createElement("details");
          if (f.ist_kondition) {
            details.setAttribute("data-konditionen", "");
            if (ersteKondition) { details.id = "konditionen"; ersteKondition = false; }
          }
          var summary = document.createElement("summary");
          summary.textContent = f.frage;
          details.appendChild(summary);
          var inhalt = document.createElement("div");
          var p = document.createElement("p");
          p.textContent = f.antwort;
          inhalt.appendChild(p);
          details.appendChild(inhalt);
          faqListe.appendChild(details);
        });
        if (faqHinweis) faqHinweis.textContent = antwort.data.length ? "" : "Es gibt noch keine Fragen.";
        window.dispatchEvent(new Event("hashchange")); // öffnet #konditionen, falls der Link so aufgerufen wurde
      }, function () {
        if (faqHinweis) { faqHinweis.textContent = "Keine Verbindung zur Datenbank."; faqHinweis.classList.add("fehler"); }
      });
  }

  var bannerFeld = document.getElementById("aktionsbanner");
  if (bannerFeld && db) {
    var jetzt = new Date().toISOString();
    db.from("aktionsbanner").select("text, link, sichtbar_bis").eq("status", "veroeffentlicht")
      .lte("sichtbar_von", jetzt).gte("sichtbar_bis", jetzt).order("sichtbar_bis", { ascending: true }).limit(1)
      .then(function (antwort) {
        if (antwort.error || !antwort.data || !antwort.data.length) return;
        var b = antwort.data[0];
        var text = document.getElementById("aktionsbanner-text");
        text.textContent = "";
        if (b.link) {
          var a = document.createElement("a");
          a.href = b.link;
          a.textContent = b.text;
          text.appendChild(a);
        } else {
          text.textContent = b.text;
        }
        bannerFeld.classList.add("sichtbar");
      }, function () { /* ohne Verbindung bleibt der Banner einfach verborgen */ });
  }
})();
