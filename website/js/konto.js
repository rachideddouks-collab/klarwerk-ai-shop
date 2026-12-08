/* Klarwerk AI · Konto-Seite (konto.html): Registrieren, Anmelden, Mein Konto (Adresse ändern, Abmelden).
   Login über Supabase Auth; die Anmeldung speichert supabase-js im Browser (localStorage).
   Das Profil legt die Datenbank beim Registrieren selbst an (Trigger in supabase/schema.sql);
   ändern darf man nur Name und Adresse, nicht Rolle oder E-Mail (Spaltenrechte und RLS).
   Läuft nur, wenn die Elemente der Konto-Seite vorhanden sind. */
(function () {
  "use strict";

  var hinweis = document.getElementById("konto-hinweis");
  var abgemeldet = document.getElementById("abgemeldet");
  var angemeldet = document.getElementById("angemeldet");
  if (!hinweis || !abgemeldet || !angemeldet) return;

  var zugang = window.KLARWERK_SUPABASE;
  if (!window.supabase || !zugang || !zugang.url || !zugang.key) {
    hinweis.textContent = "Die Anmeldung ist gerade nicht erreichbar. Bitte versuchen Sie es später erneut.";
    return;
  }
  var db = window.KLARWERK_DB || window.supabase.createClient(zugang.url, zugang.key); // gemeinsamer Zugang aus app.js
  var LAENDER = { DE: "Deutschland", AT: "Österreich", CH: "Schweiz", LI: "Liechtenstein", LU: "Luxemburg" };

  // Fehlermeldungen von Supabase auf Deutsch (Codes laut Supabase-Dokumentation, sonst allgemeiner Text)
  var uebersetze = function (fehler) {
    var code = (fehler && (fehler.code || "")) + "";
    var text = (fehler && fehler.message ? fehler.message : "") + "";
    if (code === "invalid_credentials" || /invalid login credentials/i.test(text)) return "E-Mail oder Passwort ist falsch.";
    if (code === "email_not_confirmed") return "Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse über den Link in der E-Mail.";
    if (code === "user_already_exists" || code === "email_exists" || /already registered/i.test(text)) return "Für diese E-Mail-Adresse gibt es schon ein Konto. Bitte melden Sie sich an.";
    if (code === "weak_password") return "Das Passwort ist zu schwach. Bitte mindestens 8 Zeichen verwenden.";
    if (code === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(text)) return "Diese E-Mail-Adresse wird nicht akzeptiert. Bitte prüfen Sie die Eingabe.";
    if (/rate limit/i.test(code + text)) return "Zu viele Versuche in kurzer Zeit. Bitte warten Sie einen Moment.";
    if (code === "signup_disabled") return "Registrieren ist zurzeit nicht möglich.";
    if (/fetch|network/i.test(text)) return "Keine Verbindung zur Datenbank. Bitte versuchen Sie es später erneut.";
    return "Das hat nicht geklappt. Bitte versuchen Sie es später erneut.";
  };

  var melde = function (ziel, text, istFehler) {
    ziel.textContent = text;
    ziel.classList.toggle("fehler", !!istFehler);
  };
  var sperre = function (form, an) {
    form.querySelectorAll("button, input, select").forEach(function (e) { e.disabled = an; });
  };
  var wert = function (form, name) { return (form.elements[name].value || "").trim(); };
  var mailOk = function (m) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m); };

  // Kopf: Link heißt „Mein Konto“ oder „Anmelden“ (app.js setzt ihn beim Laden, hier nach An- und Abmelden)
  var setzeKopf = function (an) {
    document.querySelectorAll("[data-konto-text]").forEach(function (e) { e.textContent = an ? "Mein Konto" : "Anmelden"; });
  };

  /* Anzeige: abgemeldet (zwei Formulare) oder angemeldet (Mein Konto) */
  var zeigeAbgemeldet = function () {
    hinweis.hidden = true;
    angemeldet.hidden = true;
    abgemeldet.hidden = false;
    setzeKopf(false);
  };

  var formAdresse = document.getElementById("form-adresse");
  var adMeldung = document.getElementById("ad-meldung");

  var zeigeAngemeldet = function (benutzer) {
    hinweis.hidden = true;
    abgemeldet.hidden = true;
    angemeldet.hidden = false;
    setzeKopf(true);
    document.getElementById("k-mail").textContent = benutzer.email || "";
    return db.from("profiles").select("vorname, nachname, strasse, plz, ort, land, rolle").eq("id", benutzer.id).maybeSingle()
      .then(function (antwort) {
        var p = antwort.data;
        if (antwort.error || !p) { melde(adMeldung, "Ihr Profil konnte nicht geladen werden. Bitte laden Sie die Seite neu.", true); return; }
        var name = [p.vorname, p.nachname].filter(Boolean).join(" ");
        document.getElementById("k-name").textContent = name || "(kein Name hinterlegt)";
        document.getElementById("k-rolle").textContent = p.rolle === "admin" ? "Admin" : "Kunde";
        document.getElementById("k-admin").hidden = p.rolle !== "admin";
        formAdresse.elements.strasse.value = p.strasse || "";
        formAdresse.elements.plz.value = p.plz || "";
        formAdresse.elements.ort.value = p.ort || "";
        var land = formAdresse.elements.land;
        if (p.land && !LAENDER[p.land]) { // Land aus der Datenbank, das nicht in der Liste steht, trotzdem anzeigen
          var o = document.createElement("option");
          o.value = p.land; o.textContent = p.land;
          land.appendChild(o);
        }
        land.value = p.land || "DE";
      });
  };

  /* Anmelden */
  var formAnmelden = document.getElementById("form-anmelden");
  var anmMeldung = document.getElementById("anm-meldung");
  formAnmelden.addEventListener("submit", function (e) {
    e.preventDefault();
    var mail = wert(formAnmelden, "email");
    var pass = formAnmelden.elements.passwort.value;
    if (!mailOk(mail) || !pass) { melde(anmMeldung, "Bitte geben Sie E-Mail-Adresse und Passwort ein.", true); return; }
    melde(anmMeldung, "Sie werden angemeldet …");
    sperre(formAnmelden, true);
    db.auth.signInWithPassword({ email: mail, password: pass }).then(function (antwort) {
      sperre(formAnmelden, false);
      if (antwort.error) { melde(anmMeldung, uebersetze(antwort.error), true); return; }
      formAnmelden.reset();
      melde(anmMeldung, "");
      zeigeAngemeldet(antwort.data.user).then(function () { document.getElementById("daten-titel").focus(); });
    }, function (f) { sperre(formAnmelden, false); melde(anmMeldung, uebersetze(f), true); });
  });

  /* Registrieren: Vorname und Nachname gehen als Registrierungsangaben mit, das Profil legt der Trigger an.
     Seit 08.12.2026 abgeschaltet: konto.html hat kein Formular mehr, dann läuft dieser Teil nicht. */
  var formReg = document.getElementById("form-registrieren");
  var regMeldung = document.getElementById("reg-meldung");
  if (formReg) formReg.addEventListener("submit", function (e) {
    e.preventDefault();
    var vorname = wert(formReg, "vorname");
    var nachname = wert(formReg, "nachname");
    var mail = wert(formReg, "email");
    var pass = formReg.elements.passwort.value;
    var fehlt = [];
    if (!vorname) fehlt.push("Vorname");
    if (!nachname) fehlt.push("Nachname");
    if (!mailOk(mail)) fehlt.push("gültige E-Mail-Adresse");
    if (fehlt.length) { melde(regMeldung, "Bitte ergänzen Sie: " + fehlt.join(", ") + ".", true); return; }
    if (pass.length < 8) { melde(regMeldung, "Das Passwort braucht mindestens 8 Zeichen.", true); formReg.elements.passwort.focus(); return; }
    melde(regMeldung, "Ihr Konto wird angelegt …");
    sperre(formReg, true);
    db.auth.signUp({ email: mail, password: pass, options: { data: { vorname: vorname, nachname: nachname } } }).then(function (antwort) {
      sperre(formReg, false);
      if (antwort.error) { melde(regMeldung, uebersetze(antwort.error), true); return; }
      formReg.reset();
      if (antwort.data.session) { // Bestätigung per E-Mail ist aus: direkt angemeldet
        melde(regMeldung, "");
        zeigeAngemeldet(antwort.data.user).then(function () { document.getElementById("daten-titel").focus(); });
      } else {
        melde(regMeldung, "Fast geschafft: Bitte bestätigen Sie Ihre E-Mail-Adresse über den Link in der E-Mail. Danach können Sie sich anmelden.");
      }
    }, function (f) { sperre(formReg, false); melde(regMeldung, uebersetze(f), true); });
  });

  /* Adresse speichern: prüft, ob die Datenbank wirklich eine Zeile geändert hat */
  formAdresse.addEventListener("submit", function (e) {
    e.preventDefault();
    var daten = {
      strasse: wert(formAdresse, "strasse") || null,
      plz: wert(formAdresse, "plz") || null,
      ort: wert(formAdresse, "ort") || null,
      land: formAdresse.elements.land.value
    };
    melde(adMeldung, "Wird gespeichert …");
    sperre(formAdresse, true);
    db.auth.getUser().then(function (u) {
      var benutzer = u.data && u.data.user;
      if (!benutzer) { sperre(formAdresse, false); zeigeAbgemeldet(); return; }
      return db.from("profiles").update(daten).eq("id", benutzer.id).select("id").then(function (antwort) {
        sperre(formAdresse, false);
        if (antwort.error) { melde(adMeldung, "Die Adresse wurde nicht gespeichert. Bitte prüfen Sie die Eingaben.", true); return; }
        if (!antwort.data || antwort.data.length !== 1) { melde(adMeldung, "Die Adresse wurde nicht gespeichert (keine Zeile geändert).", true); return; }
        melde(adMeldung, "Adresse gespeichert.");
      });
    }).catch(function (f) { sperre(formAdresse, false); melde(adMeldung, uebersetze(f), true); });
  });

  /* Abmelden */
  document.getElementById("abmelden").addEventListener("click", function () {
    db.auth.signOut().then(function () {
      zeigeAbgemeldet();
      document.getElementById("anmelden-titel").focus();
    });
  });

  // Überschriften als Ziel für den Fokus nach Wechsel der Ansicht
  ["anmelden-titel", "daten-titel"].forEach(function (id) { document.getElementById(id).setAttribute("tabindex", "-1"); });

  /* Start: gespeicherte Anmeldung prüfen (getUser fragt den Server, ob sie noch gilt) */
  db.auth.getSession().then(function (s) {
    if (!s.data.session) { zeigeAbgemeldet(); return; }
    return db.auth.getUser().then(function (u) {
      if (u.data && u.data.user) return zeigeAngemeldet(u.data.user);
      zeigeAbgemeldet();
    });
  }).catch(function () {
    hinweis.textContent = "Die Anmeldung ist gerade nicht erreichbar. Bitte versuchen Sie es später erneut.";
  });
})();
