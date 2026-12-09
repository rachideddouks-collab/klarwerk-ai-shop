/* Klarwerk AI · Chat-Assistent (alle Seiten außer Verwaltung) (09.12.2026)
   Knopf „Chat“ unten rechts öffnet ein Fenster. Fragen gehen an die Funktion „chat“ bei Supabase
   (supabase/functions/chat/index.ts); nur sie kennt den Claude-Schlüssel und die Systemanweisung.
   Vor der ersten Frage steht der KI-Hinweis. Der Verlauf liegt nur im Speicher dieser Seite:
   Nach dem Neuladen beginnt ein neues Gespräch. Antworten werden nur als Text angezeigt.
   Regeln, Begrüßung und Schnellfragen: docs/chatbot-regeln.md. */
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

  var kopf = el("div", { "class": "chat-kopf" });
  var titelBox = el("div");
  titelBox.appendChild(el("p", { id: "chat-titel", "class": "chat-titel" }, "Klarwerk-Assistent"));
  titelBox.appendChild(el("p", { "class": "chat-untertitel" }, "KI-Assistent"));
  var schliessen = el("button", { type: "button", "class": "chat-schliessen", "aria-label": "Chat schließen" });
  schliessen.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20">' +
    '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
  kopf.appendChild(titelBox);
  kopf.appendChild(schliessen);

  // KI-Hinweis vor der ersten Frage (KI-Verordnung Art. 50; Datenschutz)
  var hinweis = el("p", { "class": "chat-hinweis", id: "chat-hinweis" },
    "Sie chatten mit einer KI. Antworten können Fehler enthalten. Bitte geben Sie keine persönlichen Daten ein. " +
    "Wir speichern den Chat 30 Tage, E-Mail-Adressen und Telefonnummern ersetzt. ");
  var dsLink = document.querySelector('footer a[href$="datenschutz.html"]');
  if (dsLink) hinweis.appendChild(el("a", { href: dsLink.getAttribute("href") + "#chat" }, "Datenschutz"));

  var liste = el("div", { "class": "chat-verlauf", role: "log", "aria-live": "polite", "aria-label": "Chatverlauf" });
  liste.appendChild(el("p", { "class": "chat-nachricht chat-assistent" }, BEGRUESSUNG));

  var schnell = el("div", { "class": "chat-schnell", role: "group", "aria-label": "Schnellfragen" });
  SCHNELLFRAGEN.forEach(function (f) {
    schnell.appendChild(el("button", { type: "button", "class": "btn btn-zweit" }, f));
  });

  var formular = el("form", { "class": "chat-formular", novalidate: "" });
  var label = el("label", { "for": "chat-eingabe", "class": "chat-label" }, "Ihre Frage");
  var eingabe = el("textarea", { id: "chat-eingabe", name: "frage", rows: "2", maxlength: String(MAX_ZEICHEN),
    "aria-describedby": "chat-zaehler chat-hinweis" });
  var fuss = el("div", { "class": "chat-fuss" });
  var zaehler = el("span", { id: "chat-zaehler", "class": "chat-zaehler" }, "0 / " + MAX_ZEICHEN);
  var senden = el("button", { type: "submit", "class": "btn" }, "Senden");
  fuss.appendChild(zaehler);
  fuss.appendChild(senden);
  formular.appendChild(label);
  formular.appendChild(eingabe);
  formular.appendChild(fuss);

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

  eingabe.addEventListener("input", function () {
    zaehler.textContent = eingabe.value.length + " / " + MAX_ZEICHEN;
  });
  // Enter sendet, Umschalt + Enter macht eine neue Zeile
  eingabe.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); frage(eingabe.value); }
  });
  formular.addEventListener("submit", function (e) { e.preventDefault(); frage(eingabe.value); });
  schnell.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) frage(b.textContent);
  });

  function zeige(text, klasse) {
    var p = el("p", { "class": "chat-nachricht " + klasse }, text);   // nur Text, nie HTML
    liste.appendChild(p);
    inhalt.scrollTop = inhalt.scrollHeight;
    return p;
  }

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
    verlauf.push({ rolle: "user", text: text });

    // Nur die letzten 10 Nachrichten gehen mit; der Ausschnitt beginnt immer mit einer Frage
    var auszug = verlauf.slice(-MAX_NACHRICHTEN);
    if (auszug[0].rolle !== "user") auszug = auszug.slice(1);

    wartet = true;
    senden.disabled = true;
    eingabe.setAttribute("aria-busy", "true");
    var platzhalter = zeige("Antwort wird geschrieben …", "chat-assistent chat-wartet");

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
  }
})();
