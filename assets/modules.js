/*
 * Katalog der unterstützten Ansible-Module.
 * Catalogue of supported Ansible modules.
 *
 * Beschriftungen und Beschreibungen stehen als Paar [deutsch, englisch].
 * Labels and descriptions are given as a pair [German, English].
 *
 * Feldtypen / field types:
 *   str    - einzeilige Eingabe            / single-line input
 *   text   - mehrzeilige Eingabe           / multi-line input (block scalar)
 *   int    - Zahl                          / number
 *   bool   - nicht gesetzt / true / false  / tri-state
 *   choice - Auswahlliste (options)        / dropdown
 *   list   - Liste von Werten              / list of values (one per line)
 *   dict   - Schlüssel/Wert-Paare         / key/value pairs
 */
(function (global) {
  'use strict';

  function f(key, label, type, extra) {
    var field = { key: key, label: label, type: type || 'str' };
    if (extra) {
      Object.keys(extra).forEach(function (k) {
        field[k] = extra[k];
      });
    }
    return field;
  }

  var STATE_PRESENT = ['present', 'absent', 'latest'];

  var L = {
    name: ['Name', 'Name'],
    state: ['Zustand', 'State'],
    owner: ['Besitzer', 'Owner'],
    group: ['Gruppe', 'Group'],
    mode: ['Rechte', 'Permissions'],
    backup: ['Backup anlegen', 'Create backup'],
    validate: ['Validierungsbefehl', 'Validation command'],
    dest: ['Ziel', 'Destination'],
    path: ['Pfad', 'Path'],
    packages: ['Paketname(n)', 'Package name(s)'],
    creates: ['Überspringen wenn Pfad existiert', 'Skip if path exists'],
    chdir: ['Arbeitsverzeichnis', 'Working directory'],
    system: ['Systembenutzer', 'System account'],
    timeout: ['Timeout (Sekunden)', 'Timeout (seconds)']
  };

  var MODULES = [
    /* ------------------------------------------------- Pakete / Packages */
    {
      name: 'ansible.builtin.package',
      label: ['Paket (distributionsunabhängig)', 'Package (distribution agnostic)'],
      category: 'packages',
      doc: [
        'Installiert Pakete über den Paketmanager der Zieldistribution.',
        'Installs packages using the target distribution\'s package manager.'
      ],
      fields: [
        f('name', L.packages, 'list', { required: true, placeholder: 'nginx' }),
        f('state', L.state, 'choice', { options: STATE_PRESENT, def: 'present' })
      ]
    },
    {
      name: 'ansible.builtin.apt',
      label: ['apt (Debian/Ubuntu)', 'apt (Debian/Ubuntu)'],
      category: 'packages',
      doc: [
        'Paketverwaltung für Debian-basierte Systeme.',
        'Package management for Debian-based systems.'
      ],
      fields: [
        f('name', L.packages, 'list', { required: true, placeholder: 'nginx' }),
        f('state', L.state, 'choice', { options: STATE_PRESENT, def: 'present' }),
        f('update_cache', ['Paketindex aktualisieren', 'Update package index'], 'bool'),
        f('cache_valid_time', ['Cache gültig (Sekunden)', 'Cache valid for (seconds)'], 'int', { placeholder: '3600' }),
        f('install_recommends', ['Empfohlene Pakete mitinstallieren', 'Install recommended packages'], 'bool'),
        f('autoremove', ['Verwaiste Pakete entfernen', 'Remove orphaned packages'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.dnf',
      label: ['dnf (Fedora/RHEL 8+)', 'dnf (Fedora/RHEL 8+)'],
      category: 'packages',
      doc: [
        'Paketverwaltung für RPM-basierte Systeme.',
        'Package management for RPM-based systems.'
      ],
      fields: [
        f('name', L.packages, 'list', { required: true, placeholder: 'httpd' }),
        f('state', L.state, 'choice', { options: STATE_PRESENT, def: 'present' }),
        f('enablerepo', ['Repository aktivieren', 'Enable repository'], 'list'),
        f('disable_gpg_check', ['GPG-Prüfung deaktivieren', 'Disable GPG check'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.pip',
      label: ['pip (Python-Pakete)', 'pip (Python packages)'],
      category: 'packages',
      doc: ['Installiert Python-Pakete.', 'Installs Python packages.'],
      fields: [
        f('name', L.packages, 'list', { placeholder: 'docker' }),
        f('requirements', ['requirements.txt', 'requirements.txt'], 'str'),
        f('virtualenv', ['Virtualenv-Pfad', 'Virtualenv path'], 'str'),
        f('state', L.state, 'choice', { options: ['present', 'absent', 'latest', 'forcereinstall'] }),
        f('extra_args', ['Zusätzliche Argumente', 'Extra arguments'], 'str')
      ]
    },

    /* ------------------------------------------------- Dienste / Services */
    {
      name: 'ansible.builtin.service',
      label: ['Dienst', 'Service'],
      category: 'services',
      doc: [
        'Startet, stoppt und aktiviert Dienste (init-System-unabhängig).',
        'Starts, stops and enables services (init system agnostic).'
      ],
      fields: [
        f('name', ['Dienstname', 'Service name'], 'str', { required: true, placeholder: 'nginx' }),
        f('state', L.state, 'choice', { options: ['started', 'stopped', 'restarted', 'reloaded'] }),
        f('enabled', ['Autostart aktiviert', 'Start on boot'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.systemd_service',
      label: ['systemd-Dienst', 'systemd service'],
      category: 'services',
      doc: [
        'Verwaltet systemd-Units inklusive daemon-reload.',
        'Manages systemd units including daemon-reload.'
      ],
      fields: [
        f('name', ['Unit-Name', 'Unit name'], 'str', { required: true, placeholder: 'nginx.service' }),
        f('state', L.state, 'choice', { options: ['started', 'stopped', 'restarted', 'reloaded'] }),
        f('enabled', ['Autostart aktiviert', 'Start on boot'], 'bool'),
        f('daemon_reload', ['daemon-reload ausführen', 'Run daemon-reload'], 'bool'),
        f('masked', ['Unit maskieren', 'Mask unit'], 'bool'),
        f('scope', ['Scope', 'Scope'], 'choice', { options: ['system', 'user', 'global'] })
      ]
    },

    /* ---------------------------------------------------- Dateien / Files */
    {
      name: 'ansible.builtin.copy',
      label: ['Datei kopieren', 'Copy file'],
      category: 'files',
      doc: [
        'Kopiert eine Datei auf das Zielsystem oder schreibt Inhalt direkt.',
        'Copies a file to the target or writes content directly.'
      ],
      fields: [
        f('src', ['Quelle (lokal)', 'Source (local)'], 'str', { placeholder: 'files/nginx.conf' }),
        f('content', ['Inhalt (statt Quelle)', 'Content (instead of source)'], 'text'),
        f('dest', L.dest, 'str', { required: true, placeholder: '/etc/nginx/nginx.conf' }),
        f('owner', L.owner, 'str'),
        f('group', L.group, 'str'),
        f('mode', L.mode, 'str', { placeholder: '0644' }),
        f('backup', L.backup, 'bool'),
        f('validate', L.validate, 'str', { placeholder: 'nginx -t -c %s' })
      ]
    },
    {
      name: 'ansible.builtin.template',
      label: ['Template ausrollen', 'Deploy template'],
      category: 'files',
      doc: [
        'Rendert ein Jinja2-Template und legt es auf dem Ziel ab.',
        'Renders a Jinja2 template and places it on the target.'
      ],
      fields: [
        f('src', ['Template', 'Template'], 'str', { required: true, placeholder: 'templates/app.conf.j2' }),
        f('dest', L.dest, 'str', { required: true, placeholder: '/etc/app/app.conf' }),
        f('owner', L.owner, 'str'),
        f('group', L.group, 'str'),
        f('mode', L.mode, 'str', { placeholder: '0644' }),
        f('backup', L.backup, 'bool'),
        f('validate', L.validate, 'str')
      ]
    },
    {
      name: 'ansible.builtin.file',
      label: ['Datei/Verzeichnis', 'File/directory'],
      category: 'files',
      doc: [
        'Legt Verzeichnisse, Links oder leere Dateien an bzw. entfernt sie.',
        'Creates or removes directories, links and empty files.'
      ],
      fields: [
        f('path', L.path, 'str', { required: true, placeholder: '/opt/app' }),
        f('state', L.state, 'choice', {
          options: ['directory', 'file', 'touch', 'link', 'hard', 'absent'],
          def: 'directory'
        }),
        f('src', ['Linkziel (bei link/hard)', 'Link target (for link/hard)'], 'str'),
        f('owner', L.owner, 'str'),
        f('group', L.group, 'str'),
        f('mode', L.mode, 'str', { placeholder: '0755' }),
        f('recurse', ['Rekursiv anwenden', 'Apply recursively'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.lineinfile',
      label: ['Zeile in Datei', 'Line in file'],
      category: 'files',
      doc: [
        'Stellt sicher, dass eine bestimmte Zeile in einer Datei vorhanden ist.',
        'Ensures a particular line is present in a file.'
      ],
      fields: [
        f('path', ['Datei', 'File'], 'str', { required: true, placeholder: '/etc/ssh/sshd_config' }),
        f('line', ['Zeile', 'Line'], 'str', { placeholder: 'PermitRootLogin no' }),
        f('regexp', ['Regulärer Ausdruck', 'Regular expression'], 'str', { placeholder: '^PermitRootLogin' }),
        f('state', L.state, 'choice', { options: ['present', 'absent'] }),
        f('insertafter', ['Einfügen nach', 'Insert after'], 'str'),
        f('insertbefore', ['Einfügen vor', 'Insert before'], 'str'),
        f('create', ['Datei anlegen falls fehlend', 'Create file if missing'], 'bool'),
        f('backup', L.backup, 'bool'),
        f('validate', L.validate, 'str', { placeholder: '/usr/sbin/sshd -t -f %s' })
      ]
    },
    {
      name: 'ansible.builtin.blockinfile',
      label: ['Block in Datei', 'Block in file'],
      category: 'files',
      doc: [
        'Verwaltet einen markierten Textblock innerhalb einer Datei.',
        'Manages a marked block of text inside a file.'
      ],
      fields: [
        f('path', ['Datei', 'File'], 'str', { required: true }),
        f('block', ['Block-Inhalt', 'Block content'], 'text'),
        f('marker', ['Markierung', 'Marker'], 'str', { placeholder: '# {mark} ANSIBLE MANAGED BLOCK' }),
        f('state', L.state, 'choice', { options: ['present', 'absent'] }),
        f('create', ['Datei anlegen falls fehlend', 'Create file if missing'], 'bool'),
        f('backup', L.backup, 'bool')
      ]
    },
    {
      name: 'ansible.builtin.unarchive',
      label: ['Archiv entpacken', 'Extract archive'],
      category: 'files',
      doc: ['Entpackt ein Archiv auf dem Zielsystem.', 'Unpacks an archive on the target.'],
      fields: [
        f('src', ['Archiv', 'Archive'], 'str', { required: true }),
        f('dest', ['Zielverzeichnis', 'Target directory'], 'str', { required: true }),
        f('remote_src', ['Quelle liegt auf dem Ziel', 'Source is on the target'], 'bool'),
        f('owner', L.owner, 'str'),
        f('group', L.group, 'str'),
        f('creates', L.creates, 'str')
      ]
    },
    {
      name: 'ansible.builtin.get_url',
      label: ['Datei herunterladen', 'Download file'],
      category: 'files',
      doc: [
        'Lädt eine Datei per HTTP(S)/FTP auf das Zielsystem.',
        'Downloads a file to the target via HTTP(S)/FTP.'
      ],
      fields: [
        f('url', ['URL', 'URL'], 'str', { required: true }),
        f('dest', L.dest, 'str', { required: true }),
        f('mode', L.mode, 'str', { placeholder: '0644' }),
        f('checksum', ['Prüfsumme', 'Checksum'], 'str', { placeholder: 'sha256:abc...' }),
        f('owner', L.owner, 'str'),
        f('group', L.group, 'str')
      ]
    },

    /* ------------------------------------ Benutzer & Zugriff / Users */
    {
      name: 'ansible.builtin.user',
      label: ['Benutzer', 'User'],
      category: 'users',
      doc: [
        'Legt Benutzerkonten an, ändert oder entfernt sie.',
        'Creates, modifies and removes user accounts.'
      ],
      fields: [
        f('name', ['Benutzername', 'User name'], 'str', { required: true }),
        f('state', L.state, 'choice', { options: ['present', 'absent'] }),
        f('uid', ['UID', 'UID'], 'int'),
        f('groups', ['Zusatzgruppen', 'Additional groups'], 'list'),
        f('append', ['Gruppen ergänzen statt ersetzen', 'Append groups instead of replacing'], 'bool'),
        f('shell', ['Shell', 'Shell'], 'str', { placeholder: '/bin/bash' }),
        f('home', ['Home-Verzeichnis', 'Home directory'], 'str'),
        f('create_home', ['Home anlegen', 'Create home'], 'bool'),
        f('password', ['Passwort-Hash', 'Password hash'], 'str'),
        f('system', L.system, 'bool')
      ]
    },
    {
      name: 'ansible.builtin.group',
      label: ['Gruppe', 'Group'],
      category: 'users',
      doc: ['Verwaltet Gruppen auf dem Zielsystem.', 'Manages groups on the target.'],
      fields: [
        f('name', ['Gruppenname', 'Group name'], 'str', { required: true }),
        f('state', L.state, 'choice', { options: ['present', 'absent'] }),
        f('gid', ['GID', 'GID'], 'int'),
        f('system', ['Systemgruppe', 'System group'], 'bool')
      ]
    },
    {
      name: 'ansible.posix.authorized_key',
      label: ['SSH-Key hinterlegen', 'Install SSH key'],
      category: 'users',
      doc: ['Verwaltet Einträge in authorized_keys.', 'Manages entries in authorized_keys.'],
      fields: [
        f('user', ['Benutzer', 'User'], 'str', { required: true }),
        f('key', ['Öffentlicher Schlüssel', 'Public key'], 'text', { required: true }),
        f('state', L.state, 'choice', { options: ['present', 'absent'] }),
        f('exclusive', ['Alle anderen Keys entfernen', 'Remove all other keys'], 'bool'),
        f('key_options', ['Key-Optionen', 'Key options'], 'str')
      ]
    },

    /* ------------------------------------------------ Befehle / Commands */
    {
      name: 'ansible.builtin.command',
      label: ['Befehl ausführen', 'Run command'],
      category: 'commands',
      doc: [
        'Führt einen Befehl ohne Shell aus. Bevorzugt vor shell verwenden.',
        'Runs a command without a shell. Prefer this over shell.'
      ],
      fields: [
        f('cmd', ['Befehl', 'Command'], 'text', { required: true, placeholder: '/usr/bin/make install' }),
        f('chdir', L.chdir, 'str'),
        f('creates', L.creates, 'str'),
        f('removes', ['Nur wenn Pfad existiert', 'Only if path exists'], 'str')
      ]
    },
    {
      name: 'ansible.builtin.shell',
      label: ['Shell-Befehl', 'Shell command'],
      category: 'commands',
      doc: [
        'Führt einen Befehl durch die Shell aus (Pipes, Umleitungen).',
        'Runs a command through the shell (pipes, redirections).'
      ],
      fields: [
        f('cmd', ['Befehl', 'Command'], 'text', {
          required: true,
          placeholder: 'set -o pipefail && cat /etc/os-release | grep ID'
        }),
        f('chdir', L.chdir, 'str'),
        f('creates', L.creates, 'str'),
        f('removes', ['Nur wenn Pfad existiert', 'Only if path exists'], 'str'),
        f('executable', ['Shell', 'Shell'], 'str', { placeholder: '/bin/bash' })
      ]
    },
    {
      name: 'ansible.builtin.cron',
      label: ['Cron-Job', 'Cron job'],
      category: 'commands',
      doc: ['Verwaltet Einträge in der Crontab.', 'Manages crontab entries.'],
      fields: [
        f('name', ['Beschreibung', 'Description'], 'str', { required: true }),
        f('job', ['Befehl', 'Command'], 'str'),
        f('minute', ['Minute', 'Minute'], 'str', { placeholder: '*' }),
        f('hour', ['Stunde', 'Hour'], 'str', { placeholder: '*' }),
        f('day', ['Tag', 'Day'], 'str'),
        f('month', ['Monat', 'Month'], 'str'),
        f('weekday', ['Wochentag', 'Weekday'], 'str'),
        f('user', ['Benutzer', 'User'], 'str'),
        f('state', L.state, 'choice', { options: ['present', 'absent'] })
      ]
    },

    /* ------------------------------- Netzwerk & Software / Network */
    {
      name: 'ansible.builtin.git',
      label: ['Git-Repository', 'Git repository'],
      category: 'network',
      doc: [
        'Checkt ein Git-Repository auf dem Zielsystem aus.',
        'Checks out a Git repository on the target.'
      ],
      fields: [
        f('repo', ['Repository-URL', 'Repository URL'], 'str', { required: true }),
        f('dest', ['Zielverzeichnis', 'Target directory'], 'str', { required: true }),
        f('version', ['Branch/Tag/Commit', 'Branch/tag/commit'], 'str', { placeholder: 'main' }),
        f('depth', ['Shallow-Clone-Tiefe', 'Shallow clone depth'], 'int'),
        f('force', ['Lokale Änderungen verwerfen', 'Discard local changes'], 'bool'),
        f('update', ['Aktualisieren', 'Update'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.uri',
      label: ['HTTP-Request', 'HTTP request'],
      category: 'network',
      doc: ['Ruft eine URL auf und prüft die Antwort.', 'Calls a URL and checks the response.'],
      fields: [
        f('url', ['URL', 'URL'], 'str', { required: true }),
        f('method', ['Methode', 'Method'], 'choice', {
          options: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'PATCH']
        }),
        f('body', ['Body', 'Body'], 'text'),
        f('body_format', ['Body-Format', 'Body format'], 'choice', {
          options: ['raw', 'json', 'form-urlencoded']
        }),
        f('headers', ['Header', 'Headers'], 'dict'),
        f('status_code', ['Erwartete Statuscodes', 'Expected status codes'], 'list', { placeholder: '200' }),
        f('validate_certs', ['Zertifikate prüfen', 'Validate certificates'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.wait_for',
      label: ['Auf Zustand warten', 'Wait for condition'],
      category: 'network',
      doc: [
        'Wartet auf einen Port, eine Datei oder einen Text.',
        'Waits for a port, a file or a piece of text.'
      ],
      fields: [
        f('host', ['Host', 'Host'], 'str', { placeholder: '127.0.0.1' }),
        f('port', ['Port', 'Port'], 'int'),
        f('path', L.path, 'str'),
        f('state', L.state, 'choice', {
          options: ['started', 'stopped', 'present', 'absent', 'drained']
        }),
        f('timeout', L.timeout, 'int'),
        f('delay', ['Verzögerung (Sekunden)', 'Delay (seconds)'], 'int')
      ]
    },
    {
      name: 'community.general.ufw',
      label: ['UFW-Firewallregel', 'UFW firewall rule'],
      category: 'network',
      doc: [
        'Verwaltet Regeln der Uncomplicated Firewall.',
        'Manages rules of the Uncomplicated Firewall.'
      ],
      fields: [
        f('rule', ['Regel', 'Rule'], 'choice', { options: ['allow', 'deny', 'limit', 'reject'] }),
        f('port', ['Port', 'Port'], 'str', { placeholder: '22' }),
        f('proto', ['Protokoll', 'Protocol'], 'choice', { options: ['tcp', 'udp', 'any'] }),
        f('from_ip', ['Quell-IP', 'Source IP'], 'str'),
        f('state', ['UFW-Zustand', 'UFW state'], 'choice', {
          options: ['enabled', 'disabled', 'reloaded', 'reset']
        }),
        f('direction', ['Richtung', 'Direction'], 'choice', { options: ['in', 'out'] })
      ]
    },
    {
      name: 'ansible.posix.mount',
      label: ['Mount / fstab', 'Mount / fstab'],
      category: 'network',
      doc: ['Verwaltet Mountpoints und fstab-Einträge.', 'Manages mount points and fstab entries.'],
      fields: [
        f('path', ['Mountpoint', 'Mount point'], 'str', { required: true }),
        f('src', ['Gerät/Quelle', 'Device/source'], 'str'),
        f('fstype', ['Dateisystem', 'File system'], 'str', { placeholder: 'ext4' }),
        f('opts', ['Optionen', 'Options'], 'str', { placeholder: 'defaults' }),
        f('state', L.state, 'choice', {
          options: ['mounted', 'present', 'unmounted', 'absent', 'remounted']
        })
      ]
    },

    /* -------------------------------------------- Container / Containers */
    {
      name: 'community.docker.docker_container',
      label: ['Docker-Container', 'Docker container'],
      category: 'containers',
      doc: ['Startet und verwaltet einen Docker-Container.', 'Starts and manages a Docker container.'],
      fields: [
        f('name', ['Containername', 'Container name'], 'str', { required: true }),
        f('image', ['Image', 'Image'], 'str', { required: true, placeholder: 'nginx:latest' }),
        f('state', L.state, 'choice', { options: ['started', 'stopped', 'present', 'absent'] }),
        f('restart_policy', ['Restart-Policy', 'Restart policy'], 'choice', {
          options: ['no', 'on-failure', 'always', 'unless-stopped']
        }),
        f('ports', ['Ports', 'Ports'], 'list', { placeholder: '8080:80' }),
        f('volumes', ['Volumes', 'Volumes'], 'list', { placeholder: '/srv/data:/data' }),
        f('env', ['Umgebungsvariablen', 'Environment variables'], 'dict'),
        f('networks', ['Netzwerke', 'Networks'], 'list'),
        f('pull', ['Image ziehen', 'Pull image'], 'bool')
      ]
    },
    {
      name: 'community.docker.docker_image',
      label: ['Docker-Image', 'Docker image'],
      category: 'containers',
      doc: ['Lädt oder baut ein Docker-Image.', 'Pulls or builds a Docker image.'],
      fields: [
        f('name', ['Image', 'Image'], 'str', { required: true }),
        f('tag', ['Tag', 'Tag'], 'str'),
        f('source', ['Quelle', 'Source'], 'choice', { options: ['pull', 'build', 'load', 'local'] }),
        f('state', L.state, 'choice', { options: ['present', 'absent'] })
      ]
    },

    /* ------------------------------------- Ablauf & Debug / Flow & debug */
    {
      name: 'ansible.builtin.debug',
      label: ['Debug-Ausgabe', 'Debug output'],
      category: 'flow',
      doc: ['Gibt eine Nachricht oder eine Variable aus.', 'Prints a message or a variable.'],
      fields: [
        f('msg', ['Nachricht', 'Message'], 'text'),
        f('var', ['Variable', 'Variable'], 'str', { placeholder: 'ansible_facts' }),
        f('verbosity', ['Ab Verbosity-Level', 'From verbosity level'], 'int')
      ]
    },
    {
      name: 'ansible.builtin.set_fact',
      label: ['Fact setzen', 'Set fact'],
      category: 'flow',
      doc: ['Definiert Variablen zur Laufzeit.', 'Defines variables at runtime.'],
      fields: [
        f('__inline_dict', ['Variablen', 'Variables'], 'dict', {
          required: true,
          inline: true,
          typed: true
        })
      ]
    },
    {
      name: 'ansible.builtin.assert',
      label: ['Bedingung prüfen', 'Assert condition'],
      category: 'flow',
      doc: [
        'Bricht ab, wenn eine Bedingung nicht erfüllt ist.',
        'Fails when a condition is not met.'
      ],
      fields: [
        f('that', ['Bedingungen', 'Conditions'], 'list', {
          required: true,
          placeholder: 'ansible_os_family == "Debian"'
        }),
        f('fail_msg', ['Fehlermeldung', 'Failure message'], 'str'),
        f('success_msg', ['Erfolgsmeldung', 'Success message'], 'str')
      ]
    },
    {
      name: 'ansible.builtin.stat',
      label: ['Datei-Info (stat)', 'File info (stat)'],
      category: 'flow',
      doc: [
        'Liest Informationen zu einer Datei. Mit "register" kombinieren.',
        'Reads information about a file. Combine with "register".'
      ],
      fields: [
        f('path', L.path, 'str', { required: true }),
        f('get_checksum', ['Prüfsumme ermitteln', 'Compute checksum'], 'bool')
      ]
    },
    {
      name: 'ansible.builtin.include_role',
      label: ['Rolle einbinden', 'Include role'],
      category: 'flow',
      doc: [
        'Bindet eine Rolle dynamisch innerhalb der Tasks ein.',
        'Includes a role dynamically within the tasks.'
      ],
      fields: [
        f('name', ['Rollenname', 'Role name'], 'str', { required: true }),
        f('tasks_from', ['Task-Datei', 'Task file'], 'str'),
        f('apply', ['Apply-Optionen', 'Apply options'], 'dict', { typed: true })
      ]
    },
    {
      name: 'ansible.builtin.include_tasks',
      label: ['Task-Datei einbinden', 'Include task file'],
      category: 'flow',
      doc: ['Bindet eine weitere Task-Datei ein.', 'Includes another task file.'],
      fields: [
        f('file', ['Datei', 'File'], 'str', { required: true, placeholder: 'tasks/setup.yml' })
      ]
    },
    {
      name: 'ansible.builtin.fail',
      label: ['Abbrechen', 'Fail'],
      category: 'flow',
      doc: [
        'Bricht die Ausführung mit einer Meldung ab.',
        'Aborts execution with a message.'
      ],
      fields: [
        f('msg', ['Meldung', 'Message'], 'text')
      ]
    },
    {
      name: 'ansible.builtin.reboot',
      label: ['Neustart', 'Reboot'],
      category: 'flow',
      doc: [
        'Startet das Zielsystem neu und wartet auf Erreichbarkeit.',
        'Reboots the target and waits until it is reachable again.'
      ],
      fields: [
        f('reboot_timeout', L.timeout, 'int'),
        f('msg', ['Meldung', 'Message'], 'str'),
        f('pre_reboot_delay', ['Verzögerung vorher (Sekunden)', 'Delay before reboot (seconds)'], 'int')
      ]
    },

    /* ------------------------------------------- Freiform / free-form */
    {
      name: '__custom',
      label: ['Eigenes Modul (freie Parameter)', 'Custom module (free-form parameters)'],
      category: 'other',
      doc: [
        'Beliebiges Modul mit frei definierten Parametern.',
        'Any module with freely defined parameters.'
      ],
      custom: true,
      fields: []
    }
  ];

  var CATEGORY_ORDER = [
    'packages', 'services', 'files', 'users',
    'commands', 'network', 'containers', 'flow', 'other'
  ];

  var byName = {};
  MODULES.forEach(function (m) {
    byName[m.name] = m;
  });

  global.AnsibleModules = {
    all: MODULES,
    get: function (name) {
      return byName[name] || null;
    },
    categories: function () {
      return CATEGORY_ORDER.filter(function (category) {
        return MODULES.some(function (m) {
          return m.category === category;
        });
      });
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = global.AnsibleModules;
})(typeof globalThis !== 'undefined' ? globalThis : this);
