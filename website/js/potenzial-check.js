/* Klarwerk AI · Angebot KI-Startworkshop (orientierung/potenzial-check.html)
   Kurzanfrage: Pflichtfelder prüfen und einen E-Mail-Entwurf öffnen oder den Text kopieren. Nichts wird automatisch übertragen.
   Beim Drucken werden alle Details aufgeklappt. Läuft nur, wenn es das Formular #anfrage-form gibt. */
(function () {
  var form = document.getElementById("anfrage-form");
  if (!form) return;

  var msg = document.getElementById("meldung");
  function melde(t, fehler) { msg.textContent = t; msg.className = fehler ? "fehler" : ""; }
  function v(id) { return (document.getElementById(id).value || "").trim(); }

  // Ausdruck: alle Details sichtbar, danach wieder wie vorher
  var offen = [];
  window.addEventListener("beforeprint", function () {
    offen = [];
    document.querySelectorAll(".doc details").forEach(function (d) { offen.push(d.open); d.open = true; });
  });
  window.addEventListener("afterprint", function () {
    document.querySelectorAll(".doc details").forEach(function (d, i) { d.open = offen[i]; });
  });

  // Pflichtfelder prüfen; true, wenn alles ausgefüllt ist
  function gueltig() {
    if (form.reportValidity()) return true;
    melde("Bitte füllen Sie alle Pflichtfelder (*) aus.", true);
    return false;
  }
  function anfrageText() {
    var fmt = form.querySelector("input[name=Format]:checked");
    return "Anfrage: KI-Startworkshop (Demo, alle Angaben erfunden)\n" +
      "Festpreis 1.290,00 EUR netto zzgl. MwSt.\n\n" +
      "Firma: " + v("firma") + "\nAnsprechperson: " + v("person") + "\nE-Mail: " + v("mail") +
      "\nWorkshop-Format: " + (fmt ? fmt.value : "") + "\nWunschzeitraum: " + v("zeitraum") +
      "\nAnmerkungen: " + v("anm") + "\n";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!gueltig()) return;
    melde("Ihr E-Mail-Programm öffnet einen Entwurf mit Ihren Angaben. Demo: Die Adresse ist erfunden, die E-Mail kommt nicht an. Öffnet sich nichts, nutzen Sie „Text kopieren“.");
    location.href = "mailto:kontakt@klarwerk-ai.example?subject=" + encodeURIComponent("Anfrage KI-Startworkshop: " + v("firma")) + "&body=" + encodeURIComponent(anfrageText());
  });

  document.getElementById("anfrage-kopieren").addEventListener("click", function () {
    if (!gueltig()) return;
    var fehlgeschlagen = function () { melde("Kopieren ist in diesem Browser nicht möglich.", true); };
    if (!navigator.clipboard) { fehlgeschlagen(); return; }
    navigator.clipboard.writeText(anfrageText()).then(function () { melde("Anfragetext kopiert. Sie können ihn in eine E-Mail einfügen."); }, fehlgeschlagen);
  });
})();
