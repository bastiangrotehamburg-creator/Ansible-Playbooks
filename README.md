# Ansible Playbook Builder

**[Deutsch](#deutsch) · [English](#english)**

![Oberfläche des Playbook Builders](docs/screenshot.png)

---

## Deutsch

Web-Oberfläche zum Erstellen von Ansible-Playbooks: Plays, Tasks und Handler
zusammenklicken, YAML live mitlesen und als `.yml` herunterladen.

Kein Server, kein Build-Schritt, keine externen Abhängigkeiten – reines HTML/CSS/JS.
Die Oberfläche ist zweisprachig (Deutsch/Englisch) und startet in der Sprache des
Browsers; umschalten lässt sie sich jederzeit oben rechts über **DE/EN**.

Jedes Feld trägt ein **„Wozu?"** – eine aufklappbare Erklärung, die sagt, wofür
das Feld da ist und was passiert, wenn man es falsch oder gar nicht setzt. Der
Schalter **Erklärungen** in der Kopfzeile klappt alle auf einmal auf. Wofür das
Werkzeug insgesamt gut ist, steht im Bereich **„Was ist das?"**.

### Starten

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

### Funktionsumfang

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
- **Erklärungen pro Feld**: alle Play- und Task-Optionen sowie die
  folgenreichen Modulparameter haben ein „Wozu?", das die Wirkung und die
  typische Falle beschreibt – warum `changed_when: false` bei Lesebefehlen nötig
  ist, warum ein `notify` nur bei einer echten Änderung feuert, warum `0644` in
  Anführungszeichen gehört. Offensichtliche Felder wie `name` oder `path` bleiben
  bewusst ohne Text.
- **Live-Vorschau samt Prüfungen**: fehlende Pflichtfelder, namenlose Tasks,
  doppelte Handler-Namen und `notify`-Verweise ins Leere werden gemeldet.
- **Vorlagen** als Startpunkt: Nginx-Webserver, Docker-Host, Grundkonfiguration
  mit SSH-Härtung. Die Vorlagen werden in der aktiven Sprache erzeugt.
- **Export**: YAML herunterladen oder kopieren; das Projekt selbst lässt sich als
  JSON sichern und wieder laden.

### Wie das YAML erzeugt wird

Ein eigener, kleiner Serializer (`assets/yaml.js`) schreibt die Ausgabe im
üblichen Ansible-Stil: zwei Leerzeichen Einrückung, eingerückte Sequenzen,
Block-Skalare (`|-`) für mehrzeiligen Text.

Beim Quoting gilt bewusst „lieber einmal zu viel":

| Eingabe | Ausgabe | Grund |
| --- | --- | --- |
| `0644` | `mode: "0644"` | ohne Quotes würde die führende Null verschwinden |
| `yes`, `off`, `null` | `"yes"`, `"off"`, `"null"` | YAML läse sonst Boolean bzw. Null |
| `{{ var }}` | `"{{ var }}"` | `{` startet sonst ein Flow-Mapping |
| `12:30` | `"12:30"` | wird sonst als Sexagesimalzahl gelesen |

Modulparameter bleiben Strings, sofern das Feld nichts anderes vorgibt – Ansible
wandelt selbst um, und z. B. `community.docker.docker_container` verlangt bei
`env` ausdrücklich Strings. In **Variablen-Feldern** (`vars`, `set_fact`, eigene
Module) werden Zahlen und `true`/`false` dagegen typisiert ausgegeben, damit
`when: meine_variable` nicht am String `"false"` scheitert – der immer wahr wäre.
Werte mit führender Null bleiben auch dort Strings.

### Tests

```bash
./tests/run.sh
```

1. `tests/yaml.test.js` – Unit-Tests des Serializers (braucht nur Node).
2. `tests/e2e.test.js` – fährt die UI mit Playwright/Chromium durch: Vorlagen
   laden, Play/Task/Handler anlegen, Modul wechseln, notify setzen, umbenennen,
   ausblenden, Sprache umschalten, Reload. Ergebnisse in `tests/output/`.
3. `ansible-playbook --syntax-check` über die erzeugten Playbooks, sofern Ansible
   installiert ist. Module aus `community.*`/`ansible.posix` lassen sich nur mit
   installierter Collection auflösen; das wertet das Skript nicht als Fehler.

Playwright und Ansible sind optional – fehlen sie, werden die betroffenen Stufen
übersprungen.

### Grenzen

- **Kein YAML-Import.** Bestehende Playbooks lassen sich nicht einlesen; für den
  Rückweg dient der JSON-Export des Projekts.
- Der Modulkatalog deckt die gängigen Parameter ab, nicht jede Option jedes
  Moduls. Alles Übrige geht über das Freiform-Modul.
- `block`/`rescue`/`always`, `pre_tasks`/`post_tasks` und Rollenstrukturen
  (`roles/…`) werden nicht erzeugt; Rollen lassen sich nur einbinden.

Vor dem Ausrollen empfiehlt sich weiterhin `ansible-playbook --syntax-check` und
`ansible-lint`.

---

## English

![The playbook builder's interface](docs/screenshot-en.png)

A web interface for building Ansible playbooks: click together plays, tasks and
handlers, watch the YAML build up live, and download it as a `.yml` file.

No server, no build step, no external dependencies – plain HTML/CSS/JS. The
interface is bilingual (German/English) and starts in your browser's language;
switch any time via **DE/EN** in the top right.

Every field carries a **"Why?"** – a collapsible explanation of what the field is
for and what happens if you get it wrong or leave it out. The **Explain** button
in the header expands them all at once. The **"What is this?"** panel covers what
the tool as a whole is for.

### Getting started

```bash
# Option 1: open it directly
xdg-open index.html      # macOS: open index.html

# Option 2: serve it locally (recommended)
python3 -m http.server 8000
# then visit http://localhost:8000
```

Both work. Autosave (localStorage) only kicks in over `http://` though – Chrome
blocks storage access on `file://` pages. When working straight from the file
system, use **Save project** to keep your work.

### Features

- **Multiple plays** per playbook, with `hosts`, `become`, `gather_facts`,
  `serial`, `strategy`, `vars`, `vars_files`, `roles` and tags.
- **Tasks and handlers** through forms: around 30 common modules from
  `ansible.builtin`, `ansible.posix`, `community.general` and `community.docker`,
  each with its most-used parameters – plus a free-form module for anything else.
- **Flow control** per task: `when`, `loop`, `loop_control`, `register`, `until`/
  `retries`/`delay`, `changed_when`, `failed_when`, `become`, `delegate_to`,
  `run_once`, `no_log`, task variables and tags.
- **notify by clicking**: the play's handlers are offered as a checkbox list, and
  renaming a handler updates every `notify` reference automatically.
- **Reorder, duplicate, exclude**: excluded tasks are kept but left out of the
  output.
- **Per-field explanations**: every play and task option, plus the module
  parameters with real consequences, carry a "Why?" describing the effect and the
  typical trap – why `changed_when: false` is needed for read-only commands, why a
  `notify` only fires on an actual change, why `0644` belongs in quotes. Obvious
  fields such as `name` or `path` are deliberately left without text.
- **Live preview with checks**: missing required fields, unnamed tasks, duplicate
  handler names and `notify` references pointing nowhere are reported.
- **Templates** to start from: nginx web server, Docker host, baseline setup with
  SSH hardening. Templates are generated in the active language.
- **Export**: download or copy the YAML; save the project itself as JSON and load
  it back later.

### How the YAML is produced

A small purpose-built serializer (`assets/yaml.js`) writes output in the usual
Ansible style: two-space indentation, indented sequences and block scalars (`|-`)
for multi-line text.

Quoting deliberately errs on the safe side:

| Input | Output | Why |
| --- | --- | --- |
| `0644` | `mode: "0644"` | without quotes the leading zero would be lost |
| `yes`, `off`, `null` | `"yes"`, `"off"`, `"null"` | YAML would read these as boolean/null |
| `{{ var }}` | `"{{ var }}"` | `{` would otherwise start a flow mapping |
| `12:30` | `"12:30"` | would otherwise be read as a sexagesimal number |

Module parameters stay strings unless the field says otherwise – Ansible converts
as needed, and `community.docker.docker_container` for instance explicitly
requires strings for `env`. In **variable fields** (`vars`, `set_fact`, custom
modules) numbers and `true`/`false` are emitted with their real type, so
`when: my_variable` does not trip over the string `"false"`, which would always be
truthy. Values with a leading zero stay strings there too.

### Tests

```bash
./tests/run.sh
```

1. `tests/yaml.test.js` – unit tests for the serializer (Node only).
2. `tests/e2e.test.js` – drives the UI with Playwright/Chromium: loading
   templates, adding plays/tasks/handlers, switching modules, setting notify,
   renaming, excluding, switching language, reloading. Output in `tests/output/`.
3. `ansible-playbook --syntax-check` over the generated playbooks when Ansible is
   installed. Modules from `community.*`/`ansible.posix` can only be resolved with
   the matching collection installed; the script does not count that as a failure.

Playwright and Ansible are optional – the relevant stages are skipped if missing.

### Limitations

- **No YAML import.** Existing playbooks cannot be read back in; use the project's
  JSON export instead.
- The module catalogue covers common parameters, not every option of every module.
  Anything else goes through the free-form module.
- `block`/`rescue`/`always`, `pre_tasks`/`post_tasks` and role scaffolding
  (`roles/…`) are not generated; roles can only be included.

Running `ansible-playbook --syntax-check` and `ansible-lint` before rolling out is
still recommended.

---

## Aufbau / Layout

```
index.html          Seitengerüst                      page skeleton
assets/style.css    Layout und Theme                  layout and theme
assets/i18n.js      Zweisprachige Texte               bilingual strings
assets/why.js       "Wozu?"-Erklärungen                per-field explanations
assets/yaml.js      YAML-Serializer                   YAML serializer
assets/modules.js   Modulkatalog                      module catalogue
assets/app.js       Zustand, Formulare, Vorschau      state, forms, preview
tests/              Unit- und End-to-End-Tests        unit and end-to-end tests
```

**Neues Modul ergänzen:** in `assets/modules.js` Name, Kategorie, Kurztext und die
Felder mit ihrem Typ (`str`, `text`, `int`, `bool`, `choice`, `list`, `dict`)
eintragen – Beschriftungen als Paar `['deutsch', 'english']`. Formular,
Validierung und YAML-Ausgabe folgen automatisch.

**Adding a module:** add name, category, description and fields with their type
(`str`, `text`, `int`, `bool`, `choice`, `list`, `dict`) to `assets/modules.js` –
labels as a pair `['deutsch', 'english']`. Form, validation and YAML output follow
automatically.

**Text ändern / changing text:** alle Oberflächentexte stehen in `assets/i18n.js`
als `[deutsch, english]`. / all interface strings live in `assets/i18n.js` as
`[German, English]` pairs.

**Erklärung ergänzen / adding an explanation:** in `assets/why.js` unter dem
Schlüssel `play.<feld>`, `task.<feld>`, `mod.<parameter>` (modulübergreifend) oder
`<modulname>.<parameter>` (nur dieses Modul, sticht `mod.*` aus). Fehlt ein
Eintrag, erscheint schlicht kein „Wozu?". / in `assets/why.js` under the key
`play.<field>`, `task.<field>`, `mod.<parameter>` (all modules) or
`<module>.<parameter>` (that module only, overriding `mod.*`). With no entry, no
"Why?" is shown.
