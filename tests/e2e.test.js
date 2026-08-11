/*
 * End-to-End-Test der Web-UI mit Playwright/Chromium.
 * Ausführen mit:  node tests/e2e.test.js
 *
 * Prüft, dass die Seite fehlerfrei lädt, alle Vorlagen gültiges YAML
 * erzeugen und Bedienschritte (Play/Task anlegen, Modul wechseln,
 * Handler benachrichtigen) die Ausgabe korrekt verändern.
 * Die erzeugten Playbooks werden nach tests/output/ geschrieben, damit sie
 * mit ansible-playbook --syntax-check geprüft werden können.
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

// Chromium erlaubt localStorage nicht auf file://, deshalb wird die Seite für
// den Test über einen kleinen statischen Server ausgeliefert.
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
  // Deutscher Browser: die Oberfläche soll ohne Zutun auf Deutsch starten.
  var context = await browser.newContext({ viewport: { width: 1500, height: 1050 }, locale: 'de-DE' });
  var page = await context.newPage();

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

  // Mit leerem Speicher starten (kein addInitScript - das würde auch beim
  // späteren Reload-Test wieder zuschlagen).
  await page.goto(PAGE_URL);
  await page.evaluate(function () {
    localStorage.clear();
  });
  await page.reload();

  var yamlOf = function () {
    return page.textContent('#yaml-output');
  };

  console.log('Start: Seite lädt');
  check('Titel gesetzt', (await page.title()) === 'Ansible Playbook Builder');
  check('Baum enthält Einträge', (await page.locator('.tree-item').count()) > 0);

  var initial = await yamlOf();
  check('Startausgabe beginnt mit ---', initial.indexOf('---\n') === 0);
  check('Startausgabe enthält Handler-Verweis', initial.indexOf('notify: nginx neu laden') !== -1, initial);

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
  await notifySection.locator('> summary').click();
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
  check('Stand überlebt einen Reload', restored.indexOf('name: Paket installieren') !== -1, restored);

  await page.screenshot({ path: path.join(OUT_DIR, 'screenshot.png'), fullPage: false });

  console.log('Erklärungen');
  // Play-Einstellungen anzeigen: dort haben alle Felder eine Erklärung.
  await page.click('.tree-play .tree-title');
  await page.waitForTimeout(80);

  var whyCount = await page.locator('#editor .why').count();
  check('Felder haben "Wozu?"-Erklärungen', whyCount >= 10, 'gefunden: ' + whyCount);
  check('Erklärung ist zunächst zugeklappt',
    (await page.locator('#editor .why[open]').count()) === 0);

  var hostsWhy = page.locator('#editor .field', { hasText: 'Hosts' }).first().locator('.why');
  check('Beschriftung lautet "Wozu?"', (await hostsWhy.locator('summary').textContent()) === 'Wozu?');
  check('Erklärung erst nach Klick sichtbar', !(await hostsWhy.locator('p').isVisible()));

  await hostsWhy.locator('summary').click();
  await page.waitForTimeout(80);
  var hostsText = await hostsWhy.locator('p').textContent();
  check('Erklärung zu hosts nennt die Folge',
    hostsText.indexOf('no hosts matched') !== -1, hostsText);

  // Ein Klick auf die Erklärung darf nicht im Eingabefeld landen.
  check('Klick auf "Wozu?" fokussiert kein Eingabefeld',
    (await page.evaluate(function () {
      var tag = document.activeElement ? document.activeElement.tagName : '';
      return tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT';
    })));

  // Globaler Schalter
  await page.click('#btn-explain');
  await page.waitForTimeout(120);
  var openCount = await page.locator('#editor .why[open]').count();
  check('Schalter klappt alle Erklärungen auf', openCount === whyCount,
    openCount + ' von ' + whyCount);
  check('Schalter ist gedrückt', (await page.getAttribute('#btn-explain', 'aria-pressed')) === 'true');

  // Modulspezifische Erklärungen am Task
  await page.click('.tree-bucket >> nth=0 >> .tree-item-title >> nth=0');
  await page.waitForTimeout(120);
  var taskWhy = await page.textContent('#editor');
  check('Task-Feld erklärt when', taskWhy.indexOf('skipped') !== -1);
  check('Modulparameter erklärt state', taskWhy.indexOf('Zielzustand') !== -1);

  await page.click('#btn-explain');
  await page.waitForTimeout(120);
  check('Schalter klappt wieder zu', (await page.locator('#editor .why[open]').count()) === 0);

  // Wieder das Play auswählen, damit der folgende Abschnitt darauf aufsetzt.
  await page.click('.tree-play .tree-title');
  await page.waitForTimeout(80);

  console.log('Sprache');
  check('Beschreibung ist sichtbar', await page.isVisible('#intro .intro-body'));
  check('Beschreibung erklärt den Zweck',
    (await page.textContent('#intro .intro-body')).indexOf('Ansible-Playbook beschreibt') !== -1);
  check('Oberfläche startet auf Deutsch',
    (await page.textContent('.panel-tree .panel-title')) === 'Struktur');
  check('Dokumentsprache ist de', (await page.getAttribute('html', 'lang')) === 'de');

  await page.click('#lang-en');
  await page.waitForTimeout(120);
  check('Umschalten auf Englisch', (await page.textContent('.panel-tree .panel-title')) === 'Structure');
  check('Dokumentsprache wechselt mit', (await page.getAttribute('html', 'lang')) === 'en');
  check('Beschreibung wechselt mit',
    (await page.textContent('#intro .intro-body')).indexOf('An Ansible playbook describes') !== -1);
  check('Toolbar wechselt mit', (await page.textContent('#btn-download')) === 'Download YAML');
  check('Formular wechselt mit', (await page.textContent('#editor h2')).indexOf('Play settings') !== -1);

  var enTree = await page.textContent('#tree');
  check('Baum wechselt mit', enTree.indexOf('Handlers (') !== -1, enTree);

  // Bereits eingegebene Namen sind Nutzerdaten und bleiben unverändert.
  check('Eingegebene Namen bleiben erhalten', (await yamlOf()).indexOf('name: Paket installieren') !== -1);

  await page.selectOption('#template-select', 'webserver');
  await page.waitForTimeout(120);
  var enTemplate = await yamlOf();
  check('Vorlage erscheint in der aktiven Sprache',
    enTemplate.indexOf('Provision nginx web server') !== -1 &&
    enTemplate.indexOf('notify: Reload nginx') !== -1, enTemplate);
  fs.writeFileSync(path.join(OUT_DIR, 'webserver-en.yml'), enTemplate);

  await page.reload();
  await page.waitForTimeout(150);
  check('Sprachwahl überlebt einen Reload',
    (await page.textContent('.panel-tree .panel-title')) === 'Structure');

  await page.click('#lang-de');
  await page.waitForTimeout(120);
  check('Zurück auf Deutsch', (await page.textContent('.panel-tree .panel-title')) === 'Struktur');

  // Frischer Kontext mit englischem Browser: dort greift die Spracherkennung.
  var enContext = await browser.newContext({ locale: 'en-US' });
  var enPage = await enContext.newPage();
  await enPage.goto(PAGE_URL);
  check('Englischer Browser startet auf Englisch',
    (await enPage.textContent('.panel-tree .panel-title')) === 'Structure');
  check('Beschreibung dort ebenfalls englisch',
    (await enPage.textContent('#intro .intro-body')).indexOf('An Ansible playbook describes') !== -1);
  await enContext.close();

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
    console.error('\n' + failures + ' Prüfung(en) fehlgeschlagen.');
    process.exit(1);
  }
  console.log('\nOK - alle Prüfungen bestanden. Ausgaben in tests/output/');
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
