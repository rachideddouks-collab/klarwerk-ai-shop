/* Klarwerk AI · Verwaltung (admin.html): Produkte (Preis, im Shop) ändern, Kundenkonten ansehen.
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
  var db = window.supabase.createClient(zugang.url, zugang.key);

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
