// Assembles www/ (the Capacitor web app) from the desktop renderer plus the phone bridge.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
const copy = (from, to = path.basename(from)) => fs.copyFileSync(path.join(root, from), path.join(www, to));

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www);
for (const f of ['app.js', 'style.css']) copy(`renderer/${f}`);
copy('diff.js');
for (const f of ['api.js', 'ig.js', 'mobile.css']) copy(`mobile/${f}`);
copy('node_modules/@capacitor/core/dist/capacitor.js');
copy('node_modules/@capgo/inappbrowser/dist/plugin.js', 'inappbrowser.js');

let html = fs.readFileSync(path.join(root, 'renderer/index.html'), 'utf8');
const replace = (from, to) => {
  if (!html.includes(from)) throw new Error(`renderer/index.html no longer contains: ${from}`);
  html = html.replace(from, to);
};
replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
replace('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="mobile.css">');
replace('on this computer', 'on this phone');
replace('<script src="app.js"></script>', ['capacitor.js', 'inappbrowser.js', 'diff.js', 'api.js', 'app.js'].map((s) => `<script src="${s}"></script>`).join('\n'));
fs.writeFileSync(path.join(www, 'index.html'), html);
