/* Klarwerk AI · Angebot KI-Startworkshop (orientierung/potenzial-check.html)
   Kurzanfrage: Pflichtfelder prüfen und melden, dass nichts versendet wird (Demo).
   Beim Drucken werden alle Details aufgeklappt. Läuft nur, wenn es das Formular #anfrage-form gibt. */
(function () {
  var form = document.getElementById("anfrage-form");
  if (!form) return;

  var msg = document.getElementById("meldung");
  function melde(t, fehler) { msg.textContent = t; msg.className = fehler ? "fehler" : ""; }

  // Ausdruck: alle Details sichtbar, danach wieder wie vorher
  var offen = [];
  window.addEventListener("beforeprint", function () {
    offen = [];
    document.querySelectorAll(".doc details").forEach(function (d) { offen.push(d.open); d.open = true; });
  });
  window.addEventListener("afterprint", function () {
    document.querySelectorAll(".doc details").forEach(function (d, i) { d.open = offen[i]; });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) { melde("Bitte füllen Sie alle Pflichtfelder (*) aus.", true); return; }
    melde("Demo: Ihre Angaben sind vollständig, es wurde nichts versendet.");
  });
})();
