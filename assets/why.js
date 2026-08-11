/*
 * "Wozu?" - Erklärungen zu den einzelnen Feldern.
 * "Why?" - explanations for the individual fields.
 *
 * Jeder Eintrag ist ein Paar [deutsch, englisch].
 * Each entry is a pair [German, English].
 *
 * Schlüssel / keys:
 *   play.<feld>                     Feld der Play-Einstellungen
 *   task.<feld>                     Feld eines Tasks oder Handlers
 *   mod.<parameter>                 Modulparameter, modulübergreifend gültig
 *   <modulname>.<parameter>         nur für dieses Modul; schlägt mod.* aus
 */
(function (global) {
  'use strict';

  var WHY = {
    /* ------------------------------------------------------ Play-Ebene */
    'play.name': [
      'Der Name steht bei jedem Lauf in der Ausgabe von ansible-playbook und ist das Einzige, ' +
        'woran sich ein Play in einem längeren Protokoll wiedererkennen lässt. Er hat keine ' +
        'technische Wirkung, aber ein Playbook ohne Namen liest sich später wie ein Skript ohne ' +
        'Kommentare.',
      'The name appears in the output of every ansible-playbook run and is the only thing that ' +
        'makes a play recognisable in a longer log. It has no technical effect, but a playbook ' +
        'without names reads like a script without comments later on.'
    ],
    'play.hosts': [
      'Bestimmt, auf welchen Rechnern das Play läuft — ein Gruppenname aus dem Inventory, ein ' +
        'einzelner Host oder ein Muster wie "webservers:!staging". Passt nichts darauf, bricht ' +
        'Ansible nicht ab, sondern meldet nur "skipping: no hosts matched" und ist fertig. Ein ' +
        'Tippfehler sieht deshalb aus wie ein erfolgreicher Lauf.',
      'Defines which machines the play runs on — an inventory group, a single host or a pattern ' +
        'like "webservers:!staging". If nothing matches, Ansible does not fail; it just reports ' +
        '"skipping: no hosts matched" and finishes. A typo therefore looks exactly like a ' +
        'successful run.'
    ],
    'play.remote_user': [
      'Der Benutzer, mit dem sich Ansible per SSH anmeldet. Leer bedeutet: der Wert aus dem ' +
        'Inventory, der ansible.cfg oder ersatzweise der lokale Benutzername. Das hier ist nicht ' +
        'der Benutzer, unter dem die Tasks laufen — dafür ist become zuständig.',
      'The user Ansible logs in as over SSH. Empty means the value from the inventory, from ' +
        'ansible.cfg, or failing that your local user name. This is not the user the tasks run ' +
        'as — that is what become controls.'
    ],
    'play.become': [
      'Schaltet auf Rechteausweitung um, in der Regel sudo. Ohne become laufen alle Tasks als der ' +
        'SSH-Benutzer, und alles, was in /etc oder /opt schreibt, scheitert an "Permission denied". ' +
        'Am Play gesetzt gilt es für sämtliche Tasks; einzelne Tasks können es wieder abschalten.',
      'Switches on privilege escalation, usually sudo. Without become every task runs as the SSH ' +
        'user, and anything writing to /etc or /opt fails with "Permission denied". Set on the ' +
        'play it applies to all tasks; individual tasks can turn it off again.'
    ],
    'play.become_user': [
      'Das Ziel der Rechteausweitung. Leer heißt root — das ist meistens gemeint. Für ' +
        'Anwendungsschritte, die dem Dienstbenutzer gehören sollen (Deployment, Datenbank-Dumps), ' +
        'trägt man hier stattdessen dessen Namen ein, statt alles als root zu erledigen.',
      'The target of the privilege escalation. Empty means root, which is usually what you want. ' +
        'For application steps that should belong to the service user (deployments, database ' +
        'dumps) put that user here instead of doing everything as root.'
    ],
    'play.gather_facts': [
      'Vor dem ersten Task sammelt Ansible Systeminformationen (ansible_os_family, ' +
        'ansible_default_ipv4 und so weiter). Das kostet pro Host eine zusätzliche Verbindung und ' +
        'einige Sekunden. Auf false gesetzt wird das übersprungen — dann sind aber alle ' +
        'ansible_*-Variablen leer, was Bedingungen unbemerkt ins Leere laufen lässt.',
      'Before the first task Ansible collects system information (ansible_os_family, ' +
        'ansible_default_ipv4 and so on). That costs an extra connection and a few seconds per ' +
        'host. Set to false it is skipped — but then every ansible_* variable is empty, which ' +
        'makes conditions silently fall through.'
    ],
    'play.serial': [
      'Ohne serial arbeitet Ansible alle Hosts gleichzeitig ab — bei einem fehlerhaften Rollout ' +
        'sind damit alle Server gleichzeitig kaputt. Mit "1" oder "25%" läuft das Play in Wellen: ' +
        'Erst wenn eine Welle vollständig durch ist, beginnt die nächste. Genau das macht ein ' +
        'Deployment ohne Ausfall möglich.',
      'Without serial, Ansible processes all hosts at once — so a broken rollout takes down every ' +
        'server simultaneously. With "1" or "25%" the play runs in waves: the next batch only ' +
        'starts once the previous one is completely done. That is what makes a zero-downtime ' +
        'deployment possible.'
    ],
    'play.strategy': [
      'linear ist die Voreinstellung: Alle Hosts durchlaufen die Tasks im Gleichschritt, der ' +
        'nächste Task beginnt erst, wenn alle Hosts den vorigen erledigt haben. free lässt jeden ' +
        'Host so schnell laufen, wie er kann — schneller bei ungleichen Maschinen, aber die ' +
        'Ausgabe springt und Abhängigkeiten zwischen Hosts gelten nicht mehr.',
      'linear is the default: all hosts move through the tasks in lockstep, and the next task ' +
        'only starts once every host has finished the previous one. free lets each host run as ' +
        'fast as it can — quicker with uneven machines, but the output jumps around and ' +
        'cross-host ordering no longer holds.'
    ],
    'play.vars': [
      'Variablen, die im ganzen Play gelten und in Modulfeldern als {{ name }} eingesetzt werden. ' +
        'Sie stehen im Klartext im Playbook und damit in jedem Git-Diff — Passwörter und ' +
        'Schlüssel gehören stattdessen in ansible-vault oder ein externes Tresor-Lookup.',
      'Variables valid throughout the play, used in module fields as {{ name }}. They sit in ' +
        'plain text in the playbook and therefore in every Git diff — passwords and keys belong ' +
        'in ansible-vault or an external vault lookup instead.'
    ],
    'play.vars_files': [
      'Lagert Variablen in eigene YAML-Dateien aus, die beim Start des Plays geladen werden. Das ' +
        'ist der übliche Weg für umgebungsabhängige Werte und für mit ansible-vault ' +
        'verschlüsselte Dateien, die man sonst nicht ins Playbook bekäme.',
      'Moves variables into separate YAML files loaded when the play starts. This is the usual ' +
        'route for environment-specific values and for ansible-vault encrypted files, which could ' +
        'not otherwise live in the playbook.'
    ],
    'play.roles': [
      'Rollen sind wiederverwendbare Bündel aus Tasks, Templates und Dateien. Hier eingetragen ' +
        'laufen sie vor allen Tasks des Plays — nicht an der Stelle, an der man sie im YAML sieht. ' +
        'Wer die Reihenfolge selbst bestimmen will, nimmt stattdessen den Task ' +
        '"Rolle einbinden" (include_role).',
      'Roles are reusable bundles of tasks, templates and files. Listed here they run before all ' +
        'of the play\'s tasks — not at the position where they appear in the YAML. If you need to ' +
        'control the ordering, use the "Include role" task (include_role) instead.'
    ],
    'play.tags': [
      'Tags erlauben Teilläufe: ansible-playbook --tags setup führt nur die so markierten Stellen ' +
        'aus, --skip-tags lässt sie aus. Am Play gesetzt erben alle Tasks das Tag. Nützlich wird ' +
        'das, sobald ein Playbook lang genug ist, dass man es nicht mehr komplett laufen lassen ' +
        'will.',
      'Tags allow partial runs: ansible-playbook --tags setup executes only the marked parts, ' +
        '--skip-tags leaves them out. Set on the play, every task inherits the tag. This becomes ' +
        'useful as soon as a playbook is long enough that you no longer want to run all of it.'
    ],

    /* ------------------------------------------------------ Task-Ebene */
    'task.name': [
      'Der Name ist das, was während des Laufs auf dem Bildschirm erscheint, und die Marke für ' +
        '--start-at-task. ansible-lint besteht deshalb auf einem Namen für jeden Task. Gute Namen ' +
        'beschreiben das Ziel ("nginx-Konfiguration ausrollen"), nicht das Modul.',
      'The name is what appears on screen during the run and the marker for --start-at-task. ' +
        'That is why ansible-lint insists on a name for every task. Good names describe the goal ' +
        '("deploy nginx configuration"), not the module.'
    ],
    'task.module': [
      'Das Modul bestimmt, was der Task tatsächlich tut. Module beschreiben einen Zielzustand — ' +
        '"Paket ist installiert" statt "installiere Paket". Deshalb kann man ein Playbook mehrfach ' +
        'laufen lassen, ohne dass beim zweiten Mal etwas passiert. Nur command und shell fallen ' +
        'aus diesem Muster heraus.',
      'The module decides what the task actually does. Modules describe a target state — "package ' +
        'is installed" rather than "install package". That is why a playbook can run repeatedly ' +
        'with nothing happening the second time. Only command and shell fall outside that ' +
        'pattern.'
    ],
    'task.customModule': [
      'Der voll qualifizierte Modulname, also community.general.timezone statt nur timezone. Die ' +
        'Kurzform funktioniert zwar oft, ist aber mehrdeutig, sobald mehrere Collections ein Modul ' +
        'gleichen Namens mitbringen. Module außerhalb von ansible.builtin brauchen die passende ' +
        'Collection auf dem Steuerrechner.',
      'The fully qualified module name, i.e. community.general.timezone rather than just ' +
        'timezone. The short form often works but is ambiguous as soon as several collections ' +
        'ship a module of the same name. Modules outside ansible.builtin need their collection ' +
        'installed on the control node.'
    ],
    'task.when': [
      'Der Task läuft nur, wenn die Bedingung wahr ist — sonst erscheint er als "skipped". Hier ' +
        'gehören keine geschweiften Klammern hin: when: ansible_os_family == "Debian", nicht ' +
        '{{ ... }}. Ist die verwendete Variable gar nicht definiert, bricht der Task mit einem ' +
        'Fehler ab, statt still übersprungen zu werden.',
      'The task only runs when the condition is true — otherwise it shows up as "skipped". No ' +
        'curly braces here: when: ansible_os_family == "Debian", not {{ ... }}. If the variable ' +
        'used is undefined the task fails with an error rather than being silently skipped.'
    ],
    'task.loop': [
      'Führt denselben Task für jeden Eintrag aus; der aktuelle Wert steht als {{ item }} zur ' +
        'Verfügung. Für Pakete ist eine Schleife allerdings selten richtig: apt und dnf nehmen die ' +
        'ganze Liste auf einmal entgegen und brauchen dann nur einen einzigen Aufruf statt einen ' +
        'pro Paket.',
      'Runs the same task once per entry, with the current value available as {{ item }}. For ' +
        'packages a loop is rarely the right answer though: apt and dnf accept the whole list at ' +
        'once and then need a single call instead of one per package.'
    ],
    'task.loop_var': [
      'Benennt die Schleifenvariable um, falls {{ item }} bereits belegt ist — typischerweise bei ' +
        'einer Schleife um include_tasks, deren eingebundene Tasks selbst Schleifen enthalten. ' +
        'Ohne eigenen Namen überschreibt die innere Schleife die äußere.',
      'Renames the loop variable when {{ item }} is already taken — typically with a loop around ' +
        'include_tasks whose included tasks loop themselves. Without a separate name the inner ' +
        'loop overwrites the outer one.'
    ],
    'task.register': [
      'Legt das Ergebnis des Tasks in einer Variablen ab: Rückgabewert, Ausgabe, ob sich etwas ' +
        'geändert hat. Damit arbeiten spätere Tasks über when, changed_when oder until weiter. ' +
        'Zusammen mit einer Schleife enthält die Variable eine Liste unter .results.',
      'Stores the task result in a variable: return code, output, whether anything changed. Later ' +
        'tasks build on it via when, changed_when or until. Combined with a loop the variable ' +
        'holds a list under .results.'
    ],
    'task.changed_when': [
      'Bestimmt selbst, wann ein Task als "changed" gilt. Wichtig bei command und shell: Die ' +
        'melden grundsätzlich jedes Mal eine Änderung, weil sie nicht wissen können, ob sie etwas ' +
        'bewirkt haben. Ein reiner Lesebefehl bekommt deshalb changed_when: false — sonst löst er ' +
        'bei jedem Lauf Handler aus.',
      'Decides for yourself when a task counts as "changed". Important for command and shell: ' +
        'they report a change every single time because they cannot know whether they did ' +
        'anything. A read-only command therefore gets changed_when: false — otherwise it triggers ' +
        'handlers on every run.'
    ],
    'task.failed_when': [
      'Verschiebt die Grenze, ab der ein Task als fehlgeschlagen gilt. Nützlich bei Befehlen, ' +
        'deren Rückgabewert ungleich null trotzdem in Ordnung ist — grep meldet 1, wenn es nichts ' +
        'findet. Anders als ignore_errors bleibt ein echter Fehler damit weiterhin ein Fehler.',
      'Moves the line at which a task counts as failed. Useful for commands whose non-zero exit ' +
        'code is fine anyway — grep returns 1 when it finds nothing. Unlike ignore_errors, a real ' +
        'failure still remains a failure.'
    ],
    'task.until': [
      'Wiederholt den Task, bis die Bedingung erfüllt ist — gedacht für Dinge, die erst nach ' +
        'einer Weile bereitstehen, etwa ein API-Endpunkt nach einem Neustart. Nur sinnvoll ' +
        'zusammen mit register und retries; ohne retries bleibt es bei drei Versuchen.',
      'Repeats the task until the condition holds — meant for things that only become available ' +
        'after a while, such as an API endpoint after a restart. Only useful together with ' +
        'register and retries; without retries you get three attempts.'
    ],
    'task.retries': [
      'Wie oft der Task höchstens wiederholt wird, solange die until-Bedingung nicht erfüllt ist. ' +
        'Ohne until hat der Wert keine Wirkung.',
      'How many times the task is retried at most while the until condition is not met. Without ' +
        'until the value has no effect.'
    ],
    'task.delay': [
      'Pause zwischen zwei Versuchen, in Sekunden. Voreingestellt sind fünf. Retries mal Delay ' +
        'ergibt die Zeit, die der Task maximal wartet — das sollte zu dem passen, worauf gewartet ' +
        'wird.',
      'Pause between two attempts, in seconds. The default is five. Retries times delay is the ' +
        'longest the task will wait — that should match whatever it is waiting for.'
    ],
    'task.become': [
      'Setzt die Rechteausweitung für genau diesen Task, unabhängig vom Play. Beides ist ' +
        'sinnvoll: einzelne Tasks nachträglich auf root heben, oder in einem Play mit become: true ' +
        'einen einzelnen Task wieder herunterstufen.',
      'Sets privilege escalation for this one task, independently of the play. Both directions ' +
        'are useful: raising individual tasks to root, or dropping a single task back down inside ' +
        'a play that runs with become: true.'
    ],
    'task.become_user': [
      'Der Benutzer, unter dem dieser Task ausgeführt wird. Typischer Fall: Ein Deployment-Schritt ' +
        'soll die Dateien dem Anwendungsbenutzer gehören lassen, statt sie als root anzulegen und ' +
        'anschließend umständlich umzubiegen.',
      'The user this task runs as. Typical case: a deployment step should leave files owned by ' +
        'the application user instead of creating them as root and awkwardly fixing ownership ' +
        'afterwards.'
    ],
    'task.ignore_errors': [
      'Der Lauf geht weiter, auch wenn dieser Task scheitert. Das ist der grobe Hammer: Es ' +
        'unterdrückt jeden Fehler, auch den, den man nicht erwartet hat. Wenn nur ein bestimmter ' +
        'Rückgabewert in Ordnung ist, beschreibt failed_when das genauer und lässt echte Fehler ' +
        'weiterhin auffallen.',
      'The run continues even if this task fails. This is the blunt instrument: it suppresses ' +
        'every error, including the one you did not anticipate. If only a particular exit code is ' +
        'acceptable, failed_when describes that precisely and still lets real failures surface.'
    ],
    'task.run_once': [
      'Der Task läuft nur auf dem ersten Host der Gruppe, das Ergebnis gilt für alle. Gedacht für ' +
        'Dinge, die genau einmal passieren dürfen — eine Datenbankmigration, das Anlegen eines ' +
        'gemeinsamen Eintrags. Meist zusammen mit delegate_to verwendet.',
      'The task runs on the first host of the group only, and its result applies to all. Meant ' +
        'for things that must happen exactly once — a database migration, creating a shared ' +
        'record. Usually combined with delegate_to.'
    ],
    'task.no_log': [
      'Unterdrückt Parameter und Ausgabe dieses Tasks im Protokoll. Ohne das landen Passwörter, ' +
        'Tokens und Schlüssel im Klartext auf dem Bildschirm und in jeder CI-Ausgabe, die ' +
        'aufgehoben wird. Beim Suchen von Fehlern stört es — beim Umgang mit Geheimnissen ist es ' +
        'Pflicht.',
      'Suppresses this task\'s parameters and output in the log. Without it, passwords, tokens and ' +
        'keys end up in plain text on screen and in every CI log that gets archived. It hurts when ' +
        'debugging — but it is mandatory when handling secrets.'
    ],
    'task.delegate_to': [
      'Führt den Task auf einem anderen Rechner aus, während die Variablen des eigentlichen Hosts ' +
        'gelten. So nimmt man einen Server im Load Balancer aus dem Verkehr oder legt einen ' +
        'DNS-Eintrag an — beides passiert woanders, gehört aber logisch zu diesem Host. ' +
        'localhost bedeutet: auf dem Steuerrechner.',
      'Runs the task on a different machine while keeping the current host\'s variables. That is ' +
        'how you take a server out of a load balancer or create a DNS record — both happen ' +
        'elsewhere but logically belong to this host. localhost means the control node.'
    ],
    'task.tags': [
      'Markiert einzelne Tasks für Teilläufe mit --tags oder --skip-tags. Zwei Tags haben eine ' +
        'Sonderbedeutung: always läuft immer mit, never nur auf ausdrückliche Anforderung.',
      'Marks individual tasks for partial runs with --tags or --skip-tags. Two tags are special: ' +
        'always runs no matter what, never only on explicit request.'
    ],
    'task.vars': [
      'Variablen, die nur für diesen Task gelten. Sie stechen gleichnamige Play-Variablen aus und ' +
        'sind der saubere Weg, einer eingebundenen Rolle oder Task-Datei Werte mitzugeben, ohne ' +
        'sie global zu setzen.',
      'Variables that apply to this task only. They take precedence over play variables of the ' +
        'same name and are the clean way to pass values into an included role or task file without ' +
        'setting them globally.'
    ],
    'task.notify': [
      'Meldet einen Handler an — der läuft aber nicht sofort, sondern erst am Ende des Plays, und ' +
        'nur, wenn dieser Task tatsächlich etwas geändert hat. Genau deshalb startet ein Dienst ' +
        'nach zehn Konfigurationsänderungen trotzdem nur einmal neu, und bei einem Lauf ohne ' +
        'Änderung gar nicht.',
      'Registers a handler — which does not run immediately but at the end of the play, and only ' +
        'if this task actually changed something. That is exactly why a service restarts once ' +
        'after ten configuration changes, and not at all on a run that changed nothing.'
    ],

    /* --------------------------------------- Modulparameter, allgemein */
    'mod.state': [
      'Beschreibt den gewünschten Zustand, nicht die auszuführende Aktion — present heißt "soll ' +
        'da sein", nicht "installiere". Ist es schon so, passiert nichts. Vorsicht bei latest: ' +
        'Das aktualisiert bei jedem Lauf und macht damit aus einem reproduzierbaren Playbook ein ' +
        'Playbook, dessen Ergebnis vom Tag abhängt.',
      'Describes the desired state, not the action to take — present means "should be there", not ' +
        '"install it". If it already is, nothing happens. Careful with latest: it upgrades on ' +
        'every run, turning a reproducible playbook into one whose outcome depends on the day.'
    ],
    'mod.mode': [
      'Die Zugriffsrechte als Oktalzahl. In YAML gehören sie in Anführungszeichen: 0644 ohne ' +
        'Quotes liest YAML als Dezimalzahl 644, und daraus werden die Rechte 1204 — dieses ' +
        'Werkzeug setzt die Quotes deshalb automatisch. Ohne Angabe entscheidet bei neuen Dateien ' +
        'die umask des Zielsystems.',
      'File permissions as an octal number. In YAML they belong in quotes: 0644 without quotes is ' +
        'read as the decimal 644, which becomes mode 1204 — this tool therefore adds the quotes ' +
        'automatically. With nothing set, new files follow the target system\'s umask.'
    ],
    'mod.owner': [
      'Der Besitzer der Datei auf dem Zielsystem. Der Benutzer muss dort bereits existieren, sonst ' +
        'scheitert der Task — bei selbst angelegten Benutzern gehört der entsprechende Task also ' +
        'vorher ins Playbook.',
      'The file\'s owner on the target system. The user has to exist there already or the task ' +
        'fails — so if you create the user yourself, that task belongs earlier in the playbook.'
    ],
    'mod.validate': [
      'Prüft die neue Datei, bevor sie an ihren Platz kommt; %s steht für die temporäre Datei. ' +
        'Schlägt die Prüfung fehl, bleibt die alte Fassung liegen. Das ist der Unterschied ' +
        'zwischen einer abgelehnten Konfiguration und einem Dienst, der nach dem Neustart nicht ' +
        'mehr hochkommt.',
      'Checks the new file before it is put in place; %s stands for the temporary file. If the ' +
        'check fails, the old version stays. That is the difference between a rejected ' +
        'configuration and a service that will not come back up after a restart.'
    ],
    'mod.backup': [
      'Legt vor dem Überschreiben eine Kopie mit Zeitstempel daneben. Kostet nichts und ist ' +
        'genau dann Gold wert, wenn die neue Fassung nicht das tut, was sie sollte.',
      'Keeps a timestamped copy next to the file before overwriting it. Costs nothing and is ' +
        'worth its weight in gold exactly when the new version does not do what it should.'
    ],
    'mod.creates': [
      'Existiert dieser Pfad, wird der Task übersprungen. Das ist die Art, wie command und shell ' +
        'idempotent werden: Sie können nicht selbst erkennen, ob ihre Arbeit schon getan ist — ' +
        'diese Angabe sagt es ihnen. Ohne sie läuft der Befehl bei jedem Durchgang erneut.',
      'If this path exists the task is skipped. This is how command and shell become idempotent: ' +
        'they cannot tell by themselves whether their work is already done — this setting tells ' +
        'them. Without it the command runs again on every pass.'
    ],
    'mod.removes': [
      'Umgekehrt zu creates: Der Befehl läuft nur, wenn dieser Pfad vorhanden ist. Gedacht für ' +
        'Aufräumschritte, die ins Leere liefen, wenn es nichts mehr aufzuräumen gibt.',
      'The inverse of creates: the command only runs if this path exists. Meant for cleanup steps ' +
        'that would run into nothing once there is nothing left to clean up.'
    ],
    'mod.chdir': [
      'Wechselt vor der Ausführung in dieses Verzeichnis. Verlässlicher, als dem Befehl ein cd ' +
        'voranzustellen, und bei command die einzige Möglichkeit — dort gibt es keine Shell, die ' +
        'ein cd ausführen könnte.',
      'Changes into this directory before running. More reliable than prefixing the command with ' +
        'cd, and with command the only option — there is no shell there that could execute a cd.'
    ],

    'mod.group': [
      'Die Gruppe der Datei. Wie beim Besitzer muss sie auf dem Zielsystem schon existieren. ' +
        'Zusammen mit passenden Rechten ist das der übliche Weg, einem Dienstbenutzer Zugriff zu ' +
        'geben, ohne die Datei für alle lesbar zu machen.',
      'The file\'s group. As with the owner it must already exist on the target. Combined with ' +
        'suitable permissions this is the usual way to give a service user access without making ' +
        'the file world-readable.'
    ],
    'mod.dest': [
      'Der Zielpfad auf dem entfernten Rechner. Endet er auf einen Schrägstrich oder zeigt auf ein ' +
        'vorhandenes Verzeichnis, legt Ansible die Datei unter ihrem Quellnamen hinein; sonst ist ' +
        'dest der vollständige Dateiname. Diese Unterscheidung erklärt die meisten Dateien, die ' +
        'an der falschen Stelle landen.',
      'The target path on the remote machine. If it ends in a slash or points at an existing ' +
        'directory, Ansible places the file inside it under its source name; otherwise dest is the ' +
        'full file name. That distinction explains most files that end up in the wrong place.'
    ],
    'mod.system': [
      'Systemkonten bekommen eine UID unterhalb der üblichen Schwelle und tauchen in ' +
        'Anmeldemasken nicht auf. Für Benutzer, unter denen nur ein Dienst läuft, ist das die ' +
        'richtige Wahl — nachträglich ändern lässt sich die UID nicht mehr ohne Weiteres.',
      'System accounts get a UID below the usual threshold and do not show up in login screens. ' +
        'For users that only run a service this is the right choice — and the UID cannot easily ' +
        'be changed afterwards.'
    ],

    /* ---------------------------------- Modulparameter, modulspezifisch */
    'ansible.builtin.package.name': [
      'Paketnamen unterscheiden sich zwischen Distributionen — apache2 unter Debian heißt httpd ' +
        'unter RHEL. Genau deshalb löst dieses Modul zwar den Paketmanager auf, nicht aber den ' +
        'Namen; bei gemischten Umgebungen führt kein Weg an einer Fallunterscheidung vorbei.',
      'Package names differ between distributions — apache2 on Debian is httpd on RHEL. That is ' +
        'exactly why this module abstracts the package manager but not the name; in mixed ' +
        'environments you cannot avoid a conditional.'
    ],
    'ansible.builtin.pip.virtualenv': [
      'Ohne Angabe installiert pip in das Python des Systems und kommt dort der Paketverwaltung ' +
        'der Distribution ins Gehege — neuere Systeme lehnen das mit ' +
        '"externally-managed-environment" sogar ab. Ein Pfad hier legt bei Bedarf eine eigene ' +
        'Umgebung an.',
      'With nothing set, pip installs into the system Python and collides with the distribution\'s ' +
        'package manager — newer systems even refuse with "externally-managed-environment". A path ' +
        'here creates a dedicated environment if needed.'
    ],
    'ansible.builtin.user.groups': [
      'Die Zusatzgruppen des Benutzers, etwa sudo oder docker. Die Hauptgruppe ist damit nicht ' +
        'gemeint. Ohne append daneben werden alle bestehenden Zusatzgruppen ersetzt statt ' +
        'ergänzt.',
      'The user\'s supplementary groups, such as sudo or docker. The primary group is not what ' +
        'this means. Without append alongside it, all existing supplementary groups are replaced ' +
        'rather than extended.'
    ],
    'ansible.posix.mount.state': [
      'mounted hängt jetzt ein und schreibt zugleich den fstab-Eintrag, present schreibt nur die ' +
        'fstab und hängt nichts ein, mounted überlebt also den Neustart und unmounted nur den ' +
        'Moment. Wer nur mountet, ohne fstab, steht nach dem nächsten Reboot ohne Datenträger da.',
      'mounted mounts now and writes the fstab entry at the same time, present only writes fstab ' +
        'without mounting, so mounted survives a reboot while unmounted only affects right now. ' +
        'Mounting without fstab leaves you without the volume after the next reboot.'
    ],
    'ansible.builtin.uri.body_format': [
      'json kodiert den Body und setzt gleich den passenden Content-Type-Header — von Hand ' +
        'gebautes JSON mit body_format: raw scheitert sonst gern an einem fehlenden Header, was ' +
        'die Gegenstelle als ungültige Anfrage meldet.',
      'json encodes the body and sets the matching Content-Type header at the same time — ' +
        'hand-built JSON with body_format: raw tends to fail on the missing header, which the ' +
        'other end reports as a malformed request.'
    ],
    'community.docker.docker_container.image': [
      'Der Tag entscheidet, was tatsächlich läuft. Ohne Tag gilt :latest, und dann läuft nach dem ' +
        'nächsten Neustart womöglich ein anderer Stand als vorher — die häufigste Ursache für ' +
        'Fehler, die sich nicht reproduzieren lassen.',
      'The tag decides what actually runs. Without one, :latest applies, and after the next ' +
        'restart you may be running a different build than before — the most common cause of bugs ' +
        'nobody can reproduce.'
    ],
    'community.general.ufw.rule': [
      'allow lässt durch, deny verwirft still, reject antwortet mit einer Ablehnung und limit ' +
        'bremst wiederholte Verbindungsversuche aus — für SSH die übliche Wahl gegen ' +
        'Anmeldeversuche im Dauerlauf.',
      'allow lets traffic through, deny drops it silently, reject answers with a refusal, and ' +
        'limit throttles repeated connection attempts — the usual choice for SSH against ' +
        'continuous login attempts.'
    ],
    'ansible.builtin.apt.update_cache': [
      'Entspricht apt-get update. Ohne das kennt der Zielrechner unter Umständen nur veraltete ' +
        'Paketstände, und die Installation scheitert an einer Version, die es angeblich nicht ' +
        'gibt. Zusammen mit cache_valid_time passiert das Update nur, wenn der Index wirklich alt ' +
        'ist.',
      'The equivalent of apt-get update. Without it the target may only know stale package lists, ' +
        'and the install fails on a version that supposedly does not exist. Combined with ' +
        'cache_valid_time the update only happens when the index really is old.'
    ],
    'ansible.builtin.apt.cache_valid_time': [
      'Aktualisiert den Paketindex nur, wenn er älter ist als diese Zeitspanne. 3600 bedeutet ' +
        'höchstens einmal pro Stunde. Damit spart man bei häufigen Läufen jedes Mal einige ' +
        'Sekunden, ohne auf aktuelle Paketlisten zu verzichten.',
      'Only refreshes the package index if it is older than this. 3600 means at most once an ' +
        'hour. That saves several seconds on frequent runs without giving up current package ' +
        'lists.'
    ],
    'ansible.builtin.apt.install_recommends': [
      'Debian installiert empfohlene Pakete standardmäßig mit. Auf false gesetzt bleibt das ' +
        'System schlanker — das ist auf Servern und in Containern meist erwünscht, kann aber ' +
        'Pakete um Funktionen bringen, die man stillschweigend erwartet hat.',
      'Debian installs recommended packages by default. Set to false the system stays leaner — ' +
        'usually what you want on servers and in containers, but it can strip packages of ' +
        'functionality you silently expected.'
    ],
    'mod.enabled': [
      'enabled entscheidet über den Start beim Booten, state über den Zustand jetzt. Die beiden ' +
        'sind unabhängig: Ein Dienst kann laufen und trotzdem nach dem nächsten Neustart weg sein. ' +
        'Für dauerhaft laufende Dienste gehört beides gesetzt.',
      'enabled controls starting at boot, state the situation right now. The two are independent: ' +
        'a service can be running and still be gone after the next reboot. For a service meant to ' +
        'stay up, set both.'
    ],
    'ansible.builtin.systemd_service.daemon_reload': [
      'Nach dem Ablegen oder Ändern einer Unit-Datei kennt systemd sie noch nicht — bis zum ' +
        'daemon-reload arbeitet es mit der alten Fassung weiter. Ohne diesen Schritt startet man ' +
        'zuverlässig den Dienst, den man gerade ersetzt hat.',
      'After placing or changing a unit file systemd does not know about it yet — until a ' +
        'daemon-reload it keeps working with the old version. Skip this and you reliably start ' +
        'the service you just replaced.'
    ],
    'ansible.builtin.systemd_service.masked': [
      'Maskieren geht über Deaktivieren hinaus: Die Unit wird nach /dev/null verlinkt und lässt ' +
        'sich auch nicht mehr von Hand oder als Abhängigkeit starten. Gedacht für Dienste, die ' +
        'unter keinen Umständen laufen sollen.',
      'Masking goes beyond disabling: the unit is linked to /dev/null and can no longer be ' +
        'started manually or as a dependency. Meant for services that must not run under any ' +
        'circumstances.'
    ],
    'ansible.builtin.copy.src': [
      'Der Pfad auf dem Steuerrechner, üblicherweise relativ zum Playbook. Die Datei wird ' +
        'unverändert übertragen — sobald irgendetwas darin von Host zu Host verschieden sein ' +
        'soll, ist template das richtige Modul.',
      'The path on the control node, usually relative to the playbook. The file is transferred ' +
        'unchanged — as soon as anything in it should differ per host, template is the right ' +
        'module.'
    ],
    'ansible.builtin.copy.content': [
      'Schreibt den hier eingetragenen Text direkt in die Zieldatei, ohne dass eine Quelldatei ' +
        'nötig wäre. Praktisch für ein paar Zeilen; bei mehr wird das Playbook unübersichtlich, ' +
        'und eine Datei unter files/ oder ein Template ist die bessere Wahl.',
      'Writes the text entered here straight into the target file, with no source file needed. ' +
        'Handy for a couple of lines; beyond that the playbook gets cluttered and a file under ' +
        'files/ or a template is the better choice.'
    ],
    'ansible.builtin.template.src': [
      'Ein Jinja2-Template, das vor der Übertragung gerendert wird: {{ variablen }}, Bedingungen ' +
        'und Schleifen sind darin erlaubt. Damit bekommt jeder Host dieselbe Vorlage, aber seine ' +
        'eigenen Werte. Die Endung .j2 ist Konvention, keine Pflicht.',
      'A Jinja2 template rendered before transfer: {{ variables }}, conditionals and loops are ' +
        'allowed inside. Every host gets the same template but its own values. The .j2 extension ' +
        'is convention, not a requirement.'
    ],
    'ansible.builtin.file.state': [
      'directory legt das Verzeichnis samt fehlender Elternverzeichnisse an, touch erzeugt eine ' +
        'leere Datei, absent löscht — bei einem Verzeichnis rekursiv und ohne Rückfrage. file ' +
        'ohne weitere Angaben ändert nur Rechte und Besitzer einer bereits vorhandenen Datei.',
      'directory creates the directory including missing parents, touch creates an empty file, ' +
        'absent deletes — recursively and without asking, in the case of a directory. file on its ' +
        'own only adjusts permissions and ownership of something that already exists.'
    ],
    'ansible.builtin.file.recurse': [
      'Wendet Besitzer und Rechte auf den gesamten Baum unterhalb des Pfades an. Wirkt nur ' +
        'zusammen mit state: directory — und will bei großen Verzeichnissen bedacht sein, weil ' +
        'jeder Lauf sämtliche Einträge durchgeht.',
      'Applies ownership and permissions to the entire tree below the path. Only has an effect ' +
        'with state: directory — and deserves some thought on large directories, since every run ' +
        'walks all entries.'
    ],
    'ansible.builtin.lineinfile.regexp': [
      'Der Ausdruck sucht die Zeile, die ersetzt werden soll. Ohne ihn hängt das Modul die Zeile ' +
        'nur an, falls sie noch nicht wörtlich vorhanden ist — bei einer geänderten Einstellung ' +
        'stehen dann beide Fassungen in der Datei, und die letzte gewinnt. Der Ausdruck sollte ' +
        'auch die auskommentierte Form treffen: ^#?PermitRootLogin.',
      'The expression finds the line to replace. Without it the module merely appends the line if ' +
        'it is not already there verbatim — so a changed setting leaves both versions in the file ' +
        'and the last one wins. The expression should also match the commented-out form: ' +
        '^#?PermitRootLogin.'
    ],
    'ansible.builtin.lineinfile.create': [
      'Legt die Datei an, falls sie fehlt. Ohne das scheitert der Task auf einem System, auf dem ' +
        'die Datei noch nicht existiert — was gerade bei frisch aufgesetzten Rechnern der ' +
        'Normalfall ist.',
      'Creates the file if it is missing. Without it the task fails on a system where the file ' +
        'does not exist yet — which is precisely the normal case on freshly provisioned machines.'
    ],
    'ansible.builtin.blockinfile.marker': [
      'Die Markierungszeilen, an denen das Modul seinen Block später wiederfindet. Wer mehrere ' +
        'Blöcke in dieselbe Datei schreibt, muss die Markierungen unterscheiden — sonst ' +
        'überschreibt der zweite Block den ersten.',
      'The marker lines by which the module finds its block again later. If you write several ' +
        'blocks into the same file you must make the markers distinct — otherwise the second ' +
        'block overwrites the first.'
    ],
    'ansible.builtin.unarchive.remote_src': [
      'Standardmäßig sucht das Modul das Archiv auf dem Steuerrechner und überträgt es. Auf true ' +
        'gesetzt liegt es bereits auf dem Zielsystem — der übliche Fall nach einem Download mit ' +
        'get_url.',
      'By default the module looks for the archive on the control node and transfers it. Set to ' +
        'true it is already on the target — the usual case after downloading it with get_url.'
    ],
    'ansible.builtin.get_url.checksum': [
      'Prüft die heruntergeladene Datei gegen eine Prüfsumme, etwa sha256:abc... Ohne das ' +
        'vertraut man darauf, dass hinter der URL heute noch dasselbe liegt wie gestern. ' +
        'Zusätzlich lädt das Modul nicht erneut, wenn die vorhandene Datei bereits passt.',
      'Verifies the downloaded file against a checksum, e.g. sha256:abc... Without it you are ' +
        'trusting that the URL still serves the same thing it did yesterday. As a bonus the ' +
        'module skips the download when the existing file already matches.'
    ],
    'ansible.builtin.user.append': [
      'Ohne append ersetzt groups sämtliche Zusatzgruppen des Benutzers — wer nur sudo ergänzen ' +
        'wollte, nimmt ihm damit alle anderen Gruppen weg. Das fällt oft erst auf, wenn etwas ' +
        'anderes nicht mehr funktioniert.',
      'Without append, groups replaces every supplementary group the user has — so adding just ' +
        'sudo strips all the others. This usually only surfaces when something unrelated stops ' +
        'working.'
    ],
    'ansible.builtin.user.password': [
      'Erwartet einen Hash, keinen Klartext — ein hier eingetragenes Passwort landet unverändert ' +
        'als Hash-Feld in /etc/shadow und funktioniert nicht. Den Hash erzeugt man vorab, und der ' +
        'Wert selbst gehört in ansible-vault, nicht offen ins Playbook.',
      'Expects a hash, not plain text — a password entered here lands verbatim in the hash field ' +
        'of /etc/shadow and simply will not work. Generate the hash beforehand, and keep the value ' +
        'itself in ansible-vault rather than openly in the playbook.'
    ],
    'ansible.posix.authorized_key.exclusive': [
      'Entfernt alle anderen Schlüssel des Benutzers und lässt nur den hier angegebenen stehen. ' +
        'Wirksam gegen vergessene Alt-Schlüssel — und ein sicherer Weg, sich selbst auszusperren, ' +
        'wenn der eigene Schlüssel nicht dabei ist.',
      'Removes every other key of that user and leaves only the one given here. Effective against ' +
        'forgotten old keys — and a reliable way to lock yourself out if your own key is not among ' +
        'them.'
    ],
    'ansible.builtin.command.cmd': [
      'command umgeht die Shell: keine Pipes, keine Umleitungen, keine Variablen wie $HOME. Genau ' +
        'das macht es sicherer, weil nichts von der Shell umgedeutet wird. Wer Pipes braucht, ' +
        'nimmt shell — und wer ein Modul für die Aufgabe findet, keins von beiden.',
      'command bypasses the shell: no pipes, no redirection, no variables like $HOME. That is ' +
        'exactly what makes it safer, since nothing gets reinterpreted by a shell. If you need ' +
        'pipes use shell — and if a module exists for the job, use neither.'
    ],
    'ansible.builtin.shell.cmd': [
      'Läuft durch die Shell, also mit Pipes, Umleitungen und Variablen. Bei einer Pipeline ' +
        'gehört set -o pipefail davor, sonst zählt nur der Rückgabewert des letzten Befehls und ' +
        'ein Fehler weiter vorn bleibt unbemerkt. ansible-lint weist ausdrücklich darauf hin.',
      'Runs through the shell, so pipes, redirection and variables all work. With a pipeline, ' +
        'prefix set -o pipefail — otherwise only the last command\'s exit code counts and a ' +
        'failure earlier in the chain goes unnoticed. ansible-lint flags this explicitly.'
    ],
    'ansible.builtin.cron.job': [
      'Der auszuführende Befehl. Cron bringt fast keine Umgebung mit: kein vollständiges PATH, ' +
        'kein Profil. Absolute Pfade verwenden und die Ausgabe irgendwohin schreiben, sonst ' +
        'verschickt cron sie per Mail — oder verliert sie ganz.',
      'The command to run. Cron brings almost no environment with it: no full PATH, no profile. ' +
        'Use absolute paths and send the output somewhere, otherwise cron mails it — or loses it ' +
        'entirely.'
    ],
    'ansible.builtin.cron.name': [
      'Die Beschreibung ist zugleich der Schlüssel, an dem Ansible den Eintrag wiedererkennt. ' +
        'Ändert man sie, entsteht ein zweiter Cron-Job statt einer Änderung am bestehenden — der ' +
        'alte bleibt und läuft weiter.',
      'The description doubles as the key by which Ansible recognises the entry. Change it and ' +
        'you get a second cron job instead of an edit to the existing one — the old entry stays ' +
        'and keeps running.'
    ],
    'ansible.builtin.git.version': [
      'Branch, Tag oder Commit. Ein Branchname wie main bedeutet: Bei jedem Lauf kommt, was ' +
        'gerade dort liegt — dasselbe Playbook rollt heute etwas anderes aus als letzte Woche. ' +
        'Für reproduzierbare Deployments gehört hier ein Tag oder ein Commit-Hash hin.',
      'Branch, tag or commit. A branch name like main means every run picks up whatever is there ' +
        'at the time — the same playbook deploys something different today than it did last week. ' +
        'For reproducible deployments put a tag or a commit hash here.'
    ],
    'ansible.builtin.git.force': [
      'Verwirft lokale Änderungen im Arbeitsverzeichnis. Ohne das bricht der Task ab, sobald ' +
        'jemand auf dem Server eine Datei angefasst hat — mit dem Schalter verschwindet diese ' +
        'Änderung ohne Nachfrage.',
      'Discards local changes in the working tree. Without it the task fails as soon as someone ' +
        'has touched a file on the server — with it, that change disappears without asking.'
    ],
    'ansible.builtin.uri.status_code': [
      'Die Statuscodes, die als Erfolg gelten. Voreingestellt ist allein 200 — eine Weiterleitung ' +
        'oder ein 201 nach dem Anlegen einer Ressource gilt sonst als Fehler.',
      'The status codes counted as success. The default is 200 alone — a redirect, or a 201 after ' +
        'creating a resource, otherwise counts as a failure.'
    ],
    'ansible.builtin.uri.validate_certs': [
      'Auf false abgeschaltet akzeptiert der Task jedes Zertifikat, auch ein gefälschtes. Für ' +
        'einen internen Dienst mit selbstsigniertem Zertifikat gangbar, aber die bessere Lösung ' +
        'ist, die eigene CA auf dem Zielsystem bekannt zu machen.',
      'Turned off, the task accepts any certificate, including a forged one. Workable for an ' +
        'internal service with a self-signed certificate, but the better fix is to make your own ' +
        'CA known on the target system.'
    ],
    'ansible.builtin.wait_for.timeout': [
      'Wie lange gewartet wird, bevor der Task als fehlgeschlagen gilt. Voreingestellt sind 300 ' +
        'Sekunden. Zu knapp bemessen scheitert der Lauf an einem Dienst, der einfach nur langsam ' +
        'startet.',
      'How long to wait before the task counts as failed. The default is 300 seconds. Set too ' +
        'tight, the run fails on a service that is merely slow to start.'
    ],
    'community.general.ufw.state': [
      'Achtung, das ist der Zustand der Firewall selbst, nicht der Regel: enabled schaltet ufw ' +
        'ein. Wer das tut, bevor eine Regel für SSH existiert, sperrt sich aus dem laufenden ' +
        'Playbook aus — die Regel gehört zuerst.',
      'Careful, this is the state of the firewall itself, not of the rule: enabled switches ufw ' +
        'on. Doing that before a rule for SSH exists locks you out mid-playbook — the rule comes ' +
        'first.'
    ],
    'community.docker.docker_container.restart_policy': [
      'Bestimmt, ob der Container nach einem Absturz oder einem Neustart des Hosts wieder ' +
        'hochkommt. Voreingestellt ist "no" — der Container ist nach einem Reboot des Servers ' +
        'schlicht weg. unless-stopped ist für Dienste meist das Richtige.',
      'Decides whether the container comes back after a crash or a host reboot. The default is ' +
        '"no" — after rebooting the server the container is simply gone. unless-stopped is ' +
        'usually right for services.'
    ],
    'community.docker.docker_container.ports': [
      'Bildet Host-Port auf Container-Port ab, in der Form "8080:80". Ohne führende Adresse ' +
        'lauscht der Port auf allen Netzwerkschnittstellen und ist damit auch von außen ' +
        'erreichbar — "127.0.0.1:8080:80" beschränkt das auf den Rechner selbst.',
      'Maps host port to container port, in the form "8080:80". With no address prefix the port ' +
        'listens on every interface and is reachable from outside — "127.0.0.1:8080:80" limits it ' +
        'to the machine itself.'
    ],
    'community.docker.docker_container.volumes': [
      'Bindet ein Verzeichnis des Hosts in den Container ein, in der Form "/pfad/host:/pfad/' +
        'container". Alles, was nicht in einem Volume liegt, ist beim nächsten Austausch des ' +
        'Images verschwunden. Ein angehängtes :ro schützt die Quelle vor Schreibzugriffen.',
      'Mounts a host directory into the container, in the form "/host/path:/container/path". ' +
        'Anything not on a volume is gone the next time the image is replaced. Appending :ro ' +
        'protects the source from writes.'
    ],
    'community.docker.docker_container.env': [
      'Umgebungsvariablen für den Container. Docker verlangt hier Zeichenketten — eine Zahl ohne ' +
        'Anführungszeichen lehnt das Modul mit einer Fehlermeldung ab; dieses Werkzeug schreibt ' +
        'die Werte deshalb bewusst als Strings. Geheimnisse gehören nicht hierher.',
      'Environment variables for the container. Docker requires strings here — an unquoted number ' +
        'is rejected by the module with an error, which is why this tool deliberately writes the ' +
        'values as strings. Secrets do not belong here.'
    ],
    'ansible.builtin.debug.var': [
      'Gibt eine Variable mit ihrer vollen Struktur aus — hier ohne geschweifte Klammern ' +
        'schreiben, also var: result und nicht {{ result }}. Für freien Text nimmt man ' +
        'stattdessen msg.',
      'Prints a variable with its full structure — write it without curly braces here, so ' +
        'var: result rather than {{ result }}. For free-form text use msg instead.'
    ],
    'ansible.builtin.assert.that': [
      'Bedingungen, die zutreffen müssen; sonst bricht das Playbook an dieser Stelle ab. Der Sinn ' +
        'ist, früh zu scheitern: lieber eine klare Meldung vor dem ersten Schreibzugriff als ein ' +
        'halb eingerichteter Server.',
      'Conditions that must hold; otherwise the playbook stops right here. The point is to fail ' +
        'early: a clear message before the first write beats a half-configured server.'
    ],
    'ansible.builtin.include_role.name': [
      'Bindet die Rolle an genau dieser Stelle ein, anders als die roles-Liste des Plays, die ' +
        'vorweg läuft. Dynamisch eingebunden heißt allerdings auch: --list-tasks zeigt die Tasks ' +
        'der Rolle vorher nicht an, und Tags vererben sich nicht von allein.',
      'Includes the role at exactly this point, unlike the play\'s roles list which runs up ' +
        'front. Being dynamic also means --list-tasks does not show the role\'s tasks beforehand, ' +
        'and tags are not inherited automatically.'
    ],
    'ansible.builtin.reboot.reboot_timeout': [
      'Wie lange Ansible nach dem Neustart auf die Rückkehr des Hosts wartet, bevor der Task als ' +
        'fehlgeschlagen gilt. Voreingestellt sind 600 Sekunden — bei Maschinen mit langem ' +
        'Firmware-Durchlauf darf das ruhig großzügiger sein.',
      'How long Ansible waits for the host to come back after the reboot before the task counts ' +
        'as failed. The default is 600 seconds — machines with a lengthy firmware pass deserve ' +
        'something more generous.'
    ]
  };

  global.AnsibleWhy = {
    // Sucht erst die modulspezifische Erklärung, dann die allgemeine.
    // Looks for the module-specific explanation first, then the generic one.
    lookup: function (moduleName, key) {
      if (moduleName && WHY[moduleName + '.' + key]) return WHY[moduleName + '.' + key];
      return WHY['mod.' + key] || null;
    },
    get: function (key) {
      return WHY[key] || null;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = global.AnsibleWhy;
})(typeof globalThis !== 'undefined' ? globalThis : this);
