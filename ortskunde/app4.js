'use strict';
/* ---------- Nachweis: Herkunft jeder Angabe und Kontroll-Checkliste ---------- */
const ART = {amt: ['Amtlich', 'g'], reg: ['Register', 'g'], mod: ['Modell', 'a'], grob: ['Grobe Schätzung', 'a'], abg: ['Abgeleitet', 'a'], fehlt: ['Nicht verfügbar', 'r']};
function nachweis(){
  const X = S.x || {}, g = S.g || {}, c = S.c, R = [];
  const add = (grp, k, v, src, layer, art, check, url) => R.push({grp, k, v: v == null || v === '' ? '–' : String(v), src, layer, art, check: check || null, url});
  const GWRs = 'Eidg. Gebäude- und Wohnungsregister GWR, BFS (Nachführung durch die Gemeinde)', GL = 'ch.bfs.gebaeude_wohnungs_register';
  const o = X.oereb && X.oereb.ok ? X.oereb : null, geod = X.geod && X.geod.ok ? X.geod.out : null;
  const gd = t => geod && geod.find(e => e.title.startsWith(t));
  // Standort
  add('Standort', 'Adresse, EGID', `${g.strname_deinr || '–'}, EGID ${g.egid || '–'}`, GWRs, GL, 'reg');
  add('Standort', 'Gemeinde, Kanton', `${S.gemeinde} (BFS ${S.bfs || '–'}), ${S.kanton}`, 'swissBOUNDARIES3D, swisstopo', 'ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill', 'amt');
  add('Standort', 'Parzelle, E-GRID', `${(S.parz && S.parz.number) || g.lparz || '–'}, ${(S.parz && S.parz.egris_egrid) || g.egrid || '–'}`, 'Amtliche Vermessung der Kantone (CadastralWebMap), swisstopo', 'ch.kantone.cadastralwebmap-farbe', 'amt');
  add('Standort', 'Koordinaten LV95', `${Math.round(S.E)} / ${Math.round(S.N)}`, S.g ? 'Gebäudekoordinate gemäss GWR' : 'Angetippter Kartenpunkt, umgerechnet mit der Näherungsformel von swisstopo (ca. 1 m)', S.g ? GL : null, S.g ? 'reg' : 'abg');
  add('Standort', 'Terrainhöhe', S.hoehe != null ? fmt(S.hoehe, 1) + ' m ü. M.' : null, 'Höhenmodell swissALTI3D, swisstopo (Höhendienst api3.geo.admin.ch)', null, 'mod', 'Höhen für die Ausführung (Kanalisation, Rückstau, Schwellen) vor Ort einmessen. Modellgenauigkeit ca. ±0.3 bis 0.5 m.');
  add('Standort', 'Bauzone', S.zone ? S.zone.ch_bez_d : c.inZone === false ? 'keine Bauzone' : null, 'Bauzonen Schweiz (harmonisiert), ARE', 'ch.are.bauzonen', 'amt', 'Die harmonisierte Hauptnutzung ersetzt die kommunale Zone nicht. Zonenart, Ausnützung und Sonderbauvorschriften in der Bau- und Zonenordnung nachschlagen.');
  if (o) add('Standort', 'Eigentumsbeschränkungen', `${o.rest.length} Einträge, ${[...new Set(o.rest.map(r => r.thema))].join('; ') || 'keine'}`, `ÖREB-Kataster Kanton ${S.kanton}, Live-Auszug (${S.oereb.oereb_webservice})`, null, 'amt', 'Rechtsverbindlich ist nur der Auszug des Kantons. PDF-Auszug zu den Projektakten legen und Rechtsvorschriften der betroffenen Themen lesen.', S.oereb.oereb_extract_pdf);
  else add('Standort', 'Eigentumsbeschränkungen', 'nicht abrufbar', `ÖREB-Kataster Kanton ${S.kanton}`, null, 'fehlt', 'ÖREB-Auszug als PDF öffnen und Zone, Lärmempfindlichkeitsstufe, Baulinien, belastete Standorte, Grundwasserschutz und Gewässerraum übernehmen.', S.oereb && S.oereb.oereb_extract_pdf);
  // Gebäude
  if (S.g){
    add('Gebäude', 'Baujahr / Bauperiode', g.gbauj || GWR.gbaup[g.gbaup], GWRs, GL, 'reg', c.vor1990 !== false ? 'Baujahr und spätere Umbauten im Bauarchiv bestätigen. Grundlage für den Schadstoffverdacht.' : null);
    add('Gebäude', 'Fläche, Geschosse, Wohnungen', `${g.garea || '–'} m², ${g.gastw || '–'} Geschosse, ${g.ganzwhg || '–'} Wohnungen`, GWRs, GL, 'reg', 'Registerwerte, teils aus der Volkszählung 2000. Für Berechnungen Pläne oder Aufmass verwenden.');
    add('Gebäude', 'Heizung und Warmwasser', `${GWR.wh[g.gwaerzh1] || '–'} / ${GWR.en[g.genh1] || '–'}; WW ${GWR.ww[g.gwaerzw1] || '–'} / ${GWR.en[g.genw1] || '–'}${g.gwaerdath1 && g.gwaerdath1 !== '-' ? ' (Stand ' + g.gwaerdath1 + ')' : ''}`, GWRs, GL, 'reg', 'Wärmeerzeuger, Energieträger, Baujahr und Leistung vor Ort aufnehmen. GWR-Angaben zur Heizung sind häufig veraltet.');
  }
  if (S.roofs.length) add('Gebäude', 'Dachflächen, Neigung, PV-Ertrag', `${fmt(c.roofArea)} m², ${c.dachform}, ${fmt(c.pvKwh)} kWh/a`, 'Solarenergie: Eignung Dächer (sonnendach.ch), BFE, abgeleitet aus swissBUILDINGS3D', 'ch.bfe.solarenergie-eignung-daecher', 'mod', 'Für die PV-Auslegung Dachaufbauten, Verschattung und Statik vor Ort prüfen.');
  if (c.hgt) add('Gebäude', 'Heizgradtage', fmt(c.hgt) + ' Kd/a', 'sonnendach.ch, BFE (Klimadaten MeteoSchweiz)', 'ch.bfe.solarenergie-eignung-daecher', 'mod', 'Für die Heizlast die Klimadaten nach SIA 2028 bzw. SIA 384/2 verwenden.');
  // Wärmequellen
  const d = X.drill, gc = d && d.ground_category, cc = d && d.canton_config || {};
  if (gc && [1, 2, 3].includes(gc.harmonized_value)) add('Wärmequellen', 'Erdwärmesonden', `${{1: 'zulässig, allgemeine Auflagen', 2: 'zulässig, spezielle Auflagen', 3: 'nicht zulässig'}[gc.harmonized_value]} (${gc.source_values || ''})`, `Kantonale Erdwärmekarte ${S.kanton}, abgefragt über «Kann ich bohren?» (BFE). Kantonsdienst: ${cc.wms_url || '–'}`, null, 'amt', 'Auskunft ohne Rechtsanspruch. Auflagen (Bohrtiefe, Grundwasserstockwerke) auf der kantonalen Karte nachsehen, Bewilligung einholen.', cc.thematic_geoportal_url);
  else add('Wärmequellen', 'Erdwärmesonden', 'keine Angabe', `Kantonale Erdwärmekarte ${S.kanton} über «Kann ich bohren?» (BFE)`, null, 'fehlt', 'Zulässigkeit direkt bei der kantonalen Fachstelle oder im kantonalen Geoportal abklären.', cc.thematic_geoportal_url || cc.cantonal_energy_service_url);
  if (S.gwp) add('Wärmequellen', 'Grundwasser: Flurabstand, Mächtigkeit', `${fmt(S.gwp.groundwater_depth_m, 1)} m / ${fmt(S.gwp.groundwater_thickness_m, 1)} m`, 'Grundwasserwärmenutzungspotenzial, BFE (schweizweite Modellierung je Grundwasserkörper)', 'ch.bfe.grundwasserwaermenutzungspotential', 'grob', 'Mittelwert über den ganzen Grundwasserkörper. Für Versickerung, Untergeschosse und Grundwassernutzung die kantonale Grundwasserkarte bzw. ein hydrogeologisches Gutachten verwenden.');
  add('Wärmequellen', 'Thermische Netze im Umkreis von 1 km', S.netze.length ? S.netze.map(n => n.name).join('; ') : 'keine', 'Thermische Netze, BFE (freiwillige Meldungen der Betreiber, Standort teils nur quartiergenau)', 'ch.bfe.thermische-netze', 'grob', 'Versorgungsgebiet und Ausbauplanung beim Betreiber und in der kommunalen Energieplanung bestätigen. Das Verzeichnis ist nicht vollständig.');
  // Luft und Lärm
  if (X.aul){
    add('Luft und Lärm', 'NO₂-Jahresmittel', `${AIR_YEARS.map((y, i) => `${y}: ${X.no2[i] ?? '–'}`).join(', ')} µg/m³`, 'Luftbelastungskarten Jahreswerte, BAFU (Modell Meteotest, Raster 20 m)', 'ch.bafu.luftreinhaltung-stickstoffdioxid', 'mod');
    add('Luft und Lärm', 'PM10-Jahresmittel', `${AIR_YEARS.map((y, i) => `${y}: ${X.pm10[i] ?? '–'}`).join(', ')} µg/m³`, 'Luftbelastungskarten Jahreswerte, BAFU (Modell Meteotest, Raster 100 m)', 'ch.bafu.luftreinhaltung-feinstaub_pm10', 'mod');
    add('Luft und Lärm', 'Aussenluftklasse', `${X.aul.klasse} (${fmt(X.aul.ratio * 100, 0)} % des LRV-Grenzwerts, massgebend ${X.aul.massgebend})`, 'Eigene Berechnung: Dreijahresmittel gegen LRV-Grenzwerte NO₂ 30 und PM10 20 µg/m³, Klassierung nach SIA 382/1', null, 'abg', X.aul.ratio > 0.8 ? 'Wert nahe an oder über der Klassengrenze: Messdaten der nächsten kantonalen Station beiziehen und lokale Quellen an der Fassung beurteilen.' : 'Lokale Quellen an der Aussenluftfassung beurteilen (Strasse, Tiefgarage, Kamine, Fortluft).');
  } else add('Luft und Lärm', 'Aussenluftklasse', 'nicht bestimmbar', 'Luftbelastungskarten BAFU', 'ch.bafu.luftreinhaltung-stickstoffdioxid', 'fehlt', 'NO₂- und PM10-Jahresmittel auf map.geo.admin.ch oder bei der kantonalen Luftreinhaltefachstelle ablesen.');
  const L = X.laerm || {};
  add('Luft und Lärm', 'Strassenlärm Tag / Nacht', `${L.sT ?? '–'} / ${L.sN ?? '–'} dB(A)`, 'Lärmdatenbank sonBASE, BAFU (Modell, Verkehrsdaten 2021)', 'ch.bafu.laerm-strassenlaerm_tag', 'mod', (L.sT != null && L.sT >= 55) || (L.sN != null && L.sN >= 45) ? 'Pegel im Bereich der Grenzwerte: kantonalen Strassenlärmkataster und Empfindlichkeitsstufe beiziehen, Lärmgutachten prüfen.' : null);
  add('Luft und Lärm', 'Eisenbahnlärm Tag / Nacht', `${L.bT ?? '–'} / ${L.bN ?? '–'} dB(A)`, 'Lärmdatenbank sonBASE, BAFU (Modell)', 'ch.bafu.laerm-bahnlaerm_tag', 'mod', (L.bN != null && L.bN >= 45) ? 'Bahnlärm relevant: Emissionskataster BAV beiziehen.' : null);
  add('Luft und Lärm', 'Radon', c.radon != null ? c.radon + ' %' : null, 'Radonkarte, BAG (Wahrscheinlichkeit, 300 Bq/m³ zu überschreiten)', 'ch.bag.radonkarte', 'mod', c.radon != null && c.radon > 10 ? 'Erhöhte Wahrscheinlichkeit: Radonmessung im Bestand bzw. Schutzmassnahmen im Neubau vorsehen.' : null);
  add('Luft und Lärm', 'Erdbebenzone', X.quake, 'Erdbebenzonen SIA 261, BAFU', 'ch.bafu.gefahren-gefaehrdungszonen', 'amt');
  if (X.hagel != null) add('Luft und Lärm', 'Hagel 50-jährlich', fmt(X.hagel, 1) + ' cm', 'Hagelgefährdung, MeteoSchweiz (Hagelklima Schweiz)', 'ch.meteoschweiz.hagelgefaehrdung-korngroesse_50_jahre', 'mod');
  // Entwässerung
  add('Entwässerung', 'Nächste ARA', X.ara ? `${X.ara.name}, ${fmt(X.ara.dist / 1000, 1)} km` : null, 'Kläranlagen, BAFU (Zuordnung nach Luftlinie, nicht nach Einzugsgebiet)', 'ch.bafu.gewaesserschutz-klaeranlagen_ausbaugroesse', 'abg', 'Tatsächliches ARA-Einzugsgebiet bei der Gemeinde bestätigen, falls relevant (Industrieabwasser, Einleitbedingungen).');
  add('Entwässerung', 'Entwässerungssystem (Misch / Trenn)', 'nicht in den Karten', 'Genereller Entwässerungsplan der Gemeinde. Trennung auf dem Grundstück nach SN 592000:2024 Ziff. 2.4.10', null, 'fehlt', 'System, Anzahl Anschlüsse und Einleitbeschränkung bei der Gemeinde anfragen (Vorlage unter «Pläne & Anfragen»).');
  add('Entwässerung', 'Rückstauhöhe', (() => { const v = store.get(rsKey()) || {}, k = parseFloat(v.sohle) + parseFloat(v.rsh); return isNaN(k) ? 'nicht in den Karten' : `Rückstaukote ${fmt(k, 2)} m ü. M. (Eingabe: Sohle ${v.sohle}, RSH ${v.rsh})`; })(), 'Auskunft der Gemeinde je Haltung (SN 592000: Rückstauhöhe ist bei der Gemeinde anzufragen, Mass ab Sohle des öffentlichen Kanals)', null, 'fehlt', 'RSH und Sohlenkote am Anschlusspunkt bei der Gemeinde anfragen und im Register Entwässerung eintragen. Deckel und Sohle einmessen.');
  add('Entwässerung', 'Grundwasservorkommen', X.gwv || (S.gwk ? S.gwk.gwkname : 'keines kartiert'), 'Hydrogeologische Karte 1:500 000, swisstopo; Grundwasserkörper, BAFU', 'ch.swisstopo.geologie-hydrogeologische_karte-grundwasservorkommen', 'grob');
  if (X.slope != null) add('Entwässerung', 'Geländeneigung', `${fmt(X.slope, 0)} %, Gefälle Richtung ${X.fall}`, 'Eigene Berechnung aus vier Höhenpunkten im Abstand von 15 m (swissALTI3D)', null, 'abg');
  add('Entwässerung', 'Versickerung', 'Vorabschätzung, siehe Register Entwässerung', 'Abgeleitet aus ÖREB, Grundwasser- und Geländedaten', null, 'abg', 'Kantonale Versickerungs- bzw. Gewässerschutzkarte konsultieren, Sondierung und Sickerversuch veranlassen.');
  const gs = gd('Gewässerschutz');
  if (gs && !gs.note) add('Entwässerung', 'Gewässerschutzbereich', gs.rows.map(r => r.text).join(' | ').slice(0, 200), 'Planerischer Gewässerschutz, Kanton, über geodienste.ch', null, 'amt');
  else add('Entwässerung', 'Gewässerschutzbereich (Au, Ao, üB)', gs ? gs.note : 'nicht abrufbar', `Gewässerschutzkarte Kanton ${S.kanton}`, null, gs && gs.note === 'Kein Eintrag am Standort' ? 'amt' : 'fehlt', gs && gs.note === 'Kein Eintrag am Standort' ? null : 'Gewässerschutzbereich im kantonalen Geoportal ablesen (massgebend für Untergeschosse, Versickerung, Erdsonden).', S.parz && S.parz.geoportal_url);
  // Schutz und Gefahren
  add('Schutz und Gefahren', 'ISOS-Ortsbild im Umkreis von 2 km', S.isos.length ? S.isos.map(i => i.name).join(', ') : 'keines', 'ISOS, BAK (als Punkt je Ortsbild geführt)', 'ch.bak.bundesinventar-schuetzenswerte-ortsbilder', 'amt', S.isos.length ? 'Ob das Grundstück im Perimeter liegt und welches Erhaltungsziel gilt, im GISOS-Blatt prüfen.' : null, S.isos[0] && S.isos[0].url);
  add('Schutz und Gefahren', 'Kulturgüter in 40 m', S.kgs.length ? S.kgs.map(k => k.beschreibung).join(', ') : 'keine', 'KGS-Inventar (A-Objekte), BABS', 'ch.babs.kulturgueter', 'amt');
  add('Schutz und Gefahren', 'Kommunales und kantonales Denkmalinventar', o && o.rest.some(r => /schutz|denkmal|kultur|ortsbild/i.test(r.thema + r.text)) ? 'Hinweis im ÖREB-Auszug vorhanden' : 'nicht in den abgefragten Daten', 'Inventare der Gemeinde und der kantonalen Denkmalpflege', null, 'fehlt', 'Immer beim Bauamt bzw. bei der Denkmalpflege nachfragen. Inventare sind nicht schweizweit digital verfügbar.');
  const kb = gd('Kataster der belasteten'), kbO = o && o.rest.some(r => /belastet/i.test(r.thema));
  add('Schutz und Gefahren', 'Belastete Standorte', S.kbs.length ? 'Eintrag Bundeskataster' : kbO ? 'Eintrag gemäss ÖREB' : kb && kb.rows.length ? kb.rows.map(r => r.text).join(' | ').slice(0, 160) : o || (kb && kb.note === 'Kein Eintrag am Standort') ? 'kein Eintrag' : 'kantonaler Kataster nicht abrufbar', 'KbS Bund (BAV, VBS, BAZL); kantonaler KbS über ÖREB bzw. geodienste.ch', 'ch.bav.kataster-belasteter-standorte-oev', o || (kb && !/nicht|Freigabe/.test(kb.note)) ? 'amt' : 'fehlt', o || (kb && !/nicht|Freigabe/.test(kb.note)) ? null : 'Kantonalen Kataster der belasteten Standorte im Geoportal prüfen.', S.parz && S.parz.geoportal_url);
  const gk = gd('Gefahrenkarte'), gfO = o ? o.rest.filter(r => /gefahr/i.test(r.thema)) : [];
  if (gfO.length) add('Schutz und Gefahren', 'Naturgefahren', gfO.map(r => `${r.thema}: ${r.text || 'Eintrag'}${r.pct != null ? ' (' + r.pct + ' %)' : ''}`).join(' | ').slice(0, 240), `ÖREB-Kataster Kanton ${S.kanton} (kantonales Zusatzthema)`, null, 'amt', 'Gefahrenart, Gefahrenstufe und Auflagen im ÖREB-Auszug lesen, Objektschutznachweis klären.', S.oereb.oereb_extract_pdf);
  else add('Schutz und Gefahren', 'Naturgefahren', gk && gk.rows.length ? gk.rows.map(r => r.text).join(' | ').slice(0, 200) : gk && gk.note === 'Kein Eintrag am Standort' ? 'kein Eintrag' : 'nicht abrufbar', `Gefahrenkarte Kanton ${S.kanton} über geodienste.ch`, null, gk && (gk.rows.length || gk.note === 'Kein Eintrag am Standort') ? 'amt' : 'fehlt', gk && gk.note === 'Kein Eintrag am Standort' ? null : 'Kantonale Gefahrenkarte und Gefährdungskarte Oberflächenabfluss prüfen, Objektschutz klären.', S.parz && S.parz.geoportal_url);
  if (c.zw != null) add('Schutz und Gefahren', 'Zweitwohnungsanteil', fmt(c.zw, 1) + ' %', 'Wohnungsinventar, ARE', 'ch.are.wohnungsinventar-zweitwohnungsanteil', 'amt');
  return R;
}
const nwKey = () => 'ok.nw.' + (S.g ? S.g.egid : Math.round(S.E) + '_' + Math.round(S.N));
function renderNachweis(){
  if (!S.x || !S.x.ready) return;
  const R = nachweis(), ck = store.get(nwKey()) || {}, todo = R.filter(r => r.check);
  const E = Math.round(S.E), N = Math.round(S.N);
  const link = r => r.url ? r.url : r.layer ? `https://map.geo.admin.ch/?lang=de&E=${E}&N=${N}&zoom=10&bgLayer=ch.swisstopo.pixelkarte-grau&layers=${r.layer}` : null;
  const grp = [...new Set(R.map(r => r.grp))];
  $('#v-nachweis').innerHTML = `<h1>Nachweis und Kontrolle</h1><div class="sub">${titel()} · ${untertitel()}<br>Abfrage vom ${S.ts}</div>
    <div class="box"><b>${todo.length} von ${R.length} Angaben sind durch eine Fachperson zu prüfen</b><br><small>Amtliche Daten und Registerauszüge ohne Vorbehalt stehen nicht in der Checkliste. Modellwerte, Schätzungen, eigene Ableitungen und fehlende Daten schon, wo sie für die Planung zählen.</small></div>
    <h2>Kontroll-Checkliste</h2>
    ${grp.map(gn => { const l = todo.filter(r => r.grp === gn); return l.length ? `<div class="grp">${esc(gn)}</div>` + l.map(r => { const id = r.grp + '|' + r.k; return `<div class="item${ck[id] ? ' done' : ''}"><input type="checkbox" data-nw="${esc(id)}" ${ck[id] ? 'checked' : ''} aria-label="geprüft">
      <details><summary>${esc(r.k)} <span class="tag ${ART[r.art][1]}" style="font-weight:400">${ART[r.art][0]}</span><div class="why">${esc(r.check)}</div></summary>
      <p><b>Wert im Tool:</b> ${esc(r.v)}</p><div class="meta"><b>Quelle:</b> ${esc(r.src)}${r.layer ? `<br><b>Datensatz:</b> ${esc(r.layer)}` : ''}${link(r) ? `<br><a href="${esc(link(r))}" target="_blank" rel="noopener">An der Quelle nachprüfen</a>` : ''}</div></details></div>`; }).join('') : ''; }).join('')}
    <h2>Herkunft aller Angaben</h2>
    ${grp.map(gn => `<div class="grp">${esc(gn)}</div>` + R.filter(r => r.grp === gn).map(r => `<div class="src"><span class="dot ${ART[r.art][1]}"></span><div><b>${esc(r.k)}</b><p>${esc(r.v)}</p><small>${ART[r.art][0]} · ${esc(r.src)}${r.layer ? ` · ${esc(r.layer)}` : ''}${link(r) ? ` · <a href="${esc(link(r))}" target="_blank" rel="noopener">Quelle öffnen</a>` : ''}</small></div></div>`).join('')).join('')}
    <div style="margin-top:14px"><button class="btn" id="nw-copy">Nachweis als Text kopieren</button></div>
    <p class="note"><b>Einstufung:</b> Amtlich = Geobasisdaten oder Kataster einer Behörde. Register = behördliches Register mit bekannter Nachführungslücke. Modell = flächendeckende Berechnung, nicht standortgenau. Grobe Schätzung = kleinmassstäbliche Karte oder Mittelwert. Abgeleitet = im Tool berechnet. Die Pflichtenliste nennt ihre Rechtsgrundlagen je Eintrag.</p>`;
}
$('#v-nachweis').addEventListener('change', e => { const id = e.target.dataset.nw; if (!id) return; const ck = store.get(nwKey()) || {}; ck[id] = e.target.checked; store.set(nwKey(), ck); e.target.closest('.item').classList.toggle('done', e.target.checked); });
$('#v-nachweis').addEventListener('click', e => {
  if (e.target.id !== 'nw-copy') return;
  const R = nachweis(), ck = store.get(nwKey()) || {}, L = [`NACHWEIS STANDORTDATEN`, `${(S.g && S.g.strname_deinr) || 'Standort'}, ${S.gemeinde} ${S.kanton}`, `Abfrage vom ${S.ts}`, ''];
  [...new Set(R.map(r => r.grp))].forEach(gn => { L.push(gn.toUpperCase()); R.filter(r => r.grp === gn).forEach(r => { L.push(`${r.k}: ${r.v}`, `   Quelle: ${r.src}${r.layer ? ' [' + r.layer + ']' : ''} (${ART[r.art][0]})`); if (r.check) L.push(`   [${ck[r.grp + '|' + r.k] ? 'x' : ' '}] Prüfen: ${r.check}`); }); L.push(''); });
  copyText(L.join('\n'));
});

renderKarten();
const last = store.get('ok.last');
if (last && last.lat){ q.value = last.label || ''; select(last.lat, last.lon, last.featureId); }

