'use strict';
/* ---------- Pflichten ---------- */
const SZ = {rueckbau:'Rückbau', heizung:'Heizungsersatz', umbau:'Umbau / Sanierung', neubau:'Neubau'};
// st: ja = trifft zu, pruefen = abklären, info = Hinweis, null = nicht relevant
const P = [
 {id:'bewill', s:['rueckbau','umbau','neubau'], t:'Baubewilligung bzw. Abbruchbewilligung', z:'Gemeinde (Bauamt), je nach Fall mit kantonaler Zustimmung', g:'RPG Art. 22, kantonales Planungs- und Baugesetz',
  d:'Verfahrensart mit dem Bauamt klären (ordentliches Verfahren, vereinfachtes Verfahren oder Anzeige-/Meldeverfahren). Abbrüche sind in den meisten Kantonen bewilligungs- oder meldepflichtig.',
  st:c => ['ja', S.gemeinde ? `Zuständig: Bauamt ${S.gemeinde}` : '']},
 {id:'zone', s:['umbau','neubau'], t:'Nutzungsplanung und ÖREB-Auszug prüfen', z:'Gemeinde / Kanton', g:'Bau- und Zonenordnung, ÖREB-Kataster',
  d:'Zonenvorschriften, Baulinien, Gestaltungspläne, Gewässerraum, Waldabstand und weitere Eigentumsbeschränkungen aus dem ÖREB-Auszug übernehmen.',
  st:c => c.inZone === false ? null : ['ja', S.zone ? `Harmonisierte Zone: ${S.zone.ch_bez_d || ''}` : 'Zone nicht abrufbar']},
 {id:'ausserhalb', s:['rueckbau','umbau','neubau','heizung'], t:'Bauen ausserhalb der Bauzone', z:'Kanton (Zustimmung zwingend)', g:'RPG Art. 16a, 24 ff., RPV',
  d:'Ausserhalb der Bauzone braucht jedes Vorhaben die Zustimmung der kantonalen Behörde. Zonenkonformität oder Ausnahmebewilligung früh klären, das gilt auch für Aussengeräte und Solaranlagen.',
  st:c => c.inZone === false ? ['ja', 'Standort liegt gemäss harmonisierten Bauzonen ausserhalb der Bauzone'] : null},
 {id:'schutz', s:['rueckbau','umbau','neubau','heizung'], t:'Ortsbild- und Denkmalschutz', z:'Gemeinde, kantonale Denkmalpflege', g:'NHG, kantonales Recht, kommunale Inventare',
  d:'Bei Schutzobjekten und in Ortsbildschutzperimetern sind Abbruch, Fassaden- und Dachänderungen, Aussengeräte von Wärmepumpen und Solaranlagen bewilligungspflichtig oder eingeschränkt. Kommunale Inventare sind in den Bundesdaten nicht enthalten.',
  st:c => c.schutz ? ['ja', S.kgs.length ? `KGS-Objekt in 40 m: ${S.kgs[0].beschreibung}` : 'GWR: als Denkmal klassiert'] : c.isosNah ? ['pruefen', `ISOS-Ortsbild «${S.isos[0].name}» im Umkreis von 2 km: Perimeter und Erhaltungsziel prüfen, dazu kommunales Inventar`] : ['pruefen', 'Kein Bundeseintrag. Kommunales und kantonales Inventar beim Bauamt abfragen.']},
 {id:'schadstoff', s:['rueckbau','umbau','heizung'], t:'Schadstoffermittlung vor Baubeginn (Asbest, PCB, PAK, Blei)', z:'Bauherrschaft / Arbeitgeber, Kontrolle Suva', g:'BauAV Art. 3 und 32, VVEA Art. 16',
  d:'Bei Verdacht auf gesundheitsgefährdende Stoffe müssen die Gefahren vor den Arbeiten ermittelt und die Massnahmen geplant werden. Bei Gebäuden mit Baujahr vor 1990 ist grundsätzlich mit Asbest zu rechnen. Beim Heizungsersatz betrifft das z. B. Isolationen, Dichtungen, Brandschutzplatten, Kaminrohre und Bodenbeläge im Heizraum.',
  st:c => c.vor1990 === true ? ['ja', `Baujahr ${c.baujahr || 'bis ' + c.bauMax}: mit Asbest ist zu rechnen`] : c.vor1990 === false ? ['info', `Baujahr ${c.baujahr || 'nach 1990'}: Verdacht gering, bei Hinweisen trotzdem ermitteln`] : ['pruefen', 'Baujahr unbekannt']},
 {id:'asbestsan', s:['rueckbau','umbau'], t:'Asbestsanierung nur durch anerkannte Firma, Meldung an die Suva', z:'Suva', g:'BauAV (Asbestsanierungsarbeiten)',
  d:'Arbeiten mit erheblicher Faserfreisetzung dürfen nur von Suva-anerkannten Asbestsanierungsunternehmen ausgeführt werden und sind der Suva vor Beginn zu melden.',
  st:c => c.vor1990 === false ? null : ['pruefen', 'Abhängig vom Ergebnis der Schadstoffermittlung']},
 {id:'vvea', s:['rueckbau','umbau','neubau'], t:'Entsorgungskonzept für Bauabfälle', z:'Baubewilligungsbehörde', g:'VVEA Art. 16 und 17',
  d:'Angaben zu Art, Qualität, Menge und Entsorgung der Bauabfälle sind mit dem Baugesuch einzureichen, wenn voraussichtlich mehr als 200 m³ Bauabfälle anfallen oder Abfälle mit Schadstoffen wie PCB, PAK, Blei oder Asbest zu erwarten sind. Bauabfälle sind auf der Baustelle zu trennen.',
  st:c => scenario === 'rueckbau' ? ['ja', 'Beim Rückbau ganzer Gebäude wird die Schwelle in der Regel erreicht'] : c.vor1990 === true ? ['ja', 'Schadstoffhaltige Bauabfälle zu erwarten'] : ['pruefen', 'Ab 200 m³ Bauabfall']},
 {id:'werkl', s:['rueckbau'], t:'Werkleitungen abtrennen und abmelden', z:'Werke (Wasser, Strom, Gas, Fernwärme), Gemeinde (Kanalisation)', g:'Werkvorschriften, kommunales Reglement',
  d:'Wasser, Strom, Gas, Fernwärme und Kommunikation fachgerecht abtrennen lassen, Zähler abmelden, Kanalisationsanschluss verschliessen.',
  st:c => ['ja', c.gas ? 'Gasanschluss gemäss GWR vorhanden' : c.fernw ? 'Fernwärmeanschluss gemäss GWR vorhanden' : '']},
 {id:'tank', s:['rueckbau','heizung'], t:'Heizöltank ausser Betrieb setzen', z:'Kantonale Gewässerschutzfachstelle (Tankanlagen)', g:'GSchG Art. 22, kantonale Vorschriften',
  d:'Tankanlage durch eine Fachfirma entleeren, reinigen und stilllegen oder entfernen lassen. Die Ausserbetriebsetzung ist der zuständigen Stelle zu melden.',
  st:c => c.oel ? ['ja', 'GWR: Energiequelle Heizöl'] : c.heizBekannt ? null : ['pruefen', 'Heizung im GWR nicht erfasst']},
 {id:'kaeltemittel', s:['rueckbau','heizung','umbau','neubau'], t:'Kältemittel: Zulässigkeit, Meldepflicht, Rückgewinnung', z:'BAFU, Meldestelle SMKW', g:'ChemRRV Anhang 2.10',
  d:'Kältemittelwahl nach Kälteleistung und GWP prüfen. Anlagen mit mehr als 3 kg Kältemittel sind meldepflichtig (Inbetriebnahme und Ausserbetriebnahme) und brauchen ein Wartungsheft mit Dichtigkeitskontrollen. Beim Rückbau Kältemittel durch Fachpersonal absaugen lassen. Bei R290 Aufstellungsbedingungen und Sicherheitskonzept beachten.',
  st:c => scenario === 'rueckbau' ? (c.wp ? ['ja', 'GWR: Wärmepumpe vorhanden'] : ['pruefen', 'Wärmepumpen, Klima- und Kälteanlagen im Gebäude erfassen']) : scenario === 'heizung' ? ['ja', 'Bei Wärmepumpe als Ersatz'] : ['pruefen', 'Bei Wärmepumpen und Kälteanlagen']},
 {id:'ewsalt', s:['rueckbau'], t:'Bestehende Erdwärmesonden sichern oder stilllegen', z:'Kantonale Fachstelle (Gewässerschutz / Energie)', g:'Kantonale Bewilligung, SIA 384/6',
  d:'Sonden vor dem Abbruch orten und schützen, wenn sie weitergenutzt werden. Eine Stilllegung ist der kantonalen Fachstelle zu melden und fachgerecht auszuführen.',
  st:c => c.ews ? ['ja', 'GWR: Erdwärme als Energiequelle'] : null},
 {id:'kbs', s:['rueckbau','umbau','neubau'], t:'Kataster der belasteten Standorte', z:'Kantonale Altlastenfachstelle', g:'USG Art. 32c ff., AltlV Art. 3',
  d:'Auf belasteten Standorten darf nur gebaut werden, wenn sie nicht sanierungsbedürftig sind oder die Sanierung nicht wesentlich erschwert wird. Aushub ist zu untersuchen und gemäss VVEA zu entsorgen.',
  st:c => S.kbs.length ? ['ja', 'Eintrag in einem Bundeskataster (öV, Militär oder Flugplatz)'] : ['pruefen', 'Kantonaler KbS ist hier nicht enthalten, im kantonalen Geoportal nachsehen']},
 {id:'schutzraum', s:['rueckbau','umbau','neubau'], t:'Schutzraum', z:'Kantonales Amt für Bevölkerungsschutz, Gemeinde', g:'BZG Art. 61 ff., ZSV',
  d:'Neubau von Wohnhäusern: Schutzraumpflicht oder Ersatzbeitrag je nach Deckungsgrad der Gemeinde. Bestehende Schutzräume dürfen nur mit Bewilligung aufgehoben oder verändert werden. Durchdringungen der Schutzraumhülle sind nicht frei.',
  st:c => (S.g && S.g.gschutzr == 1) ? ['ja', 'GWR: Schutzraum vorhanden'] : scenario === 'neubau' ? ['ja', 'Bei Wohnbauten Pflicht oder Ersatzbeitrag'] : ['pruefen', 'Im GWR kein Schutzraum vermerkt, vor Ort prüfen']},
 {id:'sicherheit', s:['rueckbau','umbau','neubau'], t:'Arbeitssicherheit auf der Baustelle', z:'Arbeitgeber, Suva', g:'BauAV Art. 3 und 4, VUV',
  d:'Sicherheits- und Gesundheitsschutzkonzept vor Beginn schriftlich festhalten. Absturzsicherung ab 2 m Absturzhöhe, Rückbau nur nach Abbruchkonzept und unter fachkundiger Leitung.',
  st:c => ['info', '']},
 {id:'baulaerm', s:['rueckbau','umbau','neubau'], t:'Baulärm und Luftreinhaltung auf der Baustelle', z:'Gemeinde / Kanton', g:'Baulärm-Richtlinie BAFU, Baurichtlinie Luft, LRV',
  d:'Massnahmenstufen nach Lärmempfindlichkeit der Umgebung und Dauer der Bauphase festlegen. Staub beim Rückbau mit Wasser binden, Partikelfilterpflicht für Baumaschinen beachten.',
  st:c => ['info', '']},
 {id:'gwrmeld', s:['rueckbau','heizung','neubau'], t:'Nachführung Gebäude- und Wohnungsregister', z:'Gemeinde (GWR-Stelle)', g:'VGWR',
  d:'Abbruch, Neubau und Wechsel des Wärmeerzeugers bzw. Energieträgers werden über das Baubewilligungs- oder Meldeverfahren im GWR nachgeführt. Nach Abschluss kontrollieren, ob der Eintrag stimmt.',
  st:c => ['info', '']},

 {id:'hzbew', s:['heizung'], t:'Bewilligung oder Meldung für den Wärmeerzeugerersatz', z:'Gemeinde, kantonale Energiefachstelle', g:'Kantonales Energiegesetz (MuKEn Teil F)',
  d:'Der Ersatz des Wärmeerzeugers ist in den meisten Kantonen melde- oder bewilligungspflichtig. Formular und Nachweis vor der Bestellung einreichen.',
  st:c => ['ja', S.kanton === 'ZH' ? 'Kanton Zürich: Gesuch nach Energiegesetz § 11 über die Gemeinde' : `Vollzug im Kanton ${KT[S.kanton] || ''} prüfen`]},
 {id:'erneuerbar', s:['heizung'], t:'Anforderung an erneuerbare Wärme beim Ersatz', z:'Kantonale Energiefachstelle', g:'Kantonales Energiegesetz, MuKEn 2014 Teil F bzw. Nachfolgeregelung',
  d:'Viele Kantone verlangen beim Ersatz einer fossilen Heizung in Wohnbauten einen Mindestanteil erneuerbarer Energie (Standardlösungen) oder schreiben erneuerbare Systeme grundsätzlich vor. Die Anforderungen unterscheiden sich kantonal stark und wurden in den letzten Jahren mehrfach verschärft.',
  st:c => c.fossil ? ['ja', S.kanton === 'ZH' ? 'GWR: fossile Heizung. Kanton Zürich: erneuerbar, ausser die Lebenszykluskosten liegen mehr als 5 % höher' : 'GWR: fossile Heizung vorhanden'] : c.heizBekannt ? ['info', 'Bestehende Heizung gemäss GWR nicht fossil'] : ['pruefen', 'Heizung im GWR nicht erfasst']},
 {id:'elektro', s:['heizung','umbau'], t:'Elektroheizung: Ersatz- und Sanierungspflicht', z:'Kantonale Energiefachstelle', g:'Kantonales Energiegesetz (MuKEn Teil H)',
  d:'Neue ortsfeste Elektro-Widerstandsheizungen sind nicht zulässig. Mehrere Kantone kennen Sanierungsfristen für bestehende zentrale Elektroheizungen und Elektroboiler.',
  st:c => c.elektro ? ['ja', S.kanton === 'ZH' ? 'GWR: Elektroheizung. Kanton Zürich: Ersatz bis 2030' : 'GWR: Elektroheizung vorhanden'] : null},
 {id:'wplaerm', s:['heizung','neubau','umbau'], t:'Luft/Wasser-Wärmepumpe: Lärmschutznachweis und Bewilligung', z:'Gemeinde, kantonale Lärmschutzfachstelle', g:'LSV Art. 7, USG Art. 11, Vollzugshilfe Cercle Bruit 6.21',
  d:'Aussen aufgestellte Wärmepumpen müssen die Planungswerte einhalten und dem Vorsorgeprinzip genügen. Lärmschutznachweis mit dem Formular des Cercle Bruit führen, Standort und Nachtbetrieb optimieren. Ob ein Melde- oder ein Baubewilligungsverfahren gilt, ist kantonal geregelt.',
  st:c => scenario === 'heizung' ? ['ja', 'Bei Luft/Wasser-Wärmepumpe'] : ['pruefen', 'Bei aussen aufgestellten Geräten']},
 {id:'ews', s:['heizung','neubau','umbau'], t:'Erdwärmesonden: Zulässigkeit und Bewilligung', z:'Kantonale Fachstelle (Gewässerschutz / Energie)', g:'GSchG Art. 19, GSchV Art. 32, SIA 384/6',
  d:'Zulässigkeit auf der kantonalen Erdwärmekarte oder über kann-ich-bohren.ch prüfen. Jede Bohrung ist bewilligungspflichtig. In Grundwasserschutzzonen und über nutzbarem Grundwasser sind Sonden verboten oder nur mit Auflagen (Tiefenbeschränkung) möglich. Bemessung nach SIA 384/6, Nachbarsonden berücksichtigen.',
  st:c => { const d = S.x && S.x.drill, h = d && d.ground_category && d.ground_category.harmonized_value;
    if (h === 3) return ['ja', `Kantonale Karte: grundsätzlich nicht zulässig (${d.ground_category.source_values || ''})`];
    if (h === 2) return ['ja', `Kantonale Karte: zulässig mit speziellen Auflagen (${d.ground_category.source_values || ''})`];
    if (h === 1) return ['info', 'Kantonale Karte: grundsätzlich zulässig, Bewilligung nötig'];
    return S.gwk ? ['pruefen', `Standort über Grundwasserkörper «${S.gwk.gwkname}»: Einschränkungen wahrscheinlich`] : ['pruefen', 'Kantonale Erdwärmekarte konsultieren']; }},
 {id:'gwwp', s:['heizung','neubau'], t:'Grundwasser- oder Seewasser-Wärmenutzung', z:'Kanton (Konzession und gewässerschutzrechtliche Bewilligung)', g:'GSchG, kantonales Wassernutzungsrecht',
  d:'Entnahme und Rückgabe brauchen eine Konzession bzw. Bewilligung, meist mit hydrogeologischem Gutachten und Mindestleistung.',
  st:c => S.gwp ? ['info', `Grundwasser vorhanden, Flurabstand ca. ${fmt(S.gwp.groundwater_depth_m, 1)} m (grossräumige BFE-Schätzung)`] : null},
 {id:'fernw', s:['heizung','neubau','umbau'], t:'Anschluss an ein thermisches Netz prüfen', z:'Gemeinde (Energieplanung), Netzbetreiber', g:'Kommunale Energieplanung, allfällige Anschlusspflicht',
  d:'Kommunale Energieplanung konsultieren: In Verbundgebieten kann eine Anschlusspflicht gelten oder die Förderung anderer Systeme entfallen. Ausbauetappen beim Netzbetreiber erfragen.',
  st:c => S.netze.length ? ['ja', `Im Umkreis von 1 km: ${S.netze.slice(0, 3).map(n => n.name || 'Netz').join(', ')}`] : ['pruefen', 'Kein Netz in den BFE-Daten, kommunale Energieplanung prüfen']},
 {id:'foerder', s:['heizung','umbau','neubau'], t:'Fördergesuch vor Baubeginn einreichen', z:'Kanton (Gebäudeprogramm), Gemeinde, Energieversorger', g:'Kantonale Förderprogramme',
  d:'Fördergelder gibt es nur, wenn das Gesuch vor Baubeginn bzw. vor der Bestellung bewilligt ist. Programme nach Postleitzahl auf energiefranken.ch nachschlagen. Für manche Beiträge wird ein GEAK Plus oder eine Impulsberatung verlangt.',
  st:c => scenario === 'neubau' ? ['info', 'Vor allem für Minergie-Standards und Holzbau'] : ['ja', '']},
 {id:'heizlast', s:['heizung'], t:'Heizlast und Auslegung dokumentieren', z:'Fachplaner', g:'SIA 384/1, SIA 384/2, SIA 384/3',
  d:'Normheizlast berechnen oder aus dem Verbrauch herleiten, Vorlauftemperaturen und Wärmeabgabe prüfen, Warmwasser und Sperrzeiten berücksichtigen. Die Auslegung ist in vielen Kantonen Teil des Nachweises und Voraussetzung für das Wärmepumpen-System-Modul.',
  st:c => ['ja', [S.hoehe != null && `Höhe ${fmt(S.hoehe)} m ü. M.`, c.hgt && `Heizgradtage ${fmt(c.hgt)} Kd/a`].filter(Boolean).join(' · ')]},
 {id:'ww', s:['heizung','umbau','neubau'], t:'Warmwasser: Hygiene und Energie', z:'Fachplaner, Kantonschemiker bei öffentlichen Anlagen', g:'SIA 385/1, SIA 385/2, TBDV',
  d:'Temperaturen für den Legionellenschutz einhalten (Speicheraustritt 60 °C, Warmhaltung 55 °C, Entnahmestelle 50 °C), Ausstosszeiten und Dämmung nachweisen. Direktelektrische Wassererwärmung ist in Wohnbauten kantonal eingeschränkt.',
  st:c => ['info', '']},
 {id:'feuerung', s:['heizung','neubau'], t:'Feuerungen: Abgasanlage, Feuerungskontrolle, Brandschutz', z:'Gemeinde (Feuerungskontrolle), Kaminfeger, kantonale Brandschutzbehörde', g:'LRV, VKF-Brandschutzrichtlinie «Wärmetechnische Anlagen»',
  d:'Bei Holz-, Öl- und Gasfeuerungen Emissionsgrenzwerte, Abnahmemessung, Kaminhöhe über Dach und Anforderungen an Heiz- und Brennstofflagerräume beachten. Stillgelegte Kamine abmelden.',
  st:c => ['pruefen', c.holz ? 'GWR: Holzfeuerung vorhanden' : 'Bei Feuerungen als Ersatz oder Spitzenlast']},
 {id:'solar', s:['heizung','umbau','neubau'], t:'Solaranlage: Meldeverfahren und Netzanschluss', z:'Gemeinde, Verteilnetzbetreiber, Pronovo, ESTI', g:'RPG Art. 18a, RPV Art. 32a f., NIV',
  d:'Genügend angepasste Solaranlagen auf Dächern in Bau- und Landwirtschaftszonen sind nur meldepflichtig. Auf Schutzobjekten von kantonaler oder nationaler Bedeutung braucht es eine Baubewilligung. Technisches Anschlussgesuch und Installationsanzeige beim Netzbetreiber, Einmalvergütung über Pronovo.',
  st:c => c.pvGut.length ? ['info', `Dach: ${fmt(c.pvGut.reduce((s, r) => s + r.properties.flaeche, 0))} m² gut geeignet, ca. ${fmt(c.pvKwh)} kWh/a`] : ['info', S.roofs.length ? 'Dachflächen nur mässig geeignet' : '']},
 {id:'minergie', s:['heizung','umbau'], t:'Minergie-Zertifikat: Änderungen melden', z:'Minergie-Zertifizierungsstelle', g:'Minergie-Reglement',
  d:'Bei zertifizierten Gebäuden sind wesentliche Änderungen an Gebäudetechnik und Hülle mit der Zertifizierungsstelle abzustimmen.',
  st:c => S.minergie.length ? ['ja', `Zertifikat ${S.minergie[0].certificate || ''} im Umkreis von 15 m`] : null},

 {id:'energienw', s:['umbau','neubau'], t:'Energienachweis', z:'Gemeinde, private Kontrolle bzw. kantonale Energiefachstelle', g:'Kantonales Energiegesetz (MuKEn), SIA 380/1, SIA 180',
  d:'Wärmeschutz (Einzelbauteil- oder Systemnachweis), sommerlicher Wärmeschutz, Gebäudetechnik (Heizung, Lüftung, Klima, Beleuchtung) mit den kantonalen EN-Formularen nachweisen. Beim Umbau gelten die Anforderungen für die betroffenen Bauteile.',
  st:c => ['ja', S.kanton === 'ZH' ? 'Kanton Zürich: Nachweis mit privater Kontrolle' : '']},
 {id:'eigenstrom', s:['neubau'], t:'Eigenstromerzeugung und erneuerbare Wärme im Neubau', z:'Kantonale Energiefachstelle', g:'Kantonales Energiegesetz (MuKEn Teil D und E)',
  d:'Neubauten müssen einen Teil ihres Strombedarfs selbst erzeugen (meist PV, Ersatzabgabe kantonal möglich) und den gewichteten Energiebedarf für Heizung, Warmwasser, Lüftung und Klimatisierung einhalten. Einige Kantone kennen zusätzlich eine Solarpflicht bei Dachsanierungen.',
  st:c => ['ja', '']},
 {id:'brandschutz', s:['umbau','neubau','heizung'], t:'Brandschutznachweis und Qualitätssicherung', z:'Kantonale Brandschutzbehörde / Gebäudeversicherung, Gemeinde', g:'VKF-Brandschutzvorschriften (Norm und Richtlinien)',
  d:'Gebäudehöhenkategorie und Nutzung bestimmen die Qualitätssicherungsstufe (QSS 1 bis 4). Fluchtwege, Brandabschnitte, Abschottungen von Leitungsdurchführungen, lufttechnische Anlagen, Heiz- und Technikräume nachweisen. Beim Heizungsersatz betrifft das Aufstellungsraum, Abgasanlage und Durchdringungen.',
  st:c => scenario === 'heizung' ? ['info', 'Aufstellungsraum und Durchdringungen'] : ['ja', S.g && S.g.gastw ? `GWR: ${S.g.gastw} Geschosse` : '']},
 {id:'erdbeben', s:['umbau','neubau'], t:'Erdbebensicherheit', z:'Bauherrschaft, Tragwerksplaner, teils kantonale Kontrolle', g:'SIA 261, SIA 269/8',
  d:'Neubauten nach SIA 261 bemessen. Bei wesentlichen Umbauten und Umnutzungen die Erdbebensicherheit nach SIA 269/8 überprüfen und verhältnismässige Massnahmen umsetzen. Auch sekundäre Bauteile und Installationen sind zu sichern.',
  st:c => ['ja', 'Erdbebenzone und Baugrundklasse auf der Karte einblenden']},
 {id:'naturgef', s:['umbau','neubau'], t:'Naturgefahren und Objektschutz', z:'Gemeinde, Kanton, Gebäudeversicherung', g:'Kantonale Gefahrenkarte, SIA 261/1',
  d:'Gefahrenkarte (Hochwasser, Rutschung, Sturz, Lawinen) und die Gefährdungskarte Oberflächenabfluss konsultieren. In Gefahrengebieten wird ein Objektschutznachweis verlangt. Lichtschächte, Einfahrten und Technikräume im Untergeschoss besonders beachten.',
  st:c => ['pruefen', 'Kantonale Gefahrenkarte ist hier nicht enthalten, Oberflächenabfluss unter «Karten» einblendbar']},
 {id:'radon', s:['umbau','neubau'], t:'Radonschutz', z:'Baubewilligungsbehörde, kantonale Radonfachstelle', g:'StSV Art. 155 und 163, SIA 180',
  d:'Referenzwert 300 Bq/m³ für Aufenthaltsräume. Bei Neu- und Umbauten dem Stand der Technik entsprechende Massnahmen vorsehen: dichte erdberührte Bauteile, abgedichtete Durchdringungen, keine Unterdrucksituationen durch die Lüftung im Untergeschoss.',
  st:c => c.radon == null ? ['pruefen', 'Radonkarte nicht abrufbar'] : c.radon > 10 ? ['ja', `Überschreitungswahrscheinlichkeit ${c.radon} %: erhöht`] : ['info', `Überschreitungswahrscheinlichkeit ${c.radon} %`]},
 {id:'laerm', s:['umbau','neubau'], t:'Lärmschutz und Schallschutz', z:'Gemeinde, kantonale Lärmschutzfachstelle', g:'LSV Art. 31, USG Art. 22, SIA 181',
  d:'In lärmbelasteten Gebieten sind Baubewilligungen für lärmempfindliche Räume an die Einhaltung der Immissionsgrenzwerte geknüpft (Anordnung der Räume, Lüftungsfenster, Ausnahmen). Schallschutz im Gebäude und gegen haustechnische Anlagen nach SIA 181.',
  st:c => ['pruefen', 'Strassen- und Bahnlärm unter «Karten» einblendbar']},
 {id:'lueftung', s:['umbau','neubau'], t:'Lüftung und Raumlufthygiene', z:'Fachplaner, Brandschutzbehörde', g:'SIA 382/1, SIA 382/5, SIA 180, VKF-Richtlinie «Lufttechnische Anlagen», SWKI VA104-01',
  d:'Lüftungskonzept nach SIA 180 erstellen. Aussenluft klassieren und Filterstufen festlegen, Aussenluftfassung und Fortluftführung (in der Regel über Dach) bestimmen, Küchenabluft und Nachströmung klären, Brandschutzklappen und Abschottungen koordinieren. Bei Fensterersatz in Bestandsbauten Feuchteschutz sicherstellen.',
  st:c => ['ja', S.x && S.x.aul ? `Aussenluft ${S.x.aul.klasse} (NO₂ ${fmt(S.x.aul.no2, 0)}, PM10 ${fmt(S.x.aul.pm10, 0)} µg/m³)` : '']},
 {id:'sanitaer', s:['umbau','neubau'], t:'Trinkwasser und Liegenschaftsentwässerung', z:'Wasserversorgung, Gemeinde (Kanalisation)', g:'SVGW W3 mit Ergänzungen, SN 592000, GSchG, kommunales Abwasserreglement',
  d:'Anschlussgesuche für Wasser und Kanalisation einreichen. Schmutz- und Regenabwasser auf dem Grundstück getrennt führen, Versickerung oder Retention gemäss GEP nachweisen, Rückstauhöhe bei der Gemeinde einholen, bestehende Grundleitungen prüfen (Kanal-TV). Details im Register «Entwässerung».',
  st:c => ['ja', S.x && S.x.ara ? `Nächste ARA: ${S.x.ara.name} (${fmt(S.x.ara.dist / 1000, 1)} km)` : '']},
 {id:'grundwasserbau', s:['neubau'], t:'Bauen im Grundwasser und Gewässerschutzbereich', z:'Kantonale Gewässerschutzfachstelle', g:'GSchG Art. 19, GSchV Anhang 4 Ziff. 2',
  d:'Im Gewässerschutzbereich Au dürfen Einbauten grundsätzlich nicht unter den mittleren Grundwasserspiegel reichen. Untergeschosse, Pfählungen und Wasserhaltungen brauchen eine Bewilligung. Grundwasserschutzzonen schliessen viele Anlagen aus.',
  st:c => S.gwk ? ['ja', `Grundwasserkörper «${S.gwk.gwkname}»${S.gwp ? `, Flurabstand ca. ${fmt(S.gwp.groundwater_depth_m, 1)} m` : ''}`] : ['pruefen', 'Kantonale Gewässerschutzkarte konsultieren']},
 {id:'zweitw', s:['umbau','neubau'], t:'Zweitwohnungsgesetz', z:'Gemeinde', g:'ZWG, ZWV',
  d:'In Gemeinden mit mehr als 20 % Zweitwohnungen werden neue Wohnungen nur mit Nutzungsbeschränkung (Erstwohnung oder touristisch bewirtschaftet) bewilligt. Für altrechtliche Wohnungen gelten Sonderregeln.',
  st:c => c.zw == null ? null : c.zw > 20 ? ['ja', `Zweitwohnungsanteil ${fmt(c.zw, 1)} %`] : null},
 {id:'hindernisfrei', s:['umbau','neubau'], t:'Hindernisfreies Bauen', z:'Gemeinde, kantonale Fachstelle', g:'BehiG, kantonales Baurecht, SIA 500',
  d:'Öffentlich zugängliche Bauten, Wohnbauten ab einer bestimmten Wohnungszahl (Bund: mehr als 8, viele Kantone strenger) und Bauten mit mehr als 50 Arbeitsplätzen müssen hindernisfrei sein.',
  st:c => ['pruefen', S.g && S.g.ganzwhg ? `GWR: ${S.g.ganzwhg} Wohnungen` : '']},
 {id:'eladen', s:['neubau','umbau'], t:'Parkierung und Ladeinfrastruktur', z:'Gemeinde', g:'Kommunale Parkplatzverordnung, SIA 2060',
  d:'Pflichtparkplätze und Veloabstellplätze nachweisen. Ausbaustufen der Ladeinfrastruktur nach SIA 2060 festlegen, einzelne Kantone und Gemeinden schreiben die Grundinstallation vor.',
  st:c => ['info', '']}
];

function pflichtenListe(){
  return P.filter(p => p.s.includes(scenario)).sort((x, y) => x.s.indexOf(scenario) - y.s.indexOf(scenario)).map(p => { const r = p.st(S.c); return r ? {...p, status:r[0], why:r[1]} : null; }).filter(Boolean);
}
const ckKey = () => 'ok.ck.' + (S.g ? S.g.egid : Math.round(S.E) + '_' + Math.round(S.N)) + '.' + scenario;
function renderPflichten(){
  const list = pflichtenListe(), ck = store.get(ckKey()) || {};
  const grp = (st, label) => { const l = list.filter(x => x.status === st); if (!l.length) return '';
    return `<div class="grp"><span class="dot ${st}"></span>${label} (${l.length})</div>` + l.map(x => `
      <div class="item${ck[x.id] ? ' done' : ''}"><input type="checkbox" data-id="${x.id}" ${ck[x.id] ? 'checked' : ''} aria-label="erledigt">
      <details><summary>${esc(x.t)}${x.why ? `<div class="why">${esc(x.why)}</div>` : ''}</summary>
      <p>${esc(x.d)}</p><div class="meta"><b>Zuständig:</b> ${esc(x.z)}<br><b>Grundlage:</b> ${esc(x.g)}</div></details></div>`).join(''); };
  $('#v-pflichten').innerHTML = `
    <h1>${titel()}</h1><div class="sub">${untertitel()}</div>
    <div class="chips" id="szen">${Object.entries(SZ).map(([k, v]) => `<button data-s="${k}" aria-pressed="${k === scenario}">${v}</button>`).join('')}</div>
    ${grp('ja', 'Trifft zu')}${grp('pruefen', 'Abklären')}${grp('info', 'Hinweis')}
    <div style="margin-top:16px"><button class="btn" id="copy">Zusammenfassung kopieren</button></div>
    <p class="note">Die Liste leitet sich aus den Bundesdaten zum Standort ab und nennt die üblichen Abklärungen. Sie ist nicht abschliessend. Artikelangaben und kantonale Regeln vor der Verwendung am aktuellen Erlass prüfen.</p>`;
}
$('#v-pflichten').addEventListener('click', e => {
  const b = e.target.closest('#szen button'); if (b){ scenario = b.dataset.s; renderPflichten(); return; }
  if (e.target.id === 'copy') copySummary();
});
$('#v-pflichten').addEventListener('change', e => {
  if (e.target.matches('.item input')){ const ck = store.get(ckKey()) || {}; ck[e.target.dataset.id] = e.target.checked; store.set(ckKey(), ck); e.target.closest('.item').classList.toggle('done', e.target.checked); }
});
function copySummary(){
  const g = S.g || {}, c = S.c, ck = store.get(ckKey()) || {}, L = [];
  L.push(`STANDORTCHECK ${SZ[scenario].toUpperCase()}`, `${g.strname_deinr || 'Standort'}, ${g.dplz4 || ''} ${g.dplzname || S.gemeinde}`.trim(), `Gemeinde ${S.gemeinde} (BFS ${S.bfs || '-'}), Kanton ${S.kanton}`, `Parzelle ${(S.parz && S.parz.number) || g.lparz || '-'}, E-GRID ${(S.parz && S.parz.egris_egrid) || g.egrid || '-'}, EGID ${g.egid || '-'}`, `LV95 ${Math.round(S.E)} / ${Math.round(S.N)}, ${S.hoehe != null ? Math.round(S.hoehe) + ' m ü. M.' : ''}`);
  if (S.g) L.push(`Gebäude: ${GWR.gklas[g.gklas] || GWR.gkat[g.gkat] || '-'}, Baujahr ${g.gbauj || GWR.gbaup[g.gbaup] || 'unbekannt'}, Fläche ${g.garea || '-'} m², Geschosse ${g.gastw || '-'}, Wohnungen ${g.ganzwhg || '-'}`, `Heizung: ${GWR.wh[g.gwaerzh1] || '-'} / ${GWR.en[g.genh1] || '-'}; Warmwasser: ${GWR.ww[g.gwaerzw1] || '-'} / ${GWR.en[g.genw1] || '-'}`);
  L.push(`Bauzone: ${S.zone ? S.zone.ch_bez_d : c.inZone === false ? 'keine' : '-'}; Radon ${c.radon != null ? c.radon + ' %' : '-'}; Grundwasser: ${S.gwk ? S.gwk.gwkname : 'kein Eintrag'}`, '');
  const list = pflichtenListe();
  [['ja', 'TRIFFT ZU'], ['pruefen', 'ABKLÄREN'], ['info', 'HINWEIS']].forEach(([st, lab]) => { const l = list.filter(x => x.status === st); if (!l.length) return; L.push(lab); l.forEach(x => L.push(`[${ck[x.id] ? 'x' : ' '}] ${x.t}${x.why ? ' – ' + x.why : ''} (${x.z})`)); L.push(''); });
  L.push('Quelle: Bundesgeodaten geo.admin.ch, GWR (BFS). Ohne Gewähr.');
  const txt = L.join('\n');
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('In die Zwischenablage kopiert')).catch(() => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('In die Zwischenablage kopiert'); } catch(e){ toast('Kopieren nicht möglich'); } ta.remove(); });
}

/* ---------- Karten & Links ---------- */
function renderKarten(){
  const v = $('#v-karten');
  let h = `<h2 style="margin-top:4px">Hintergrund</h2>
    <div class="chips" id="basesel"><button data-b="luft" aria-pressed="${map.hasLayer(base.luft)}">Luftbild</button><button data-b="karte" aria-pressed="${map.hasLayer(base.karte)}">Landeskarte</button></div>
    <h2>Ebenen</h2>` + OVER.map(([id, name]) => `<label class="tog"><input type="checkbox" data-l="${id}" ${overLayers[id] && map.hasLayer(overLayers[id]) ? 'checked' : ''}>${name}</label>`).join('');
  if (S && S.loaded){
    const E = Math.round(S.E), N = Math.round(S.N), o = S.oereb, p = S.parz;
    const mga = l => `https://map.geo.admin.ch/?lang=de&topic=ech&bgLayer=ch.swisstopo.pixelkarte-farbe&E=${E}&N=${N}&zoom=10&layers=${l}`;
    h += `<h2>Weiterführend</h2><div class="links">
      ${o && o.oereb_extract_pdf ? `<a href="${esc(o.oereb_extract_pdf)}" target="_blank" rel="noopener">ÖREB-Auszug (PDF)<small>Öffentlich-rechtliche Eigentumsbeschränkungen zur Parzelle</small></a>` : ''}
      ${p && p.geoportal_url ? `<a href="${esc(p.geoportal_url)}" target="_blank" rel="noopener">Kantonales Geoportal<small>Gefahrenkarte, Altlasten, Erdwärme, Gewässerschutz</small></a>` : ''}
      <a href="${mga('ch.kantone.cadastralwebmap-farbe')}" target="_blank" rel="noopener">map.geo.admin.ch<small>Kartenviewer des Bundes an diesem Standort</small></a>
      <a href="${mga('ch.bafu.gefaehrdungskarte-oberflaechenabfluss')}" target="_blank" rel="noopener">Gefährdungskarte Oberflächenabfluss</a>
      <a href="https://www.kann-ich-bohren.ch" target="_blank" rel="noopener">kann-ich-bohren.ch<small>Zulässigkeit von Erdwärmesonden</small></a>
      <a href="https://www.energiefranken.ch" target="_blank" rel="noopener">energiefranken.ch<small>Förderprogramme nach Postleitzahl${S.g && S.g.dplz4 ? ' ' + S.g.dplz4 : ''}</small></a>
      <a href="https://www.sonnendach.ch" target="_blank" rel="noopener">sonnendach.ch<small>Solarpotenzial im Detail</small></a>
      <a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${S.lat},${S.lon}" target="_blank" rel="noopener">Strassenansicht</a>
    </div>`;
  }
  v.innerHTML = h;
}
$('#v-karten').addEventListener('change', e => {
  const id = e.target.dataset.l; if (!id) return;
  if (e.target.checked){ const o = OVER.find(x => x[0] === id); overLayers[id] = overLayers[id] || wms(id, o[2]); overLayers[id].addTo(map); }
  else if (overLayers[id]) overLayers[id].remove();
});
$('#v-karten').addEventListener('click', e => {
  const b = e.target.closest('#basesel button'); if (!b) return;
  Object.values(base).forEach(l => l.remove()); base[b.dataset.b].addTo(map).bringToBack();
  document.querySelectorAll('#basesel button').forEach(x => x.setAttribute('aria-pressed', x === b));
});

/* ---------- Tabs, Panel ---------- */
function setTab(v){
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
  const tb = document.querySelector(`#tabs button[data-v="${v}"]`); if (tb && tb.scrollIntoView) tb.scrollIntoView({inline:'center', block:'nearest'});
  document.querySelectorAll('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  $('#body').scrollTop = 0; $('#panel').classList.remove('min');
  $('#cesium').style.display = v === 'drei' && S && S.loaded ? 'block' : 'none';
  if (v === 'drei' && S && S.loaded) open3D();
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.v); });
$('#handle').onclick = () => { const p = $('#panel'); if (p.classList.contains('min')) p.classList.remove('min'); else if (p.classList.contains('max')){ p.classList.remove('max'); p.classList.add('min'); } else p.classList.add('max'); };

/* =====================================================================
   Erweiterte Abfragen: Wärmequellen, Aussenluft, Lärm, Entwässerung,
   ÖREB, kantonale Fachkarten, Kontakte, 3D
   ===================================================================== */
const DRILL = 'https://drillapi.drillcheck-prod.prometheon.bfe.admin.ch';
const AIR_YEARS = [2025, 2024, 2023];          // verfügbare Jahreskarten BAFU, bei neuen Karten ergänzen
const small = t => `<small style="font-family:var(--sans);font-size:12px;color:var(--mute)">${t}</small>`;

// Rasterwert an einem Punkt über den WMS des Bundes (GetFeatureInfo)
function gfi(layer, E, N, time){
  const u = `https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=${layer}&QUERY_LAYERS=${layer}&CRS=EPSG:2056&BBOX=${(E - 50).toFixed(0)},${(N - 50).toFixed(0)},${(E + 50).toFixed(0)},${(N + 50).toFixed(0)}&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/json&STYLES=${time ? '&TIME=' + time : ''}`;
  return getJ(u).then(d => d.features && d.features[0] ? d.features[0].properties : null).catch(() => undefined);
}
const val = p => { if (!p) return null; const v = parseFloat(p.value_0); return isNaN(v) ? null : v; };
const mean = a => { const b = a.filter(v => v != null); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : null; };
const timeout = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };

async function loadExtra(my){
  const {E, N} = S, X = S.x;
  const air = l => Promise.all(AIR_YEARS.map(y => gfi(l, E, N, y).then(val)));
  const hAt = (e, n) => getJ(`${API}/height?easting=${e.toFixed(1)}&northing=${n.toFixed(1)}`).then(d => parseFloat(d.height)).catch(() => null);
  const [drill, no2, pm10, pm25, o3, sT, sN, bT, bN, quake, hagel, sturm, aras, araW, gewW, gwv, nfg, gb, gmeta, hE, hW, hN, hS] = await Promise.all([
    fetch(`${DRILL}/v1/drill-category/${Math.round(E)}/${Math.round(N)}`, {signal: timeout(25000)}).then(r => r.json()).catch(() => null),
    air('ch.bafu.luftreinhaltung-stickstoffdioxid'),
    air('ch.bafu.luftreinhaltung-feinstaub_pm10'),
    gfi('ch.bafu.luftreinhaltung-feinstaub_pm2_5', E, N, AIR_YEARS[0]).then(val),
    gfi('ch.bafu.luftreinhaltung-ozon', E, N, AIR_YEARS[0]).then(val),
    gfi('ch.bafu.laerm-strassenlaerm_tag', E, N).then(val),
    gfi('ch.bafu.laerm-strassenlaerm_nacht', E, N).then(val),
    gfi('ch.bafu.laerm-bahnlaerm_tag', E, N).then(val),
    gfi('ch.bafu.laerm-bahnlaerm_nacht', E, N).then(val),
    gfi('ch.bafu.gefahren-gefaehrdungszonen', E, N),
    gfi('ch.meteoschweiz.hagelgefaehrdung-korngroesse_50_jahre', E, N).then(val),
    gfi('ch.bafu.sturm-boeenspitzen_50', E, N),
    ident(E, N, 'ch.bafu.gewaesserschutz-klaeranlagen_ausbaugroesse', 6000),
    ident(E, N, 'ch.bfe.fernwaerme-angebot', 4000),
    ident(E, N, 'ch.bfe.waermepotential-gewaesser', 1000),
    ident(E, N, 'ch.swisstopo.geologie-hydrogeologische_karte-grundwasservorkommen'),
    ident(E, N, 'ch.swisstopo-vd.geometa-nfgeom'),
    ident(E, N, 'ch.swisstopo-vd.geometa-grundbuch'),
    ident(E, N, 'ch.swisstopo-vd.geometa-gemeinde'),
    hAt(E + 15, N), hAt(E - 15, N), hAt(E, N + 15), hAt(E, N - 15)
  ]);
  if (my !== reqNo) return;

  X.drill = drill;
  X.no2 = no2; X.pm10 = pm10; X.pm25 = pm25; X.o3 = o3;
  const mNo2 = mean(no2), mPm = mean(pm10);
  if (mNo2 != null && mPm != null){
    const ratio = Math.max(mNo2 / 30, mPm / 20);
    X.aul = {no2: mNo2, pm10: mPm, ratio, klasse: ratio <= 1 ? 'AUL 1' : ratio <= 1.5 ? 'AUL 2' : 'AUL 3',
             massgebend: mNo2 / 30 >= mPm / 20 ? 'NO₂' : 'PM10'};
  }
  X.laerm = {sT, sN, bT, bN};
  X.quake = quake && (quake.Erdbebenzone_SIA_261 || Object.values(quake)[0]);
  X.hagel = hagel;
  X.sturm = sturm && sturm.boenspitzen_kmh_50;
  // nächste ARA (Koordinaten im Datensatz in LV03)
  X.ara = (aras || []).map(a => ({...a, dist: Math.hypot(a.rechtswert + 2e6 - E, a.hochwert + 1e6 - N)})).sort((a, b) => a.dist - b.dist)[0] || null;
  X.araW = (araW || [])[0] || null;
  X.gewW = dedupe(gewW || [], 'name');
  X.gwv = (gwv || []).map(g => g.type_de).filter(t => t && t !== t.toUpperCase())[0] || null;
  X.geometer = (nfg || []).filter(g => !g.stellvertreter)[0] || (nfg || [])[0] || null;
  X.grundbuch = (gb || []).filter(g => g.email || g.telefon)[0] || null;
  X.abgabe = gmeta && gmeta[0] ? gmeta[0].abgabestelle : null;
  if ([hE, hW, hN, hS].every(v => v != null)){
    const dx = (hE - hW) / 30, dy = (hN - hS) / 30;
    X.slope = Math.hypot(dx, dy) * 100;
    X.fall = himmel((Math.atan2(-dx, -dy) * 180 / Math.PI) + 180);   // Fallrichtung als Himmelsrichtung
  }
  S.netze.forEach(n => { if (n.x && n.y) n.dist = Math.hypot(n.x - E, n.y - N); });
  X.ready = true;

  renderEnergie(); renderLuft(); renderWasser(); renderPlaene(); renderPflichten(); renderNachweis();
  loadOereb(my); loadGeod(my);
}

/* ---------- ÖREB-Auszug live ---------- */
const lt = t => { if (t == null) return ''; if (typeof t === 'string') return t;
  if (Array.isArray(t)) return lt(t.find(x => x && x.Language === 'de') || t[0]);
  if (t.LocalisedText) return lt(t.LocalisedText);
  return typeof t.Text === 'string' ? t.Text : lt(t.Text); };
const findExtract = (o, depth = 0) => { if (!o || typeof o !== 'object' || depth > 4) return null; if (o.RealEstate) return o; for (const v of Object.values(o)){ const r = findExtract(v, depth + 1); if (r) return r; } return null; };
const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
async function loadOereb(my){
  const X = S.x, o = S.oereb;
  const egrid = (S.parz && S.parz.egris_egrid) || (S.g && S.g.egrid) || (o && o.egris_egrid);
  if (!o || !o.oereb_webservice || !egrid){ X.oereb = {fail: 'Kein ÖREB-Dienst oder keine Parzelle bekannt.'}; refreshBoxes(); return; }
  let ws = o.oereb_webservice.replace(/\/extract\/.*$/, '').replace(/\/+$/, '');
  X.oereb = {loading: true}; refreshBoxes();
  try {
    const r = await fetch(`${ws}/extract/json/?EGRID=${encodeURIComponent(egrid)}`, {signal: timeout(40000)});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const ex = findExtract(d); if (!ex) throw new Error('Format');
    const re = ex.RealEstate || {};
    const rest = arr(re.RestrictionOnLandownership).map(x => { const ro = x.ResponsibleOffice || {}, web = lt(ro.OfficeAtWeb || ro.LocalisedText); return {
      thema: lt(x.Theme && x.Theme.Text), text: lt(x.LegendText || x.LocalisedText || x.Information),
      pct: x.PartInPercent != null ? Math.round(parseFloat(x.PartInPercent) * 10) / 10 : null, area: x.AreaShare != null ? parseFloat(x.AreaShare) : null, len: x.LengthShare != null && x.AreaShare == null ? parseFloat(x.LengthShare) : null,
      stelle: lt(ro.Name), web: /^https?:/.test(web) ? web : null, status: lt(x.Lawstatus && x.Lawstatus.Text) }; });
    X.oereb = {ok: true, flaeche: re.LandRegistryArea, nummer: re.Number, rest,
      betroffen: arr(ex.ConcernedTheme).map(t => lt(t.Text)),
      ohneDaten: arr(ex.ThemeWithoutData).map(t => lt(t.Text)),
      nicht: arr(ex.NotConcernedTheme).map(t => lt(t.Text))};
  } catch(e){ X.oereb = {fail: 'Der ÖREB-Dienst dieses Kantons lässt den direkten Abruf aus dem Browser nicht zu oder antwortet nicht.'}; }
  if (my !== reqNo) return;
  refreshBoxes(); renderWasser(); renderPflichten(); renderPlaene(); renderNachweis();
}
function oerebHtml(){
  const o = S && S.x && S.x.oereb, pdf = S && S.oereb && S.oereb.oereb_extract_pdf;
  const link = pdf ? ` <a href="${esc(pdf)}" target="_blank" rel="noopener">Auszug als PDF öffnen</a>` : '';
  if (!o || o.loading) return '<p class="sub">Auszug wird beim Kanton abgefragt …</p>';
  if (o.fail) return `<p class="sub">${esc(o.fail)}${link}</p>`;
  const by = {}; o.rest.forEach(r => { (by[r.thema] = by[r.thema] || []).push(r); });
  return `<div class="kv">${row('Grundstücksfläche', o.flaeche ? fmt(o.flaeche) + ' m²' : null)}</div>` +
    (Object.keys(by).length ? Object.entries(by).map(([th, l]) => `<div class="src"><span class="dot a"></span><div><b>${esc(th)}</b>${l.map(r => `<p>${esc(r.text)}${r.pct != null ? ` <small>(${r.pct} %${r.area ? ', ' + fmt(r.area) + ' m²' : ''})</small>` : r.len ? ` <small>(${fmt(r.len)} m)</small>` : ''}${r.status && !/kraft|force|vigore/i.test(r.status) ? ` <small>${esc(r.status)}</small>` : ''}</p>`).join('')}<small>${esc(l[0].stelle)}${l[0].web ? ` · <a href="${esc(l[0].web)}" target="_blank" rel="noopener">Website</a>` : ''}</small></div></div>`).join('') : '<p class="sub">Keine Beschränkung betrifft die Parzelle.</p>') +
    `<details style="margin-top:8px"><summary class="sub" style="cursor:pointer">Nicht betroffen: ${o.nicht.length} Themen${o.ohneDaten.length ? `, ohne Daten: ${o.ohneDaten.length}` : ''}</summary><p class="sub">${esc(o.nicht.join(' · '))}${o.ohneDaten.length ? '<br><b>Ohne Daten:</b> ' + esc(o.ohneDaten.join(' · ')) : ''}</p></details><p class="sub">${link}</p>`;
}

/* ---------- Kantonale Fachkarten über geodienste.ch ---------- */
const GEOD_TOPICS = [
  ['gefahrenkarten', 'Gefahrenkarte (Hochwasser, Rutschung, Sturz, Lawinen)'],
  ['kataster_belasteter_standorte', 'Kataster der belasteten Standorte'],
  ['planerischer_gewaesserschutz', 'Gewässerschutzbereiche und Grundwasserschutzzonen'],
  ['gewaesserraum', 'Gewässerraum'],
  ['leitungskataster', 'Leitungskataster (Werkleitungen)']
];
async function loadGeod(my){
  const X = S.x, kt = S.kanton; X.geod = {loading: true}; refreshBoxes();
  const out = [];
  try {
    const info = await fetch(`https://geodienste.ch/info/services.json?cantons=${kt}&base_topics=${GEOD_TOPICS.map(t => t[0]).join(',')}&language=de`, {signal: timeout(15000)}).then(r => { if (!r.ok) throw 0; return r.json(); });
    const list = info.services || info || [];
    await Promise.all(GEOD_TOPICS.map(async ([topic, title]) => {
      const sv = list.find(x => (x.base_topic || x.topic || '').startsWith(topic) && (!x.canton || x.canton === kt));
      const entry = {title, rows: [], note: ''};
      out.push(entry);
      if (!sv){ entry.note = 'Vom Kanton nicht bereitgestellt'; return; }
      const str = JSON.stringify(sv), m = str.match(/https:[^"]*?\/db\/[^"?]+/);
      entry.frei = sv.publication_data || sv.publication_wms || '';
      if (!m){ entry.note = 'Kein Darstellungsdienst gefunden'; return; }
      const wmsUrl = m[0].replace(/\\\//g, '/');
      try {
        const caps = await fetch(`${wmsUrl}?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0`, {signal: timeout(15000)}).then(r => r.text());
        const xml = new DOMParser().parseFromString(caps, 'text/xml');
        const layers = [...xml.querySelectorAll('Layer[queryable="1"] > Name')].map(n => n.textContent).filter((v, i, a) => a.indexOf(v) === i).slice(0, 25);
        if (!layers.length){ entry.note = 'Dienst ohne abfragbare Ebenen'; return; }
        const E = S.E, N = S.N, ll = layers.join(',');
        const g = await fetch(`${wmsUrl}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=${ll}&QUERY_LAYERS=${ll}&CRS=EPSG:2056&BBOX=${E - 10},${N - 10},${E + 10},${N + 10}&WIDTH=101&HEIGHT=101&I=50&J=50&FEATURE_COUNT=20&INFO_FORMAT=application/json&STYLES=`, {signal: timeout(20000)}).then(r => r.json());
        (g.features || []).forEach(f => {
          const pr = Object.entries(f.properties || {}).filter(([k, v]) => v != null && v !== '' && !/^(t_id|fid|id|geom|_|t_ili)/i.test(k)).slice(0, 8).map(([k, v]) => `${k}: ${v}`).join(' · ');
          entry.rows.push({layer: String(f.id || '').split('.')[0], text: pr});
        });
        if (!entry.rows.length) entry.note = 'Kein Eintrag am Standort';
      } catch(e){ entry.note = 'Dienst nicht abfragbar (Freigabe oder Anmeldung nötig)'; }
    }));
    X.geod = {ok: true, out: GEOD_TOPICS.map(t => out.find(o => o.title === t[1])).filter(Boolean)};
  } catch(e){ X.geod = {fail: true}; }
  if (my !== reqNo) return;
  refreshBoxes(); renderWasser(); renderNachweis();
}
function geodHtml(){
  const g = S && S.x && S.x.geod, gp = S && S.parz && S.parz.geoportal_url;
  const links = `<p class="sub">${gp ? `<a href="${esc(gp)}" target="_blank" rel="noopener">Kantonales Geoportal</a> · ` : ''}<a href="https://www.geodienste.ch" target="_blank" rel="noopener">geodienste.ch</a></p>`;
  if (!g || g.loading) return '<p class="sub">Kantonale Dienste werden abgefragt …</p>';
  if (g.fail) return `<p class="sub">Die harmonisierten Kantonsdaten (Gefahrenkarte, belastete Standorte, Gewässerschutz, Leitungskataster) konnten nicht direkt abgerufen werden. Bitte im kantonalen Geoportal nachsehen.</p>${links}`;
  return g.out.map(e => `<div class="src"><span class="dot ${e.rows.length ? 'a' : 'n'}"></span><div><b>${esc(e.title)}</b>${e.rows.length ? e.rows.map(r => `<p><small>${esc(r.layer)}</small><br>${esc(r.text)}</p>`).join('') : `<p class="sub" style="margin:0">${esc(e.note)}</p>`}</div></div>`).join('') + links;
}
function refreshBoxes(){ const a = $('#oerebbox'), b = $('#geodbox'); if (a) a.innerHTML = oerebHtml(); if (b) b.innerHTML = geodHtml(); }

/* ---------- Wärmequellen ---------- */
const srcCard = (st, name, verdict, body) => `<div class="src"><span class="dot ${st}"></span><div><b>${name}</b><div class="v ${st}">${verdict}</div>${body}</div></div>`;
function renderEnergie(){
  const X = S.x, c = S.c, g = S.g || {}, out = [];
  // Erdwärmesonden
  const d = X.drill, gc = d && d.ground_category, h = gc && gc.harmonized_value, cc = d && d.canton_config || {};
  const ewsTxt = {1: ['g', 'Grundsätzlich zulässig mit allgemeinen Auflagen'], 2: ['a', 'Zulässig mit speziellen Auflagen'], 3: ['r', 'Grundsätzlich nicht zulässig'], 4: ['n', 'Keine Angabe zur Eignung an diesem Punkt'], 5: ['n', 'Kanton stellt die Karte nicht bereit'], 98: ['n', 'Kantonaler Geodienst vorübergehend nicht erreichbar, später erneut versuchen'], 99: ['n', 'Abfrage fehlgeschlagen']};
  const e = ewsTxt[h] || ['n', location.protocol === 'file:' ? 'Abfrage nur möglich, wenn das Tool über eine Webadresse läuft (nicht als lokale Datei)' : 'Kantonale Karte nicht abrufbar'];
  out.push(srcCard(e[0], 'Erdwärmesonden', e[1],
    `${gc && gc.source_values ? `<p>Kantonale Einstufung: ${esc(gc.source_values)}</p>` : ''}
     <p><small>Bohrungen sind in jedem Fall bewilligungspflichtig. Bemessung nach SIA 384/6, Nachbarsonden berücksichtigen.</small></p>
     <p>${cc.thematic_geoportal_url ? `<a href="${esc(cc.thematic_geoportal_url)}" target="_blank" rel="noopener">Kantonale Erdwärmekarte</a>` : ''}${cc.cantonal_energy_service_url ? ` · <a href="${esc(cc.cantonal_energy_service_url)}" target="_blank" rel="noopener">Bewilligungsstelle ${esc(S.kanton)}</a>` : ''}</p>`));
  // Grundwasser
  const gwOk = S.gwp || S.gwk;
  out.push(srcCard(gwOk ? 'a' : 'n', 'Grundwasser-Wärmepumpe', gwOk ? 'Grundwasser vorhanden, Konzession nötig' : 'Kein nutzbares Grundwasser in den Bundesdaten',
    `${S.gwk ? `<p>Grundwasserkörper ${esc(S.gwk.gwkname)} (${esc(S.gwk.grundwasserleitertyp)})</p>` : ''}${X.gwv ? `<p>${esc(X.gwv)}</p>` : ''}
     ${S.gwp ? `<p>Flurabstand ca. ${fmt(S.gwp.groundwater_depth_m, 1)} m, Mächtigkeit ca. ${fmt(S.gwp.groundwater_thickness_m, 1)} m, Wärmepotenzial ca. ${fmt(S.gwp.heat_potential_w_per_m2, 1)} W/m² <small>(BFE, grossräumige Schätzung, Zuverlässigkeit: ${esc(S.gwp.reliability || '–')})</small></p>` : ''}
     <p><small>Entnahme und Rückgabe brauchen eine kantonale Konzession und meist ein hydrogeologisches Gutachten. In Grundwasserschutzzonen ausgeschlossen.</small></p>`));
  // Thermische Netze
  out.push(srcCard(S.netze.length ? 'g' : 'n', 'Fernwärme / thermisches Netz', S.netze.length ? `${S.netze.length} Netz${S.netze.length > 1 ? 'e' : ''} im Umkreis von 1 km` : 'Kein Netz im Umkreis von 1 km (BFE-Verzeichnis)',
    S.netze.map(n => `<p><b style="display:inline">${esc(n.name || 'Netz')}</b>${n.dist != null ? ` <small>ca. ${fmt(n.dist, 0)} m</small>` : ''}<br>${esc(n.de_energysource || '')}${n.power ? ` · ${fmt(n.power, 1)} MW` : ''}${n.beginningofoperation ? ` · seit ${n.beginningofoperation}` : ''}<br>
      <small>${esc(n.operator || '')}${n.phone ? ' · ' + esc(n.phone) : ''}${n.mail ? ` · <a href="mailto:${esc(n.mail)}">${esc(n.mail)}</a>` : ''}${n.web ? ` · <a href="${esc(n.web)}" target="_blank" rel="noopener">Website</a>` : ''}<br>Lage: ${esc(n.de_positionaccuracy || '')}</small></p>`).join('') +
    `<p><small>Das BFE-Verzeichnis zeigt Standorte von Netzen, nicht die Versorgungsgebiete. Anschlussmöglichkeit und kommunale Energieplanung (allfällige Anschlusspflicht) beim Betreiber bzw. bei der Gemeinde anfragen. Vorlage unter «Pläne &amp; Anfragen».</small></p>`));
  // Oberflächengewässer / Abwasser
  if (X.gewW.length) out.push(srcCard('a', 'See- oder Flusswasser', `${X.gewW.map(w => esc(w.name)).join(', ')} im Umkreis von 1 km`,
    `<p><small>Nutzung in der Regel nur über einen Verbund sinnvoll. Konzession kantonal.</small>${X.gewW[0].further_information ? ` <a href="${esc(X.gewW[0].further_information)}" target="_blank" rel="noopener">Potenzialstudie Eawag</a>` : ''}</p>`));
  if (X.araW) out.push(srcCard('n', 'Abwasserwärme', `ARA ${esc(X.araW.name)} im Umkreis von 4 km`, `<p><small>Abwärme aus gereinigtem Abwasser wird über Wärmeverbunde genutzt. Nutzung aus dem Kanal vor der Liegenschaft nur mit Zustimmung des Kanalnetzbetreibers.</small></p>`));
  // Luft
  const ln = X.laerm.sN != null ? Math.max(X.laerm.sN, X.laerm.bN || 0) : null;
  out.push(srcCard('g', 'Aussenluft (Luft/Wasser-Wärmepumpe)', 'Möglich, Lärmschutznachweis nötig',
    `<p>Höhe ${fmt(S.hoehe)} m ü. M.${c.hgt ? `, Heizgradtage ${fmt(c.hgt)} Kd/a` : ''}${ln != null ? `, Verkehrslärm nachts am Standort ca. ${fmt(ln, 0)} dB(A)` : ''}</p>
     <p><small>Planungswerte nach LSV Anhang 6 am nächsten lärmempfindlichen Fenster der Nachbarn einhalten (Formular Cercle Bruit). Ein tiefer Umgebungspegel macht die Anlage stärker hörbar, entbindet bei hohem Pegel aber nicht vom Nachweis.${c.schutz || c.isosNah ? ' Ortsbildschutz: Aussengerät gestalterisch abklären.' : ''}</small></p>`));
  // Solar
  out.push(srcCard(c.pvGut.length ? 'g' : S.roofs.length ? 'a' : 'n', 'Sonne (PV, Solarthermie)', c.pvGut.length ? `${fmt(c.pvGut.reduce((s, r) => s + r.properties.flaeche, 0))} m² gut geeignete Dachfläche, ca. ${fmt(c.pvKwh)} kWh/a` : S.roofs.length ? 'Dachflächen nur mässig geeignet' : 'Keine Dachdaten (Neubau: eigene Auslegung)',
    `<p><small>Details im Register «Gebäude». Kombination mit Wärmepumpe und Eigenverbrauch prüfen.</small></p>`));
  // Holz
  const pm = X.aul && X.aul.pm10;
  out.push(srcCard(pm != null && pm > 20 ? 'a' : 'g', 'Holz (Pellets, Schnitzel, Stückholz)', pm != null && pm > 20 ? 'Feinstaubgrenzwert überschritten: Auflagen wahrscheinlich' : 'Möglich',
    `<p><small>${pm != null ? `PM10-Jahresmittel ${fmt(pm, 0)} µg/m³ (Grenzwert LRV 20). ` : ''}Emissionsgrenzwerte und Kaminhöhe nach LRV, Lagerraum und Abgasanlage nach VKF. In Massnahmenplangebieten und dichten Quartieren teils eingeschränkt.</small></p>`));
  // Fossil / Elektro
  out.push(srcCard('r', 'Heizöl, Erdgas, Elektro-Widerstand', 'Nur noch eingeschränkt zulässig',
    `<p><small>Der Ersatz durch fossile Systeme ist je nach Kanton verboten oder an Auflagen gebunden (erneuerbarer Anteil, Kostennachweis). Neue Elektro-Widerstandsheizungen sind nicht zulässig.${S.kanton === 'ZH' ? ' Kanton Zürich: fossil nur, wenn die Lebenszykluskosten der erneuerbaren Lösung mehr als 5 % höher liegen.' : ''}</small></p>`));

  $('#v-energie').innerHTML = `<h1>Wärmequellen</h1><div class="sub">${titel()} · ${untertitel()}</div>
    ${g.gwaerzh1 || g.genh1 ? `<div class="box"><small>Bestand gemäss GWR</small><br><b>${esc(GWR.wh[g.gwaerzh1] || '–')} · ${esc(GWR.en[g.genh1] || '–')}</b></div>` : ''}
    ${out.join('')}
    <p class="note">Quellen: kantonale Erdwärmekarten über den Dienst «Kann ich bohren?» (BFE/EnergieSchweiz), BFE-Verzeichnis thermische Netze, BFE-Grundwasserpotenzial, sonnendach.ch, BAFU. Rechtsverbindlich ist die Auskunft der kantonalen Fachstelle.</p>`;
}

