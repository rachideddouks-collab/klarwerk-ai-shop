/* Klarwerk AI · Chat-Assistent (alle Seiten außer Verwaltung) (09.12.2026)
   Knopf „Chat“ unten rechts öffnet ein Fenster. Fragen gehen an die Funktion „chat“ bei Supabase
   (supabase/functions/chat/index.ts); nur sie kennt den Claude-Schlüssel und die Systemanweisung.
   Vor der ersten Frage steht der KI-Hinweis. Der Verlauf liegt nur im Speicher dieser Seite:
   Nach dem Neuladen beginnt ein neues Gespräch. Antworten werden nur als Text angezeigt.
   Regeln, Begrüßung und Schnellfragen: docs/chatbot-regeln.md.
   Seit 11.12.2026 (Tag 54): Antwortet der Assistent mit aktion „kontaktformular“ oder wählt man
   „Mit einem Menschen sprechen“, erscheint eine Formular-Karte im Verlauf. Gespeichert wird die Anfrage
   (über dieselbe Funktion, Tabelle kontaktanfrage) nur in der lokalen Vorschau; öffentlich zeigt die Karte
   nur die Beispieladresse.
   Seit 15.12.2026 (Tag 57): Mikrofon-Knopf neben dem Eingabefeld nutzt die Spracherkennung des Browsers
   (SpeechRecognition, siehe docs/Tag57-Plan-Sprachfunktion.md). Der erkannte Text kommt nur ins Eingabefeld,
   gesendet wird weiter per Hand; es wird kein Audio gespeichert oder an Supabase geschickt. Ohne
   Unterstützung im Browser bleibt der Knopf verborgen, Tippen funktioniert unverändert. */
(function () {
  "use strict";

  var konfig = window.KLARWERK_SUPABASE;
  if (!konfig || !konfig.url || !document.body) return;

  var ADRESSE = konfig.url.replace(/\/+$/, "") + "/functions/v1/chat";
  var MAX_ZEICHEN = 500;
  var MAX_NACHRICHTEN = 10;
  var MAX_FRAGEN = 99;
  var BEGRUESSUNG = "Guten Tag, ich bin der KI-Assistent von Klarwerk AI. Ich beantworte Fragen zu unseren Paketen, Preisen und zum Ablauf.";
  var SCHNELLFRAGEN = ["Womit sollen wir anfangen?", "Was kosten die Pakete?", "Wie läuft ein Projekt ab?"];
  var TEXT_FEHLER = "Der Chat ist gerade nicht verfügbar. Bitte versuchen Sie es später erneut.";
  var TEXT_MENSCH = "Mit einem Menschen sprechen";
  // Anfragen speichern nur in der lokalen Vorschau (wie das Bestellen); die Funktion prüft es ebenfalls
  var KONTAKT_AKTIV = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  var MAX_ANLIEGEN = 1000;

  var verlauf = [];      // { rolle: "user" | "assistant", text }
  var frageNr = 0;
  var wartet = false;
  var gespraechId = neueId();

  function neueId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  function el(tag, attribute, text) {
    var e = document.createElement(tag);
    Object.keys(attribute || {}).forEach(function (k) { e.setAttribute(k, attribute[k]); });
    if (text) e.textContent = text;
    return e;
  }

  /* ---------- Aufbau ---------- */

  var knopf = el("button", { type: "button", "class": "chat-knopf", "aria-expanded": "false", "aria-controls": "chat-fenster" });
  knopf.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20">' +
    '<path d="M4 4h16v12H8l-4 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  knopf.appendChild(el("span", {}, "Chat"));

  var fenster = el("div", { id: "chat-fenster", "class": "chat-fenster", role: "dialog", "aria-labelledby": "chat-titel" });
  fenster.hidden = true;

  // Klarwerk-Zeichen (aus dem Logo, ohne Rahmen) für Kopf und Antworten
  function zeichen(groesse) {
    return '<svg aria-hidden="true" focusable="false" viewBox="0 0 34 34" width="' + groesse + '" height="' + groesse + '">' +
      '<path d="M9 24V10m0 7l7-7m-7 7l7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="24" cy="17" r="3.2" fill="currentColor"/></svg>';
  }

  var kopf = el("div", { "class": "chat-kopf" });
  var marke = el("span", { "class": "chat-marke" });
  marke.innerHTML = zeichen(20);
  var titelBox = el("div", { "class": "chat-titelbox" });
  titelBox.appendChild(el("p", { id: "chat-titel", "class": "chat-titel" }, "Klarwerk-Assistent"));
  titelBox.appendChild(el("p", { "class": "chat-untertitel" }, "KI-Assistent für Pakete, Preise und Ablauf"));
  var schliessen = el("button", { type: "button", "class": "chat-schliessen", "aria-label": "Chat schließen" });
  schliessen.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20">' +
    '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
  kopf.appendChild(marke);
  kopf.appendChild(titelBox);
  kopf.appendChild(schliessen);

  // KI-Hinweis vor der ersten Frage (KI-Verordnung Art. 50; Datenschutz)
  var hinweis = el("div", { "class": "chat-hinweis" });
  hinweis.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18">' +
    '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var hinweisText = el("p", { id: "chat-hinweis" },
    "Sie chatten mit einer KI, Antworten können Fehler enthalten. Bitte keine persönlichen Daten eingeben. " +
    "Bei der Spracheingabe kann Ihr Browser Ihre Stimme an seinen Anbieter senden. Der Chat wird 30 Tage gespeichert. ");
  var dsLink = document.querySelector('footer a[href$="datenschutz.html"]');
  if (dsLink) hinweisText.appendChild(el("a", { href: dsLink.getAttribute("href") + "#chat" }, "Datenschutz"));
  hinweis.appendChild(hinweisText);

  var liste = el("div", { "class": "chat-verlauf", role: "log", "aria-live": "polite", "aria-label": "Chatverlauf" });

  var schnell = el("div", { "class": "chat-schnell", role: "group", "aria-labelledby": "chat-schnell-titel" });
  schnell.appendChild(el("p", { id: "chat-schnell-titel", "class": "chat-schnell-titel" }, "Häufige Fragen"));
  SCHNELLFRAGEN.forEach(function (f) {
    schnell.appendChild(el("button", { type: "button", "class": "chat-vorschlag" }, f));
  });
  // Fester Weg zum Team: öffnet das Formular direkt, ohne Claude zu fragen
  schnell.appendChild(el("button", { type: "button", "class": "chat-vorschlag", "data-kontakt": "" }, TEXT_MENSCH));

  var formular = el("form", { "class": "chat-formular", novalidate: "" });
  var label = el("label", { "for": "chat-eingabe", "class": "chat-label" }, "Ihre Frage");
  var eingabe = el("textarea", { id: "chat-eingabe", name: "frage", rows: "1", maxlength: String(MAX_ZEICHEN),
    placeholder: "Ihre Frage …", "aria-describedby": "chat-zaehler chat-hinweis" });
  var senden = el("button", { type: "submit", "class": "btn" }, "Senden");
  senden.insertAdjacentHTML("beforeend", '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18">' +
    '<path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  // Spracheingabe: nutzt nur die eingebaute Spracherkennung des Browsers, kein Fremddienst (Tag 57)
  var SpracherkennungKlasse = window.SpeechRecognition || window.webkitSpeechRecognition;
  var mikrofon = el("button", { type: "button", "class": "chat-mikrofon", "aria-label": "Frage einsprechen" });
  mikrofon.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18">' +
    '<path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Z" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M6 11v1a6 6 0 0 0 12 0v-1M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  if (SpracherkennungKlasse) {
    var erkennung = new SpracherkennungKlasse();
    erkennung.lang = "de-DE";
    erkennung.interimResults = false;
    var hoert = false;
    erkennung.addEventListener("result", function (e) {
      var text = e.results[0][0].transcript;
      eingabe.value = (eingabe.value ? eingabe.value + " " : "") + text;
      eingabe.dispatchEvent(new Event("input"));
      eingabe.focus();
    });
    erkennung.addEventListener("end", function () { hoert = false; mikrofon.classList.remove("chat-mikrofon-aktiv"); });
    erkennung.addEventListener("error", function () { hoert = false; mikrofon.classList.remove("chat-mikrofon-aktiv"); });
    mikrofon.addEventListener("click", function () {
      if (hoert) { erkennung.stop(); return; }
      hoert = true;
      mikrofon.classList.add("chat-mikrofon-aktiv");
      erkennung.start();
    });
  } else {
    mikrofon.hidden = true;
  }
  var zeile = el("div", { "class": "chat-eingabezeile" });
  zeile.appendChild(eingabe);
  zeile.appendChild(mikrofon);
  zeile.appendChild(senden);
  var zaehler = el("p", { id: "chat-zaehler", "class": "chat-zaehler" }, "0 / " + MAX_ZEICHEN);
  formular.appendChild(label);
  formular.appendChild(zeile);
  formular.appendChild(zaehler);

  // Hinweis, Verlauf und Schnellfragen scrollen gemeinsam; Kopf und Eingabe bleiben immer sichtbar
  var inhalt = el("div", { "class": "chat-inhalt" });
  inhalt.appendChild(hinweis);
  inhalt.appendChild(liste);
  inhalt.appendChild(schnell);
  fenster.appendChild(kopf);
  fenster.appendChild(inhalt);
  fenster.appendChild(formular);
  document.body.appendChild(knopf);
  document.body.appendChild(fenster);

  /* ---------- Öffnen und Schließen ---------- */

  function oeffnen() {
    fenster.hidden = false;
    knopf.hidden = true;
    knopf.setAttribute("aria-expanded", "true");
    eingabe.focus();
  }
  function schliesse() {
    fenster.hidden = true;
    knopf.hidden = false;
    knopf.setAttribute("aria-expanded", "false");
    knopf.focus();
  }
  knopf.addEventListener("click", oeffnen);
  schliessen.addEventListener("click", schliesse);
  fenster.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); schliesse(); }
  });

  /* ---------- Statistik-Banner nicht verdecken ----------
     Das Banner klebt unten (sticky). Solange es zu sehen ist, rücken Knopf und Fenster darüber. */
  var wurzel = document.documentElement;
  function lage() {
    var banner = document.querySelector(".einwilligung");
    var abstand = 0;
    if (banner) {
      var oben = banner.getBoundingClientRect().top;
      abstand = Math.max(0, Math.min(window.innerHeight, window.innerHeight - oben));
    }
    wurzel.style.setProperty("--chat-unten", Math.round(abstand) + "px");
  }
  lage();
  window.addEventListener("scroll", lage, { passive: true });
  window.addEventListener("resize", lage);
  new MutationObserver(lage).observe(document.body, { childList: true });

  /* ---------- Eingabe ---------- */

  // Das Feld wächst mit dem Text bis 140 px, danach scrollt es
  function feldHoehe() {
    eingabe.style.height = "";
    var h = Math.min(eingabe.scrollHeight + 2, 140);
    eingabe.style.height = h + "px";
    eingabe.style.overflowY = eingabe.scrollHeight + 2 > 140 ? "auto" : "hidden";
  }
  eingabe.addEventListener("input", function () {
    zaehler.textContent = eingabe.value.length + " / " + MAX_ZEICHEN;
    feldHoehe();
  });
  // Enter sendet, Umschalt + Enter macht eine neue Zeile
  eingabe.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); frage(eingabe.value); }
  });
  formular.addEventListener("submit", function (e) { e.preventDefault(); frage(eingabe.value); });
  schnell.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-kontakt")) { schnell.hidden = true; zeigeKontakt(true); return; }
    frage(b.textContent);
  });

  // Nachricht anzeigen, nur als Text, nie als HTML. Antworten stehen mit dem Klarwerk-Zeichen in einer Zeile.
  function zeige(text, klasse) {
    var p = el("p", { "class": "chat-nachricht " + klasse }, text);
    if (/chat-assistent/.test(klasse)) {
      var reihe = el("div", { "class": "chat-reihe" });
      var bild = el("span", { "class": "chat-bild" });
      bild.innerHTML = zeichen(16);
      reihe.appendChild(bild);
      reihe.appendChild(p);
      liste.appendChild(reihe);
    } else {
      liste.appendChild(p);
    }
    inhalt.scrollTop = inhalt.scrollHeight;
    return p;
  }
  zeige(BEGRUESSUNG, "chat-assistent");

  function frage(text) {
    text = (text || "").trim();
    if (wartet || !text) return;
    if (text.length > MAX_ZEICHEN) { zeige("Bitte stellen Sie Ihre Frage mit höchstens 500 Zeichen.", "chat-system"); return; }
    if (frageNr >= MAX_FRAGEN) { zeige("Dieses Gespräch ist sehr lang. Bitte laden Sie die Seite neu.", "chat-system"); return; }

    frageNr += 1;
    schnell.hidden = true;
    zeige(text, "chat-nutzer");
    eingabe.value = "";
    zaehler.textContent = "0 / " + MAX_ZEICHEN;
    feldHoehe();
    verlauf.push({ rolle: "user", text: text });

    // Nur die letzten 10 Nachrichten gehen mit; der Ausschnitt beginnt immer mit einer Frage
    var auszug = verlauf.slice(-MAX_NACHRICHTEN);
    if (auszug[0].rolle !== "user") auszug = auszug.slice(1);

    wartet = true;
    senden.disabled = true;
    eingabe.setAttribute("aria-busy", "true");
    // Drei Punkte als Wartezeichen; Bildschirmleser hören den Text
    var platzhalter = zeige("", "chat-assistent chat-wartet");
    platzhalter.innerHTML = '<span class="chat-punkt"></span><span class="chat-punkt"></span><span class="chat-punkt"></span>' +
      '<span class="sr-nur">Antwort wird geschrieben</span>';

    var abbruch = new AbortController();
    var uhr = setTimeout(function () { abbruch.abort(); }, 35000);

    fetch(ADRESSE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gespraech_id: gespraechId,
        frage_nr: frageNr,
        seite: location.pathname.slice(0, 200),
        geraet: window.matchMedia("(max-width: 860px)").matches ? "handy" : "desktop",
        nachrichten: auszug
      }),
      signal: abbruch.signal
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, daten: d }; });
      })
      .then(function (e) {
        if (e.ok && typeof e.daten.antwort === "string") {
          platzhalter.textContent = e.daten.antwort;
          platzhalter.classList.remove("chat-wartet");
          verlauf.push({ rolle: "assistant", text: e.daten.antwort });
          if (e.daten.aktion === "kontaktformular") zeigeKontakt(true);   // nur dieser feste Wert zählt
        } else {
          fehler(platzhalter, typeof e.daten.fehler === "string" ? e.daten.fehler : TEXT_FEHLER);
        }
      })
      .catch(function () { fehler(platzhalter, TEXT_FEHLER); })
      .then(function () {
        clearTimeout(uhr);
        wartet = false;
        senden.disabled = false;
        eingabe.removeAttribute("aria-busy");
        inhalt.scrollTop = inhalt.scrollHeight;
      });
  }

  // Unbeantwortete Frage aus dem Verlauf nehmen, damit Frage und Antwort sich weiter abwechseln
  function fehler(platzhalter, text) {
    verlauf.pop();
    platzhalter.textContent = text;
    platzhalter.className = "chat-nachricht chat-system";
    var reihe = platzhalter.parentNode;   // Hinweis ohne Klarwerk-Zeichen, über die ganze Breite
    if (reihe && reihe.className === "chat-reihe") reihe.parentNode.replaceChild(platzhalter, reihe);
  }

  /* ---------- Kontaktformular als Karte im Verlauf ---------- */

  var karte = null;   // höchstens eine Karte zur Zeit

  function zeigeKontakt(fokus) {
    if (karte && karte.isConnected) {
      if (fokus) { var erstes = karte.querySelector("input, a"); if (erstes) erstes.focus(); }
      return;
    }
    var reihe = el("div", { "class": "chat-reihe chat-reihe-karte" });
    var bild = el("span", { "class": "chat-bild" });
    bild.innerHTML = zeichen(16);
    karte = el("div", { "class": "chat-karte", role: "group", "aria-labelledby": "kontakt-titel" });
    karte.appendChild(el("p", { id: "kontakt-titel", "class": "chat-karte-titel" }, "Anfrage an unser Team"));
    reihe.appendChild(bild);
    reihe.appendChild(karte);

    if (!KONTAKT_AKTIV) {
      // Öffentliche Vorführung: nichts wird gespeichert, nur die Beispieladresse
      karte.appendChild(el("p", { "class": "chat-karte-text" },
        "In der öffentlichen Vorführung werden Anfragen nicht gespeichert. Unser Team erreichen Sie unter " +
        "kontakt@klarwerk-ai.example (Beispieladresse, Anfragen werden nicht versendet)."));
      liste.appendChild(reihe);
      inhalt.scrollTop = inhalt.scrollHeight;
      return;
    }

    var form = el("form", { "class": "chat-kontakt", novalidate: "" });
    form.appendChild(el("p", { "class": "chat-karte-text" },
      "Wir antworten werktags innerhalb eines Arbeitstags. Bitte verwenden Sie nur erfundene Angaben."));

    function feld(id, beschriftung, eingabeEl) {
      var gruppe = el("div", { "class": "chat-feld" });
      gruppe.appendChild(el("label", { "for": id }, beschriftung));
      gruppe.appendChild(eingabeEl);
      var fehlerText = el("p", { id: id + "-fehler", "class": "chat-feldfehler" });
      fehlerText.hidden = true;
      gruppe.appendChild(fehlerText);
      form.appendChild(gruppe);
      return gruppe;
    }
    var name = el("input", { id: "kontakt-name", name: "name", type: "text", autocomplete: "name", maxlength: "100", required: "" });
    var email = el("input", { id: "kontakt-email", name: "email", type: "email", autocomplete: "email", maxlength: "200", required: "" });
    var anliegen = el("textarea", { id: "kontakt-anliegen", name: "anliegen", rows: "4", maxlength: String(MAX_ANLIEGEN), required: "",
      "aria-describedby": "kontakt-zaehler" });
    feld("kontakt-name", "Name", name);
    feld("kontakt-email", "E-Mail", email);
    var gruppeAnliegen = feld("kontakt-anliegen", "Ihr Anliegen", anliegen);
    var zaehlerAnliegen = el("p", { id: "kontakt-zaehler", "class": "chat-zaehler" }, "0 / " + MAX_ANLIEGEN);
    gruppeAnliegen.insertBefore(zaehlerAnliegen, gruppeAnliegen.lastChild);
    anliegen.addEventListener("input", function () { zaehlerAnliegen.textContent = anliegen.value.length + " / " + MAX_ANLIEGEN; });

    var zweck = el("p", { "class": "chat-karte-klein" },
      "Wir nutzen Ihre Angaben nur, um Ihre Anfrage zu beantworten, und löschen sie nach 30 Tagen. ");
    var ds = document.querySelector('footer a[href$="datenschutz.html"]');
    if (ds) zweck.appendChild(el("a", { href: ds.getAttribute("href") + "#anfragen" }, "Datenschutz"));
    form.appendChild(zweck);

    var meldung = el("p", { "class": "chat-feldfehler", role: "alert" });
    meldung.hidden = true;
    form.appendChild(meldung);

    var knoepfe = el("div", { "class": "chat-karte-knoepfe" });
    var absenden = el("button", { type: "submit", "class": "btn" }, "Anfrage senden");
    var abbrechen = el("button", { type: "button", "class": "btn btn-zweit" }, "Abbrechen");
    knoepfe.appendChild(absenden);
    knoepfe.appendChild(abbrechen);
    form.appendChild(knoepfe);
    karte.appendChild(form);
    liste.appendChild(reihe);
    inhalt.scrollTop = inhalt.scrollHeight;
    if (fokus) name.focus();

    abbrechen.addEventListener("click", function () {
      reihe.remove();
      karte = null;
      eingabe.focus();
    });

    function setzeFehler(feldEl, text) {
      var f = document.getElementById(feldEl.id + "-fehler");
      f.textContent = text || "";
      f.hidden = !text;
      if (text) {
        feldEl.setAttribute("aria-invalid", "true");
        feldEl.setAttribute("aria-describedby", (feldEl === anliegen ? "kontakt-zaehler " : "") + f.id);
      } else {
        feldEl.removeAttribute("aria-invalid");
        if (feldEl === anliegen) feldEl.setAttribute("aria-describedby", "kontakt-zaehler"); else feldEl.removeAttribute("aria-describedby");
      }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (absenden.disabled) return;
      var werte = { name: name.value.trim(), email: email.value.trim(), anliegen: anliegen.value.trim() };
      // Gleiche Prüfung wie in der Funktion; die Funktion prüft trotzdem selbst
      var fehlerListe = {
        name: werte.name.length < 2 ? "Bitte geben Sie Ihren Namen an (2 bis 100 Zeichen)." : "",
        email: !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(werte.email) ? "Bitte geben Sie eine gültige E-Mail-Adresse an." : "",
        anliegen: werte.anliegen.length < 10 ? "Bitte beschreiben Sie Ihr Anliegen (10 bis 1000 Zeichen)." : ""
      };
      zeigeFeldfehler(fehlerListe);
      if (fehlerListe.name || fehlerListe.email || fehlerListe.anliegen) return;

      absenden.disabled = true;
      absenden.textContent = "Wird gesendet …";
      meldung.hidden = true;
      fetch(ADRESSE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ typ: "kontakt", gespraech_id: gespraechId, seite: location.pathname.slice(0, 200),
          name: werte.name, email: werte.email, anliegen: werte.anliegen })
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, daten: d }; });
        })
        .then(function (antwort) {
          if (antwort.ok && antwort.daten.ok) {
            // Bestätigung ersetzt die Karte
            var danke = el("p", { "class": "chat-nachricht chat-assistent" },
              "Danke, Ihre Anfrage ist eingegangen. Unser Team meldet sich per E-Mail.");
            karte.parentNode.replaceChild(danke, karte);
            karte = null;
            eingabe.focus();
            return;
          }
          if (antwort.daten.felder) zeigeFeldfehler(antwort.daten.felder);
          melde(typeof antwort.daten.fehler === "string" ? antwort.daten.fehler : TEXT_FEHLER);
        })
        .catch(function () { melde(TEXT_FEHLER); });
    });

    function zeigeFeldfehler(liste2) {
      setzeFehler(name, liste2.name);
      setzeFehler(email, liste2.email);
      setzeFehler(anliegen, liste2.anliegen);
      var erstes = liste2.name ? name : liste2.email ? email : liste2.anliegen ? anliegen : null;
      if (erstes) erstes.focus();
    }
    function melde(text) {
      meldung.textContent = text;
      meldung.hidden = false;
      absenden.disabled = false;
      absenden.textContent = "Anfrage senden";
    }
  }
})();
