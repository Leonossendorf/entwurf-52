/* Deine Hausärzte, Rheine · Entwurf. Es wird nichts gesendet und nichts gespeichert. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }

  /* ---------- Stand prüfen (Zwischenspeicher von GitHub Pages) ---------- */
  try {
    if (window.STAND && location.protocol.indexOf('http') === 0) {
      fetch('stand.txt?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
        t = (t || '').trim();
        if (t && t !== window.STAND && sessionStorage.getItem('niss-stand') !== t) {
          sessionStorage.setItem('niss-stand', t);
          location.replace(location.pathname + '?t=' + encodeURIComponent(t) + location.hash);
        }
      }).catch(function () {});
    }
  } catch (e) {}

  /* ---------- Sprechzeiten: heute, jetzt ---------- */
  // Minuten seit Mitternacht; amtliche Zeiten laut Arztsuche 116117
  var ZEITEN = { 1: [[450, 720], [840, 1080]], 2: [[450, 720], [840, 1080]], 3: [[450, 840]], 4: [[450, 720], [840, 1140]], 5: [[480, 960]], 6: [], 7: [] };
  var TAGE = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  var A0 = 420, AL = 720; // Achse 7 bis 19 Uhr

  function berlin(datum) {
    var t = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(datum).forEach(function (p) { t[p.type] = p.value; });
    var wt = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[t.weekday];
    return { wt: wt, j: +t.year, m: +t.month, t: +t.day, min: (+t.hour % 24) * 60 + +t.minute };
  }
  function ostern(j) { // Gauß, gregorianisch
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, e = Math.floor(b / 4), f = b % 4, g = Math.floor((8 * b + 13) / 25),
      h = (19 * a + b - e - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * f + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 19 * l) / 433), mo = Math.floor((h + l - 7 * m + 90) / 25), ta = (h + l - 7 * m + 33 * mo + 19) % 32;
    return new Date(Date.UTC(j, mo - 1, ta));
  }
  function feiertag(j, m, t) { // gesetzliche Feiertage in Nordrhein-Westfalen
    var fest = { '1.1': 'Neujahr', '1.5': 'Tag der Arbeit', '3.10': 'Tag der Deutschen Einheit', '1.11': 'Allerheiligen', '25.12': '1. Weihnachtstag', '26.12': '2. Weihnachtstag' };
    if (fest[t + '.' + m]) return fest[t + '.' + m];
    var o = ostern(j), heute = Date.UTC(j, m - 1, t), tage = Math.round((heute - o.getTime()) / 864e5);
    return { '-2': 'Karfreitag', '1': 'Ostermontag', '39': 'Christi Himmelfahrt', '50': 'Pfingstmontag', '60': 'Fronleichnam' }[String(tage)] || '';
  }
  function uhr(min) { var h = Math.floor(min / 60), m = min % 60; return h + (m ? ':' + (m < 10 ? '0' : '') + m : '') + '\u00a0Uhr'; }
  function bloecke(b) { return (b.wt <= 5 && !feiertag(b.j, b.m, b.t)) ? ZEITEN[b.wt] : []; }

  function lage() {
    var jetzt = new Date(), b = berlin(jetzt), bl = bloecke(b), i;
    for (i = 0; i < bl.length; i++) {
      if (b.min >= bl[i][0] && b.min < bl[i][1]) return { art: 'auf', wort: 'Jetzt geöffnet bis ' + uhr(bl[i][1]), b: b, bl: bl };
    }
    for (i = 0; i < bl.length; i++) {
      if (b.min < bl[i][0]) return { art: i ? 'pause' : 'zu', wort: (i ? 'Mittagspause, wieder ab ' : 'Heute geöffnet ab ') + uhr(bl[i][0]), b: b, bl: bl };
    }
    // nächster offener Tag
    for (i = 1; i <= 10; i++) {
      var n = berlin(new Date(jetzt.getTime() + i * 864e5)), nb = bloecke(n);
      if (nb.length) return { art: 'zu', wort: 'Jetzt geschlossen, wieder ' + (i === 1 ? 'morgen' : TAGE[n.wt]) + ' ab ' + uhr(nb[0][0]), b: b, bl: bl, fest: feiertag(b.j, b.m, b.t) };
    }
    return { art: 'zu', wort: 'Jetzt geschlossen', b: b, bl: bl };
  }
  function zeichneZeiten() {
    var l = lage(), el = $('#jetzt'), wort = $('#jetzt-wort'), linie = $('#jetzt-linie');
    if (!el) return;
    el.setAttribute('data-lage', l.art);
    wort.textContent = (l.fest ? l.fest + ': ' : '') + l.wort;
    var h = '';
    l.bl.forEach(function (x) { h += '<i style="--l:' + ((x[0] - A0) / AL * 100).toFixed(2) + '%;--b:' + ((x[1] - x[0]) / AL * 100).toFixed(2) + '%"></i>'; });
    var marke = (l.b.min >= A0 && l.b.min <= A0 + AL) ? '<b style="--l:' + ((l.b.min - A0) / AL * 100).toFixed(2) + '%"></b>' : '';
    linie.innerHTML = l.bl.length ? h + marke : '';
    $$('.tag').forEach(function (t) {
      var heute = +t.getAttribute('data-tag') === l.b.wt && !l.fest;
      t.classList.toggle('tag--heute', heute);
      var alt = $('b', t); if (alt) alt.remove();
      if (heute && marke) $('.tag__spur', t).insertAdjacentHTML('beforeend', marke);
    });
  }
  zeichneZeiten();
  setInterval(zeichneZeiten, 60000);

  /* ---------- Barrierefreiheit: Feld und Schalter ---------- */
  var hKnopf = $('#hilfen-knopf'), hFeld = $('#hilfen-feld');
  function merken() {
    var o = {}; $$('.schalter').forEach(function (s) { o[s.getAttribute('data-hilfe')] = s.getAttribute('aria-pressed') === 'true'; });
    try { localStorage.setItem('niss-hilfen', JSON.stringify(o)); } catch (e) {}
  }
  $$('.schalter').forEach(function (s) {
    var name = s.getAttribute('data-hilfe');
    function setze(an) { s.setAttribute('aria-pressed', an ? 'true' : 'false'); $('.schalter__stand', s).textContent = an ? 'An' : 'Aus'; html.classList.toggle(name, an); }
    setze(html.classList.contains(name));
    s.addEventListener('click', function () { setze(s.getAttribute('aria-pressed') !== 'true'); merken(); if (name === 'ruhig') zeigeAlles(); });
  });
  function feld(knopf, f, auf) {
    if (!knopf) return;
    knopf.setAttribute('aria-expanded', auf ? 'true' : 'false'); f.hidden = !auf;
  }
  if (hKnopf) hKnopf.addEventListener('click', function () { feld(mKnopf, mFeld, false); feld(hKnopf, hFeld, hFeld.hidden); });

  /* ---------- Menü (Klappfeld) ---------- */
  var mKnopf = $('#menue-knopf'), mFeld = $('#menue-feld');
  if (mKnopf) mKnopf.addEventListener('click', function () { feld(hKnopf, hFeld, false); feld(mKnopf, mFeld, mFeld.hidden); });
  if (mFeld) mFeld.addEventListener('click', function (e) { if (e.target.closest('a')) feld(mKnopf, mFeld, false); });
  d.addEventListener('click', function (e) {
    if (hFeld && !hFeld.hidden && !e.target.closest('.hilfen')) feld(hKnopf, hFeld, false);
    if (mFeld && !mFeld.hidden && !e.target.closest('#menue-feld,#menue-knopf')) feld(mKnopf, mFeld, false);
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (hFeld && !hFeld.hidden) { feld(hKnopf, hFeld, false); hKnopf.focus(); }
    if (mFeld && !mFeld.hidden) { feld(mKnopf, mFeld, false); mKnopf.focus(); }
  });

  /* ---------- Einblenden beim Scrollen ---------- */
  function zeigeAlles() { $$('[data-ein]').forEach(function (e) { e.classList.add('da'); }); }
  if ('IntersectionObserver' in window && !html.classList.contains('ruhig')) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-ein]').forEach(function (e) { io.observe(e); });
    setTimeout(function () { $$('[data-ein]').forEach(function (e) { if (e.getBoundingClientRect().top < innerHeight) e.classList.add('da'); }); }, 1200);
  } else { zeigeAlles(); }

  /* ---------- Leiste unten: erscheint, wenn die drei Wege aus dem Bild sind ---------- */
  var leiste = $('#leiste'), wege = $('#wege'), fuss = $('.fuss');
  if (leiste && wege && 'IntersectionObserver' in window) {
    var wegeDa = true, fussDa = false;
    var lo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.target === wege) wegeDa = e.isIntersecting || e.boundingClientRect.top > 0; else fussDa = e.isIntersecting && e.intersectionRatio > 0.5; });
      leiste.hidden = wegeDa || fussDa;
    }, { threshold: [0, 0.5] });
    lo.observe(wege); lo.observe(fuss);
  }

  /* ---------- Akkordeon: je Gruppe nur eins offen (falls der Browser name="" nicht kennt) ---------- */
  $$('details[name]').forEach(function (dt) {
    dt.addEventListener('toggle', function () {
      if (dt.open) $$('details[name="' + dt.getAttribute('name') + '"]').forEach(function (o) { if (o !== dt) o.open = false; });
    });
  });

  /* ---------- Abläufe: Rezept, Überweisung, Termin, Rückruf, Pflege ---------- */
  var dlg = $('#ablauf'); if (!dlg) return;
  var titel = $('#ablauf-titel'), rumpf = $('#ablauf-rumpf'), fussB = $('#ablauf-fuss'), senden = $('#ablauf-senden'),
    fertig = $('#fertig'), sammel = $('#fehler-sammel'), aktiv = null, oeffner = null;

  // gemeinsame Felder: wer, Geburtsdatum, Rückweg
  $$('[data-gemeinsam]').forEach(function (g) {
    var p = g.getAttribute('data-gemeinsam'), nurTel = g.hasAttribute('data-nur-tel');
    g.className = 'bogen';
    g.innerHTML =
      '<div class="feld"><label for="' + p + '-name">Vor- und Nachname</label><input id="' + p + '-name" type="text" autocomplete="name" required data-z="Name" data-fehler="Bitte tragen Sie Ihren Vor- und Nachnamen ein."></div>' +
      '<div class="feld"><label for="' + p + '-geb">Geburtsdatum</label><input id="' + p + '-geb" type="text" inputmode="numeric" autocomplete="bday" placeholder="TT.MM.JJJJ" required data-geb data-z="Geburtsdatum" aria-describedby="' + p + '-geb-h" data-fehler="Bitte tragen Sie Ihr Geburtsdatum ein, zum Beispiel 03.05.1958."><p class="hilfe" id="' + p + '-geb-h">Damit die Praxis Sie sicher zuordnen kann.</p></div>' +
      (nurTel
        ? '<div class="feld"><label for="' + p + '-kontakt">Telefonnummer für den Rückruf</label><input id="' + p + '-kontakt" type="tel" autocomplete="tel" required data-z="Telefon" data-fehler="Bitte tragen Sie die Telefonnummer ein, unter der die Praxis Sie erreicht."></div>'
        : '<fieldset class="feld"><legend>Wie erreichen wir Sie?</legend><div class="chips">' +
          '<label class="chip"><input type="radio" name="' + p + '-rueck" value="Telefon" checked><span>Telefon</span></label>' +
          '<label class="chip"><input type="radio" name="' + p + '-rueck" value="E-Mail"><span>E-Mail</span></label></div>' +
          '<div class="feld feld--eng"><label for="' + p + '-kontakt" data-rueck-etikett>Telefonnummer</label><input id="' + p + '-kontakt" type="tel" autocomplete="tel" required data-rueck-feld data-z="Telefon" data-fehler="Bitte tragen Sie ein, wie die Praxis Sie erreicht."></div></fieldset>');
  });

  // Rückweg umschalten: Telefon, Fax oder E-Mail, immer nur ein Feld
  $$('input[name$="-rueck"]').forEach(function (r) {
    r.addEventListener('change', function () {
      var fs = r.closest('fieldset'), f = $('[data-rueck-feld]', fs), et = $('[data-rueck-etikett]', fs), mail = r.value === 'E-Mail';
      et.textContent = mail ? 'E-Mail-Adresse' : (r.value === 'Fax' ? 'Faxnummer' : 'Telefonnummer');
      f.type = mail ? 'email' : 'tel'; f.setAttribute('autocomplete', mail ? 'email' : 'tel'); f.setAttribute('data-z', r.value);
      f.setAttribute('inputmode', mail ? 'email' : 'tel');
    });
  });
  // Hinweise, die zu einer Auswahl gehören
  $$('input[data-zeige]').forEach(function (r) {
    r.addEventListener('change', function () {
      $$('input[name="' + r.name + '"]').forEach(function (o) { var id = o.getAttribute('data-zeige'); if (id) $('#' + id).hidden = true; });
      var id = r.getAttribute('data-zeige'); if (id && r.checked) $('#' + id).hidden = false;
    });
  });
  // Termin: anfragen oder absagen
  function terminArt(art) {
    $$('input[name="t-art"]').forEach(function (r) { r.checked = r.value === art; });
    $$('[data-ablauf="termin"] [data-art]').forEach(function (b) { b.hidden = b.getAttribute('data-art') !== art; });
    titel.textContent = art === 'absagen' ? 'Termin absagen' : 'Termin anfragen';
    senden.textContent = art === 'absagen' ? 'Termin absagen' : 'Anfrage absenden';
  }
  $$('input[name="t-art"]').forEach(function (r) { r.addEventListener('change', function () { terminArt(r.value); raeumeFehler(); }); });
  // Rezept: weitere Medikamente
  var medMehr = $('#med-mehr');
  if (medMehr) medMehr.addEventListener('click', function () {
    var naechstes = $$('.med[hidden]')[0];
    if (naechstes) { naechstes.hidden = false; $('input', naechstes).focus(); }
    if (!$$('.med[hidden]').length) medMehr.hidden = true;
  });
  // Geburtsdatum: Punkte von selbst setzen
  d.addEventListener('input', function (e) {
    var f = e.target; if (!f.hasAttribute || !f.hasAttribute('data-geb')) return;
    if (e.inputType && e.inputType.indexOf('delete') === 0) return;
    var z = f.value.replace(/\D/g, '').slice(0, 8), a = z;
    if (z.length > 4) a = z.slice(0, 2) + '.' + z.slice(2, 4) + '.' + z.slice(4);
    else if (z.length > 2) a = z.slice(0, 2) + '.' + z.slice(2);
    if (/^[\d.]*$/.test(f.value)) f.value = a;
  });

  function auswahl(form, sel, text) {
    $$(sel + ' .chip', form).forEach(function (c) { if ($('span', c).textContent.trim() === text) $('input', c).checked = true; });
  }
  function oeffne(name, knopf) {
    var form = $('.bogen[data-ablauf="' + name + '"]'); if (!form) return;
    oeffner = knopf || d.activeElement; aktiv = form;
    $$('.bogen[data-ablauf]').forEach(function (f) { f.hidden = f !== form; });
    fertig.hidden = true; fussB.hidden = false; raeumeFehler();
    titel.textContent = form.getAttribute('data-titel');
    senden.textContent = name === 'rezept' ? 'Rezept bestellen' : (name === 'rueckruf' ? 'Rückruf erbitten' : 'Absenden');
    if (name === 'termin') {
      terminArt(knopf && knopf.getAttribute('data-art') === 'absagen' ? 'absagen' : 'anfragen');
      if (knopf && knopf.getAttribute('data-anlass')) auswahl(form, '[data-z="Anlass"]', knopf.getAttribute('data-anlass'));
      if (knopf && knopf.getAttribute('data-arzt')) auswahl(form, '[data-z="Bei wem"]', knopf.getAttribute('data-arzt'));
    }
    if (name === 'rueckruf' && knopf && knopf.getAttribute('data-thema')) auswahl(form, '[data-z="Thema"]', knopf.getAttribute('data-thema'));
    feld(mKnopf, mFeld, false); feld(hKnopf, hFeld, false);
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    rumpf.scrollTop = 0; titel.focus();
  }
  function schliesse() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  dlg.addEventListener('close', function () { if (oeffner && oeffner.focus) oeffner.focus(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) schliesse(); });
  $('#ablauf-zu').addEventListener('click', schliesse);
  $('#fertig-zu').addEventListener('click', function () {
    schliesse();
    if (aktiv) { aktiv.reset(); $$('.hinweis[id]', aktiv).forEach(function (h) { h.hidden = true; }); $$('.med', aktiv).forEach(function (m, i) { m.hidden = i > 0; }); if (medMehr) medMehr.hidden = false;
      $$('[data-rueck-feld]', aktiv).forEach(function (f) { f.type = 'tel'; f.setAttribute('data-z', 'Telefon'); $('[data-rueck-etikett]', f.closest('fieldset')).textContent = 'Telefonnummer'; }); }
  });
  d.addEventListener('click', function (e) {
    var k = e.target.closest('[data-oeffne]'); if (!k) return;
    e.preventDefault(); oeffne(k.getAttribute('data-oeffne'), k);
  });

  /* ---------- Prüfen und bestätigen ---------- */
  function sichtbar(el) { return !el.closest('[hidden]'); }
  function raeumeFehler() {
    $$('.fehler', dlg).forEach(function (f) { f.remove(); });
    $$('[aria-invalid]', dlg).forEach(function (f) { f.removeAttribute('aria-invalid'); var b = (f.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x.indexOf('-fehler') < 0; }).join(' '); if (b) f.setAttribute('aria-describedby', b); else f.removeAttribute('aria-describedby'); });
    sammel.hidden = true; sammel.textContent = '';
  }
  function melde(el, text, nach) {
    var id = (el.id || el.getAttribute('data-z').replace(/\W+/g, '')) + '-fehler', p = d.createElement('p');
    p.className = 'fehler'; p.id = id; p.textContent = text;
    (nach || el).insertAdjacentElement('afterend', p);
    if (el.matches('input,select')) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', ((el.getAttribute('aria-describedby') || '') + ' ' + id).trim()); }
  }
  function pruefe(form) {
    raeumeFehler(); var erste = null, n = 0;
    $$('input[required],select[required],[data-pflichtfeld]', form).forEach(function (f) {
      if (!sichtbar(f)) return;
      var w = f.value.trim(), text = '';
      if (!w) text = f.getAttribute('data-fehler') || 'Bitte füllen Sie dieses Feld aus.';
      else if (f.hasAttribute('data-geb') && !/^(0?[1-9]|[12]\d|3[01])\.(0?[1-9]|1[0-2])\.(19|20)\d\d$/.test(w)) text = 'Bitte schreiben Sie das Geburtsdatum so: 03.05.1958.';
      else if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(w)) text = 'Bitte prüfen Sie die E-Mail-Adresse. Es fehlt zum Beispiel das @-Zeichen.';
      else if (f.type === 'tel' && w.replace(/\D/g, '').length < 5) text = 'Bitte tragen Sie die ganze Nummer mit Vorwahl ein.';
      if (text) { melde(f, text, f.closest('.feld').lastElementChild); n++; erste = erste || f; }
    });
    $$('fieldset[data-pflicht]', form).forEach(function (fs) {
      if (!sichtbar(fs)) return;
      if (!$('input:checked', fs)) { melde(fs, fs.getAttribute('data-pflicht'), $('.chips', fs)); n++; erste = erste || $('input', fs); }
    });
    if (n) {
      sammel.textContent = n === 1 ? 'Eine Angabe fehlt noch. Sie ist oben markiert.' : n + ' Angaben fehlen noch. Sie sind oben markiert.';
      sammel.hidden = false; erste.focus(); if (erste.scrollIntoView) erste.scrollIntoView({ block: 'center' });
    }
    return !n;
  }
  function sammle(form) {
    var z = [];
    $$('[data-z],[data-zg]', form).forEach(function (el) {
      if (!sichtbar(el)) return;
      var name = el.getAttribute('data-z') || el.getAttribute('data-zg'), w = '';
      if (el.hasAttribute('data-zg')) {
        w = $$('input,select', el).map(function (i) { return i.value.trim(); }).filter(Boolean).join(', ');
        if (!$('input', el).value.trim()) w = '';
      } else if (el.matches('fieldset')) {
        w = $$('input:checked', el).map(function (i) { return i.nextElementSibling.textContent.trim(); }).join(', ');
      } else if (el.type === 'date' && el.value) {
        var t = el.value.split('-'); w = t[2] + '.' + t[1] + '.' + t[0];
      } else w = el.value.trim();
      if (w) z.push([name, w]);
    });
    return z;
  }
  senden.addEventListener('click', function () {
    if (!aktiv || !pruefe(aktiv)) return;
    var liste = $('#zettel-liste'); liste.textContent = '';
    var kopf = aktiv.getAttribute('data-titel');
    if (aktiv.getAttribute('data-ablauf') === 'termin') kopf = titel.textContent;
    [['Eingang', kopf]].concat(sammle(aktiv).filter(function (z) { return z[0] !== 'Anliegen' || aktiv.getAttribute('data-ablauf') !== 'termin'; })).forEach(function (z) {
      var div = d.createElement('div'), dt = d.createElement('dt'), dd = d.createElement('dd');
      dt.textContent = z[0]; dd.textContent = z[1]; div.appendChild(dt); div.appendChild(dd); liste.appendChild(div);
    });
    $('#fertig-titel').textContent = aktiv.getAttribute('data-fertig');
    var danach = aktiv.getAttribute('data-danach');
    if (aktiv.getAttribute('data-ablauf') === 'termin') danach = $('input[name="t-art"]:checked').value === 'absagen'
      ? 'Der Termin wird für andere Patienten frei. Wenn Sie einen neuen Termin möchten, meldet sich die Praxis bei Ihnen.'
      : 'Die Praxis meldet sich bei Ihnen mit einem Terminvorschlag, in der Regel bis zum nächsten Werktag.';
    $('#fertig-danach').textContent = danach;
    aktiv.hidden = true; fussB.hidden = true; fertig.hidden = false; rumpf.scrollTop = 0;
    titel.textContent = 'Erledigt'; $('#fertig-titel').focus();
  });
  $$('.bogen[data-ablauf]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); senden.click(); }); });
})();
