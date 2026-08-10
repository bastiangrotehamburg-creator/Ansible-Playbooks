/*
 * End-to-End-Test der Web-UI mit Playwright/Chromium.
 * Ausfuehren mit:  node tests/e2e.test.js
 *
 * Prueft, dass die Seite fehlerfrei laedt, alle Vorlagen gueltiges YAML
 * erzeugen und Bedienschritte (Play/Task anlegen, Modul wechseln,
 * Handler benachrichtigen) die Ausgabe korrekt veraendern.
 * Die erzeugten Playbooks werden nach tests/output/ geschrieben, damit sie
 * mit ansible-playbook --syntax-check geprueft werden koennen.
 */
'use strict';

var path = require('path');
var fs = require('fs');
var http = require('http');

var playwright = require(process.env.PW_MODULE || '/opt/node22/lib/node_modules/playwright');

var ROOT = path.join(__dirname, '..');
var OUT_DIR = path.join(__dirname, 'output');

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8'
};

// Chromium erlaubt localStorage nicht auf file://, deshalb wird die Seite fuer
// den Test ueber einen kleinen statischen Server ausgeliefert.
function startServer() {
  return new Promise(function (resolve) {
    var server = http.createServer(function (req, res) {
      var rel = decodeURIComponent(req.url.split('?')[0]);
      if (rel === '/') rel = '/index.html';
      var file = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
      fs.readFile(file, function (err, data) {
        if (err) {
          res.writeHead(404);
          res.end('not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', function () {
      resolve({ server: server, url: 'http://127.0.0.1:' + server.address().port + '/index.html' });
    });
  });
}

var failures = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log('  ok   - ' + label);
  } else {
    failures += 1;
    console.error('  FAIL - ' + label + (detail ? '\n         ' + detail : ''));
  }
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  var hosted = await startServer();
  var PAGE_URL = hosted.url;
  var browser = await playwright.chromium.launch();
  var page = await browser.newPage({ viewport: { width: 1500, height: 950 } });

  var consoleErrors = [];
  page.on('console', function (msg) {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', function (err) {
    consoleErrors.push(String(err));
  });
  page.on('dialog', function (dialog) {
    dialog.accept();
  });

  // Mit leerem Speicher starten (kein addInitScript - das wuerde auch beim
  // spaeteren Reload-Test wieder zuschlagen).
  await page.goto(PAGE_URL);
  await page.evaluate(function () {
    localStorage.clear();
  });
  await page.reload();

  var yamlOf = function () {
    return page.textContent('#yaml-output');
  };

  console.log('Start: Seite laedt');
  check('Titel gesetzt', (await page.title()) === 'Ansible Playbook Builder');
  check('Baum enthaelt Eintraege', (await page.locator('.tree-item').count()) > 0);

  var initial = await yamlOf();
  check('Startausgabe beginnt mit ---', initial.indexOf('---\n') === 0);
  check('Startausgabe enthaelt Handler-Verweis', initial.indexOf('notify: nginx neu laden') !== -1, initial);

  console.log('Vorlagen');
  var templates = ['leer', 'webserver', 'docker', 'basis'];
  for (var i = 0; i < templates.length; i++) {
    var key = templates[i];
    await page.selectOption('#template-select', key);
    await page.waitForTimeout(120);
    var yamlText = await yamlOf();
    check('Vorlage "' + key + '" erzeugt Ausgabe', yamlText.length > 10);
    fs.writeFileSync(path.join(OUT_DIR, key + '.yml'), yamlText);
  }

  console.log('Bedienung');
  await page.selectOption('#template-select', 'leer');
  await page.waitForTimeout(120);

  // Play benennen und Hosts setzen
  await page.fill('#editor input >> nth=0', 'Testlauf');
  await page.fill('#editor input >> nth=1', 'testhosts');
  await page.waitForTimeout(60);
  var afterPlay = await yamlOf();
  check('Play-Name landet im YAML', afterPlay.indexOf('name: Testlauf') !== -1, afterPlay);
  check('Hosts landen im YAML', afterPlay.indexOf('hosts: testhosts') !== -1, afterPlay);

  // Handler anlegen
  await page.click('.tree-bucket >> nth=1 >> .wide-btn');
  await page.fill('#editor input >> nth=0', 'dienst neu starten');
  await page.selectOption('.module-select', 'ansible.builtin.service');
  await page.fill('#editor input >> nth=1', 'nginx');
  await page.waitForTimeout(60);

  // Task anlegen und Handler benachrichtigen
  await page.click('.tree-bucket >> nth=0 >> .wide-btn');
  await page.fill('#editor input >> nth=0', 'Paket installieren');
  await page.selectOption('.module-select', 'ansible.builtin.apt');
  await page.fill('#editor .list-input >> nth=0', 'nginx\ncurl');
  await page.waitForTimeout(60);

  var notifySection = page.locator('.section', { hasText: 'notify' }).last();
  await notifySection.locator('summary').click();
  await notifySection.locator('input[type=checkbox]').first().check();
  await page.waitForTimeout(60);

  var built = await yamlOf();
  check('Task erscheint im YAML', built.indexOf('name: Paket installieren') !== -1, built);
  check('Modul erscheint im YAML', built.indexOf('ansible.builtin.apt:') !== -1, built);
  check('Mehrere Listenwerte werden zur Liste', /name:\n\s+- nginx\n\s+- curl/.test(built), built);
  check('notify verweist auf den Handler', built.indexOf('notify: dienst neu starten') !== -1, built);
  check('Handler-Block vorhanden', built.indexOf('handlers:') !== -1, built);
  check('Keine Meldungen offen', (await page.textContent('#issues')).indexOf('Keine Probleme') !== -1,
    await page.textContent('#issues'));

  // Handler umbenennen - notify muss mitziehen
  await page.click('.tree-bucket >> nth=1 >> .tree-item-title');
  await page.fill('#editor input >> nth=0', 'dienst neu laden');
  await page.waitForTimeout(60);
  var renamed = await yamlOf();
  check('notify folgt der Umbenennung', renamed.indexOf('notify: dienst neu laden') !== -1, renamed);

  // Eigenes Modul
  await page.click('.tree-bucket >> nth=0 >> .wide-btn');
  await page.fill('#editor input >> nth=0', 'Zeitzone setzen');
  await page.selectOption('.module-select', '__custom');
  await page.fill('#editor input >> nth=1', 'community.general.timezone');
  await page.click('#editor .link-btn >> nth=0');
  await page.fill('#editor .dict-row input >> nth=0', 'name');
  await page.fill('#editor .dict-row input >> nth=1', 'Europe/Berlin');
  await page.waitForTimeout(60);
  var custom = await yamlOf();
  check('Eigenes Modul erscheint', custom.indexOf('community.general.timezone:') !== -1, custom);
  check('Eigener Parameter erscheint', custom.indexOf('name: Europe/Berlin') !== -1, custom);

  // Task ausblenden
  await page.click('.tree-bucket >> nth=0 >> .tree-item >> nth=1 >> .icon-btn >> nth=0');
  await page.waitForTimeout(60);
  var hidden = await yamlOf();
  check('Ausgeblendeter Task fehlt in der Ausgabe', hidden.indexOf('community.general.timezone') === -1, hidden);

  // Zweites Play
  await page.click('#tree > .wide-btn');
  await page.waitForTimeout(60);
  var twoPlays = await yamlOf();
  check('Zweites Play erscheint', (twoPlays.match(/^- name:/gm) || []).length === 2, twoPlays);

  fs.writeFileSync(path.join(OUT_DIR, 'interaktiv.yml'), await yamlOf());

  // Persistenz
  await page.reload();
  await page.waitForTimeout(150);
  var restored = await yamlOf();
  check('Stand ueberlebt einen Reload', restored.indexOf('name: Paket installieren') !== -1, restored);

  await page.screenshot({ path: path.join(OUT_DIR, 'screenshot.png'), fullPage: false });

  // Die Seite muss auch direkt aus dem Dateisystem funktionieren.
  var filePage = await browser.newPage();
  var fileErrors = [];
  filePage.on('pageerror', function (err) {
    fileErrors.push(String(err));
  });
  await filePage.goto('file://' + path.join(ROOT, 'index.html'));
  var fileYaml = await filePage.textContent('#yaml-output');
  check('Direktaufruf per file:// rendert', fileYaml.indexOf('---\n') === 0 && fileErrors.length === 0,
    fileErrors.join('\n'));
  await filePage.close();

  check('Keine Konsolenfehler', consoleErrors.length === 0, consoleErrors.join('\n'));

  await browser.close();
  hosted.server.close();

  if (failures > 0) {
    console.error('\n' + failures + ' Pruefung(en) fehlgeschlagen.');
    process.exit(1);
  }
  console.log('\nOK - alle Pruefungen bestanden. Ausgaben in tests/output/');
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
