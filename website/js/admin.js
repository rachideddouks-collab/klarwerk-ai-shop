/* Klarwerk AI · Verwaltung (admin.html): Produkte (Preis, im Shop) ändern, Kundenkonten ansehen, Statistik,
   Chat (Kosten, Tokens, Fehler aus chat_protokoll) und Anfragen aus dem Chat (Status ändern).
   Fünf Tabs; Statistik, Chat und Anfragen laden erst beim ersten Öffnen ihres Tabs.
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

  /* Chat (Tag 54, Teil C): Zeilen aus chat_protokoll, nur für Admins (RLS) und ohne frage und antwort (Spaltenrecht).
     Jede Spalte wird einzeln genannt: select * lehnt die Datenbank wegen des Spaltenrechts ab. Zusammengezählt wird hier. */
  var CHAT_SPALTEN = "erfasst_am, gespraech_id, anweisung_version, status, fehlercode, tokens_ein, tokens_aus, kosten_usd, antwortzeit_ms";
  var CHAT_HOECHSTENS = 1000; // so viele Zeilen liefert die Data API höchstens auf einmal
  var chatMeldung = document.getElementById("chat-meldung");
  var chatTage = 7;
  var chatGeladen = false;
  var dollar = new Intl.NumberFormat("de-DE", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4 });
  var tagFormat = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
  var zeitFormat = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  var tagSchluessel = function (iso) { var t = new Date(iso); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); };

  var zeile = function (ziel, kopf, zellen) {
    var tr = el("tr");
    tr.appendChild(el("th", { scope: "row" }, kopf));
    zellen.forEach(function (z) { tr.appendChild(el("td", { "data-label": z[0] }, z[1])); });
    ziel.appendChild(tr);
  };

  var zeigeChat = function (zeilen) {
    var gespraeche = {}, kosten = 0, mitKosten = 0, fehler = 0, zeitSumme = 0, zeitAnzahl = 0;
    var jeTag = {}, jeFehler = {}, jeVersion = {};
    zeilen.forEach(function (z) {
      gespraeche[z.gespraech_id] = true;
      var k = Number(z.kosten_usd) || 0;
      if (z.kosten_usd !== null) { kosten += k; mitKosten++; }
      if (z.status !== "ok") fehler++;
      if (z.status === "ok") { zeitSumme += z.antwortzeit_ms; zeitAnzahl++; }
      var t = tagSchluessel(z.erfasst_am);
      var tag = jeTag[t] || (jeTag[t] = { datum: new Date(z.erfasst_am), antworten: 0, ein: 0, aus: 0, kosten: 0 });
      tag.antworten++; tag.ein += z.tokens_ein || 0; tag.aus += z.tokens_aus || 0; tag.kosten += k;
      if (z.fehlercode) jeFehler[z.fehlercode] = (jeFehler[z.fehlercode] || 0) + 1;
      var v = jeVersion[z.anweisung_version] || (jeVersion[z.anweisung_version] = { antworten: 0, mitTokens: 0, ein: 0, kosten: 0 });
      v.antworten++; v.kosten += k;
      if (z.tokens_ein !== null) { v.mitTokens++; v.ein += z.tokens_ein; }
    });
    var anzahl = zeilen.length;

    var kennzahlen = document.getElementById("chat-kennzahlen");
    kennzahlen.textContent = "";
    [
      ["Antworten", ganz.format(anzahl), "alle Anfragen an den Chat"],
      ["Gespräche", ganz.format(Object.keys(gespraeche).length), anzahl ? prozent.format(anzahl / Object.keys(gespraeche).length) + " Antworten je Gespräch" : ""],
      ["Kosten", dollar.format(kosten), "laut Tokens, Haiku-Preise"],
      ["Kosten je Antwort", mitKosten ? dollar.format(kosten / mitKosten) : "–", mitKosten + " Antworten mit Kosten"],
      ["Fehlerquote", anteil(fehler, anzahl), fehler + " von " + anzahl + " abgelehnt oder Fehler"],
      ["Antwortzeit", zeitAnzahl ? ganz.format(Math.round(zeitSumme / zeitAnzahl)) + " ms" : "–", "Durchschnitt erfolgreicher Antworten"]
    ].forEach(function (k) {
      var li = el("li", { "class": "kennzahl" });
      li.appendChild(el("span", { "class": "kennzahl-name" }, k[0]));
      li.appendChild(el("span", { "class": "kennzahl-wert" }, k[1]));
      if (k[2]) li.appendChild(el("span", { "class": "kennzahl-basis" }, k[2]));
      kennzahlen.appendChild(li);
    });

    var tage = document.getElementById("chat-tage");
    tage.textContent = "";
    Object.keys(jeTag).sort().reverse().forEach(function (t) {
      var w = jeTag[t];
      zeile(tage, tagFormat.format(w.datum), [["Antworten", ganz.format(w.antworten)], ["Tokens rein", ganz.format(w.ein)], ["Tokens raus", ganz.format(w.aus)], ["Kosten", dollar.format(w.kosten)]]);
    });

    var fehlerListe = document.getElementById("chat-fehler");
    fehlerListe.textContent = "";
    var codes = Object.keys(jeFehler).sort(function (a, b) { return jeFehler[b] - jeFehler[a]; });
    if (!codes.length) zeile(fehlerListe, "keine", [["Anzahl", "0"]]);
    codes.forEach(function (c) { zeile(fehlerListe, c, [["Anzahl", ganz.format(jeFehler[c])]]); });

    var versionen = document.getElementById("chat-versionen");
    versionen.textContent = "";
    Object.keys(jeVersion).sort().reverse().forEach(function (n) {
      var w = jeVersion[n];
      zeile(versionen, n, [["Antworten", ganz.format(w.antworten)], ["Tokens rein je Antwort", w.mitTokens ? ganz.format(Math.round(w.ein / w.mitTokens)) : "–"], ["Kosten je Antwort", w.antworten ? dollar.format(w.kosten / w.antworten) : "–"]]);
    });

    melde(chatMeldung, !anzahl ? "Im Zeitraum gab es keine Anfragen an den Chat."
      : anzahl >= CHAT_HOECHSTENS ? "Zeitraum: letzte " + chatTage + " Tage. Angezeigt werden nur die neuesten " + ganz.format(CHAT_HOECHSTENS) + " Antworten."
      : "Zeitraum: letzte " + chatTage + " Tage.");
  };

  var ladeChat = function () {
    chatGeladen = true;
    melde(chatMeldung, "Chat-Protokoll wird geladen …");
    var ab = new Date(Date.now() - chatTage * 86400000).toISOString();
    return db.from("chat_protokoll").select(CHAT_SPALTEN).gte("erfasst_am", ab).order("erfasst_am", { ascending: false }).limit(CHAT_HOECHSTENS)
      .then(function (antwort) {
        if (antwort.error || !antwort.data) { melde(chatMeldung, "Das Chat-Protokoll konnte nicht geladen werden.", true); return; }
        zeigeChat(antwort.data);
      }, function () { melde(chatMeldung, "Keine Verbindung zur Datenbank.", true); });
  };

  document.querySelectorAll(".zeitraum button[data-chat-tage]").forEach(function (b) {
    b.addEventListener("click", function () {
      chatTage = parseInt(b.getAttribute("data-chat-tage"), 10);
      document.querySelectorAll(".zeitraum button[data-chat-tage]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      ladeChat();
    });
  });

  /* Anfragen (Tag 54, Teil C): kontaktanfrage lesen; ändern darf der Admin nur den Status (Spaltenrecht plus RLS) */
  var anfragenListe = document.getElementById("anfragen-liste");
  var anfragenMeldung = document.getElementById("anfragen-meldung");
  var anfragenGeladen = false;
  var STATUS = { offen: "Offen", erledigt: "Erledigt" };

  var anfrageZeile = function (a) {
    var tr = el("tr", { "data-anfrage": a.anfrage_id });
    tr.appendChild(el("th", { scope: "row" }, zeitFormat.format(new Date(a.erfasst_am))));
    var tdName = el("td", { "data-label": "Name und E-Mail" });
    var person = el("span", { "class": "anfrage-person" }); // ein Block, damit die Karte bis 700 px Name und E-Mail zusammen rechts zeigt
    person.appendChild(el("span", { "class": "admin-name" }, a.name));
    person.appendChild(el("span", { "class": "admin-art" }, a.email));
    tdName.appendChild(person);
    tr.appendChild(tdName);
    tr.appendChild(el("td", { "data-label": "Anliegen", "class": "anfrage-text" }, a.anliegen));
    tr.appendChild(el("td", { "data-label": "Status", "class": "anfrage-status" }, STATUS[a.status] || a.status));
    var tdKnopf = el("td", { "data-label": "", "class": "anfrage-knoepfe" });
    var neu = a.status === "offen" ? "erledigt" : "offen";
    tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-status": neu, "aria-label": (neu === "erledigt" ? "Als erledigt markieren: " : "Wieder öffnen: ") + a.name },
      neu === "erledigt" ? "Erledigt" : "Wieder öffnen"));
    tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-vorschlag": a.anfrage_id, "aria-label": "Antwortvorschlag erstellen: " + a.name }, "Antwortvorschlag"));
    tr.appendChild(tdKnopf);
    return tr;
  };

  var zeigeAnfragenZahl = function () {
    var alle = anfragenListe.querySelectorAll("tr[data-anfrage]").length;
    var offen = anfragenListe.querySelectorAll('button[data-status="erledigt"]').length;
    document.getElementById("anfragen-titelzeile").textContent = "Kontaktanfragen: " + alle + " insgesamt, davon " + offen + " offen";
  };

  var ladeAnfragen = function () {
    anfragenGeladen = true;
    melde(anfragenMeldung, "Anfragen werden geladen …");
    return db.from("kontaktanfrage").select("anfrage_id, erfasst_am, name, email, anliegen, status").order("erfasst_am", { ascending: false }).limit(500)
      .then(function (antwort) {
        if (antwort.error || !antwort.data) { melde(anfragenMeldung, "Die Anfragen konnten nicht geladen werden.", true); return; }
        anfragenListe.textContent = "";
        antwort.data.forEach(function (a) { anfragenListe.appendChild(anfrageZeile(a)); });
        zeigeAnfragenZahl();
        melde(anfragenMeldung, antwort.data.length ? "" : "Noch keine Anfragen.");
      }, function () { melde(anfragenMeldung, "Keine Verbindung zur Datenbank.", true); });
  };

  /* Antwortvorschlag (Tag 54, Bonus 2): Die Funktion chat schreibt mit Claude einen Entwurf. Sie prüft selbst über
     das Login-Token und RLS, dass hier ein Admin fragt. Der Entwurf steht nur auf der Seite und wird nicht gespeichert;
     gesendet wird nichts, zum Versenden kopiert ihn der Admin in sein E-Mail-Programm. */
  var FUNKTION = zugang.url.replace(/\/+$/, "") + "/functions/v1/chat";

  var zeigeEntwurf = function (tr, name, text) {
    var id = tr.getAttribute("data-anfrage");
    var alt = anfragenListe.querySelector('tr[data-entwurf="' + id + '"]');
    if (alt) alt.parentNode.removeChild(alt);
    var zeileEntwurf = el("tr", { "class": "anfrage-entwurf", "data-entwurf": id });
    var td = el("td", { colspan: "5", "data-label": "" });
    var feldId = "entwurf-" + id;
    td.appendChild(el("label", { "for": feldId, "class": "entwurf-titel" }, "Antwortvorschlag für " + name + " (Entwurf)"));
    var feld = el("textarea", { id: feldId, rows: "10", "aria-describedby": feldId + "-hinweis" });
    feld.value = text;
    td.appendChild(feld);
    td.appendChild(el("p", { id: feldId + "-hinweis", "class": "entwurf-hinweis" },
      "Von der KI geschrieben: Bitte prüfen und anpassen, Lücken in [eckigen Klammern] füllen. Gesendet wird nichts; zum Versenden kopieren Sie den Text in Ihr E-Mail-Programm. Der Entwurf wird nicht gespeichert."));
    var knoepfe = el("div", { "class": "entwurf-knoepfe" });
    knoepfe.appendChild(el("button", { type: "button", "class": "btn", "data-kopieren": id }, "Text kopieren"));
    knoepfe.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-schliessen": id }, "Schließen"));
    td.appendChild(knoepfe);
    zeileEntwurf.appendChild(td);
    tr.parentNode.insertBefore(zeileEntwurf, tr.nextSibling);
    feld.focus();
  };

  var holeVorschlag = function (knopf) {
    var tr = knopf.closest("tr");
    var name = tr.querySelector(".admin-name").textContent;
    knopf.disabled = true;
    melde(anfragenMeldung, "Antwortvorschlag für " + name + " wird geschrieben …");
    db.auth.getSession().then(function (s) {
      var token = s.data && s.data.session && s.data.session.access_token;
      if (!token) throw new Error("kein Login");
      return fetch(FUNKTION, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ typ: "vorschlag", anfrage_id: parseInt(knopf.getAttribute("data-vorschlag"), 10) })
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (e) {
      knopf.disabled = false;
      if (!e.ok || typeof e.j.vorschlag !== "string") { melde(anfragenMeldung, e.j.fehler || "Der Vorschlag konnte nicht erstellt werden.", true); return; }
      melde(anfragenMeldung, "Antwortvorschlag für " + name + " erstellt. Bitte prüfen, bevor Sie ihn verwenden.");
      zeigeEntwurf(tr, name, e.j.vorschlag);
    }).catch(function () {
      knopf.disabled = false;
      melde(anfragenMeldung, "Keine Verbindung zum Chat-Dienst. Bitte melden Sie sich neu an und versuchen Sie es erneut.", true);
    });
  };

  anfragenListe.addEventListener("click", function (e) {
    var vorschlag = e.target.closest("button[data-vorschlag]");
    if (vorschlag) { holeVorschlag(vorschlag); return; }
    var kopieren = e.target.closest("button[data-kopieren]");
    if (kopieren) {
      var feld = document.getElementById("entwurf-" + kopieren.getAttribute("data-kopieren"));
      var fertig = function () { melde(anfragenMeldung, "Entwurf kopiert."); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(feld.value).then(fertig, function () { feld.select(); melde(anfragenMeldung, "Bitte mit Strg+C kopieren, der Text ist markiert."); });
      } else { feld.select(); melde(anfragenMeldung, "Bitte mit Strg+C kopieren, der Text ist markiert."); }
      return;
    }
    var schliessen = e.target.closest("button[data-schliessen]");
    if (schliessen) {
      var id = schliessen.getAttribute("data-schliessen");
      var zeileEntwurf = anfragenListe.querySelector('tr[data-entwurf="' + id + '"]');
      zeileEntwurf.parentNode.removeChild(zeileEntwurf);
      var ziel = anfragenListe.querySelector('tr[data-anfrage="' + id + '"] button[data-vorschlag]');
      if (ziel) ziel.focus();
      return;
    }
    var knopf = e.target.closest("button[data-status]");
    if (!knopf) return;
    var tr = knopf.closest("tr");
    var id = parseInt(tr.getAttribute("data-anfrage"), 10);
    var name = tr.querySelector(".admin-name").textContent;
    knopf.disabled = true;
    melde(anfragenMeldung, "Anfrage von " + name + " wird gespeichert …");
    db.from("kontaktanfrage").update({ status: knopf.getAttribute("data-status") }).eq("anfrage_id", id)
      .select("anfrage_id, erfasst_am, name, email, anliegen, status")
      .then(function (antwort) {
        knopf.disabled = false;
        if (antwort.error) { melde(anfragenMeldung, "Nicht gespeichert. Die Datenbank hat die Änderung abgelehnt.", true); return; }
        // RLS ohne passende Regel ändert still nichts: deshalb Zeilen zählen
        if (!antwort.data || antwort.data.length !== 1) { melde(anfragenMeldung, "Nicht gespeichert, es wurde keine Zeile geändert. Fehlen Admin-Rechte?", true); return; }
        var neu = anfrageZeile(antwort.data[0]);
        tr.parentNode.replaceChild(neu, tr);
        neu.querySelector("button").focus();
        zeigeAnfragenZahl();
        melde(anfragenMeldung, "Anfrage von " + name + ": " + STATUS[antwort.data[0].status] + ".");
      }, function () { knopf.disabled = false; melde(anfragenMeldung, "Keine Verbindung zur Datenbank.", true); });
  });

  /* Inhalte (Tag 56): Mini-CMS für faq und aktionsbanner. Beide Tabellen lesen alle (RLS zeigt Besuchern nur
     Veröffentlichtes); hier zeigt der Admin auch Entwürfe und pflegt sie: anlegen, ändern, löschen. */
  var INHALTE_STATUS = { entwurf: "Entwurf", veroeffentlicht: "Veröffentlicht" };
  var inhalteGeladen = false;
  var statusAuswahl = function (aktuell, beschriftung) {
    var s = el("select", { "class": "admin-status", "aria-label": "Status: " + beschriftung });
    ["entwurf", "veroeffentlicht"].forEach(function (wert) {
      var opt = el("option", { value: wert }, INHALTE_STATUS[wert]);
      if (wert === aktuell) opt.setAttribute("selected", "selected");
      s.appendChild(opt);
    });
    return s;
  };
  var isoZuLocal = function (iso) {
    var d = new Date(iso);
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  };

  /* FAQ */
  var faqListe = document.getElementById("faq-liste");
  var faqMeldung = document.getElementById("faq-meldung");

  var faqZeile = function (f) {
    var tr = el("tr", { "data-faq": f.faq_id });
    var tdFrage = el("td", { "data-label": "Frage" });
    var frage = el("input", { type: "text", "class": "admin-frage", maxlength: "200", "aria-label": "Frage" });
    frage.value = f.frage;
    tdFrage.appendChild(frage); tr.appendChild(tdFrage);

    var tdAntwort = el("td", { "data-label": "Antwort" });
    var antwort = el("textarea", { "class": "admin-antwort", "aria-label": "Antwort: " + f.frage });
    antwort.value = f.antwort;
    tdAntwort.appendChild(antwort); tr.appendChild(tdAntwort);

    var tdReihe = el("td", { "data-label": "Reihenfolge" });
    var reihe = el("input", { type: "number", step: "1", "class": "admin-reihenfolge", "aria-label": "Reihenfolge: " + f.frage });
    reihe.value = f.reihenfolge;
    tdReihe.appendChild(reihe); tr.appendChild(tdReihe);

    var tdKondition = el("td", { "data-label": "Zahlung, Rücktritt, Kündigung" });
    var labelK = el("label", { "class": "admin-schalter" });
    var kondition = el("input", { type: "checkbox", "class": "admin-kondition" });
    kondition.checked = !!f.ist_kondition;
    labelK.appendChild(kondition);
    labelK.appendChild(el("span", {}, "ja"));
    labelK.appendChild(el("span", { "class": "sr-nur" }, ": " + f.frage));
    tdKondition.appendChild(labelK); tr.appendChild(tdKondition);

    var tdStatus = el("td", { "data-label": "Status" });
    tdStatus.appendChild(statusAuswahl(f.status, f.frage)); tr.appendChild(tdStatus);

    var tdKnopf = el("td", { "data-label": "" });
    tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-faq-speichern": f.faq_id, "aria-label": "Speichern: " + f.frage }, "Speichern"));
    tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-faq-loeschen": f.faq_id, "aria-label": "Löschen: " + f.frage }, "Löschen"));
    tr.appendChild(tdKnopf);
    return tr;
  };

  var ladeFaq = function () {
    melde(faqMeldung, "Fragen werden geladen …");
    return db.from("faq").select("faq_id, frage, antwort, reihenfolge, ist_kondition, status").order("reihenfolge", { ascending: true })
      .then(function (antwort) {
        if (antwort.error) { melde(faqMeldung, "Die Fragen konnten nicht geladen werden.", true); return; }
        faqListe.textContent = "";
        antwort.data.forEach(function (f) { faqListe.appendChild(faqZeile(f)); });
        melde(faqMeldung, antwort.data.length ? "" : "Noch keine Fragen.");
      }, function () { melde(faqMeldung, "Keine Verbindung zur Datenbank.", true); });
  };

  faqListe.addEventListener("click", function (e) {
    var loeschen = e.target.closest("button[data-faq-loeschen]");
    if (loeschen) {
      var trL = loeschen.closest("tr");
      var frageTextL = trL.querySelector(".admin-frage").value;
      if (!window.confirm("Frage wirklich löschen: " + frageTextL + "?")) return;
      loeschen.disabled = true;
      melde(faqMeldung, "Wird gelöscht …");
      db.from("faq").delete().eq("faq_id", parseInt(loeschen.getAttribute("data-faq-loeschen"), 10)).select("faq_id")
        .then(function (antwort) {
          if (antwort.error || !antwort.data || antwort.data.length !== 1) { loeschen.disabled = false; melde(faqMeldung, "Nicht gelöscht, es wurde keine Zeile geändert. Fehlen Admin-Rechte?", true); return; }
          trL.parentNode.removeChild(trL);
          melde(faqMeldung, "Frage gelöscht.");
        }, function () { loeschen.disabled = false; melde(faqMeldung, "Keine Verbindung zur Datenbank.", true); });
      return;
    }
    var speichern = e.target.closest("button[data-faq-speichern]");
    if (!speichern) return;
    var tr = speichern.closest("tr");
    var frage = tr.querySelector(".admin-frage").value.trim();
    var antwortText = tr.querySelector(".admin-antwort").value.trim();
    if (!frage || !antwortText) { melde(faqMeldung, "Frage und Antwort dürfen nicht leer sein.", true); return; }
    var reihenfolge = parseInt(tr.querySelector(".admin-reihenfolge").value, 10) || 0;
    var istKondition = tr.querySelector(".admin-kondition").checked;
    var status = tr.querySelector(".admin-status").value;
    speichern.disabled = true;
    melde(faqMeldung, frage + " wird gespeichert …");
    db.from("faq").update({ frage: frage, antwort: antwortText, reihenfolge: reihenfolge, ist_kondition: istKondition, status: status })
      .eq("faq_id", parseInt(speichern.getAttribute("data-faq-speichern"), 10)).select("faq_id")
      .then(function (antwort) {
        speichern.disabled = false;
        if (antwort.error) { melde(faqMeldung, frage + ": nicht gespeichert. Die Datenbank hat die Änderung abgelehnt.", true); return; }
        if (!antwort.data || antwort.data.length !== 1) { melde(faqMeldung, frage + ": nicht gespeichert, es wurde keine Zeile geändert. Fehlen Admin-Rechte?", true); return; }
        melde(faqMeldung, frage + " gespeichert.");
      }, function () { speichern.disabled = false; melde(faqMeldung, frage + ": keine Verbindung zur Datenbank.", true); });
  });

  document.getElementById("faq-neu-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var frage = document.getElementById("faq-neu-frage");
    var antwort = document.getElementById("faq-neu-antwort");
    var reihenfolge = document.getElementById("faq-neu-reihenfolge");
    if (!frage.value.trim() || !antwort.value.trim()) { melde(faqMeldung, "Frage und Antwort dürfen nicht leer sein.", true); return; }
    melde(faqMeldung, "Frage wird angelegt …");
    db.from("faq").insert({ frage: frage.value.trim(), antwort: antwort.value.trim(), reihenfolge: parseInt(reihenfolge.value, 10) || 0 })
      .select("faq_id, frage, antwort, reihenfolge, ist_kondition, status")
      .then(function (antwortDb) {
        if (antwortDb.error || !antwortDb.data || antwortDb.data.length !== 1) { melde(faqMeldung, "Nicht angelegt. Fehlen Admin-Rechte?", true); return; }
        faqListe.appendChild(faqZeile(antwortDb.data[0]));
        frage.value = ""; antwort.value = ""; reihenfolge.value = "0";
        melde(faqMeldung, "Frage angelegt (als Entwurf).");
      }, function () { melde(faqMeldung, "Keine Verbindung zur Datenbank.", true); });
  });

  /* Aktionsbanner */
  var bannerListe = document.getElementById("banner-liste");
  var bannerMeldung = document.getElementById("banner-meldung");

  var bannerZeile = function (b) {
    var tr = el("tr", { "data-banner": b.banner_id });
    var tdText = el("td", { "data-label": "Text" });
    var text = el("input", { type: "text", "class": "admin-banner-text", maxlength: "200", "aria-label": "Text" });
    text.value = b.text;
    tdText.appendChild(text); tr.appendChild(tdText);

    var tdLink = el("td", { "data-label": "Link" });
    var link = el("input", { type: "text", "class": "admin-banner-link", "aria-label": "Link: " + b.text });
    link.value = b.link || "";
    tdLink.appendChild(link); tr.appendChild(tdLink);

    var tdVon = el("td", { "data-label": "Sichtbar von" });
    var von = el("input", { type: "datetime-local", "class": "admin-banner-von", "aria-label": "Sichtbar von: " + b.text });
    von.value = isoZuLocal(b.sichtbar_von);
    tdVon.appendChild(von); tr.appendChild(tdVon);

    var tdBis = el("td", { "data-label": "Sichtbar bis" });
    var bis = el("input", { type: "datetime-local", "class": "admin-banner-bis", "aria-label": "Sichtbar bis: " + b.text });
    bis.value = isoZuLocal(b.sichtbar_bis);
    tdBis.appendChild(bis); tr.appendChild(tdBis);

    var tdStatus = el("td", { "data-label": "Status" });
    tdStatus.appendChild(statusAuswahl(b.status, b.text)); tr.appendChild(tdStatus);

    var tdKnopf = el("td", { "data-label": "" });
    tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-banner-speichern": b.banner_id, "aria-label": "Speichern: " + b.text }, "Speichern"));
    tdKnopf.appendChild(el("button", { type: "button", "class": "btn btn-zweit", "data-banner-loeschen": b.banner_id, "aria-label": "Löschen: " + b.text }, "Löschen"));
    tr.appendChild(tdKnopf);
    return tr;
  };

  var ladeBanner = function () {
    melde(bannerMeldung, "Banner werden geladen …");
    return db.from("aktionsbanner").select("banner_id, text, link, sichtbar_von, sichtbar_bis, status").order("sichtbar_von", { ascending: false })
      .then(function (antwort) {
        if (antwort.error) { melde(bannerMeldung, "Die Banner konnten nicht geladen werden.", true); return; }
        bannerListe.textContent = "";
        antwort.data.forEach(function (b) { bannerListe.appendChild(bannerZeile(b)); });
        melde(bannerMeldung, antwort.data.length ? "" : "Noch keine Banner.");
      }, function () { melde(bannerMeldung, "Keine Verbindung zur Datenbank.", true); });
  };

  bannerListe.addEventListener("click", function (e) {
    var loeschen = e.target.closest("button[data-banner-loeschen]");
    if (loeschen) {
      var trL = loeschen.closest("tr");
      var textL = trL.querySelector(".admin-banner-text").value;
      if (!window.confirm("Banner wirklich löschen: " + textL + "?")) return;
      loeschen.disabled = true;
      melde(bannerMeldung, "Wird gelöscht …");
      db.from("aktionsbanner").delete().eq("banner_id", parseInt(loeschen.getAttribute("data-banner-loeschen"), 10)).select("banner_id")
        .then(function (antwort) {
          if (antwort.error || !antwort.data || antwort.data.length !== 1) { loeschen.disabled = false; melde(bannerMeldung, "Nicht gelöscht, es wurde keine Zeile geändert. Fehlen Admin-Rechte?", true); return; }
          trL.parentNode.removeChild(trL);
          melde(bannerMeldung, "Banner gelöscht.");
        }, function () { loeschen.disabled = false; melde(bannerMeldung, "Keine Verbindung zur Datenbank.", true); });
      return;
    }
    var speichern = e.target.closest("button[data-banner-speichern]");
    if (!speichern) return;
    var tr = speichern.closest("tr");
    var text = tr.querySelector(".admin-banner-text").value.trim();
    var link = tr.querySelector(".admin-banner-link").value.trim();
    var vonFeld = tr.querySelector(".admin-banner-von");
    var bisFeld = tr.querySelector(".admin-banner-bis");
    if (!text) { melde(bannerMeldung, "Text darf nicht leer sein.", true); return; }
    if (!vonFeld.value || !bisFeld.value) { melde(bannerMeldung, "Bitte Sichtbar von und bis ausfüllen.", true); return; }
    var von = new Date(vonFeld.value), bis = new Date(bisFeld.value);
    if (bis <= von) { melde(bannerMeldung, "„Sichtbar bis“ muss nach „Sichtbar von“ liegen.", true); return; }
    speichern.disabled = true;
    melde(bannerMeldung, text + " wird gespeichert …");
    db.from("aktionsbanner").update({
      text: text, link: link || null, sichtbar_von: von.toISOString(), sichtbar_bis: bis.toISOString(),
      status: tr.querySelector(".admin-status").value
    }).eq("banner_id", parseInt(speichern.getAttribute("data-banner-speichern"), 10)).select("banner_id")
      .then(function (antwort) {
        speichern.disabled = false;
        if (antwort.error) { melde(bannerMeldung, text + ": nicht gespeichert. Die Datenbank hat die Änderung abgelehnt.", true); return; }
        if (!antwort.data || antwort.data.length !== 1) { melde(bannerMeldung, text + ": nicht gespeichert, es wurde keine Zeile geändert. Fehlen Admin-Rechte?", true); return; }
        melde(bannerMeldung, text + " gespeichert.");
      }, function () { speichern.disabled = false; melde(bannerMeldung, text + ": keine Verbindung zur Datenbank.", true); });
  });

  document.getElementById("banner-neu-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = document.getElementById("banner-neu-text");
    var link = document.getElementById("banner-neu-link");
    var vonFeld = document.getElementById("banner-neu-von");
    var bisFeld = document.getElementById("banner-neu-bis");
    if (!text.value.trim()) { melde(bannerMeldung, "Text darf nicht leer sein.", true); return; }
    if (!vonFeld.value || !bisFeld.value) { melde(bannerMeldung, "Bitte Sichtbar von und bis ausfüllen.", true); return; }
    var von = new Date(vonFeld.value), bis = new Date(bisFeld.value);
    if (bis <= von) { melde(bannerMeldung, "„Sichtbar bis“ muss nach „Sichtbar von“ liegen.", true); return; }
    melde(bannerMeldung, "Banner wird angelegt …");
    db.from("aktionsbanner").insert({ text: text.value.trim(), link: link.value.trim() || null, sichtbar_von: von.toISOString(), sichtbar_bis: bis.toISOString() })
      .select("banner_id, text, link, sichtbar_von, sichtbar_bis, status")
      .then(function (antwort) {
        if (antwort.error || !antwort.data || antwort.data.length !== 1) { melde(bannerMeldung, "Nicht angelegt. Fehlen Admin-Rechte?", true); return; }
        bannerListe.appendChild(bannerZeile(antwort.data[0]));
        text.value = ""; link.value = ""; vonFeld.value = ""; bisFeld.value = "";
        melde(bannerMeldung, "Banner angelegt (als Entwurf).");
      }, function () { melde(bannerMeldung, "Keine Verbindung zur Datenbank.", true); });
  });

  var ladeInhalte = function () {
    inhalteGeladen = true;
    return Promise.all([ladeFaq(), ladeBanner()]);
  };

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
    if (tab.id === "tab-chat" && !chatGeladen) ladeChat();
    if (tab.id === "tab-anfragen" && !anfragenGeladen) ladeAnfragen();
    if (tab.id === "tab-inhalte" && !inhalteGeladen) ladeInhalte();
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
