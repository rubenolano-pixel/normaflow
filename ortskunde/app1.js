'use strict';
/* ---------- Hilfen ---------- */
const API = 'https://api3.geo.admin.ch/rest/services';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (n, d = 0) => n == null || isNaN(n) ? '–' : Number(n).toLocaleString('de-CH', {maximumFractionDigits: d, minimumFractionDigits: d});
const getJ = async url => { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
function toast(t){ const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 2600); }
const store = { get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} } };

// WGS84 -> LV95 (Näherungsformel swisstopo, Genauigkeit ca. 1 m)
function toLV95(lat, lon){
  const p = (lat * 3600 - 169028.66) / 10000, l = (lon * 3600 - 26782.5) / 10000;
  return {
    E: 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l * l * l,
    N: 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p * p * p
  };
}
// Identify: Toleranz in Metern (Kartenausschnitt so gewählt, dass 1 Pixel = 1 m)
function ident(E, N, layer, tolM = 0, extra = ''){
  return getJ(`${API}/all/MapServer/identify?geometry=${E.toFixed(1)},${N.toFixed(1)}&geometryType=esriGeometryPoint&sr=2056&layers=all:${layer}&tolerance=${tolM}&mapExtent=0,0,1000,1000&imageDisplay=1000,1000,96&returnGeometry=false&lang=de${extra}`)
    .then(d => (d.results || []).map(f => f.attributes || f.properties))
    .catch(() => null);   // null = Abfrage nicht möglich
}

/* ---------- GWR-Codes ---------- */
const GWR = {
  gstat: {1001:'projektiert',1002:'bewilligt',1003:'im Bau',1004:'bestehend',1005:'nicht nutzbar',1007:'abgebrochen',1008:'nicht realisiert'},
  gkat: {1010:'Provisorische Unterkunft',1020:'Reines Wohngebäude',1030:'Wohngebäude mit Nebennutzung',1040:'Gebäude mit teilweiser Wohnnutzung',1060:'Gebäude ohne Wohnnutzung',1080:'Sonderbau'},
  gklas: {1110:'Einfamilienhaus',1121:'Zweifamilienhaus',1122:'Mehrfamilienhaus (3+ Wohnungen)',1130:'Wohngebäude für Gemeinschaften',1211:'Hotelgebäude',1212:'Kurzfristige Beherbergung',1220:'Bürogebäude',1230:'Gross- und Einzelhandel',1231:'Restaurant / Bar',1241:'Verkehrs- und Nachrichtenwesen',1242:'Garagengebäude',1251:'Industriegebäude',1252:'Behälter, Silo, Lager',1261:'Kultur und Freizeit',1262:'Museum / Bibliothek',1263:'Schule / Hochschule',1264:'Spital / Klinik',1265:'Sporthalle',1271:'Landwirtschaftliches Betriebsgebäude',1272:'Kirche / Kultgebäude',1273:'Denkmal, geschütztes Bauwerk',1274:'Sonstiger Hochbau',1275:'Kollektive Unterkunft',1276:'Tierhaltung',1277:'Pflanzenbau',1278:'Anderes landw. Gebäude'},
  gbaup: {8011:'vor 1919',8012:'1919–1945',8013:'1946–1960',8014:'1961–1970',8015:'1971–1980',8016:'1981–1985',8017:'1986–1990',8018:'1991–1995',8019:'1996–2000',8020:'2001–2005',8021:'2006–2010',8022:'2011–2015',8023:'nach 2015'},
  gbaupMax: {8011:1918,8012:1945,8013:1960,8014:1970,8015:1980,8016:1985,8017:1990,8018:1995,8019:2000,8020:2005,8021:2010,8022:2015,8023:2100},
  wh: {7400:'Kein Wärmeerzeuger',7410:'Wärmepumpe (ein Gebäude)',7411:'Wärmepumpe (mehrere Gebäude)',7420:'Thermische Solaranlage',7421:'Thermische Solaranlage (mehrere Gebäude)',7430:'Heizkessel (ein Gebäude)',7431:'Heizkessel (mehrere Gebäude)',7432:'Heizkessel nicht kondensierend',7433:'Heizkessel nicht kondensierend (mehrere Gebäude)',7434:'Heizkessel kondensierend',7435:'Heizkessel kondensierend (mehrere Gebäude)',7436:'Ofen',7440:'Wärmekraftkopplung',7441:'Wärmekraftkopplung (mehrere Gebäude)',7450:'Elektrospeicher-Zentralheizung',7451:'Elektrospeicher-Zentralheizung (mehrere Gebäude)',7452:'Elektro direkt',7460:'Wärmetauscher / Fernwärme',7461:'Wärmetauscher / Fernwärme (mehrere Gebäude)',7499:'Andere'},
  en: {7500:'Keine',7501:'Luft',7510:'Erdwärme',7511:'Erdwärmesonde',7512:'Erdregister',7513:'Wasser (Grund-, Oberflächen-, Abwasser)',7520:'Gas',7530:'Heizöl',7540:'Holz',7541:'Stückholz',7542:'Pellets',7543:'Holzschnitzel',7550:'Abwärme',7560:'Elektrizität',7570:'Sonne (thermisch)',7580:'Fernwärme',7581:'Fernwärme Hochtemperatur',7582:'Fernwärme Niedertemperatur',7598:'Unbestimmt',7599:'Andere'},
  ww: {7600:'Kein Wärmeerzeuger',7610:'Wärmepumpe',7620:'Thermische Solaranlage',7630:'Heizkessel',7632:'Heizkessel nicht kondensierend',7634:'Heizkessel kondensierend',7640:'Wärmekraftkopplung',7650:'Zentraler Elektroboiler',7651:'Kleinboiler',7660:'Wärmetauscher / Fernwärme',7699:'Andere'}
};
const KT = {ZH:'Zürich',BE:'Bern',LU:'Luzern',UR:'Uri',SZ:'Schwyz',OW:'Obwalden',NW:'Nidwalden',GL:'Glarus',ZG:'Zug',FR:'Freiburg',SO:'Solothurn',BS:'Basel-Stadt',BL:'Basel-Landschaft',SH:'Schaffhausen',AR:'Appenzell Ausserrhoden',AI:'Appenzell Innerrhoden',SG:'St. Gallen',GR:'Graubünden',AG:'Aargau',TG:'Thurgau',TI:'Tessin',VD:'Waadt',VS:'Wallis',NE:'Neuenburg',GE:'Genf',JU:'Jura'};
const ZONE = {'11':'Wohnzonen','12':'Arbeitszonen','13':'Mischzonen','14':'Zentrumszonen','15':'Zonen für öffentliche Nutzungen','16':'Eingeschränkte Bauzonen','17':'Tourismus- und Freizeitzonen','18':'Verkehrszonen innerhalb der Bauzonen','19':'Weitere Bauzonen'};
const SOLKL = {1:['gering','#7fb2d9'],2:['mittel','#f0e04a'],3:['gut','#f5b335'],4:['sehr gut','#ee7a2a'],5:['hervorragend','#d8342a']};
const himmel = a => a == null ? '–' : ['S','SW','W','NW','N','NO','O','SO'][Math.round((((a % 360) + 360) % 360) / 45) % 8];

/* ---------- Karte ---------- */
const map = L.map('map', {zoomControl:false, minZoom:7, maxZoom:21}).setView([46.82, 8.23], 8);
L.control.zoom({position:'bottomright'}).addTo(map);
const ATTR = '© <a href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">swisstopo</a>, geo.admin.ch';
const wmts = id => `https://wmts.geo.admin.ch/1.0.0/${id}/default/current/3857/{z}/{x}/{y}.jpeg`;
const base = {
  luft: L.tileLayer(wmts('ch.swisstopo.swissimage'), {maxNativeZoom:20, maxZoom:21, attribution:ATTR}),
  karte: L.tileLayer(wmts('ch.swisstopo.pixelkarte-farbe'), {maxNativeZoom:18, maxZoom:21, attribution:ATTR})
};
base.luft.addTo(map);
const OVER = [
  ['ch.kantone.cadastralwebmap-farbe','Amtliche Vermessung (Parzellen)',.75],
  ['ch.bfe.solarenergie-eignung-daecher','Solarenergie: Eignung Dächer',.8],
  ['ch.are.bauzonen','Bauzonen (harmonisiert)',.55],
  ['ch.bfs.gebaeude_wohnungs_register_waermequelle_heizung','GWR: Energiequelle der Heizung',.9],
  ['ch.bfe.thermische-netze','Thermische Netze',.9],
  ['ch.bag.radonkarte','Radonkarte',.5],
  ['ch.bafu.gefaehrdungskarte-oberflaechenabfluss','Gefährdung Oberflächenabfluss',.65],
  ['ch.bafu.gefahren-gefaehrdungszonen','Erdbebenzonen SIA 261',.5],
  ['ch.bafu.laerm-strassenlaerm_tag','Strassenlärm Tag',.55],
  ['ch.bafu.laerm-bahnlaerm_nacht','Eisenbahnlärm Nacht',.55],
  ['ch.bak.bundesinventar-schuetzenswerte-ortsbilder','ISOS Ortsbilder',.8],
  ['ch.babs.kulturgueter','Kulturgüter (KGS-Inventar)',.9]
];
const overLayers = {};
const wms = (id, op) => L.tileLayer.wms('https://wms.geo.admin.ch/', {layers:id, format:'image/png', transparent:true, opacity:op, maxZoom:21, attribution:ATTR});
let gemLayer = null, gemLabel = null, roofLayer = null, pin = null;

/* ---------- Zustand ---------- */
let S = null;         // aktueller Standort
let scenario = 'heizung';
let reqNo = 0;
let measureMode = false;

/* ---------- Suche ---------- */
const q = $('#q'), sugg = $('#sugg');
let sTimer;
q.addEventListener('input', () => { clearTimeout(sTimer); sTimer = setTimeout(() => search(q.value), 220); });
q.addEventListener('keydown', e => { if (e.key === 'Enter'){ const b = sugg.querySelector('button'); if (b) b.click(); } if (e.key === 'Escape') sugg.style.display = 'none'; });
$('#qclear').onclick = () => { q.value = ''; sugg.style.display = 'none'; q.focus(); };
document.addEventListener('click', e => { if (!e.target.closest('#searchwrap')) sugg.style.display = 'none'; });
async function search(text, auto){
  text = text.trim(); if (text.length < 3){ sugg.style.display = 'none'; return; }
  let d; try { d = await getJ(`${API}/api/SearchServer?searchText=${encodeURIComponent(text)}&type=locations&origins=address,zipcode,gg25&limit=8&sr=4326&lang=de`); }
  catch(e){ sugg.innerHTML = '<button disabled>Suche nicht erreichbar. Internetverbindung prüfen.</button>'; sugg.style.display = 'block'; return; }
  const res = d.results || [];
  if (auto){ if (res[0]) pick(res[0].attrs); else toast('Adresse nicht gefunden'); return; }
  sugg.innerHTML = res.length ? '' : '<button disabled>Keine Treffer</button>';
  res.forEach(r => {
    const a = r.attrs, b = document.createElement('button');
    const kind = a.origin === 'address' ? '' : a.origin === 'gg25' ? 'Gemeinde' : 'PLZ';
    b.innerHTML = esc(a.label.replace(/<[^>]+>/g, '')) + (kind ? `<small>${kind}</small>` : '');
    b.onclick = () => pick(a);
    sugg.appendChild(b);
  });
  sugg.style.display = 'block';
}
function pick(a){
  sugg.style.display = 'none'; q.blur();
  q.value = a.label.replace(/<[^>]+>/g, '');
  if (a.origin === 'address') select(a.lat, a.lon, a.featureId);
  else { map.setView([a.lat, a.lon], a.origin === 'gg25' ? 13 : 15); toast('Gebäude auf der Karte antippen'); }
}
$('#demo').addEventListener('click', e => { const b = e.target.closest('button'); if (b){ q.value = b.dataset.q; search(b.dataset.q, true); } });
map.on('click', e => measureMode ? measure(e.latlng) : select(e.latlng.lat, e.latlng.lng, null));

/* ---------- Standort laden ---------- */
async function select(lat, lon, featureId){
  const my = ++reqNo;
  setTab('standort');
  $('#v-standort').innerHTML = '<p class="load">Standortdaten werden geladen …</p>';
  $('#v-gebaeude').innerHTML = $('#v-pflichten').innerHTML = '<p class="load">Lädt …</p>';
  $('#panel').classList.remove('min');

  // 1) Gebäude aus dem GWR
  let g = null;
  try {
    if (featureId) g = (await getJ(`${API}/ech/MapServer/ch.bfs.gebaeude_wohnungs_register/${featureId}?sr=4326&geometryFormat=geojson&lang=de`)).feature.properties;
    else {
      const p = toLV95(lat, lon);
      const hits = await ident(p.E, p.N, 'ch.bfs.gebaeude_wohnungs_register', 25) || [];
      hits.sort((a, b) => Math.hypot(a.gkode - p.E, a.gkodn - p.N) - Math.hypot(b.gkode - p.E, b.gkodn - p.N));
      g = hits[0] || null;
    }
  } catch(e){ g = null; }
  if (my !== reqNo) return;

  const click = toLV95(lat, lon);
  const E = g && g.gkode ? g.gkode : click.E, N = g && g.gkodn ? g.gkodn : click.N;
  S = {lat, lon, E, N, g, loaded:false};
  if (pin) pin.remove();
  pin = L.circleMarker([lat, lon], {radius:8, color:'#fff', weight:3, fillColor:'#b3402a', fillOpacity:1}).addTo(map);
  if (featureId) centerOn(lat, lon, 19);

  // 2) alle Standortabfragen parallel
  const yr = new Date().getFullYear();
  const gemQ = y => getJ(`${API}/all/MapServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill&tolerance=0&mapExtent=0,0,1,1&imageDisplay=1,1,96&returnGeometry=true&geometryFormat=geojson&lang=de&timeInstant=${y}`).then(d => d.results || []);
  const gemP = gemQ(yr).then(r => r.length ? r : gemQ(yr - 1)).catch(() => null);
  const roofP = ident(E, N, 'ch.bfe.solarenergie-eignung-daecher', 3).then(r => {
    const id = r && r.find(x => x.building_id) ; if (!id) return [];
    return getJ(`${API}/all/MapServer/find?layer=ch.bfe.solarenergie-eignung-daecher&searchField=building_id&searchText=${id.building_id}&contains=false&returnGeometry=true&geometryFormat=geojson&sr=4326`).then(d => d.results || []);
  }).catch(() => null);
  const [gem, zone, radon, parz, oereb, isos, kgs, gwk, gwp, zw, netze, minergie, kbsOev, kbsMil, kbsFlug, hoehe, roofs] = await Promise.all([
    gemP,
    ident(E, N, 'ch.are.bauzonen'),
    ident(E, N, 'ch.bag.radonkarte'),
    ident(E, N, 'ch.kantone.cadastralwebmap-farbe'),
    ident(E, N, 'ch.swisstopo-vd.stand-oerebkataster'),
    ident(E, N, 'ch.bak.bundesinventar-schuetzenswerte-ortsbilder', 2000),
    ident(E, N, 'ch.babs.kulturgueter', 40),
    ident(E, N, 'ch.bafu.grundwasserkoerper'),
    ident(E, N, 'ch.bfe.grundwasserwaermenutzungspotential'),
    ident(E, N, 'ch.are.wohnungsinventar-zweitwohnungsanteil'),
    ident(E, N, 'ch.bfe.thermische-netze', 1000),
    ident(E, N, 'ch.bfe.minergiegebaeude', 15),
    ident(E, N, 'ch.bav.kataster-belasteter-standorte-oev', 5),
    ident(E, N, 'ch.vbs.kataster-belasteter-standorte-militaer', 5),
    ident(E, N, 'ch.bazl.kataster-belasteter-standorte-zivilflugplaetze', 5),
    getJ(`${API}/height?easting=${E.toFixed(1)}&northing=${N.toFixed(1)}`).then(d => parseFloat(d.height)).catch(() => null),
    roofP
  ]);
  if (my !== reqNo) return;

  const gp = gem && gem[0] ? gem[0].properties : null;
  Object.assign(S, {
    loaded:true, gemFeat: gem && gem[0], zone: zone && zone[0], zoneOk: zone !== null, radon: radon && radon[0], parz: parz && parz[0],
    oereb: oereb && oereb[0], oerebAll: oereb || [], isos: dedupe(isos || [], 'nummer'), isosOk: isos !== null, kgs: kgs || [], gwk: gwk && gwk[0], gwp: gwp && gwp[0], zw: zw && zw[0],
    netze: dedupe(netze || [], 'name'), minergie: minergie || [], kbs: [...(kbsOev || []), ...(kbsMil || []), ...(kbsFlug || [])], hoehe, roofs: roofs || [], roofsOk: roofs !== null,
    gemeinde: (g && g.ggdename) || (gp && gp.gemname) || '',
    bfs: (g && g.ggdenr) || (gp && gp.gde_nr) || null,
    kanton: (g && g.gdekt) || (gp && gp.kanton) || (parz && parz[0] && parz[0].ak) || ''
  });
  derive();
  drawMap();
  S.x = {};
  renderStandort(); renderGebaeude(); renderPflichten(); renderKarten();
  store.set('ok.last', {lat, lon, featureId, label: q.value});
  S.ts = new Date().toLocaleString('de-CH', {dateStyle:'medium', timeStyle:'short'});
  ['energie', 'luft', 'wasser', 'plaene', 'nachweis'].forEach(v => $('#v-' + v).innerHTML = '<p class="load">Lädt …</p>');
  renderDrei();
  loadExtra(my);
}
function dedupe(a, k){ const s = new Set(); return a.filter(x => { const v = x[k] || JSON.stringify(x); if (s.has(v)) return false; s.add(v); return true; }); }

function derive(){
  const g = S.g || {};
  const c = S.c = {};
  c.baujahr = g.gbauj || null;
  c.bauMax = g.gbauj || (g.gbaup ? GWR.gbaupMax[g.gbaup] : null);
  c.vor1990 = c.bauMax == null ? null : c.bauMax <= 1990;
  const wz = [g.gwaerzh1, g.gwaerzh2].filter(Boolean), en = [g.genh1, g.genh2, g.genw1, g.genw2].filter(Boolean), enH = [g.genh1, g.genh2].filter(Boolean);
  c.oel = en.includes(7530); c.gas = en.includes(7520); c.fossil = enH.includes(7530) || enH.includes(7520);
  c.elektro = wz.some(x => [7450, 7451, 7452].includes(x));
  c.wp = wz.some(x => [7410, 7411].includes(x)) || g.gwaerzw1 === 7610 || g.gwaerzw2 === 7610;
  c.ews = en.includes(7511) || en.includes(7510);
  c.fernw = wz.some(x => [7460, 7461].includes(x)) || en.some(x => [7580, 7581, 7582].includes(x));
  c.holz = enH.some(x => x >= 7540 && x <= 7543);
  c.heizBekannt = wz.length > 0;
  c.wohnen = [1020, 1030, 1040].includes(g.gkat);
  c.radon = S.radon ? S.radon.probability_prozent : null;
  c.inZone = S.zone ? true : (S.zoneOk ? false : null);
  c.zw = S.zw ? S.zw.zwg_3120 : null;
  c.schutz = S.kgs.length > 0 || g.gklas === 1273;
  c.isosNah = S.isos.length > 0;
  c.roofArea = S.roofs.reduce((s, r) => s + (r.properties.flaeche || 0), 0);
  c.pvGut = S.roofs.filter(r => r.properties.klasse >= 3);
  c.pvKwh = c.pvGut.reduce((s, r) => s + (r.properties.stromertrag || 0), 0);
  const r0 = S.roofs[0] && S.roofs[0].properties;
  c.hgt = r0 && Array.isArray(r0.heizgradtage) ? r0.heizgradtage.reduce((a, b) => a + b, 0) : null;
  const slopes = S.roofs.map(r => r.properties.neigung);
  c.dachform = !S.roofs.length ? null : slopes.every(n => n <= 5) ? 'Flachdach' : slopes.filter(n => n > 5).length === 2 ? 'Satteldach (2 geneigte Flächen)' : slopes.filter(n => n > 5).length === 1 ? 'Pultdach' : `Geneigtes Dach (${slopes.filter(n => n > 5).length} Flächen)`;
}

function drawMap(){
  [gemLayer, gemLabel, roofLayer].forEach(l => l && l.remove());
  if (S.gemFeat && S.gemFeat.geometry){
    gemLayer = L.geoJSON(S.gemFeat, {style:{color:'#fff', weight:3, fillOpacity:0, opacity:.9}, interactive:false}).addTo(map);
    const c = gemLayer.getBounds().getCenter();
    gemLabel = L.marker(c, {interactive:false, icon: L.divIcon({className:'', html:`<div class="gem-label"><small>GEMEINDE</small>${esc(S.gemeinde)}</div>`, iconSize:[300, 50], iconAnchor:[150, 25]})}).addTo(map);
  }
  if (S.roofs.length){
    roofLayer = L.geoJSON({type:'FeatureCollection', features:S.roofs}, {
      style: f => ({color:'#fff', weight:1.5, fillColor:(SOLKL[f.properties.klasse] || [0, '#999'])[1], fillOpacity:.55}),
      onEachFeature: (f, l) => l.bindTooltip(`${fmt(f.properties.flaeche)} m² · ${f.properties.neigung}° · ${himmel(f.properties.ausrichtung)}`, {sticky:true})
    }).addTo(map);
  }
  if (map.getZoom() < 17) centerOn(S.lat, S.lon, 18);
}
// Punkt in den sichtbaren Teil der Karte rücken (Panel deckt links bzw. unten ab)
function centerOn(lat, lon, z){
  const mobile = window.innerWidth <= 760, sz = map.getSize();
  const off = mobile ? [0, sz.y * 0.24] : [-216, 0];
  const pt = map.project([lat, lon], z).add(off);
  map.setView(map.unproject(pt, z), z);
}

/* ---------- Ansichten ---------- */
const row = (k, v) => v == null || v === '' ? '' : `<div>${k}</div><div>${v}</div>`;
const gSearch = t => `https://www.google.com/search?q=${encodeURIComponent(t)}`;
function titel(){ const g = S.g; return g ? esc(g.strname_deinr || 'Gebäude') : 'Standort ohne Gebäude'; }
function untertitel(){ const g = S.g; return esc([g && `${g.dplz4 || ''} ${g.dplzname || ''}`.trim(), S.gemeinde && `Gemeinde ${S.gemeinde}`, S.kanton && `Kanton ${KT[S.kanton] || S.kanton}`].filter(Boolean).join(' · ')); }

function renderStandort(){
  const g = S.g || {}, c = S.c, o = S.oereb, p = S.parz;
  const tags = [];
  if (c.inZone === false) tags.push('<span class="tag r">ausserhalb Bauzone</span>');
  if (c.schutz) tags.push('<span class="tag r">Kulturgut am Standort</span>');
  if (c.isosNah) tags.push('<span class="tag a">ISOS-Ortsbild in der Nähe</span>');
  if (c.radon != null && c.radon > 10) tags.push('<span class="tag a">Radon erhöht</span>');
  if (c.zw != null && c.zw > 20) tags.push('<span class="tag a">Zweitwohnungsanteil &gt; 20 %</span>');
  if (S.netze.length) tags.push('<span class="tag g">Thermisches Netz in 1 km</span>');
  if (S.kbs.length) tags.push('<span class="tag r">Belasteter Standort (Bund)</span>');
  const stellen = dedupe(S.oerebAll, 'firmenname').map(s => `${esc(s.firmenname)}${s.telefon ? ', ' + esc(s.telefon) : ''}${s.email ? `, <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}`).join('<br>');
  $('#v-standort').innerHTML = `
    <h1>${titel()}</h1><div class="sub">${untertitel()}</div>
    <div>${tags.join('')}</div>
    <h2>Grundstück</h2>
    <div class="kv">
      ${row('Gemeinde', S.gemeinde ? `${esc(S.gemeinde)}${S.bfs ? ` (BFS ${S.bfs})` : ''}` : null)}
      ${row('Kanton', S.kanton ? esc(KT[S.kanton] || S.kanton) : null)}
      ${row('Parzelle', esc((p && p.number) || g.lparz || '') || null)}
      ${row('E-GRID', esc((p && p.egris_egrid) || g.egrid || '') || null)}
      ${row('Koordinaten LV95', `${fmt(S.E)} / ${fmt(S.N)}`)}
      ${row('Höhe', S.hoehe != null ? `${fmt(S.hoehe)} m ü. M.` : null)}
      ${row('Bauzone', c.inZone === null ? 'Abfrage nicht möglich' : S.zone ? esc(S.zone.ch_bez_d || ZONE[S.zone.ch_code_hn] || 'Bauzone') + ' <small>(harmonisiert, ARE)</small>' : '<b>Keine Bauzone</b> gemäss harmonisierten Bauzonen')}
      ${row('ÖREB-Kataster', o ? esc(o.oereb_status_de || '') + (o.oereb_extract_pdf ? ` · <a href="${esc(o.oereb_extract_pdf)}" target="_blank" rel="noopener">Auszug als PDF</a>` : '') : null)}
    </div>
    <h2>Wer ist zuständig?</h2>
    <div class="kv">
      ${row('Baubewilligung', S.gemeinde ? `Bauamt ${esc(S.gemeinde)} · <a href="${gSearch('Bauamt ' + S.gemeinde + ' Baugesuch')}" target="_blank" rel="noopener">suchen</a>` : 'Gemeinde')}
      ${row('Energie, Heizungsersatz, EWS', S.kanton ? `Energiefachstelle Kanton ${esc(KT[S.kanton] || S.kanton)} · <a href="${gSearch('Energiefachstelle Kanton ' + (KT[S.kanton] || S.kanton) + ' Heizungsersatz')}" target="_blank" rel="noopener">suchen</a>` : 'Kanton')}
      ${row('Brandschutz', S.kanton ? `Kantonale Brandschutzbehörde / Gebäudeversicherung ${esc(S.kanton)}` : null)}
      ${row('Kataster / Geodaten', stellen || null)}
    </div>
    <h2>Standortfaktoren</h2>
    <div class="kv">
      ${row('Radon', c.radon != null ? `${c.radon} % Wahrscheinlichkeit, den Referenzwert von 300 Bq/m³ zu überschreiten` : null)}
      ${row('Grundwasser', S.gwk ? `${esc(S.gwk.gwkname)} (${esc(S.gwk.grundwasserleitertyp)})` : 'Kein Grundwasserkörper in den Bundesdaten')}
      ${row('Grundwasser-Wärmepotenzial', S.gwp ? `Flurabstand ca. ${fmt(S.gwp.groundwater_depth_m, 1)} m, Mächtigkeit ca. ${fmt(S.gwp.groundwater_thickness_m, 1)} m <small>(BFE, grossräumige Schätzung)</small>` : null)}
      ${row('Thermische Netze (1 km)', S.netze.length ? S.netze.map(n => esc(n.name || n.label || 'Netz') + (n.de_energysource ? ` <small>(${esc(n.de_energysource)})</small>` : '')).join('<br>') : 'Keines in den BFE-Daten')}
      ${row('Ortsbild (ISOS, 2 km)', S.isos.length ? S.isos.map(i => `${esc(i.name || 'ISOS-Ortsbild')}${i.siedlungskategorie ? ` <small>(${esc(i.siedlungskategorie)})</small>` : ''}${i.url ? ` · <a href="${esc(i.url)}" target="_blank" rel="noopener">Perimeter prüfen</a>` : ''}`).join('<br>') : S.isosOk ? 'Kein ISOS-Ortsbild im Umkreis' : 'Abfrage nicht möglich')}
      ${row('Kulturgüter (KGS, 40 m)', S.kgs.length ? S.kgs.map(k => `${esc(k.beschreibung)} <small>(Kat. ${esc((k.kgs_kategorie || '').charAt(0))})</small>`).join('<br>') : 'Kein Eintrag')}
      ${row('Zweitwohnungsanteil', c.zw != null ? `${fmt(c.zw, 1)} %` : null)}
      ${row('Belastete Standorte Bund', S.kbs.length ? 'Eintrag vorhanden (öV, Militär oder Flugplatz)' : 'Kein Eintrag. Kantonalen Kataster separat prüfen.')}
    </div>
    <h2>Eigentumsbeschränkungen der Parzelle <small style="font-family:var(--sans);font-size:12px;color:var(--mute)">ÖREB live</small></h2>
    <div id="oerebbox">${oerebHtml()}</div>
    <h2>Kantonale Fachkarten <small style="font-family:var(--sans);font-size:12px;color:var(--mute)">geodienste.ch</small></h2>
    <div id="geodbox">${geodHtml()}</div>
    <div style="margin-top:14px">
      <button class="btn" onclick="setTab('pflichten')">Pflichten anzeigen</button>
      <a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${S.lat},${S.lon}">Auf der Strasse ansehen</a>
    </div>
    <p class="note">Quellen: swisstopo, ARE, BAG, BFE, BAK, BABS via geo.admin.ch. Kommunale Inventare, kantonale Gefahrenkarten und der kantonale Altlastenkataster sind hier nicht enthalten.</p>`;
}

function renderGebaeude(){
  const g = S.g, c = S.c;
  let h = `<h1>${titel()}</h1><div class="sub">${untertitel()}</div>`;
  if (!g) h += `<p>An diesem Punkt ist im Gebäude- und Wohnungsregister kein Gebäude erfasst (Umkreis 25 m). Für Neubauten gelten die Standortdaten und die Pflichten trotzdem.</p>`;
  else {
    const hz = i => { const w = g['gwaerzh' + i], e = g['genh' + i]; if (!w && !e) return null; return `${esc(GWR.wh[w] || w || '–')} · ${esc(GWR.en[e] || e || '–')}${g['gwaerdath' + i] && g['gwaerdath' + i] !== '-' ? ` <small>(Stand ${esc(g['gwaerdath' + i])})</small>` : ''}`; };
    const ww = i => { const w = g['gwaerzw' + i], e = g['genw' + i]; if (!w && !e) return null; return `${esc(GWR.ww[w] || w || '–')} · ${esc(GWR.en[e] || e || '–')}${g['gwaerdatw' + i] && g['gwaerdatw' + i] !== '-' ? ` <small>(Stand ${esc(g['gwaerdatw' + i])})</small>` : ''}`; };
    const alter = c.baujahr ? ` <small>(${new Date().getFullYear() - c.baujahr} Jahre)</small>` : '';
    h += `<div>
      ${c.vor1990 === true ? '<span class="tag r">Baujahr vor 1990: Schadstoffverdacht</span>' : c.vor1990 === false ? '<span class="tag g">Baujahr nach 1990</span>' : '<span class="tag a">Baujahr unbekannt</span>'}
      ${c.fossil ? '<span class="tag a">Fossile Heizung</span>' : ''}${c.elektro ? '<span class="tag a">Elektroheizung</span>' : ''}
      ${S.minergie.length ? `<span class="tag g">${esc(S.minergie[0].standard || 'Minergie').replace('_', '-')}</span>` : ''}
    </div>
    <h2>Gebäude <small style="font-family:var(--sans);font-size:12px;color:var(--mute)">GWR</small></h2>
    <div class="kv">
      ${row('Status', esc(GWR.gstat[g.gstat] || g.gstat))}
      ${row('Kategorie', esc(GWR.gkat[g.gkat] || g.gkat))}
      ${row('Klasse', esc(GWR.gklas[g.gklas] || g.gklas))}
      ${row('Bezeichnung', esc(g.gbez))}
      ${row('Baujahr', g.gbauj ? g.gbauj + alter : null)}
      ${row('Bauperiode', esc(GWR.gbaup[g.gbaup] || ''))}
      ${row('Abbruchjahr', g.gabbj)}
      ${row('Gebäudefläche', g.garea ? fmt(g.garea) + ' m²' : null)}
      ${row('Geschosse', g.gastw)}
      ${row('Wohnungen', g.ganzwhg)}
      ${row('Volumen', g.gvol ? fmt(g.gvol) + ' m³' : null)}
      ${row('Energiebezugsfläche', g.gebf ? fmt(g.gebf) + ' m²' : null)}
      ${row('Schutzraum', g.gschutzr == null ? null : g.gschutzr == 1 ? 'Ja' : 'Nein')}
      ${row('EGID', esc(g.egid))}
      ${row('Amtl. Gebäudenummer', esc(g.gebnr))}
    </div>
    <h2>Wärmeerzeugung <small style="font-family:var(--sans);font-size:12px;color:var(--mute)">GWR</small></h2>
    <div class="kv">
      ${row('Heizung 1', hz(1))}${row('Heizung 2', hz(2))}${row('Warmwasser 1', ww(1))}${row('Warmwasser 2', ww(2))}
      ${!hz(1) && !ww(1) ? row('Heizung', 'Keine Angabe im GWR') : ''}
    </div>`;
  }
  if (S.roofs.length){
    h += `<h2>Dach aus der Luft <small style="font-family:var(--sans);font-size:12px;color:var(--mute)">sonnendach.ch</small></h2>
    <div class="kv">
      ${row('Dachform', esc(c.dachform))}
      ${row('Dachfläche total', fmt(c.roofArea) + ' m²')}
      ${row('PV-Ertrag (gute Flächen)', c.pvKwh ? fmt(c.pvKwh) + ' kWh/a' : 'Keine gut geeignete Fläche')}
      ${row('Heizgradtage Standort', c.hgt ? fmt(c.hgt) + ' Kd/a' : null)}
    </div>
    <table style="margin-top:8px"><tr><th>Fläche</th><th>Neigung</th><th>Richtung</th><th>Eignung</th><th>kWh/a</th></tr>
    ${S.roofs.slice().sort((a, b) => b.properties.flaeche - a.properties.flaeche).map(r => { const p = r.properties, k = SOLKL[p.klasse] || ['–', '#999']; return `<tr><td>${fmt(p.flaeche)} m²</td><td>${p.neigung}°</td><td>${himmel(p.ausrichtung)}</td><td><span class="sw" style="background:${k[1]}"></span>${k[0]}</td><td>${fmt(p.stromertrag)}</td></tr>`; }).join('')}
    </table>`;
  } else if (S.roofsOk) h += `<h2>Dach aus der Luft</h2><p class="sub">Für diesen Punkt liegen keine Dachflächen aus sonnendach.ch vor.</p>`;
  h += `<p class="note">GWR-Angaben stammen aus dem eidg. Gebäude- und Wohnungsregister (BFS) und werden von den Gemeinden nachgeführt. Sie können veraltet oder unvollständig sein und ersetzen keine Begehung.</p>`;
  $('#v-gebaeude').innerHTML = h;
}

