/* Klarwerk AI · Verwaltung (admin.html): Produkte (Preis, im Shop) ändern, Kundenkonten ansehen, Statistik.
   Drei Tabs; die Statistik lädt erst beim ersten Öffnen ihres Tabs.
   Die Seite zeigt nur, was die Datenbank erlaubt: Geschützt wird über RLS und Rechte in supabase/schema.sql
   (nur die Rolle admin darf Produkte ändern und alle Profile lesen). Wer kein Admin ist, sieht „Kein Zugriff“.
   Nach jedem Speichern wird geprüft, ob die Datenbank wirklich eine Zeile geändert hat.
   Läuft nur, wenn die Elemente der Verwaltungsseite vorhanden sind. */
(function () {
  "use strict";

  var hinweis = document.getElementById("admin-hinweis");
  var keinZugriff = document.getElementById("kein-zugriff");
  var verwaltung = document.getElementById("verwaltung");
  if (!hinweis || !keinZugriff || !verwaltung) return;

  var zugang = window.KLARWERK_SUPABASE;
  var sperren = function (text) {
    hinweis.hidden = true;
    verwaltung.hidden = true;
    keinZugriff.hidden = false;
    if (text) document.getElementById("kein-zugriff-text").textContent = text;
  };
  if (!window.supabase || !zugang || !zugang.url || !zugang.key) { sperren("Die Datenbank ist gerade nicht erreichbar."); return; }
  var db = window.KLARWERK_DB || window.supabase.createClient(zugang.url, zugang.key); // gemeinsamer Zugang aus app.js

  var REIHENFOLGE = ["strategie", "governance", "automatisierung", "agenten-bi", "head-of-ai", "startpaket", "umsetzungspaket", "komplettpaket"];
  var ART = { paket: "Paket", monatspaket: "pro Monat", bundle: "Bundle" };
  var zahl = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

  // „5.200,00“, „5200“ oder „5200,5“ → Cent; ungültig → null
  var zuCent = function (text) {
    var t = (text || "").replace(/\s|€/g, "");
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null;
    var cent = Math.round(parseFloat(t.replace(/\./g, "").replace(",", ".")) * 100);
    return cent > 0 && cent <= 100000000 ? cent : null;
  };

  var el = function (tag, attribute, text) {
    var e = document.createElement(tag);
    Object.keys(attribute || {}).forEach(function (k) { e.setAttribute(k, attribute[k]); });
    if (text !== undefined) e.textContent = text;
    return e;
  };
  var melde = function (ziel, text, istFehler) {
    ziel.textContent = text;
    ziel.classList.toggle("fehler", !!istFehler);
  };

  /* Produkte */
  var produkteListe = document.getElementById("produkte-liste");
  var produkteMeldung = document.getElementById("produkte-meldung");

  var zeigeProdukte = function (zeilen) {
    zeilen.sort(function (a, b) {
      var ia = REIHENFOLGE.indexOf(a.produkt_id), ib = REIHENFOLGE.indexOf(b.produkt_id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    produkteListe.textContent = "";
    zeilen.forEach(function (p) {
      var tr = el("tr", { "data-id": p.produkt_id });
      var th = el("th", { scope: "row" });
      th.appendChild(el("span", { "class": "admin-name" }, p.kurzname));
      th.appendChild(el("span", { "class": "admin-art" }, ART[p.art] || p.art));
      tr.appendChild(th);

      var tdPreis = el("td", { "data-label": "Preis netto" });
      var preis = el("input", { type: "text", inputmode: "decimal", "class": "admin-preis", "aria-label": "Preis netto in Euro: " + p.kurzname });
      preis.value = zahl.format(p.preis_cent / 100);
      tdPreis.appendChild(preis);
      tr.appendChild(tdPreis);

      var tdAktiv = el("td", { "data-label": "Im Shop" });
      var label = el("label", { "class": "admin-schalter" });
      var aktiv = el("input", { type: "checkbox", "class": "admin-aktiv" });
      aktiv.checked = !!p.aktiv;
      label.appendChild(aktiv);
      label.appendChild(el("span", {}, "im Shop"));
      label.appendChild(el("span", { "class": "sr-nur" }, ": " + p.kurzname));
      tdAktiv.appendChild(label);
      tr.appendChild(tdAktiv);

      var tdKnopf = el("td", { "data-label": "" });
      tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-speichern": p.produkt_id, "aria-label": "Speichern: " + p.kurzname }, "Speichern"));
      tr.appendChild(tdKnopf);
      produkteListe.appendChild(tr);
    });
  };

  produkteListe.addEventListener("click", function (e) {
    var knopf = e.target.closest("button[data-speichern]");
    if (!knopf) return;
    var id = knopf.getAttribute("data-speichern");
    var tr = knopf.closest("tr");
    var name = tr.querySelector(".admin-name").textContent;
    var preisFeld = tr.querySelector(".admin-preis");
    var cent = zuCent(preisFeld.value);
    if (cent === null) {
      melde(produkteMeldung, name + ": Bitte einen Preis in Euro eingeben, z. B. 5.200,00.", true);
      preisFeld.focus();
      return;
    }
    var aktiv = tr.querySelector(".admin-aktiv").checked;
    knopf.disabled = true;
    melde(produkteMeldung, name + " wird gespeichert …");
    db.from("produkt").update({ preis_cent: cent, aktiv: aktiv }).eq("produkt_id", id).select("produkt_id, preis_cent, aktiv")
      .then(function (antwort) {
        knopf.disabled = false;
        if (antwort.error) { melde(produkteMeldung, name + ": nicht gespeichert. Die Datenbank hat die Änderung abgelehnt.", true); return; }
        // RLS ohne passende Regel liefert keinen Fehler, sondern ändert einfach nichts: deshalb Zeilen zählen
        if (!antwort.data || antwort.data.length !== 1) { melde(produkteMeldung, name + ": nicht gespeichert, es wurde keine Zeile geändert. Fehlen Admin-Rechte?", true); return; }
        var neu = antwort.data[0];
        preisFeld.value = zahl.format(neu.preis_cent / 100);
        tr.querySelector(".admin-aktiv").checked = neu.aktiv;
        melde(produkteMeldung, name + " gespeichert: " + euro.format(neu.preis_cent / 100) + ", " + (neu.aktiv ? "im Shop." : "nicht im Shop."));
      }, function () { knopf.disabled = false; melde(produkteMeldung, name + ": keine Verbindung zur Datenbank.", true); });
  });

  /* Kundenkonten (nur lesen) */
  var zeigeKonten = function () {
    var liste = document.getElementById("konten-liste");
    var meldung = document.getElementById("konten-meldung");
    return db.from("profiles").select("vorname, nachname, ort, rolle").order("nachname", { ascending: true }).then(function (antwort) {
      if (antwort.error) { melde(meldung, "Die Konten konnten nicht geladen werden.", true); return; }
      liste.textContent = "";
      if (!antwort.data.length) melde(meldung, "Noch keine Konten.");
      antwort.data.forEach(function (k) {
        var tr = el("tr");
        tr.appendChild(el("th", { scope: "row" }, [k.vorname, k.nachname].filter(Boolean).join(" ") || "(ohne Namen)"));
        tr.appendChild(el("td", { "data-label": "Ort" }, k.ort || "–"));
        tr.appendChild(el("td", { "data-label": "Rolle" }, k.rolle === "admin" ? "Admin" : "Kunde"));
        liste.appendChild(tr);
      });
    });
  };

  /* Statistik: Zahlen rechnet die Datenbank (statistik(tage), nur für Admins); hier nur Prozente und Anzeige */
  var statistikMeldung = document.getElementById("statistik-meldung");
  var ganz = new Intl.NumberFormat("de-DE");
  var prozent = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
  var anteil = function (teil, ganzes) { return ganzes ? prozent.format(teil / ganzes * 100) + " %" : "–"; };
  var statistikTage = 7;
  var statistikGeladen = false;

  var zeigeStatistik = function (s) {
    var kennzahlen = document.getElementById("kennzahlen");
    kennzahlen.textContent = "";
    [
      ["Besuche", ganz.format(s.besuche), ""],
      ["Warenkorb-Quote", anteil(s.warenkorb, s.besuche), s.warenkorb + " von " + s.besuche + " Besuchen"],
      ["Bestellquote", anteil(s.bestellung, s.besuche), s.bestellung + " von " + s.besuche + " Besuchen"],
      ["Abbruch im Warenkorb", anteil(s.warenkorb_ohne_bestellung, s.warenkorb_angesehen),
        s.warenkorb_ohne_bestellung + " von " + s.warenkorb_angesehen + " ohne Bestellung"]
    ].forEach(function (k) {
      var li = el("li", { "class": "kennzahl" });
      li.appendChild(el("span", { "class": "kennzahl-name" }, k[0]));
      li.appendChild(el("span", { "class": "kennzahl-wert" }, k[1]));
      if (k[2]) li.appendChild(el("span", { "class": "kennzahl-basis" }, k[2]));
      kennzahlen.appendChild(li);
    });

    var trichter = document.getElementById("trichter");
    trichter.textContent = "";
    [["Besuch", s.besuche], ["Produkt angesehen", s.produkt], ["In den Warenkorb", s.warenkorb],
     ["Warenkorb angesehen", s.warenkorb_angesehen], ["Bestellung", s.bestellung]].forEach(function (t) {
      var li = el("li", { "class": "trichter-stufe" });
      li.appendChild(el("span", { "class": "trichter-name" }, t[0]));
      var spur = el("span", { "class": "trichter-spur", "aria-hidden": "true" });
      var balken = el("span", { "class": "trichter-balken" });
      balken.style.width = (s.besuche ? Math.round(t[1] / s.besuche * 1000) / 10 : 0) + "%";
      spur.appendChild(balken);
      li.appendChild(spur);
      li.appendChild(el("span", { "class": "trichter-zahl" }, ganz.format(t[1]) + (t[0] === "Besuch" ? "" : " · " + anteil(t[1], s.besuche))));
      trichter.appendChild(li);
    });

    var liste = document.getElementById("statistik-produkte");
    liste.textContent = "";
    (s.produkte || []).forEach(function (p) {
      var tr = el("tr");
      var th = el("th", { scope: "row" });
      th.appendChild(el("span", { "class": "admin-name" }, p.kurzname));
      th.appendChild(el("span", { "class": "admin-art" }, ART[p.art] || p.art));
      tr.appendChild(th);
      // Bundles haben keine eigene Produktseite, deshalb keine Aufrufe
      tr.appendChild(el("td", { "data-label": "Aufrufe" }, p.art === "bundle" ? "–" : ganz.format(p.aufrufe)));
      tr.appendChild(el("td", { "data-label": "In den Warenkorb" }, ganz.format(p.hinzugefuegt)));
      tr.appendChild(el("td", { "data-label": "Entfernt" }, ganz.format(p.entfernt)));
      liste.appendChild(tr);
    });

    // A/B-Test: je Variante Besuche, Warenkorb-Quote (Hauptkennzahl) und Bestellquote (Leitplanke)
    var varianten = document.getElementById("statistik-varianten");
    varianten.textContent = "";
    [["A", "wie bisher"], ["B", "ohne „Frage zum Paket?“"]].forEach(function (v) {
      var w = (s.je_variante && s.je_variante[v[0]]) || { besuche: 0, warenkorb: 0, bestellung: 0 };
      var tr = el("tr");
      var th = el("th", { scope: "row" });
      th.appendChild(el("span", { "class": "admin-name" }, "Variante " + v[0]));
      th.appendChild(el("span", { "class": "admin-art" }, v[1]));
      tr.appendChild(th);
      tr.appendChild(el("td", { "data-label": "Besuche" }, ganz.format(w.besuche)));
      tr.appendChild(el("td", { "data-label": "Warenkorb-Quote" }, anteil(w.warenkorb, w.besuche) + " (" + w.warenkorb + ")"));
      tr.appendChild(el("td", { "data-label": "Bestellquote" }, anteil(w.bestellung, w.besuche) + " (" + w.bestellung + ")"));
      varianten.appendChild(tr);
    });
    melde(statistikMeldung, s.besuche ? "Zeitraum: letzte " + s.tage + " Tage." : "Im Zeitraum wurden noch keine Besuche gezählt.");
  };

  var ladeStatistik = function () {
    statistikGeladen = true;
    melde(statistikMeldung, "Statistik wird geladen …");
    return db.rpc("statistik", { tage: statistikTage }).then(function (antwort) {
      if (antwort.error || !antwort.data) { melde(statistikMeldung, "Die Statistik konnte nicht geladen werden.", true); return; }
      zeigeStatistik(antwort.data);
    }, function () { melde(statistikMeldung, "Keine Verbindung zur Datenbank.", true); });
  };

  document.querySelectorAll(".zeitraum button[data-tage]").forEach(function (b) {
    b.addEventListener("click", function () {
      statistikTage = parseInt(b.getAttribute("data-tage"), 10);
      document.querySelectorAll(".zeitraum button[data-tage]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      ladeStatistik();
    });
  });

  /* Tabs: Klick oder Pfeiltasten (links, rechts, Pos1, Ende) wechseln den Bereich */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.admin-tabs [role="tab"]'));
  var waehleTab = function (tab, fokus) {
    tabs.forEach(function (t) {
      var an = t === tab;
      t.setAttribute("aria-selected", an ? "true" : "false");
      t.tabIndex = an ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !an;
    });
    if (fokus) tab.focus();
    if (tab.id === "tab-statistik" && !statistikGeladen) ladeStatistik();
  };
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { waehleTab(t, false); });
    t.addEventListener("keydown", function (e) {
      var ziel = { ArrowRight: tabs[(i + 1) % tabs.length], ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length], Home: tabs[0], End: tabs[tabs.length - 1] }[e.key];
      if (!ziel) return;
      e.preventDefault();
      waehleTab(ziel, true);
    });
  });

  /* Start: angemeldet? Admin? Erst dann Daten laden */
  db.auth.getUser().then(function (u) {
    var benutzer = u.data && u.data.user;
    if (!benutzer) { sperren("Diese Seite ist nur für Admins. Bitte melden Sie sich an."); return; }
    return db.from("profiles").select("rolle").eq("id", benutzer.id).maybeSingle().then(function (profil) {
      if (profil.error || !profil.data || profil.data.rolle !== "admin") { sperren("Diese Seite ist nur für Admins. Ihr Konto hat die Rolle Kunde."); return; }
      return db.from("produkt").select("produkt_id, art, kurzname, preis_cent, aktiv").then(function (antwort) {
        if (antwort.error) { sperren("Die Produkte konnten nicht geladen werden."); return; }
        hinweis.hidden = true;
        keinZugriff.hidden = true;
        verwaltung.hidden = false;
        zeigeProdukte(antwort.data);
        return zeigeKonten();
      });
    });
  }).catch(function () { sperren("Die Datenbank ist gerade nicht erreichbar."); });
})();
