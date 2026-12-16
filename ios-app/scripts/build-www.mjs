// Baut den Ordner www/ für die iOS-App aus der index.html im Repo-Stamm.
// Externe Quellen (Tabler-Icons von jsDelivr, Signika von Google Fonts) werden durch lokale Kopien ersetzt,
// damit die App ohne Internet vollständig funktioniert. Die index.html im Repo bleibt unverändert.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(app, '..');
const www = join(app, 'www');
const nm = join(app, 'node_modules');

rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, 'vendor'), { recursive: true });

let html = readFileSync(join(root, 'index.html'), 'utf8');

function swap(pattern, replacement, label) {
  const hits = html.match(pattern);
  if (!hits || hits.length !== 1) {
    throw new Error(`Build abgebrochen: «${label}» wurde ${hits ? hits.length : 0}-mal statt genau 1-mal gefunden. index.html hat sich geändert, build-www.mjs anpassen.`);
  }
  html = html.replace(pattern, replacement);
}

// 1) Tabler-Icons lokal
swap(/https:\/\/cdn\.jsdelivr\.net\/npm\/@tabler\/icons-webfont@[\d.]+\/tabler-icons\.min\.css/g,
  'vendor/tabler/tabler-icons.min.css', 'Tabler-Icons (jsDelivr)');
mkdirSync(join(www, 'vendor/tabler'), { recursive: true });
cpSync(join(nm, '@tabler/icons-webfont/tabler-icons.min.css'), join(www, 'vendor/tabler/tabler-icons.min.css'));
cpSync(join(nm, '@tabler/icons-webfont/fonts'), join(www, 'vendor/tabler/fonts'), { recursive: true });

// 2) Signika lokal (Gewichte 300, 400, 600, 700 wie im Google-Fonts-Import)
swap(/https:\/\/fonts\.googleapis\.com\/css2\?family=Signika[^'")]*/g,
  'vendor/signika/signika.css', 'Signika (Google Fonts)');
const sig = join(nm, '@fontsource/signika');
mkdirSync(join(www, 'vendor/signika/files'), { recursive: true });
const css = ['300', '400', '600', '700'].map(w => readFileSync(join(sig, `${w}.css`), 'utf8')).join('\n');
writeFileSync(join(www, 'vendor/signika/signika.css'), css);
for (const f of readdirSync(join(sig, 'files'))) {
  if (/-(300|400|600|700)-normal\.woff2?$/.test(f)) cpSync(join(sig, 'files', f), join(www, 'vendor/signika/files', f));
}

// 3) Kein weiterer externer Verweis erlaubt (sonst fehlt offline etwas)
const ext = html.match(/(?:src|href)=["']https?:\/\/[^"']+|@import\s+url\(['"]?https?:[^)]+/g);
if (ext) throw new Error('Build abgebrochen: externe Quelle(n) gefunden: ' + ext.join(', '));

writeFileSync(join(www, 'index.html'), html);
console.log('www/ gebaut:', Math.round(html.length / 1024), 'KB index.html, Schriften und Icons lokal.');
