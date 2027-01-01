# Normaflow als iOS-App

Die App zeigt dieselbe `index.html` wie die Website, aber **vollständig in der App gebündelt**: Alle Rechner, die Schrift Signika und die Icons funktionieren ohne Internet. Technik: [Capacitor](https://capacitorjs.com) (natives Xcode-Projekt mit WebView).

Jede Änderung an `index.html` auf `main` baut über GitHub Actions automatisch einen neuen App-Build und lädt ihn zu TestFlight hoch, sobald die Secrets unten hinterlegt sind. Ein Mac ist dafür nicht nötig; gebaut wird auf einem macOS-Rechner von GitHub.

| Angabe | Wert |
|---|---|
| App-Name | Normaflow |
| Bundle-ID | `ch.normaflow.app` (änderbar in `capacitor.config.json` und im Xcode-Projekt) |
| Version | 1.0 (beim Einreichen wählbar), Build-Nummer = Datum und Uhrzeit (UTC, JJMMTTHHMM) |
| Mindest-iOS | 16, iPhone und iPad |

## Einmalig einrichten (nur bei Apple und GitHub, ca. 15 Minuten)

1. **Bundle-ID registrieren**: [developer.apple.com/account](https://developer.apple.com/account) → Certificates, Identifiers & Profiles → Identifiers → **+** → App IDs → App → Description «Normaflow», Bundle ID *Explicit* `ch.normaflow.app` → Register.
2. **App anlegen**: [App Store Connect](https://appstoreconnect.apple.com) → Apps → **+** → Neue App → iOS, Name «Normaflow», Primärsprache Deutsch, Bundle-ID `ch.normaflow.app`, SKU z. B. `normaflow-ios`.
3. **API-Schlüssel** (falls von früheren Apps vorhanden, denselben verwenden): App Store Connect → Benutzer und Zugriff → Integrationen → App Store Connect API → Team-Schlüssel → **+**, Zugriff **Admin** (nötig, damit Zertifikat und Profil automatisch erstellt werden). Die `.p8`-Datei herunterladen (geht nur einmal), **Key ID** und **Issuer ID** notieren.
4. **Team-ID** ablesen: developer.apple.com/account → Mitgliedschaft → Team-ID (10 Zeichen).
5. **Secrets in GitHub**: Repository → Settings → Secrets and variables → Actions → New repository secret, viermal:

   | Name | Inhalt |
   |---|---|
   | `APPLE_TEAM_ID` | Team-ID aus Schritt 4 |
   | `ASC_KEY_ID` | Key ID aus Schritt 3 |
   | `ASC_ISSUER_ID` | Issuer ID aus Schritt 3 |
   | `ASC_KEY_P8` | gesamter Text der `.p8`-Datei, inkl. `-----BEGIN PRIVATE KEY-----` und `-----END PRIVATE KEY-----` |

6. **Optional: Test über TestFlight**: Repository → Actions → «iOS-App» → Run workflow. Nach 10–20 Minuten erscheint der Build in App Store Connect unter TestFlight. Für den direkten Weg in den Store diesen Schritt überspringen (siehe unten).

## Im App Store veröffentlichen

Store-Texte (Deutsch) liegen in `fastlane/metadata/`, Screenshots für iPhone 6,9" und iPad 13" in `fastlane/screenshots/`. Datenschutz- und Support-Seite liegen als `datenschutz.html` und `support.html` im Repo und erscheinen auf GitHub Pages.

**Einmalig in App Store Connect** (die API von Apple lässt diese Angaben nicht zu):

1. App → Preise und Verfügbarkeit → Preis **Kostenlos**, Länder wählen.
2. App → App-Datenschutz → Datenschutzrichtlinie-URL `https://rubenolano-pixel.github.io/normaflow/datenschutz.html`, Datenerfassung **«Keine Daten erfasst»**, veröffentlichen.
3. App → Allgemeine Informationen → Altersfreigabe: Fragebogen ausfüllen (alles «Nein»).
4. Version 1.0 → App-Review-Informationen: Kontaktname, Telefon, E-Mail für Apple. «Anmeldung erforderlich» ausschalten.

**Danach einreichen, ohne TestFlight**: Actions → «iOS-App im App Store einreichen» → Run workflow. Der Ablauf baut und signiert die App, lädt sie mit Texten und Screenshots hoch, wartet, bis Apple den Build verarbeitet hat (meist 10–30 Minuten), und reicht ihn zur Prüfung ein. Nach der Freigabe durch Apple (meist 1–3 Tage) erscheint die App automatisch im Store. Mit «einreichen» = aus werden nur Build, Texte und Bilder hochgeladen. Für ein Update die Version erhöhen (z. B. 1.1).

- Exportkonformität ist bereits beantwortet (`ITSAppUsesNonExemptEncryption = NO`).
- Apple lehnt Apps manchmal ab, die «nur eine Website» sind (Richtlinie 4.2). Für Normaflow sprechen: alle Rechner laufen offline in der App, und der A4-Bericht wird nativ als PDF erzeugt und über das iOS-Teilen-Menü gesichert.

## Lokal auf dem Mac (optional)

```bash
cd ios-app
npm ci
npm run sync      # baut www/ aus ../index.html und kopiert es ins Xcode-Projekt
npm run open      # öffnet Xcode; dort Team wählen und auf iPhone/Simulator starten
```

Benötigt Node.js 24 und Xcode 26.

## Aufbau

- `scripts/build-www.mjs` kopiert `../index.html` nach `www/` und ersetzt die Online-Quellen (Tabler-Icons von jsDelivr, Signika von Google Fonts) durch lokale Dateien aus `node_modules`. Taucht in `index.html` eine neue externe Quelle auf, bricht der Build mit einer Meldung ab.
- `ios/` ist das Xcode-Projekt (von Capacitor erzeugt, Swift Package Manager, keine CocoaPods).
- `assets/` enthält Quellbilder für App-Icon und Startbild; neu erzeugen mit `npx capacitor-assets generate --ios`.
- `ios/App/App/CapacitorView.swift` leitet `window.print()` (A4-Bericht) auf ein natives PDF mit Teilen-Menü um, weil die iOS-WebView nicht drucken kann.
- `.github/workflows/ios-appstore.yml` lädt Store-Texte und Screenshots hoch und reicht ein (fastlane deliver).
- `.github/workflows/ios-app.yml` baut bei Pull Requests einen unsignierten Simulator-Build als Test und auf `main` bzw. manuell den signierten Build für TestFlight.
