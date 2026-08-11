/*
 * Zweisprachige Texte (Deutsch / Englisch).
 * Bilingual strings (German / English).
 *
 * Jeder Eintrag ist ein Paar [deutsch, englisch].
 * Each entry is a pair [German, English].
 *
 * Platzhalter im Text: {name} - siehe t('key', { name: 'wert' }).
 * Placeholders in text: {name} - see t('key', { name: 'value' }).
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'ansible-playbook-builder:lang';
  var LANGS = ['de', 'en'];

  var STRINGS = {
    /* ------------------------------------------------------------- Kopf */
    'app.title': ['Ansible Playbook Builder', 'Ansible Playbook Builder'],
    'app.tagline': [
      'Playbooks zusammenklicken statt YAML tippen - läuft komplett im Browser.',
      'Click your playbooks together instead of typing YAML - runs entirely in your browser.'
    ],
    'app.metaDescription': [
      'Web-Oberfläche zum Erstellen von Ansible-Playbooks im YAML-Format.',
      'Web interface for building Ansible playbooks in YAML format.'
    ],
    'lang.label': ['Sprache', 'Language'],
    'lang.de': ['Deutsch', 'German'],
    'lang.en': ['Englisch', 'English'],

    /* ------------------------------------------------------ Beschreibung */
    'intro.toggle': ['Was ist das?', 'What is this?'],
    'intro.heading': ['Wofür ist dieses Werkzeug?', 'What is this tool for?'],
    'intro.body': [
      'Ein Ansible-Playbook beschreibt in YAML, wie ein Server eingerichtet werden soll: ' +
        'welche Pakete installiert, welche Dateien geschrieben und welche Dienste gestartet ' +
        'werden. Dieses Werkzeug erzeugt solche Playbooks über Formulare - du wählst Module ' +
        'aus und füllst Felder aus, rechts entsteht daraus fertiges YAML zum Herunterladen ' +
        'und Ausführen mit ansible-playbook. Ansible selbst wird dafür nicht benötigt; ' +
        'das Werkzeug schreibt die Datei, ausgeführt wird sie später von dir.',
      'An Ansible playbook describes in YAML how a server should be set up: which packages ' +
        'to install, which files to write and which services to start. This tool builds such ' +
        'playbooks through forms - you pick modules and fill in fields, and the finished YAML ' +
        'appears on the right, ready to download and run with ansible-playbook. Ansible itself ' +
        'is not required here; this tool writes the file, you run it later.'
    ],
    'intro.stepsHeading': ['In vier Schritten', 'In four steps'],
    'intro.step1': [
      'Play anlegen und unter "hosts" festlegen, auf welchen Servern es laufen soll.',
      'Create a play and use "hosts" to define which servers it should run on.'
    ],
    'intro.step2': [
      'Tasks hinzufügen: Modul wählen (Paket installieren, Datei kopieren, Dienst starten ...) ' +
        'und die Felder ausfüllen.',
      'Add tasks: pick a module (install a package, copy a file, start a service ...) ' +
        'and fill in the fields.'
    ],
    'intro.step3': [
      'Bei Bedarf Handler anlegen und per notify auslösen - etwa "nginx neu laden" nach einer ' +
        'Konfigurationsänderung.',
      'Add handlers where needed and trigger them via notify - for example "reload nginx" after ' +
        'a configuration change.'
    ],
    'intro.step4': [
      'YAML herunterladen und ausführen:',
      'Download the YAML and run it:'
    ],
    'intro.noteHeading': ['Gut zu wissen', 'Good to know'],
    'intro.note1': [
      'Es werden keine Daten übertragen - alles bleibt lokal im Browser.',
      'No data is transmitted - everything stays local in your browser.'
    ],
    'intro.note2': [
      'Bestehende Playbooks lassen sich nicht einlesen. Für den Rückweg dient "Projekt sichern".',
      'Existing playbooks cannot be imported. Use "Save project" to keep your work.'
    ],
    'intro.note3': [
      'Die Vorschau prüft Struktur und Pflichtfelder, ersetzt aber kein ansible-lint.',
      'The preview checks structure and required fields, but does not replace ansible-lint.'
    ],
    'intro.hide': ['Ausblenden', 'Hide'],

    /* ------------------------------------------------------- Erklärungen */
    'why.toggle': ['Wozu?', 'Why?'],
    'why.explainAll': ['Erklärungen', 'Explain'],
    'why.explainTitle': [
      'Alle Erklärungen auf einmal aufklappen',
      'Expand all explanations at once'
    ],

    /* --------------------------------------------------------- Werkzeuge */
    'toolbar.filename': ['Dateiname', 'File name'],
    'toolbar.template': ['Vorlage laden ...', 'Load template ...'],
    'toolbar.templateTitle': ['Vorlage laden', 'Load template'],
    'toolbar.copy': ['YAML kopieren', 'Copy YAML'],
    'toolbar.copied': ['Kopiert', 'Copied'],
    'toolbar.copyFailed': ['Fehlgeschlagen', 'Failed'],
    'toolbar.download': ['YAML herunterladen', 'Download YAML'],
    'toolbar.export': ['Projekt sichern', 'Save project'],
    'toolbar.exportTitle': ['Projekt als JSON sichern', 'Save project as JSON'],
    'toolbar.import': ['Projekt laden', 'Load project'],
    'toolbar.importTitle': ['Projekt aus JSON laden', 'Load project from JSON'],
    'toolbar.reset': ['Zurücksetzen', 'Reset'],

    'template.empty': ['Leeres Playbook', 'Empty playbook'],
    'template.webserver': ['Nginx-Webserver', 'Nginx web server'],
    'template.docker': ['Docker-Host', 'Docker host'],
    'template.baseline': ['Grundkonfiguration & SSH-Härtung', 'Baseline setup & SSH hardening'],

    /* ------------------------------------------------------------ Panels */
    'panel.structure': ['Struktur', 'Structure'],
    'panel.preview': ['YAML-Vorschau', 'YAML preview'],
    'footer.text': [
      'Alle Daten bleiben lokal im Browser (localStorage). Vor dem Ausrollen empfiehlt sich',
      'All data stays local in your browser (localStorage). Before rolling out, we recommend'
    ],
    'footer.and': ['und', 'and'],

    /* -------------------------------------------------------------- Baum */
    'tree.tasks': ['Tasks ({n})', 'Tasks ({n})'],
    'tree.handlers': ['Handler ({n})', 'Handlers ({n})'],
    'tree.addPlay': ['+ Play hinzufügen', '+ Add play'],
    'tree.addTask': ['+ Task', '+ Task'],
    'tree.addHandler': ['+ Handler', '+ Handler'],
    'tree.playUp': ['Play nach oben', 'Move play up'],
    'tree.playDown': ['Play nach unten', 'Move play down'],
    'tree.playDelete': ['Play löschen', 'Delete play'],
    'tree.up': ['Nach oben', 'Move up'],
    'tree.down': ['Nach unten', 'Move down'],
    'tree.duplicate': ['Duplizieren', 'Duplicate'],
    'tree.delete': ['Löschen', 'Delete'],
    'tree.enable': ['Wieder aktivieren', 'Enable again'],
    'tree.disable': ['Aus der Ausgabe ausblenden', 'Exclude from output'],
    'tree.unnamed': ['(ohne Namen)', '(unnamed)'],
    'tree.customModule': ['eigenes Modul', 'custom module'],
    'tree.copySuffix': ['{name} (Kopie)', '{name} (copy)'],

    /* ------------------------------------------------------------ Dialoge */
    'dialog.lastPlay': [
      'Das letzte Play kann nicht gelöscht werden.',
      'The last play cannot be deleted.'
    ],
    'dialog.deletePlay': [
      'Play "{name}" wirklich löschen?',
      'Really delete play "{name}"?'
    ],
    'dialog.loadTemplate': [
      'Vorlage laden? Der aktuelle Stand wird ersetzt.',
      'Load template? Your current work will be replaced.'
    ],
    'dialog.reset': [
      'Alles zurücksetzen und mit einem leeren Playbook starten?',
      'Reset everything and start with an empty playbook?'
    ],
    'dialog.importFailed': [
      'Projektdatei konnte nicht gelesen werden: {error}',
      'Could not read the project file: {error}'
    ],

    /* ------------------------------------------------------------- Editor */
    'editor.playSettings': ['Play-Einstellungen', 'Play settings'],
    'editor.editTask': ['Task bearbeiten', 'Edit task'],
    'editor.editHandler': ['Handler bearbeiten', 'Edit handler'],
    'editor.name': ['Name', 'Name'],
    'editor.hosts': ['Hosts', 'Hosts'],
    'editor.hostsHint': [
      'Gruppe oder Muster aus dem Inventory',
      'Group or pattern from your inventory'
    ],
    'editor.remoteUser': ['Remote-Benutzer', 'Remote user'],
    'editor.become': ['become (sudo)', 'become (sudo)'],
    'editor.becomeUser': ['become_user', 'become_user'],
    'editor.gatherFacts': ['gather_facts', 'gather_facts'],
    'editor.gatherFactsHint': [
      'false spart Zeit, wenn keine Facts gebraucht werden',
      'false saves time when no facts are needed'
    ],
    'editor.serial': ['serial', 'serial'],
    'editor.serialHint': ['Rollierendes Deployment in Batches', 'Rolling deployment in batches'],
    'editor.strategy': ['strategy', 'strategy'],
    'editor.vars': ['Variablen (vars)', 'Variables (vars)'],
    'editor.varsFiles': ['vars_files', 'vars_files'],
    'editor.roles': ['Rollen (roles)', 'Roles'],
    'editor.tags': ['Tags', 'Tags'],
    'editor.module': ['Modul', 'Module'],
    'editor.moduleName': ['Modulname', 'Module name'],
    'editor.parameters': ['Parameter', 'Parameters'],
    'editor.moduleParameters': ['Modul-Parameter', 'Module parameters'],
    'editor.flowControl': ['Ablaufsteuerung', 'Flow control'],
    'editor.execution': ['Ausführung', 'Execution'],
    'editor.taskVars': ['Task-Variablen (vars)', 'Task variables (vars)'],
    'editor.notify': ['notify (Handler auslösen)', 'notify (trigger handlers)'],
    'editor.noHandlers': [
      'Dieses Play hat noch keine Handler. Lege links einen Handler an, um ihn hier auswählen zu können.',
      'This play has no handlers yet. Add one on the left to select it here.'
    ],
    'editor.whenLabel': ['when (Bedingung)', 'when (condition)'],
    'editor.noLogHint': [
      'Ausgabe unterdrücken, z. B. bei Passwörtern',
      'Suppress output, e.g. for passwords'
    ],
    'editor.namePlaceholderTask': ['nginx installieren', 'Install nginx'],
    'editor.namePlaceholderHandler': ['nginx neu starten', 'Restart nginx'],
    'editor.namePlaceholderPlay': ['Webserver aufsetzen', 'Set up web server'],

    /* ------------------------------------------------------- Eingabefelder */
    'input.unset': ['(nicht gesetzt)', '(not set)'],
    'input.default': ['(Standard)', '(default)'],
    'input.onePerLine': ['(ein Eintrag pro Zeile)', '(one entry per line)'],
    'input.key': ['Schlüssel', 'Key'],
    'input.value': ['Wert', 'Value'],
    'input.addEntry': ['+ Eintrag', '+ Entry'],
    'input.removeRow': ['Zeile entfernen', 'Remove row'],

    /* ------------------------------------------------------------ Ausgabe */
    'output.stats': [
      '{plays} Play(s) - {tasks} Task(s) - {handlers} Handler - {lines} Zeilen',
      '{plays} play(s) - {tasks} task(s) - {handlers} handler(s) - {lines} lines'
    ],
    'output.noIssues': ['Keine Probleme gefunden.', 'No problems found.'],
    'output.issueCount': ['{n} Hinweis(e):', '{n} issue(s):'],

    /* ----------------------------------------------------------- Prüfungen */
    'issue.playLabel': ['Play {n} ({name})', 'Play {n} ({name})'],
    'issue.noName': ['ohne Namen', 'unnamed'],
    'issue.emptyHosts': ['{play}: "hosts" ist leer.', '{play}: "hosts" is empty.'],
    'issue.playNoName': ['{play}: Das Play hat keinen Namen.', '{play}: The play has no name.'],
    'issue.handlerNoName': [
      '{play}: Handler {n} hat keinen Namen.',
      '{play}: Handler {n} has no name.'
    ],
    'issue.handlerDuplicate': [
      '{play}: Handler-Name "{name}" kommt mehrfach vor.',
      '{play}: Handler name "{name}" is used more than once.'
    ],
    'issue.taskNoName': [
      '{task}: Name fehlt (ansible-lint verlangt einen Namen).',
      '{task}: Name is missing (ansible-lint requires one).'
    ],
    'issue.noModuleName': ['{task}: Kein Modulname angegeben.', '{task}: No module name given.'],
    'issue.requiredEmpty': [
      '{task}: Pflichtfeld "{field}" ist leer.',
      '{task}: Required field "{field}" is empty.'
    ],
    'issue.unknownHandler': [
      '{task}: notify verweist auf unbekannten Handler "{name}".',
      '{task}: notify refers to unknown handler "{name}".'
    ],
    'issue.taskWord': ['Task', 'Task'],
    'issue.handlerWord': ['Handler', 'Handler'],

    /* ----------------------------------------------------------- Standards */
    'default.newPlay': ['Neues Play', 'New play'],
    'default.firstPlay': ['Server einrichten', 'Set up server'],
    'default.unnamedTask': ['Unbenannter Task', 'Unnamed task'],
    'default.unnamedPlay': ['Unbenanntes Play', 'Unnamed play'],

    /* ------------------------------------------------ Modul-Kategorien */
    'category.packages': ['Pakete', 'Packages'],
    'category.services': ['Dienste', 'Services'],
    'category.files': ['Dateien', 'Files'],
    'category.users': ['Benutzer & Zugriff', 'Users & access'],
    'category.commands': ['Befehle', 'Commands'],
    'category.network': ['Netzwerk & Software', 'Network & software'],
    'category.containers': ['Container', 'Containers'],
    'category.flow': ['Ablauf & Debug', 'Flow & debug'],
    'category.other': ['Sonstige', 'Other'],

    /* ---------------------------------------------------- Vorlagentexte */
    'tpl.web.play': ['Nginx-Webserver bereitstellen', 'Provision nginx web server'],
    'tpl.web.install': [
      'Paketindex aktualisieren und nginx installieren',
      'Update package index and install nginx'
    ],
    'tpl.web.vhost': ['Vhost-Konfiguration ausrollen', 'Deploy vhost configuration'],
    'tpl.web.service': ['nginx starten und aktivieren', 'Start and enable nginx'],
    'tpl.web.firewall': ['HTTP-Port in der Firewall freigeben', 'Open HTTP port in the firewall'],
    'tpl.web.handler': ['nginx neu laden', 'Reload nginx'],

    'tpl.docker.play': ['Docker-Host einrichten', 'Set up Docker host'],
    'tpl.docker.deps': ['Docker-Abhängigkeiten installieren', 'Install Docker dependencies'],
    'tpl.docker.service': ['Docker-Dienst aktivieren', 'Enable Docker service'],
    'tpl.docker.dir': ['Anwendungsverzeichnis anlegen', 'Create application directory'],
    'tpl.docker.container': ['Anwendungscontainer starten', 'Start application container'],

    'tpl.base.play': [
      'Grundkonfiguration und SSH-Härtung',
      'Baseline configuration and SSH hardening'
    ],
    'tpl.base.packages': ['Basis-Pakete installieren', 'Install base packages'],
    'tpl.base.user': ['Administrationsbenutzer anlegen', 'Create administrative user'],
    'tpl.base.key': ['SSH-Schlüssel hinterlegen', 'Install SSH key'],
    'tpl.base.rootLogin': ['Root-Login per SSH deaktivieren', 'Disable SSH root login'],
    'tpl.base.password': [
      'Passwort-Authentifizierung deaktivieren',
      'Disable password authentication'
    ],
    'tpl.base.handler': ['sshd neu starten', 'Restart sshd']
  };

  var current = 'de';

  function detect() {
    var stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      stored = null;
    }
    if (stored && LANGS.indexOf(stored) !== -1) return stored;
    var nav = (global.navigator && (global.navigator.language || global.navigator.userLanguage)) || 'de';
    return nav.toLowerCase().indexOf('de') === 0 ? 'de' : 'en';
  }

  function index() {
    return current === 'en' ? 1 : 0;
  }

  function t(key, vars) {
    var entry = STRINGS[key];
    if (!entry) return key;
    var text = entry[index()] || entry[0];
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match;
    });
  }

  // Übersetzt einen Eintrag aus dem Modulkatalog: dort stehen die Texte
  // direkt als Paar [de, en].
  function pick(pair) {
    if (Array.isArray(pair)) return pair[index()] || pair[0];
    return pair;
  }

  var listeners = [];

  function setLang(lang) {
    if (LANGS.indexOf(lang) === -1 || lang === current) return;
    current = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (err) {
      /* Speicher kann blockiert sein - die Sprache gilt dann nur für diese Sitzung. */
    }
    listeners.forEach(function (cb) {
      cb(current);
    });
  }

  // Statische Texte im HTML anhand von data-i18n-Attributen setzen.
  function applyStatic(root) {
    var scope = root || global.document;
    if (!scope || !scope.querySelectorAll) return;
    scope.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(function (node) {
      node.setAttribute('title', t(node.getAttribute('data-i18n-title')));
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(function (node) {
      node.setAttribute('placeholder', t(node.getAttribute('data-i18n-placeholder')));
    });
  }

  global.AnsibleI18n = {
    t: t,
    pick: pick,
    setLang: setLang,
    applyStatic: applyStatic,
    languages: LANGS,
    get lang() {
      return current;
    },
    init: function () {
      current = detect();
      return current;
    },
    onChange: function (cb) {
      listeners.push(cb);
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = global.AnsibleI18n;
})(typeof globalThis !== 'undefined' ? globalThis : this);
