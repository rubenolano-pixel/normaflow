'use strict';
/* ---------- Aussenluft und Lärm ---------- */
function renderLuft(){
  const X = S.x, a = X.aul, L = X.laerm;
  const yr = (arr, i) => arr[i] != null ? fmt(arr[i], 0) : '–';
  const col = a ? (a.klasse === 'AUL 1' ? 'g' : a.klasse === 'AUL 2' ? 'a' : 'r') : 'n';
  const db = v => v != null ? fmt(v, 0) + ' dB(A)' : 'unter Darstellungsschwelle';
  $('#v-luft').innerHTML = `<h1>Aussenluft und Lärm</h1><div class="sub">${titel()} · ${untertitel()}</div>
    <div class="box">
      <small>Klassierung der Aussenluft nach SIA 382/1</small>
      <div class="big" style="color:var(--${col === 'g' ? 'green' : col === 'a' ? 'amber' : col === 'r' ? 'red' : 'mute'})">${a ? a.klasse : 'nicht bestimmbar'}</div>
      ${a ? `<p style="margin:6px 0 0">${a.klasse === 'AUL 1' ? 'Immissionsgrenzwerte der LRV eingehalten.' : a.klasse === 'AUL 2' ? 'Immissionsgrenzwert der LRV um bis zu 50 % überschritten.' : 'Immissionsgrenzwert der LRV um mehr als 50 % überschritten.'} Massgebend: ${a.massgebend} (${fmt(a.ratio * 100, 0)} % des Grenzwerts).</p>` : ''}
    </div>
    <table><tr><th>Jahresmittel µg/m³</th>${AIR_YEARS.map(y => `<th>${y}</th>`).join('')}<th>Mittel</th><th>LRV</th></tr>
      <tr><td>Stickstoffdioxid NO₂</td>${AIR_YEARS.map((y, i) => `<td>${yr(X.no2, i)}</td>`).join('')}<td><b>${a ? fmt(a.no2, 1) : '–'}</b></td><td>30</td></tr>
      <tr><td>Feinstaub PM10</td>${AIR_YEARS.map((y, i) => `<td>${yr(X.pm10, i)}</td>`).join('')}<td><b>${a ? fmt(a.pm10, 1) : '–'}</b></td><td>20</td></tr>
    </table>
    <div class="kv" style="margin-top:10px">
      ${row('Feinstaub PM2.5 ' + AIR_YEARS[0], X.pm25 != null ? `${fmt(X.pm25, 0)} µg/m³ <small>(Grenzwert LRV 10)</small>` : null)}
      ${row('Ozon ' + AIR_YEARS[0], X.o3 != null ? `${fmt(X.o3, 0)} µg/m³ <small>(höchster monatlicher 98-%-Wert, Grenzwert LRV 100)</small>` : null)}
    </div>
    <ul class="tight">
      <li>Regel: AUL 1, wenn die LRV-Jahresgrenzwerte für NO₂ (30 µg/m³) und PM10 (20 µg/m³) eingehalten sind. AUL 2 bei Überschreitung bis 50 %, AUL 3 darüber.</li>
      <li>Die Werte sind Modellkarten des BAFU (NO₂ im 20-m-Raster, PM10 im 100-m-Raster), gemittelt über die letzten drei Jahre. Einzelne Rasterpunkte sind nicht standortgenau.</li>
      <li>Lokale Quellen an der Fassung separat beurteilen: stark befahrene Strasse, Tiefgaragenausfahrt, Anlieferung, Kamine, Fortluft- und Kühlturmauslässe, Kehrichtraum.</li>
      <li>Filterstufen nach ISO 16890 aus der Kombination von AUL-Klasse und geforderter Zuluftqualität gemäss SIA 382/1 und SWKI VA101-01 festlegen. Gegen NO₂ und Ozon wirken Partikelfilter nicht.</li>
    </ul>
    <h2>Lärm am Standort ${small('sonBASE, BAFU')}</h2>
    <div class="kv">
      ${row('Strassenlärm Tag', L.sT === undefined ? 'Abfrage nicht möglich' : db(L.sT))}
      ${row('Strassenlärm Nacht', L.sN === undefined ? 'Abfrage nicht möglich' : db(L.sN))}
      ${row('Eisenbahnlärm Tag', L.bT === undefined ? 'Abfrage nicht möglich' : db(L.bT))}
      ${row('Eisenbahnlärm Nacht', L.bN === undefined ? 'Abfrage nicht möglich' : db(L.bN))}
    </div>
    <ul class="tight">
      <li>Orientierungswerte aus dem Lärmmodell des Bundes, rechtlich nicht verbindlich. Massgebend sind der kantonale Lärmkataster und die Empfindlichkeitsstufe der Zone (siehe ÖREB).</li>
      <li>Immissionsgrenzwerte Strassenlärm ES II: 60 dB(A) Tag, 50 dB(A) Nacht. ES III: 65 und 55 dB(A). Bei Überschreitung gilt LSV Art. 31 (Anordnung der Räume, Lüftungsfenster, kontrollierte Lüftung).</li>
      <li>Für Aussenluftfassungen und Aussengeräte die lärmabgewandte Seite bevorzugen.</li>
    </ul>
    <h2>Weitere Auslegungsgrössen</h2>
    <div class="kv">
      ${row('Höhe', S.hoehe != null ? `${fmt(S.hoehe)} m ü. M. <small>(Luftdichte ca. ${fmt(1.2 * Math.exp(-S.hoehe / 8400), 2)} kg/m³)</small>` : null)}
      ${row('Heizgradtage', S.c.hgt ? fmt(S.c.hgt) + ' Kd/a' : null)}
      ${row('Radon', S.c.radon != null ? S.c.radon + ' % Überschreitungswahrscheinlichkeit 300 Bq/m³' : null)}
      ${row('Erdbebenzone SIA 261', X.quake ? esc(X.quake) : null)}
      ${row('Hagel, 50-jährlich', X.hagel != null ? `Korngrösse ${fmt(X.hagel, 1)} cm <small>(Hagelwiderstand von Aussengeräten, Storen, PV)</small>` : null)}
      ${row('Sturm, 50-jährlich', X.sturm ? esc(X.sturm) + ' <small>(Böenspitze)</small>' : null)}
    </div>
    <p class="note">Quellen: BAFU Luftbelastungskarten, sonBASE-Lärmdatenbank, MeteoSchweiz, BAG. Ausgabe der Norm SIA 382/1 im Projekt festlegen und die Klassierung dort nachführen.</p>`;
}

/* ---------- Entwässerung ---------- */
function renderWasser(){
  const X = S.x; if (!X.ready) return;
  const o = X.oereb && X.oereb.ok ? X.oereb : null;
  const themen = o ? o.rest.map(r => r.thema + ' ' + r.text).join(' | ') : '';
  const gwSchutz = /grundwasserschutz/i.test(themen), kbs = S.kbs.length > 0 || /belastet/i.test(themen);
  const ind = [];   // [Ampel, Text]
  if (gwSchutz) ind.push(['r', 'Grundwasserschutzzone oder -areal betrifft die Parzelle (ÖREB): Versickerung stark eingeschränkt oder verboten.']);
  else if (o) ind.push(['g', 'Keine Grundwasserschutzzone auf der Parzelle (ÖREB).']);
  if (o) o.rest.filter(r => /gew[aä]sserschutzbereich/i.test(r.thema + ' ' + r.text)).forEach(r => ind.push(['a', `Gewässerschutzbereich gemäss ÖREB: ${r.text || r.thema}. Im Bereich Au gelten Einschränkungen für Einbauten unter den Grundwasserspiegel und für Versickerungen.`]));
  if (kbs) ind.push(['r', 'Belasteter Standort: keine Versickerung durch belastetes Material.']);
  else if (o) ind.push(['g', 'Kein Eintrag im Kataster der belasteten Standorte, soweit im ÖREB-Auszug geführt.']);
  if (S.gwp) ind.push([S.gwp.groundwater_depth_m < 2 ? 'r' : S.gwp.groundwater_depth_m < 4 ? 'a' : 'g', `Grundwasser-Flurabstand ca. ${fmt(S.gwp.groundwater_depth_m, 1)} m (grossräumige BFE-Schätzung). Zwischen Sohle der Versickerungsanlage und höchstem Grundwasserspiegel muss mindestens 1 m Filterschicht bleiben.`]);
  if (X.gwv) ind.push(['g', `Untergrund: ${X.gwv}. Lockergesteins-Grundwasserleiter sind in der Regel gut durchlässig.`]);
  else ind.push(['a', 'Kein ergiebiges Grundwasservorkommen kartiert (Karte 1:500 000): Durchlässigkeit unsicher, eher Moräne oder Fels.']);
  if (X.slope != null) ind.push([X.slope > 15 ? 'r' : X.slope > 8 ? 'a' : 'g', `Geländeneigung ca. ${fmt(X.slope, 0)} %, Gefälle Richtung ${X.fall}. ${X.slope > 15 ? 'In Hanglagen Versickerung nur mit Nachweis der Hangstabilität.' : X.slope > 8 ? 'Hanglage: Austritt beim Unterlieger prüfen.' : 'Ebenes bis leicht geneigtes Gelände.'}`]);
  const d = X.drill && X.drill.ground_category;
  if (d && d.source_values && S.kanton === 'ZH') ind.push(['n', `Wärmenutzungsatlas ZH: ${d.source_values}`]);
  const rot = ind.some(i => i[0] === 'r'), gelb = ind.some(i => i[0] === 'a');
  const H = X.heights || [];
  $('#v-wasser').innerHTML = `<h1>Entwässerung</h1><div class="sub">${titel()} · ${untertitel()}</div>
    <h2 style="margin-top:8px">Schmutzabwasser</h2>
    <div class="kv">
      ${row('Nächste ARA', X.ara ? `${esc(X.ara.adresse || X.ara.name)}, ${esc(X.ara.ort || '')} <small>(${fmt(X.ara.dist / 1000, 1)} km Luftlinie, Vorfluter ${esc(X.ara.name_vorfluter || '–')})</small>` : 'Keine ARA im Umkreis von 6 km')}
      ${row('Zuständig', `Gemeinde ${esc(S.gemeinde)} (Tiefbau / Abwasser) bzw. Abwasserverband`)}
      ${row('Bauzone', S.c.inZone === false ? '<b>Ausserhalb Bauzone</b>: Anschlusspflicht nur im Bereich öffentlicher Kanalisationen, sonst Einzellösung mit kantonaler Bewilligung' : 'Innerhalb Bauzone: Anschlusspflicht an die öffentliche Kanalisation (GSchG Art. 11)')}
    </div>
    <h2>Misch- oder Trennsystem</h2>
    <div class="box"><b>Das System der öffentlichen Kanalisation steht im GEP der Gemeinde.</b><br><small>Es ist in keiner schweizweiten Karte geführt. Auf dem Grundstück wird in beiden Fällen getrennt entwässert, der Unterschied liegt beim Anschluss.</small></div>
    <table><tr><th></th><th>Mischsystem</th><th>Trennsystem</th></tr>
      <tr><td>Im Gebäude und auf dem Grundstück</td><td>Schmutz- und Regenabwasser getrennt bis zum letzten Schacht, zur Inspektionsöffnung oder zur Grundstücksanschlussleitung ausserhalb des Gebäudes</td><td>Schmutz- und Regenabwasser durchgehend getrennt</td></tr>
      <tr><td>Kontrollschächte</td><td>in der Regel 1</td><td>in der Regel 2 (Schmutzabwasser sowie Regen- und Reinabwasser)</td></tr>
      <tr><td>Anschlüsse an den öffentlichen Kanal</td><td>1</td><td>2</td></tr>
      <tr><td>Reinabwasser (Sicker-, Hang-, Brunnen-, Kühlwasser)</td><td>nicht in die Mischabwasserkanalisation</td><td>in die Regenabwasserkanalisation oder versickern</td></tr>
    </table>
    <ul class="tight">
      <li><b>SN 592000:2024 Ziff. 2.4.10:</b> Bei Einleitung in die Mischabwasserkanalisation sind Regen- und Schmutzabwasser bis zum letzten Schacht, bis zur Inspektionsöffnung oder bis zur Grundstücksanschlussleitung ausserhalb des Gebäudes getrennt abzuleiten.</li>
      <li><b>GSchG Art. 7 Abs. 2:</b> Nicht verschmutztes Abwasser ist versickern zu lassen. Ist das nicht möglich, kann es in ein oberirdisches Gewässer eingeleitet werden, wenn nötig mit Rückhaltung. Die Kanalisation kommt erst danach in Frage, die Mischabwasserkanalisation zuletzt.</li>
      <li><b>GSchG Art. 12 Abs. 3:</b> Stetig anfallendes, nicht verschmutztes Abwasser darf weder direkt noch indirekt einer zentralen ARA zugeleitet werden.</li>
      <li><b>VSA-Richtlinie «Abwasserbewirtschaftung bei Regenwetter» (2019):</b> Beurteilung der Belastung von Dach- und Platzwasser, Zulässigkeit und Vorbehandlung der Versickerung, Retention.</li>
      <li>Anzahl Schächte und Anschlüsse sind kantonal und kommunal präzisiert. Die Tabelle gibt den Regelfall wieder, massgebend ist die Kanalisationsbewilligung.</li>
    </ul>
    <h2>Versickerung: Indizien aus den Karten</h2>
    <div class="box"><b>${rot ? 'Voraussichtlich eingeschränkt oder nicht zulässig' : gelb ? 'Möglich, aber mit offenen Punkten' : 'Nach Kartenlage voraussichtlich möglich'}</b><br><small>Ohne Sondierung und Sickerversuch ist das eine Vorabschätzung. Massgebend sind die kantonale Versickerungs- bzw. Gewässerschutzkarte und die VSA-Richtlinie «Abwasserbewirtschaftung bei Regenwetter».</small></div>
    ${ind.map(i => `<div class="src"><span class="dot ${i[0]}"></span><div><p style="margin:0">${esc(i[1])}</p></div></div>`).join('')}
    <ul class="tight">
      <li>Versickerung wenn möglich oberflächlich über die belebte Bodenschicht (Mulde, Fläche). Unterirdische Anlagen brauchen je nach Dach- und Platzmaterial eine Vorbehandlung.</li>
      <li>Keine Versickerungsanlagen unter Gebäuden. Abstände zu Grenzen und unterkellerten Bauten nach Vorgabe der Gemeinde (Beispiel Stadt Schaffhausen: 2.5 m zur Grenze, 1.5-fache Baugrubentiefe zu Untergeschossen).</li>
      <li>In den Grundwasserschutzzonen S1 und S2 ist Versickerung grundsätzlich verboten.</li>
      <li>Bemessung von Versickerung und Retention auf die Jährlichkeit, die die Gemeinde vorgibt (häufig z = 5 bis 10), mit Notüberlauf und vorgeschaltetem Schlammsammler. Regenspende nach SN 592000 bzw. kommunaler Vorgabe, Drosselabfluss gemäss GEP.</li>
    </ul>
    <h2>Rückstauhöhe</h2>
    <div class="box"><b>Die Rückstauhöhe wird nicht berechnet, sondern bei der Gemeinde angefragt.</b><br><small>So hält es die SN 592000 fest. Das Gelände- oder Strassenniveau ist in der Schweiz kein Ersatzwert, es dient nur zur Plausibilisierung.</small></div>
    <ul class="tight">
      <li><b>Definition:</b> Höhe, bis zu der Abwasser aus der öffentlichen Kanalisation in die Liegenschaftsentwässerung zurückstauen kann. Sie wird als Mass ab der Sohle des öffentlichen Kanals am Anschlusspunkt angegeben (RSH).</li>
      <li><b>Geltung:</b> Der Wert gilt für eine Haltung, also den Kanalabschnitt zwischen zwei Kontrollschächten. Bei Anschluss an eine andere Haltung neu anfragen.</li>
      <li><b>Umrechnung:</b> Rückstaukote in m ü. M. = Sohlenkote des öffentlichen Kanals am Anschlusspunkt + RSH.</li>
      <li><b>Aussagekraft:</b> theoretischer Wert für das Bemessungsereignis der Gemeinde (Stadt Zürich: zehnjährlicher Regen). Bei extremem Starkregen kann der Rückstau höher steigen.</li>
      <li><b>Unterhalb der Rückstauhöhe:</b> Entwässerungsgegenstände über eine automatische Hebeanlage rückstaufrei anschliessen oder weglassen. Die Rückstauschleife der Druckleitung mindestens 10 cm über die Rückstauebene führen (Vorgabe in kommunalen Wegleitungen).</li>
      <li><b>Rückstauverschlüsse:</b> nur unter den Rahmenbedingungen der SN 592000:2024 Ziff. 2.4.16 und 8.11, nicht als zentrale Absicherung für Entwässerungsgegenstände oberhalb der Rückstauebene (Ziff. 8.11.1). Inbetriebnahme und Wartung nach Ziff. 8.13.</li>
      <li>Abwasser von oberhalb der Rückstauhöhe im freien Gefälle ableiten und nicht über die Hebeanlage führen.</li>
    </ul>
    <h2 style="font-size:19px">Rückstaukote rechnen</h2>
    <div class="fld">
      <div><label for="rs-sohle">Sohlenkote Kanal am Anschluss, m ü. M.</label><input id="rs-sohle" type="number" step="0.01" value="${(store.get(rsKey()) || {}).sohle ?? ''}"></div>
      <div><label for="rs-rsh">RSH ab Sohle gemäss Gemeinde, m</label><input id="rs-rsh" type="number" step="0.01" value="${(store.get(rsKey()) || {}).rsh ?? ''}"></div>
      <div><label for="rs-tief">Tiefster Ablauf bzw. OK Bodenplatte, m ü. M.</label><input id="rs-tief" type="number" step="0.01" value="${(store.get(rsKey()) || {}).tief ?? ''}"></div>
    </div>
    <div id="rs-out" class="sub">${rsOut()}</div>
    <h2 style="font-size:19px">Geländehöhen zur Plausibilisierung</h2>
    <div class="kv">
      ${row('Terrain am Gebäude', S.hoehe != null ? `<b>${fmt(S.hoehe, 2)} m ü. M.</b> <small>(swissALTI3D)</small>` : null)}
      ${H.map((h, i) => row(`Messpunkt ${i + 1}`, `${fmt(h.h, 2)} m ü. M. <small>(${h.h - S.hoehe >= 0 ? '+' : ''}${fmt(h.h - S.hoehe, 2)} m gegenüber Gebäude)</small>`)).join('')}
    </div>
    <div><button class="btn${measureMode ? '' : ' ghost'}" id="measbtn">${measureMode ? 'Jetzt Punkt auf der Karte antippen …' : 'Höhe auf der Karte messen (z. B. Strasse am Anschluss)'}</button>${H.length ? '<button class="btn ghost" id="measclr">Messpunkte löschen</button>' : ''}</div>
    <p class="sub">Höhen aus dem Geländemodell swissALTI3D, Genauigkeit ca. ±0.3 bis 0.5 m. Sie ersetzen weder die Rückstauhöhe der Gemeinde noch das Einmessen von Deckel und Sohle.</p>
    <h2>Oberflächenabfluss und Naturgefahren</h2>
    <ul class="tight">
      <li>Die Gefährdungskarte Oberflächenabfluss des Bundes lässt sich unter «Karten &amp; Links» einblenden. Lichtschächte, Rampen und Eingänge auf Fliesswege prüfen.</li>
      <li>Kantonale Gefahrenkarte: siehe «Standort», Abschnitt kantonale Fachkarten.</li>
    </ul>
    <p class="note"><b>Grundlagen:</b> GSchG Art. 7, 11 und 12, GSchV, SN 592000:2024 «Anlagen für die Liegenschaftsentwässerung» (VSA/suissetec), VSA-Richtlinie «Abwasserbewirtschaftung bei Regenwetter» (2019), SIA 190 Kanalisationen, GEP der Gemeinde. <b>Die Normziffern wurden nicht am Normtext selbst geprüft</b>, sondern an Vollzugsunterlagen, die sie zitieren: FAQ und Wegleitung Liegenschaftsentwässerung der Stadt Zürich (ERZ), Richtlinie Niederschlagsabwasser der Stadt Schaffhausen, Merkblatt Grundstücksentwässerung des Kantons Bern (AWA), Wegleitungen Stäfa und Lenzburg. Vor Verwendung in einem Gesuch am Normtext und an der Wegleitung der Standortgemeinde gegenprüfen.</p>`;
}
const rsKey = () => 'ok.rs.' + (S.g ? S.g.egid : Math.round(S.E) + '_' + Math.round(S.N));
function rsOut(){
  const v = store.get(rsKey()) || {}, so = parseFloat(v.sohle), rsh = parseFloat(v.rsh), tf = parseFloat(v.tief);
  if (isNaN(so) || isNaN(rsh)) return 'Sohlenkote und RSH aus der Auskunft der Gemeinde eintragen.';
  const k = so + rsh; let t = `<b style="color:var(--ink)">Rückstaukote ${fmt(k, 2)} m ü. M.</b>`;
  if (S.hoehe != null) t += ` · Terrain am Gebäude ${fmt(S.hoehe, 2)} m ü. M. (${k - S.hoehe >= 0 ? '+' : ''}${fmt(k - S.hoehe, 2)} m)`;
  if (!isNaN(tf)) t += tf < k ? `<br><b style="color:var(--red)">Der Ablauf liegt ${fmt(k - tf, 2)} m unter der Rückstaukote: Hebeanlage mit Rückstauschleife auf mindestens ${fmt(k + 0.1, 2)} m ü. M.</b>` : `<br><b style="color:var(--green)">Der Ablauf liegt ${fmt(tf - k, 2)} m über der Rückstaukote: Ableitung im freien Gefälle möglich.</b>`;
  return t;
}
$('#v-wasser').addEventListener('input', e => {
  if (!/^rs-/.test(e.target.id)) return;
  store.set(rsKey(), {sohle: $('#rs-sohle').value, rsh: $('#rs-rsh').value, tief: $('#rs-tief').value});
  $('#rs-out').innerHTML = rsOut();
});
$('#v-wasser').addEventListener('click', e => {
  if (e.target.id === 'measbtn'){ measureMode = !measureMode; renderWasser(); if (measureMode){ $('#panel').classList.add('min'); toast('Punkt auf der Karte antippen'); } }
  if (e.target.id === 'measclr'){ S.x.heights = []; (S.x.hmarks || []).forEach(m => m.remove()); S.x.hmarks = []; renderWasser(); }
});
async function measure(ll){
  measureMode = false;
  const p = toLV95(ll.lat, ll.lng);
  const h = await getJ(`${API}/height?easting=${p.E.toFixed(1)}&northing=${p.N.toFixed(1)}`).then(d => parseFloat(d.height)).catch(() => null);
  if (h == null){ toast('Höhe nicht abrufbar'); renderWasser(); return; }
  const X = S.x; X.heights = X.heights || []; X.hmarks = X.hmarks || [];
  X.heights.push({h, E: p.E, N: p.N});
  X.hmarks.push(L.circleMarker(ll, {radius:6, color:'#fff', weight:2, fillColor:'#2f5d8a', fillOpacity:1}).bindTooltip(`${X.heights.length}: ${fmt(h, 2)} m`, {permanent:true, direction:'right'}).addTo(map));
  renderWasser(); setTab('wasser');
}

/* ---------- Pläne und Anfragen ---------- */
function absender(){ return store.get('ok.abs') || {name: '', firma: '', kontakt: ''}; }
function renderPlaene(){
  const X = S.x; if (!X.ready) return;
  const g = S.g || {}, a = absender(), gm = X.geometer, gb = X.grundbuch;
  const adr = `${g.strname_deinr || 'Standort'}, ${g.dplz4 || ''} ${g.dplzname || S.gemeinde}`.trim();
  const parz = (S.parz && S.parz.number) || g.lparz || '–', egrid = (S.parz && S.parz.egris_egrid) || g.egrid || '–';
  const obj = `Objekt: ${adr}\nGemeinde: ${S.gemeinde} (BFS ${S.bfs || '–'})\nParzelle: ${parz}, E-GRID ${egrid}${g.egid ? ', EGID ' + g.egid : ''}\nKoordinaten LV95: ${Math.round(S.E)} / ${Math.round(S.N)}`;
  const sig = `Freundliche Grüsse\n${a.name || '[Name]'}${a.firma ? '\n' + a.firma : ''}${a.kontakt ? '\n' + a.kontakt : ''}`;
  const gemWeb = X.oereb && X.oereb.ok ? (X.oereb.rest.find(r => /gemeinde|stadt|commune|comune/i.test(r.stelle) && r.web) || {}).web : null;
  const gemTo = `Bauamt / Tiefbau ${S.gemeinde}`;
  const netz = S.netze[0];
  const M = [
   {t:'Kanalisation, GEP und Werkleitungen', to:'', toName:gemTo, find:`Kontakt Tiefbauamt ${S.gemeinde} Liegenschaftsentwässerung`,
    s:`Anfrage Kanalisations- und Werkleitungskataster, Parzelle ${parz}, ${S.gemeinde}`,
    b:`Guten Tag\n\nFür die Planung eines Bauvorhabens benötigen wir die Grundlagen zur Entwässerung und zu den Werkleitungen des folgenden Grundstücks:\n\n${obj}\n\nBitte senden Sie uns:\n1. Auszug aus dem Kanalisationskataster mit Lage, Durchmesser, Sohlen- und Deckelhöhen des öffentlichen Kanals und des bestehenden Hausanschlusses\n2. Angabe zum Entwässerungssystem gemäss GEP (Misch-, Trenn- oder Teiltrennsystem) und zur vorgeschriebenen Art der Regenwasserbeseitigung (Versickerung, Retention, Drosselabfluss)\n3. Rückstauhöhe (RSH ab Sohle des öffentlichen Kanals) für die Haltung am vorgesehenen Anschlusspunkt sowie allfällige Einleitbeschränkungen für Regenabwasser\n4. Werkleitungskataster (Wasser, Gas, Fernwärme, Strom, Kommunikation), soweit bei Ihnen geführt\n5. Vorhandene Zustandsaufnahmen (Kanal-TV) der Liegenschaftsentwässerung\n6. Geltende Reglemente und Merkblätter zur Liegenschaftsentwässerung\n\nFormat wenn möglich PDF und DXF/DWG.\n\nBesten Dank.\n\n${sig}`},
   {t:'Bestandespläne aus dem Bauarchiv', to:'', toName:`Bauamt ${S.gemeinde}`, find:`Kontakt Bauamt ${S.gemeinde} Bauarchiv Akteneinsicht`,
    s:`Akteneinsicht Bauarchiv, ${adr}`,
    b:`Guten Tag\n\nFür ein Bauvorhaben am folgenden Objekt bitten wir um Einsicht in die archivierten Baugesuchsakten:\n\n${obj}${g.gbauj ? '\nBaujahr gemäss GWR: ' + g.gbauj : ''}\n\nBenötigt werden:\n1. Bewilligte Baugesuchspläne (Grundrisse, Schnitte, Fassaden, Umgebung, Kanalisationsplan)\n2. Spätere Umbau- und Nachtragsgesuche\n3. Schutzraum- und Brandschutzpläne, falls vorhanden\n4. Auflagen aus den Baubewilligungen mit Bezug zur Gebäudetechnik und Entwässerung\n\nBitte teilen Sie uns mit, ob die Unterlagen digital erhältlich sind oder wann eine Einsicht vor Ort möglich ist, und ob Sie dafür eine Vollmacht der Eigentümerschaft benötigen.\n\nBesten Dank.\n\n${sig}`},
   {t:'Amtlicher Katasterplan (Plan für das Grundbuch)', to:gm && /@/.test(gm.email || '') ? gm.email : '', toName:gm ? `${gm.firmenname}${gm.name ? ', ' + gm.name : ''}` : 'Nachführungsgeometer', find:`Nachführungsgeometer ${S.gemeinde}`,
    s:`Bestellung Katasterplan und AV-Daten, Parzelle ${parz}, ${S.gemeinde}`,
    b:`Guten Tag\n\nBitte senden Sie uns für das folgende Grundstück:\n\n${obj}\n\n1. Beglaubigten oder unbeglaubigten Katasterplan (Plan für das Grundbuch) im Massstab 1:500 als PDF\n2. Daten der amtlichen Vermessung als DXF/DWG (Perimeter Parzelle plus ca. 30 m), inkl. Höhenkurven, falls verfügbar\n3. Angabe zu hängigen Mutationen und zu Grenzpunkten, die rekonstruiert werden müssten\n\nBitte teilen Sie uns vorab die Kosten mit.\n\nBesten Dank.\n\n${sig}`},
   {t:'Grundbuchauszug', to:gb && /@/.test(gb.email || '') ? gb.email : '', toName:gb ? `Grundbuchamt ${gb.grundbuchkreis || gb.ortsteil_grundbuch || ''}` : 'Grundbuchamt', find:`Grundbuchamt ${S.gemeinde} Grundbuchauszug bestellen`,
    s:`Bestellung Grundbuchauszug, Parzelle ${parz}, ${S.gemeinde}`,
    b:`Guten Tag\n\nBitte senden Sie uns einen Grundbuchauszug für das folgende Grundstück, insbesondere mit den eingetragenen Dienstbarkeiten (Leitungs-, Durchleitungs-, Näherbau- und Wegrechte) und Anmerkungen:\n\n${obj}\n\nDer Auszug dient der Planung eines Bauvorhabens. Einen Interessennachweis bzw. eine Vollmacht der Eigentümerschaft reichen wir auf Wunsch nach.\n\nBesten Dank.\n\n${sig}`},
   {t:'Anschluss an das thermische Netz', to:netz && netz.mail || '', toName:netz ? netz.operator || netz.name : 'Betreiber Wärmeverbund / Energieversorger', find:`Fernwärme ${S.gemeinde} Anschluss anfragen`,
    s:`Anschlussanfrage Wärmeverbund, ${adr}`,
    b:`Guten Tag\n\nWir prüfen für das folgende Objekt den Anschluss an ${netz ? 'den ' + netz.name : 'ein thermisches Netz'}:\n\n${obj}${g.garea ? '\nGebäudefläche gemäss GWR: ' + g.garea + ' m²' : ''}${g.ganzwhg ? ', Wohnungen: ' + g.ganzwhg : ''}\n\nBitte teilen Sie uns mit:\n1. Ob das Grundstück im Versorgungsgebiet liegt und ab wann ein Anschluss möglich ist\n2. Vor- und Rücklauftemperaturen, verfügbare Anschlussleistung, Energieträger-Mix und Primärenergiefaktor\n3. Technische Anschlussbedingungen (TAB), Übergabestation, Platzbedarf\n4. Anschlussbeitrag, Grund- und Arbeitspreis\n5. Ob eine Übergangslösung bis zum Netzausbau angeboten wird\n\nVoraussichtlicher Leistungsbedarf: … kW, Inbetriebnahme: …\n\nBesten Dank.\n\n${sig}`},
   {t:'Voranfrage Erdwärmesonden', to:'', toName:`Kantonale Fachstelle ${KT[S.kanton] || S.kanton} (Gewässerschutz / Energie)`, find:`Erdwärmesonde Bewilligung Kanton ${KT[S.kanton] || S.kanton} Kontakt`,
    s:`Voranfrage Erdwärmesonden, Parzelle ${parz}, ${S.gemeinde}`,
    b:`Guten Tag\n\nWir prüfen für das folgende Grundstück eine Erdwärmesonden-Anlage:\n\n${obj}${X.drill && X.drill.ground_category && X.drill.ground_category.source_values ? '\nEinstufung gemäss kantonaler Karte: ' + X.drill.ground_category.source_values : ''}\n\nBitte teilen Sie uns mit:\n1. Ob Bohrungen zulässig sind und welche Auflagen gelten (maximale Bohrtiefe, Grundwasserstockwerke, Verrohrung, Hinterfüllung)\n2. Ob bekannte Nachbarsonden oder Grundwasserfassungen zu berücksichtigen sind\n3. Welche Unterlagen für das Bewilligungsgesuch nötig sind und wie lange das Verfahren dauert\n\nGeplant sind ca. … Sonden à … m.\n\nBesten Dank.\n\n${sig}`}
  ];
  X.mails = M;
  $('#v-plaene').innerHTML = `<h1>Pläne und Anfragen</h1><div class="sub">${titel()} · ${untertitel()}</div>
    <h2 style="margin-top:8px">Sofort verfügbar</h2>
    <div class="links">
      ${S.oereb && S.oereb.oereb_extract_pdf ? `<a href="${esc(S.oereb.oereb_extract_pdf)}" target="_blank" rel="noopener">ÖREB-Auszug der Parzelle (PDF)<small>mit Plan für das Grundbuch und allen Eigentumsbeschränkungen</small></a>` : ''}
      ${X.abgabe ? `<a href="${esc(X.abgabe)}" target="_blank" rel="noopener">Amtliche Vermessung: Abgabestelle / Kartenportal<small>Katasterplan ansehen, drucken oder bestellen</small></a>` : ''}
      ${S.parz && S.parz.geoportal_url ? `<a href="${esc(S.parz.geoportal_url)}" target="_blank" rel="noopener">Kantonales Geoportal<small>Leitungskataster, GEP und Fachkarten, soweit vom Kanton publiziert</small></a>` : ''}
      <a href="https://map.geo.admin.ch/?lang=de&E=${Math.round(S.E)}&N=${Math.round(S.N)}&zoom=11&bgLayer=ch.swisstopo.pixelkarte-farbe&layers=ch.kantone.cadastralwebmap-farbe" target="_blank" rel="noopener">Parzellenplan auf map.geo.admin.ch<small>zum Drucken als PDF mit Massstab</small></a>
    </div>
    <p class="sub">Der Parzellenplan lässt sich auch hier einblenden: «Karten &amp; Links», Ebene Amtliche Vermessung.</p>
    <h2>Zuständige Stellen</h2>
    <div class="kv">
      ${row('Nachführungsgeometer', gm ? `${esc(gm.firmenname)}${gm.name ? '<br>' + esc(gm.name) : ''}<br>${esc((gm.adresse || '').replace('#', ', '))}${gm.telefon ? '<br>' + esc(gm.telefon) : ''}${gm.email ? (/@/.test(gm.email) ? `<br><a href="mailto:${esc(gm.email)}">${esc(gm.email)}</a>` : `<br><a href="${esc(gm.email)}" target="_blank" rel="noopener">Geometerverzeichnis</a>`) : ''}` : null)}
      ${row('Grundbuchamt', gb ? `${esc(gb.grundbuchkreis || gb.ortsteil_grundbuch || '')}<br>${esc((gb.adresse || '').replace('#', ', '))}${gb.telefon ? '<br>' + esc(gb.telefon) : ''}${gb.email ? `<br><a href="mailto:${esc(gb.email)}">${esc(gb.email)}</a>` : ''}` : null)}
      ${row('Gemeinde', `${esc(S.gemeinde)}${gemWeb ? ` · <a href="${esc(gemWeb)}" target="_blank" rel="noopener">Website</a>` : ''} · <a href="${gSearch('Gemeinde ' + S.gemeinde + ' Bauamt Kontakt E-Mail')}" target="_blank" rel="noopener">Kontakt suchen</a>`)}
      ${row('ÖREB-Katasterstelle', dedupe(S.oerebAll, 'firmenname').slice(0, 1).map(s => `${esc(s.firmenname)}${s.email ? `<br><a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}`).join('') || null)}
    </div>
    <h2>Anfragen per E-Mail</h2>
    <p class="sub">Vorlagen mit allen Grundstücksangaben. Wo der Bund die Adresse der Stelle führt (Geometer, Grundbuchamt, Netzbetreiber), ist der Empfänger eingesetzt. Für Gemeinden gibt es kein schweizweites Adressverzeichnis, dort den Empfänger ergänzen.</p>
    ${M.map((m, i) => `<details class="mail"><summary>${esc(m.t)}</summary>
      <div class="to">An: ${esc(m.toName)}${m.to ? ` &lt;${esc(m.to)}&gt;` : ` · <a href="${gSearch(m.find)}" target="_blank" rel="noopener">Adresse suchen</a>`}</div>
      <input class="full" data-mi="${i}" data-f="to" value="${esc(m.to)}" placeholder="E-Mail-Adresse des Empfängers" aria-label="Empfänger">
      <textarea data-mi="${i}" data-f="b" aria-label="Text">${esc(m.b)}</textarea>
      <div><button class="btn" data-mail="${i}">E-Mail öffnen</button><button class="btn ghost" data-copy="${i}">Text kopieren</button></div></details>`).join('')}
    <h2>Absender</h2>
    <div class="fld"><div><label for="abs-name">Name</label><input id="abs-name" value="${esc(a.name)}"></div><div><label for="abs-kontakt">Telefon / E-Mail</label><input id="abs-kontakt" value="${esc(a.kontakt)}"></div></div>
    <label style="font-size:12px;color:var(--mute)" for="abs-firma">Firma und Adresse</label><input class="full" id="abs-firma" value="${esc(a.firma)}">
    <div><button class="btn ghost" id="abs-save">Absender speichern</button></div>
    <p class="note">Die Vorlagen sind in Deutsch. Behörden in der Romandie und im Tessin am besten in der Amtssprache anschreiben. Es wird nichts automatisch versendet: «E-Mail öffnen» übergibt den Text an das eigene Mailprogramm.</p>`;
}
$('#v-plaene').addEventListener('click', e => {
  const t = e.target;
  if (t.id === 'abs-save'){ store.set('ok.abs', {name: $('#abs-name').value, firma: $('#abs-firma').value, kontakt: $('#abs-kontakt').value}); renderPlaene(); toast('Absender gespeichert'); return; }
  const mi = t.dataset.mail, ci = t.dataset.copy; if (mi == null && ci == null) return;
  const i = mi != null ? mi : ci, m = S.x.mails[i];
  const to = document.querySelector(`input[data-mi="${i}"]`).value.trim(), body = document.querySelector(`textarea[data-mi="${i}"]`).value;
  if (mi != null) window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(m.s)}&body=${encodeURIComponent(body)}`;
  else copyText(`Betreff: ${m.s}\n\n${body}`);
});
function copyText(txt){
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('In die Zwischenablage kopiert')).catch(() => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('In die Zwischenablage kopiert'); } catch(e){ toast('Kopieren nicht möglich'); } ta.remove(); });
}

/* ---------- 3D ---------- */
const CES = 'https://cdnjs.cloudflare.com/ajax/libs/cesium/1.124.0/';
let viewer = null, cesLoading = null, tiles3d = {}, massEnt = [], ces3dFor = null;
function renderDrei(){
  const m = store.get('ok.mass') || {l: 14, b: 10, g: 3, gh: 2.9, dach: 'flach', first: 3, rot: 0, dx: 0, dy: 0};
  $('#v-drei').innerHTML = `<h1>3D-Ansicht</h1><div class="sub">${titel()} · ${untertitel()}</div>
    <p class="sub" id="ces-status">Gelände, Luftbild und Gebäudemodelle von swisstopo (swissBUILDINGS3D, Dachformen aus der Luftbildauswertung). Mit Maus oder Fingern drehen und zoomen.</p>
    <label class="tog"><input type="checkbox" id="c-geb" checked>Bestehende Gebäude</label>
    <label class="tog"><input type="checkbox" id="c-veg">Bäume und Wald</label>
    <div><button class="btn ghost" id="c-home">Auf das Objekt zentrieren</button></div>
    <h2>Neubau-Volumen einsetzen</h2>
    <p class="sub">Beschreibung eintippen oder Masse direkt setzen. Das Volumen wird auf das Gelände am gewählten Punkt gestellt.</p>
    <input class="full" id="m-text" placeholder="z. B. 18 x 12 m, 4 Geschosse, Satteldach, 20° gedreht">
    <div class="fld">
      <div><label for="m-l">Länge m</label><input id="m-l" type="number" step="0.5" value="${m.l}"></div>
      <div><label for="m-b">Breite m</label><input id="m-b" type="number" step="0.5" value="${m.b}"></div>
      <div><label for="m-g">Geschosse</label><input id="m-g" type="number" step="1" min="1" value="${m.g}"></div>
      <div><label for="m-gh">Geschosshöhe m</label><input id="m-gh" type="number" step="0.1" value="${m.gh}"></div>
      <div><label for="m-dach">Dach</label><select id="m-dach"><option value="flach"${m.dach === 'flach' ? ' selected' : ''}>Flachdach</option><option value="sattel"${m.dach === 'sattel' ? ' selected' : ''}>Satteldach</option></select></div>
      <div><label for="m-first">Firsthöhe über Traufe m</label><input id="m-first" type="number" step="0.5" value="${m.first}"></div>
      <div><label for="m-rot">Drehung °</label><input id="m-rot" type="number" step="5" value="${m.rot}"></div>
      <div><label for="m-dx">Versatz Ost / Nord m</label><input id="m-dx" value="${m.dx}, ${m.dy}"></div>
    </div>
    <div><button class="btn" id="m-set">Volumen zeigen</button><button class="btn ghost" id="m-del">Entfernen</button></div>
    <div id="m-info" class="sub"></div>
    <h2>Fotorealistisches 3D von Google ${small('optional')}</h2>
    <p class="sub">Die Google-Daten (Earth, Street View) dürfen nur mit eigenem Schlüssel der Google Maps Platform eingebunden werden (Map Tiles API, kostenpflichtig nach Nutzung). Der Schlüssel bleibt in diesem Browser gespeichert.</p>
    <input class="full" id="g-key" placeholder="Google Maps API-Schlüssel" value="${esc(store.get('ok.gkey') || '')}" autocomplete="off">
    <div><button class="btn ghost" id="g-on">Google-3D einblenden</button><button class="btn ghost" id="g-off">Ausblenden</button></div>
    <div class="links">
      <a href="https://earth.google.com/web/@${S.lat},${S.lon},${Math.round((S.hoehe || 400))}a,250d,35y,0h,60t,0r" target="_blank" rel="noopener">In Google Earth öffnen</a>
      <a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${S.lat},${S.lon}" target="_blank" rel="noopener">Street View öffnen</a>
      <a href="https://map.geo.admin.ch/?lang=de&E=${Math.round(S.E)}&N=${Math.round(S.N)}&zoom=12&3d=true&bgLayer=ch.swisstopo.swissimage" target="_blank" rel="noopener">3D-Viewer des Bundes</a>
    </div>
    <p class="note">Ein Gebäudemodell aus Fotos oder Plänen zu erzeugen braucht eine Bild-KI auf einem Server und ist in dieser Datei nicht möglich. Das Volumenmodell dient der Einordnung in Gelände und Nachbarschaft (Höhen, Abstände, Schattenwurf abschätzen).</p>`;
}
function loadCesium(){
  if (cesLoading) return cesLoading;
  cesLoading = new Promise((res, rej) => {
    window.CESIUM_BASE_URL = CES;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CES + 'Widgets/widgets.min.css'; document.head.appendChild(l);
    const sc = document.createElement('script'); sc.src = CES + 'Cesium.js'; sc.onload = res; sc.onerror = () => { cesLoading = null; rej(new Error('Cesium')); }; document.head.appendChild(sc);
  });
  return cesLoading;
}
async function open3D(){
  const st = () => $('#ces-status');
  try {
    if (!viewer){
      if (st()) st().textContent = '3D-Ansicht wird geladen …';
      await loadCesium();
      Cesium.Ion.defaultAccessToken = '';
      viewer = new Cesium.Viewer('cesium', {
        baseLayer: new Cesium.ImageryLayer(new Cesium.UrlTemplateImageryProvider({url: 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg', minimumLevel: 8, maximumLevel: 20, rectangle: Cesium.Rectangle.fromDegrees(5.9, 45.8, 10.55, 47.85), credit: '© swisstopo'})),
        terrainProvider: await Cesium.CesiumTerrainProvider.fromUrl('https://3d.geo.admin.ch/ch.swisstopo.terrain.3d/v1/'),
        animation:false, timeline:false, baseLayerPicker:false, geocoder:false, homeButton:false, sceneModePicker:false, navigationHelpButton:false, infoBox:false, selectionIndicator:false, fullscreenButton:false,
        requestRenderMode: true, maximumRenderTimeChange: Infinity
      });
      viewer.scene.globe.depthTestAgainstTerrain = true;
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#3a4238');
      viewer.scene.globe.tileLoadProgressEvent.addEventListener(() => viewer.scene.requestRender());
      viewer.shadows = false;
      tiles3d.geb = await Cesium.Cesium3DTileset.fromUrl('https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/tileset.json');
      viewer.scene.primitives.add(tiles3d.geb);
      tiles3d.geb.tileLoad.addEventListener(() => viewer.scene.requestRender());
    }
    const key = Math.round(S.E) + '_' + Math.round(S.N);
    if (ces3dFor !== key){ ces3dFor = key; clearMass(); await home3D(); }
    if (st()) st().textContent = 'Gelände, Luftbild und Gebäudemodelle von swisstopo (swissBUILDINGS3D). Mit Maus oder Fingern drehen und zoomen.';
    viewer.scene.requestRender();
  } catch(e){ if (st()) st().textContent = 'Die 3D-Ansicht konnte nicht geladen werden (WebGL oder Netzwerk). Alternativ den 3D-Viewer des Bundes unten öffnen.'; }
}
async function groundH(lon, lat){
  try { const r = await Cesium.sampleTerrainMostDetailed(viewer.terrainProvider, [Cesium.Cartographic.fromDegrees(lon, lat)]); return r[0].height || 0; }
  catch(e){ return (S.hoehe || 400) + 48; }
}
async function home3D(){
  const h = await groundH(S.lon, S.lat); S.x.hEll = h;
  const mobile = window.innerWidth <= 760;
  viewer.camera.lookAt(Cesium.Cartesian3.fromDegrees(S.lon, S.lat, h + (mobile ? -25 : 8)), new Cesium.HeadingPitchRange(Cesium.Math.toRadians(25), Cesium.Math.toRadians(-32), mobile ? 260 : 190));
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  if (!mobile) viewer.camera.moveLeft(45);   // Objekt neben das Panel rücken
  viewer.scene.requestRender();
}
function clearMass(){ massEnt.forEach(e => viewer && viewer.entities.remove(e)); massEnt = []; }
function parseMass(t){
  const o = {};
  let m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:m)?\s*[x×*]\s*(\d+(?:[.,]\d+)?)/i); if (m){ o.l = parseFloat(m[1].replace(',', '.')); o.b = parseFloat(m[2].replace(',', '.')); }
  m = t.match(/(\d+)\s*(?:-\s*)?(?:geschoss|stöck|etage|og\b|vollgeschoss)/i); if (m) o.g = parseInt(m[1]);
  if (/sattel|giebel/i.test(t)) o.dach = 'sattel'; if (/flach/i.test(t)) o.dach = 'flach';
  m = t.match(/(-?\d+)\s*°/); if (m) o.rot = parseInt(m[1]);
  m = t.match(/first(?:höhe)?\s*(\d+(?:[.,]\d+)?)/i); if (m) o.first = parseFloat(m[1].replace(',', '.'));
  return o;
}
async function setMass(){
  if (!viewer) return;
  const txt = $('#m-text').value.trim(), p = txt ? parseMass(txt) : {};
  ['l', 'b', 'g', 'rot', 'first'].forEach(k => { if (p[k] != null) $('#m-' + k).value = p[k]; });
  if (p.dach) $('#m-dach').value = p.dach;
  const off = $('#m-dx').value.split(/[,;]/).map(v => parseFloat(v) || 0);
  const m = {l: +$('#m-l').value || 10, b: +$('#m-b').value || 8, g: Math.max(1, +$('#m-g').value || 1), gh: +$('#m-gh').value || 2.9, dach: $('#m-dach').value, first: +$('#m-first').value || 0, rot: +$('#m-rot').value || 0, dx: off[0] || 0, dy: off[1] || 0};
  store.set('ok.mass', m);
  clearMass();
  const lat0 = S.lat, lon0 = S.lon, cosL = Math.cos(lat0 * Math.PI / 180), a = -m.rot * Math.PI / 180;
  const P = (x, y) => { const xr = x * Math.cos(a) - y * Math.sin(a) + m.dx, yr = x * Math.sin(a) + y * Math.cos(a) + m.dy; return [lon0 + xr / (111320 * cosL), lat0 + yr / 110540]; };
  const c = [P(-m.l / 2, -m.b / 2), P(m.l / 2, -m.b / 2), P(m.l / 2, m.b / 2), P(-m.l / 2, m.b / 2)];
  const hs = await Promise.all(c.map(q => groundH(q[0], q[1]))), base = Math.min(...hs), top = Math.max(...hs) + m.g * m.gh;
  const col = Cesium.Color.fromCssColorString('#f5f0e6').withAlpha(0.92), edge = Cesium.Color.fromCssColorString('#1c1a16');
  massEnt.push(viewer.entities.add({polygon: {hierarchy: Cesium.Cartesian3.fromDegreesArray(c.flat()), height: base - 1, extrudedHeight: top, material: col, outline: true, outlineColor: edge}}));
  if (m.dach === 'sattel' && m.first > 0){
    const f1 = P(-m.l / 2, 0), f2 = P(m.l / 2, 0), ft = top + m.first, rc = Cesium.Color.fromCssColorString('#b3402a').withAlpha(0.95);
    const poly = pts => massEnt.push(viewer.entities.add({polygon: {hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights(pts.flat()), perPositionHeight: true, material: rc, outline: true, outlineColor: edge}}));
    poly([[...c[0], top], [...c[1], top], [...f2, ft], [...f1, ft]]);
    poly([[...c[3], top], [...c[2], top], [...f2, ft], [...f1, ft]]);
    poly([[...c[0], top], [...c[3], top], [...f1, ft]]);
    poly([[...c[1], top], [...c[2], top], [...f2, ft]]);
  }
  const gf = m.l * m.b * m.g, vol = m.l * m.b * m.g * m.gh + (m.dach === 'sattel' ? m.l * m.b * m.first / 2 : 0);
  $('#m-info').innerHTML = `Grundfläche ${fmt(m.l * m.b)} m² · Geschossfläche ${fmt(gf)} m² · Volumen ca. ${fmt(vol)} m³ · Höhe ab tiefstem Terrain ${fmt(top - base + (m.dach === 'sattel' ? m.first : 0), 1)} m${Math.max(...hs) - base > 0.5 ? ` · Terrainsprung im Grundriss ${fmt(Math.max(...hs) - base, 1)} m` : ''}`;
  viewer.scene.requestRender();
}
$('#v-drei').addEventListener('click', async e => {
  const id = e.target.id; if (!id || !viewer) return;
  if (id === 'c-home') home3D();
  if (id === 'm-set') setMass();
  if (id === 'm-del'){ clearMass(); $('#m-info').textContent = ''; viewer.scene.requestRender(); }
  if (id === 'g-on'){
    const k = $('#g-key').value.trim(); if (!k){ toast('Schlüssel eingeben'); return; }
    store.set('ok.gkey', k);
    try { if (!tiles3d.google){ tiles3d.google = await Cesium.Cesium3DTileset.fromUrl(`https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(k)}`, {showCreditsOnScreen: true}); viewer.scene.primitives.add(tiles3d.google); }
      tiles3d.google.show = true; tiles3d.geb.show = false; viewer.scene.globe.show = false; $('#c-geb').checked = false; toast('Google-3D aktiv'); }
    catch(err){ toast('Google-3D nicht ladbar: Schlüssel oder Map Tiles API prüfen'); }
    viewer.scene.requestRender();
  }
  if (id === 'g-off'){ if (tiles3d.google) tiles3d.google.show = false; viewer.scene.globe.show = true; tiles3d.geb.show = true; $('#c-geb').checked = true; viewer.scene.requestRender(); }
});
$('#v-drei').addEventListener('change', async e => {
  if (!viewer) return;
  if (e.target.id === 'c-geb'){ tiles3d.geb.show = e.target.checked; }
  if (e.target.id === 'c-veg'){
    if (e.target.checked && !tiles3d.veg){ try { tiles3d.veg = await Cesium.Cesium3DTileset.fromUrl('https://3d.geo.admin.ch/ch.swisstopo.vegetation.3d/v1/tileset.json'); viewer.scene.primitives.add(tiles3d.veg); tiles3d.veg.tileLoad.addEventListener(() => viewer.scene.requestRender()); } catch(err){ toast('Vegetation nicht ladbar'); } }
    if (tiles3d.veg) tiles3d.veg.show = e.target.checked;
  }
  viewer.scene.requestRender();
});

