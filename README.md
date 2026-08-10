# Ansible Playbook Builder

Web-UI zum Erstellen von Ansible-Playbooks: Plays, Tasks und Handler zusammenklicken,
YAML live mitlesen und als `.yml` herunterladen.

Kein Server, kein Build-Schritt, keine externen Abhängigkeiten – reines HTML/CSS/JS.

![Oberfläche des Playbook Builders](docs/screenshot.png)

## Starten

Die Datei `index.html` genügt:

```bash
# Variante 1: direkt öffnen
xdg-open index.html      # macOS: open index.html

# Variante 2: lokal ausliefern (empfohlen)
python3 -m http.server 8000
# danach http://localhost:8000 aufrufen
```

Beide Varianten funktionieren. Der automatische Zwischenspeicher (localStorage)
greift allerdings nur über `http://` – Chrome blockiert Speicherzugriffe auf
`file://`-Seiten. Wer direkt aus dem Dateisystem arbeitet, sichert den Stand über
**Projekt sichern**.

## Funktionsumfang

- **Mehrere Plays** pro Playbook, mit `hosts`, `become`, `gather_facts`, `serial`,
  `strategy`, `vars`, `vars_files`, `roles` und Tags.
- **Tasks und Handler** per Formular: rund 30 gängige Module aus `ansible.builtin`,
  `ansible.posix`, `community.general` und `community.docker`, jeweils mit den
  wichtigsten Parametern – dazu ein Freiform-Modul für alles andere.
- **Ablaufsteuerung** je Task: `when`, `loop`, `loop_control`, `register`, `until`/
  `retries`/`delay`, `changed_when`, `failed_when`, `become`, `delegate_to`,
  `run_once`, `no_log`, Task-Variablen und Tags.
- **notify per Klick**: Handler des Plays werden als Checkbox-Liste angeboten.
  Wird ein Handler umbenannt, ziehen die `notify`-Verweise automatisch mit.
- **Umsortieren, duplizieren, ausblenden**: ausgeblendete Tasks bleiben erhalten,
  landen aber nicht in der Ausgabe.
- **Live-Vorschau samt Prüfungen**: fehlende Pflichtfelder, namenlose Tasks,
  doppelte Handler-Namen und `notify`-Verweise ins Leere werden gemeldet.
- **Vorlagen** als Startpunkt: Nginx-Webserver, Docker-Host, Grundkonfiguration
  mit SSH-Härtung.
- **Export**: YAML herunterladen oder kopieren; das Projekt selbst lässt sich als
  JSON sichern und wieder laden.

## Wie das YAML erzeugt wird

Ein eigener, kleiner Serializer (`assets/yaml.js`) schreibt die Ausgabe im
üblichen Ansible-Stil: zwei Leerzeichen Einrückung, eingerückte Sequenzen,
Block-Skalare (`|-`) für mehrzeiligen Text.

Beim Quoting gilt bewusst „lieber einmal zu viel":

| Eingabe | Ausgabe | Grund |
| --- | --- | --- |
| `0644` | `mode: "0644"` | ohne Quotes würde die führende Null verschwinden |
| `yes`, `off`, `null` | `"yes"`, `"off"`, `"null"` | YAML läse sonst Boolean bzw. Null |
| `{{ var }}` | `"{{ var }}"` | `{` startet sonst einen Flow-Mapping |
| `12:30` | `"12:30"` | wird sonst als Sexagesimalzahl gelesen |

Modulparameter bleiben Strings, sofern das Feld nichts anderes vorgibt – Ansible
wandelt selbst um, und z. B. `community.docker.docker_container` verlangt bei
`env` ausdrücklich Strings. In **Variablen-Feldern** (`vars`, `set_fact`, eigene
Module) werden Zahlen und `true`/`false` dagegen typisiert ausgegeben, damit
`when: meine_variable` nicht am String `"false"` scheitert – der immer wahr wäre.
Werte mit führender Null bleiben auch dort Strings.

## Tests

```bash
./tests/run.sh
```

Die Suite umfasst drei Stufen:

1. `tests/yaml.test.js` – Unit-Tests des Serializers (braucht nur Node).
2. `tests/e2e.test.js` – fährt die UI mit Playwright/Chromium durch: Vorlagen
   laden, Play/Task/Handler anlegen, Modul wechseln, notify setzen, umbenennen,
   ausblenden, Reload. Die erzeugten Playbooks landen in `tests/output/`.
3. `ansible-playbook --syntax-check` über die erzeugten Playbooks, sofern Ansible
   installiert ist. Module aus `community.*`/`ansible.posix` lassen sich nur mit
   installierter Collection auflösen; das wertet das Skript nicht als Fehler.

Playwright und Ansible sind optional – fehlen sie, werden die betroffenen Stufen
übersprungen.

## Grenzen

- **Kein YAML-Import.** Bestehende Playbooks lassen sich nicht einlesen; für den
  Rückweg dient der JSON-Export des Projekts.
- Der Modulkatalog deckt die gängigen Parameter ab, nicht jede Option jedes
  Moduls. Alles Übrige geht über das Freiform-Modul.
- `block`/`rescue`/`always`, `pre_tasks`/`post_tasks` und Rollenstrukturen
  (`roles/…`) werden nicht erzeugt; Rollen lassen sich nur einbinden.

Vor dem Ausrollen empfiehlt sich weiterhin `ansible-playbook --syntax-check` und
`ansible-lint`.

## Aufbau

```
index.html          Seitengerüst
assets/style.css    Layout und Theme (hell/dunkel nach Systemeinstellung)
assets/yaml.js      YAML-Serializer
assets/modules.js   Modulkatalog (Felder, Typen, Pflichtangaben)
assets/app.js       Zustand, Formulare, Vorschau, Import/Export
tests/              Unit- und End-to-End-Tests
```

Ein neues Modul ergänzt man in `assets/modules.js` – Name, Kategorie, Kurztext
und die Felder mit ihrem Typ (`str`, `text`, `int`, `bool`, `choice`, `list`,
`dict`). Formular, Validierung und YAML-Ausgabe folgen automatisch.
