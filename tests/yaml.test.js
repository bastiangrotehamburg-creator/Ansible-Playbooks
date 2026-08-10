/*
 * Tests fuer den YAML-Serializer.
 * Ausfuehren mit:  node tests/yaml.test.js
 */
'use strict';

require('../assets/yaml.js');
var yaml = globalThis.AnsibleYaml;

var failures = 0;
var checks = 0;

function check(label, actual, expected) {
  checks += 1;
  if (actual !== expected) {
    failures += 1;
    console.error('FEHLGESCHLAGEN: ' + label);
    console.error('  erwartet: ' + JSON.stringify(expected));
    console.error('  erhalten: ' + JSON.stringify(actual));
  }
}

check('einfache Zuordnung',
  yaml.dump({ name: 'nginx', state: 'present' }),
  'name: nginx\nstate: present\n');

check('Booleans und Zahlen',
  yaml.dump({ become: true, gather_facts: false, port: 8080 }),
  'become: true\ngather_facts: false\nport: 8080\n');

check('leere Werte werden ausgelassen',
  yaml.dump({ name: 'x', leer: '', nichts: null, weg: undefined }),
  'name: x\n');

check('Zahlen als String bleiben zitiert (z. B. Dateirechte)',
  yaml.dump({ mode: '0644' }),
  'mode: "0644"\n');

check('mehrdeutige Woerter werden zitiert',
  yaml.dump({ a: 'yes', b: 'no', c: 'null', d: 'on' }),
  'a: "yes"\nb: "no"\nc: "null"\nd: "on"\n');

check('Jinja-Ausdruecke werden zitiert',
  yaml.dump({ dest: '{{ app_dir }}/config' }),
  'dest: "{{ app_dir }}/config"\n');

check('Doppelpunkt im Wert wird zitiert',
  yaml.dump({ image: 'nginx:latest', msg: 'Fehler: kaputt' }),
  'image: nginx:latest\nmsg: "Fehler: kaputt"\n');

// Ein " ist in YAML nur am Wortanfang ein Sonderzeichen - innerhalb eines
// Plain-Skalars darf es unveraendert stehen bleiben.
check('Anfuehrungszeichen im Wert bleiben unveraendert',
  yaml.dump({ when: 'ansible_os_family == "Debian"' }),
  'when: ansible_os_family == "Debian"\n');

check('fuehrendes Anfuehrungszeichen erzwingt Quoting',
  yaml.dump({ msg: '"hallo"' }),
  'msg: "\\"hallo\\""\n');

check('Liste von Skalaren',
  yaml.dump({ tags: ['web', 'setup'] }),
  'tags:\n  - web\n  - setup\n');

check('leere Liste',
  yaml.dump({ tags: [] }),
  'tags: []\n');

check('verschachtelte Zuordnung',
  yaml.dump({ task: { 'ansible.builtin.apt': { name: 'nginx', state: 'present' } } }),
  'task:\n  ansible.builtin.apt:\n    name: nginx\n    state: present\n');

check('Liste von Zuordnungen',
  yaml.dump([{ name: 'Play', hosts: 'all', tasks: [{ name: 'T1', debug: { msg: 'hi' } }] }]),
  '- name: Play\n  hosts: all\n  tasks:\n    - name: T1\n      debug:\n        msg: hi\n');

check('Block-Skalar fuer mehrzeilige Strings',
  yaml.dump({ cmd: 'echo eins\necho zwei' }),
  'cmd: |-\n  echo eins\n  echo zwei\n');

check('Block-Skalar korrekt eingerueckt in Verschachtelung',
  yaml.dump({ task: { shell: { cmd: 'a\nb' } } }),
  'task:\n  shell:\n    cmd: |-\n      a\n      b\n');

check('mehrzeilig mit Zeilenumbruch am Ende behaelt "|"',
  yaml.dump({ content: 'zeile\n' }),
  'content: |\n  zeile\n');

check('mehrzeilig mit abschliessendem Leerzeichen faellt auf Quoting zurueck',
  yaml.dump({ content: 'a \nb' }),
  'content: "a \\nb"\n');

check('leere Zuordnung',
  yaml.dump({ modul: {} }),
  'modul: {}\n');

check('Schluessel mit Sonderzeichen werden zitiert',
  yaml.dump({ 'mit: doppelpunkt': 1 }),
  '"mit: doppelpunkt": 1\n');

check('Uhrzeit-aehnliche Werte werden zitiert',
  yaml.dump({ zeit: '12:30' }),
  'zeit: "12:30"\n');

check('Bindestrich am Anfang wird zitiert',
  yaml.dump({ arg: '-v' }),
  'arg: "-v"\n');

if (failures === 0) {
  console.log('OK - ' + checks + ' Pruefungen bestanden.');
} else {
  console.error(failures + ' von ' + checks + ' Pruefungen fehlgeschlagen.');
  process.exit(1);
}
