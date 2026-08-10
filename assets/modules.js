/*
 * Katalog der unterstuetzten Ansible-Module.
 *
 * Feldtypen:
 *   str    - einzeilige Eingabe
 *   text   - mehrzeilige Eingabe (wird als Block-Skalar ausgegeben)
 *   int    - Zahl
 *   bool   - Dreizustand: nicht gesetzt / true / false
 *   choice - Auswahlliste (options)
 *   list   - Liste von Werten (eine pro Zeile)
 *   dict   - Schluessel/Wert-Paare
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

  var MODULES = [
    /* ---------------------------------------------------------- Pakete */
    {
      name: 'ansible.builtin.package',
      label: 'Paket (distributionsunabhaengig)',
      category: 'Pakete',
      doc: 'Installiert Pakete ueber den Paketmanager der Zieldistribution.',
      fields: [
        f('name', 'Paketname(n)', 'list', { required: true, placeholder: 'nginx' }),
        f('state', 'Zustand', 'choice', { options: STATE_PRESENT, def: 'present' })
      ]
    },
    {
      name: 'ansible.builtin.apt',
      label: 'apt (Debian/Ubuntu)',
      category: 'Pakete',
      doc: 'Paketverwaltung fuer Debian-basierte Systeme.',
      fields: [
        f('name', 'Paketname(n)', 'list', { required: true, placeholder: 'nginx' }),
        f('state', 'Zustand', 'choice', { options: STATE_PRESENT, def: 'present' }),
        f('update_cache', 'Paketindex aktualisieren', 'bool'),
        f('cache_valid_time', 'Cache gueltig (Sekunden)', 'int', { placeholder: '3600' }),
        f('install_recommends', 'Empfohlene Pakete mitinstallieren', 'bool'),
        f('autoremove', 'Verwaiste Pakete entfernen', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.dnf',
      label: 'dnf (Fedora/RHEL 8+)',
      category: 'Pakete',
      doc: 'Paketverwaltung fuer RPM-basierte Systeme.',
      fields: [
        f('name', 'Paketname(n)', 'list', { required: true, placeholder: 'httpd' }),
        f('state', 'Zustand', 'choice', { options: STATE_PRESENT, def: 'present' }),
        f('enablerepo', 'Repository aktivieren', 'list'),
        f('disable_gpg_check', 'GPG-Pruefung deaktivieren', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.pip',
      label: 'pip (Python-Pakete)',
      category: 'Pakete',
      doc: 'Installiert Python-Pakete.',
      fields: [
        f('name', 'Paketname(n)', 'list', { placeholder: 'docker' }),
        f('requirements', 'requirements.txt', 'str'),
        f('virtualenv', 'Virtualenv-Pfad', 'str'),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent', 'latest', 'forcereinstall'] }),
        f('extra_args', 'Zusaetzliche Argumente', 'str')
      ]
    },

    /* --------------------------------------------------------- Dienste */
    {
      name: 'ansible.builtin.service',
      label: 'Dienst',
      category: 'Dienste',
      doc: 'Startet, stoppt und aktiviert Dienste (init-System-unabhaengig).',
      fields: [
        f('name', 'Dienstname', 'str', { required: true, placeholder: 'nginx' }),
        f('state', 'Zustand', 'choice', { options: ['started', 'stopped', 'restarted', 'reloaded'] }),
        f('enabled', 'Autostart aktiviert', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.systemd_service',
      label: 'systemd-Dienst',
      category: 'Dienste',
      doc: 'Verwaltet systemd-Units inklusive daemon-reload.',
      fields: [
        f('name', 'Unit-Name', 'str', { required: true, placeholder: 'nginx.service' }),
        f('state', 'Zustand', 'choice', { options: ['started', 'stopped', 'restarted', 'reloaded'] }),
        f('enabled', 'Autostart aktiviert', 'bool'),
        f('daemon_reload', 'daemon-reload ausfuehren', 'bool'),
        f('masked', 'Unit maskieren', 'bool'),
        f('scope', 'Scope', 'choice', { options: ['system', 'user', 'global'] })
      ]
    },

    /* --------------------------------------------------------- Dateien */
    {
      name: 'ansible.builtin.copy',
      label: 'Datei kopieren',
      category: 'Dateien',
      doc: 'Kopiert eine Datei auf das Zielsystem oder schreibt Inhalt direkt.',
      fields: [
        f('src', 'Quelle (lokal)', 'str', { placeholder: 'files/nginx.conf' }),
        f('content', 'Inhalt (statt Quelle)', 'text'),
        f('dest', 'Ziel', 'str', { required: true, placeholder: '/etc/nginx/nginx.conf' }),
        f('owner', 'Besitzer', 'str'),
        f('group', 'Gruppe', 'str'),
        f('mode', 'Rechte', 'str', { placeholder: '0644' }),
        f('backup', 'Backup anlegen', 'bool'),
        f('validate', 'Validierungsbefehl', 'str', { placeholder: 'nginx -t -c %s' })
      ]
    },
    {
      name: 'ansible.builtin.template',
      label: 'Template ausrollen',
      category: 'Dateien',
      doc: 'Rendert ein Jinja2-Template und legt es auf dem Ziel ab.',
      fields: [
        f('src', 'Template', 'str', { required: true, placeholder: 'templates/app.conf.j2' }),
        f('dest', 'Ziel', 'str', { required: true, placeholder: '/etc/app/app.conf' }),
        f('owner', 'Besitzer', 'str'),
        f('group', 'Gruppe', 'str'),
        f('mode', 'Rechte', 'str', { placeholder: '0644' }),
        f('backup', 'Backup anlegen', 'bool'),
        f('validate', 'Validierungsbefehl', 'str')
      ]
    },
    {
      name: 'ansible.builtin.file',
      label: 'Datei/Verzeichnis',
      category: 'Dateien',
      doc: 'Legt Verzeichnisse, Links oder leere Dateien an bzw. entfernt sie.',
      fields: [
        f('path', 'Pfad', 'str', { required: true, placeholder: '/opt/app' }),
        f('state', 'Zustand', 'choice', {
          options: ['directory', 'file', 'touch', 'link', 'hard', 'absent'],
          def: 'directory'
        }),
        f('src', 'Linkziel (bei link/hard)', 'str'),
        f('owner', 'Besitzer', 'str'),
        f('group', 'Gruppe', 'str'),
        f('mode', 'Rechte', 'str', { placeholder: '0755' }),
        f('recurse', 'Rekursiv anwenden', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.lineinfile',
      label: 'Zeile in Datei',
      category: 'Dateien',
      doc: 'Stellt sicher, dass eine bestimmte Zeile in einer Datei vorhanden ist.',
      fields: [
        f('path', 'Datei', 'str', { required: true, placeholder: '/etc/ssh/sshd_config' }),
        f('line', 'Zeile', 'str', { placeholder: 'PermitRootLogin no' }),
        f('regexp', 'Regulaerer Ausdruck', 'str', { placeholder: '^PermitRootLogin' }),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] }),
        f('insertafter', 'Einfuegen nach', 'str'),
        f('insertbefore', 'Einfuegen vor', 'str'),
        f('create', 'Datei anlegen falls fehlend', 'bool'),
        f('backup', 'Backup anlegen', 'bool'),
        f('validate', 'Validierungsbefehl', 'str', { placeholder: '/usr/sbin/sshd -t -f %s' })
      ]
    },
    {
      name: 'ansible.builtin.blockinfile',
      label: 'Block in Datei',
      category: 'Dateien',
      doc: 'Verwaltet einen markierten Textblock innerhalb einer Datei.',
      fields: [
        f('path', 'Datei', 'str', { required: true }),
        f('block', 'Block-Inhalt', 'text'),
        f('marker', 'Markierung', 'str', { placeholder: '# {mark} ANSIBLE MANAGED BLOCK' }),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] }),
        f('create', 'Datei anlegen falls fehlend', 'bool'),
        f('backup', 'Backup anlegen', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.unarchive',
      label: 'Archiv entpacken',
      category: 'Dateien',
      doc: 'Entpackt ein Archiv auf dem Zielsystem.',
      fields: [
        f('src', 'Archiv', 'str', { required: true }),
        f('dest', 'Zielverzeichnis', 'str', { required: true }),
        f('remote_src', 'Quelle liegt auf dem Ziel', 'bool'),
        f('owner', 'Besitzer', 'str'),
        f('group', 'Gruppe', 'str'),
        f('creates', 'Ueberspringen wenn Pfad existiert', 'str')
      ]
    },
    {
      name: 'ansible.builtin.get_url',
      label: 'Datei herunterladen',
      category: 'Dateien',
      doc: 'Laedt eine Datei per HTTP(S)/FTP auf das Zielsystem.',
      fields: [
        f('url', 'URL', 'str', { required: true }),
        f('dest', 'Ziel', 'str', { required: true }),
        f('mode', 'Rechte', 'str', { placeholder: '0644' }),
        f('checksum', 'Pruefsumme', 'str', { placeholder: 'sha256:abc...' }),
        f('owner', 'Besitzer', 'str'),
        f('group', 'Gruppe', 'str')
      ]
    },

    /* ----------------------------------------------- Benutzer & Zugriff */
    {
      name: 'ansible.builtin.user',
      label: 'Benutzer',
      category: 'Benutzer & Zugriff',
      doc: 'Legt Benutzerkonten an, aendert oder entfernt sie.',
      fields: [
        f('name', 'Benutzername', 'str', { required: true }),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] }),
        f('uid', 'UID', 'int'),
        f('groups', 'Zusatzgruppen', 'list'),
        f('append', 'Gruppen ergaenzen statt ersetzen', 'bool'),
        f('shell', 'Shell', 'str', { placeholder: '/bin/bash' }),
        f('home', 'Home-Verzeichnis', 'str'),
        f('create_home', 'Home anlegen', 'bool'),
        f('password', 'Passwort-Hash', 'str'),
        f('system', 'Systembenutzer', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.group',
      label: 'Gruppe',
      category: 'Benutzer & Zugriff',
      doc: 'Verwaltet Gruppen auf dem Zielsystem.',
      fields: [
        f('name', 'Gruppenname', 'str', { required: true }),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] }),
        f('gid', 'GID', 'int'),
        f('system', 'Systemgruppe', 'bool')
      ]
    },
    {
      name: 'ansible.posix.authorized_key',
      label: 'SSH-Key hinterlegen',
      category: 'Benutzer & Zugriff',
      doc: 'Verwaltet Eintraege in authorized_keys.',
      fields: [
        f('user', 'Benutzer', 'str', { required: true }),
        f('key', 'Oeffentlicher Schluessel', 'text', { required: true }),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] }),
        f('exclusive', 'Alle anderen Keys entfernen', 'bool'),
        f('key_options', 'Key-Optionen', 'str')
      ]
    },

    /* -------------------------------------------------------- Befehle */
    {
      name: 'ansible.builtin.command',
      label: 'Befehl ausfuehren',
      category: 'Befehle',
      doc: 'Fuehrt einen Befehl ohne Shell aus. Bevorzugt vor shell verwenden.',
      fields: [
        f('cmd', 'Befehl', 'text', { required: true, placeholder: '/usr/bin/make install' }),
        f('chdir', 'Arbeitsverzeichnis', 'str'),
        f('creates', 'Ueberspringen wenn Pfad existiert', 'str'),
        f('removes', 'Nur wenn Pfad existiert', 'str')
      ]
    },
    {
      name: 'ansible.builtin.shell',
      label: 'Shell-Befehl',
      category: 'Befehle',
      doc: 'Fuehrt einen Befehl durch die Shell aus (Pipes, Umleitungen).',
      fields: [
        f('cmd', 'Befehl', 'text', { required: true, placeholder: 'set -o pipefail && cat /etc/os-release | grep ID' }),
        f('chdir', 'Arbeitsverzeichnis', 'str'),
        f('creates', 'Ueberspringen wenn Pfad existiert', 'str'),
        f('removes', 'Nur wenn Pfad existiert', 'str'),
        f('executable', 'Shell', 'str', { placeholder: '/bin/bash' })
      ]
    },
    {
      name: 'ansible.builtin.cron',
      label: 'Cron-Job',
      category: 'Befehle',
      doc: 'Verwaltet Eintraege in der Crontab.',
      fields: [
        f('name', 'Beschreibung', 'str', { required: true }),
        f('job', 'Befehl', 'str'),
        f('minute', 'Minute', 'str', { placeholder: '*' }),
        f('hour', 'Stunde', 'str', { placeholder: '*' }),
        f('day', 'Tag', 'str'),
        f('month', 'Monat', 'str'),
        f('weekday', 'Wochentag', 'str'),
        f('user', 'Benutzer', 'str'),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] })
      ]
    },

    /* --------------------------------------------- Netzwerk & Software */
    {
      name: 'ansible.builtin.git',
      label: 'Git-Repository',
      category: 'Netzwerk & Software',
      doc: 'Checkt ein Git-Repository auf dem Zielsystem aus.',
      fields: [
        f('repo', 'Repository-URL', 'str', { required: true }),
        f('dest', 'Zielverzeichnis', 'str', { required: true }),
        f('version', 'Branch/Tag/Commit', 'str', { placeholder: 'main' }),
        f('depth', 'Shallow-Clone-Tiefe', 'int'),
        f('force', 'Lokale Aenderungen verwerfen', 'bool'),
        f('update', 'Aktualisieren', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.uri',
      label: 'HTTP-Request',
      category: 'Netzwerk & Software',
      doc: 'Ruft eine URL auf und prueft die Antwort.',
      fields: [
        f('url', 'URL', 'str', { required: true }),
        f('method', 'Methode', 'choice', { options: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'PATCH'] }),
        f('body', 'Body', 'text'),
        f('body_format', 'Body-Format', 'choice', { options: ['raw', 'json', 'form-urlencoded'] }),
        f('headers', 'Header', 'dict'),
        f('status_code', 'Erwartete Statuscodes', 'list', { placeholder: '200' }),
        f('validate_certs', 'Zertifikate pruefen', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.wait_for',
      label: 'Auf Zustand warten',
      category: 'Netzwerk & Software',
      doc: 'Wartet auf einen Port, eine Datei oder einen Text.',
      fields: [
        f('host', 'Host', 'str', { placeholder: '127.0.0.1' }),
        f('port', 'Port', 'int'),
        f('path', 'Pfad', 'str'),
        f('state', 'Zustand', 'choice', { options: ['started', 'stopped', 'present', 'absent', 'drained'] }),
        f('timeout', 'Timeout (Sekunden)', 'int'),
        f('delay', 'Verzoegerung (Sekunden)', 'int')
      ]
    },
    {
      name: 'community.general.ufw',
      label: 'UFW-Firewallregel',
      category: 'Netzwerk & Software',
      doc: 'Verwaltet Regeln der Uncomplicated Firewall.',
      fields: [
        f('rule', 'Regel', 'choice', { options: ['allow', 'deny', 'limit', 'reject'] }),
        f('port', 'Port', 'str', { placeholder: '22' }),
        f('proto', 'Protokoll', 'choice', { options: ['tcp', 'udp', 'any'] }),
        f('from_ip', 'Quell-IP', 'str'),
        f('state', 'UFW-Zustand', 'choice', { options: ['enabled', 'disabled', 'reloaded', 'reset'] }),
        f('direction', 'Richtung', 'choice', { options: ['in', 'out'] })
      ]
    },
    {
      name: 'ansible.posix.mount',
      label: 'Mount / fstab',
      category: 'Netzwerk & Software',
      doc: 'Verwaltet Mountpoints und fstab-Eintraege.',
      fields: [
        f('path', 'Mountpoint', 'str', { required: true }),
        f('src', 'Geraet/Quelle', 'str'),
        f('fstype', 'Dateisystem', 'str', { placeholder: 'ext4' }),
        f('opts', 'Optionen', 'str', { placeholder: 'defaults' }),
        f('state', 'Zustand', 'choice', { options: ['mounted', 'present', 'unmounted', 'absent', 'remounted'] })
      ]
    },

    /* ------------------------------------------------------- Container */
    {
      name: 'community.docker.docker_container',
      label: 'Docker-Container',
      category: 'Container',
      doc: 'Startet und verwaltet einen Docker-Container.',
      fields: [
        f('name', 'Containername', 'str', { required: true }),
        f('image', 'Image', 'str', { required: true, placeholder: 'nginx:latest' }),
        f('state', 'Zustand', 'choice', { options: ['started', 'stopped', 'present', 'absent'] }),
        f('restart_policy', 'Restart-Policy', 'choice', { options: ['no', 'on-failure', 'always', 'unless-stopped'] }),
        f('ports', 'Ports', 'list', { placeholder: '8080:80' }),
        f('volumes', 'Volumes', 'list', { placeholder: '/srv/data:/data' }),
        f('env', 'Umgebungsvariablen', 'dict'),
        f('networks', 'Netzwerke', 'list'),
        f('pull', 'Image ziehen', 'bool')
      ]
    },
    {
      name: 'community.docker.docker_image',
      label: 'Docker-Image',
      category: 'Container',
      doc: 'Laedt oder baut ein Docker-Image.',
      fields: [
        f('name', 'Image', 'str', { required: true }),
        f('tag', 'Tag', 'str'),
        f('source', 'Quelle', 'choice', { options: ['pull', 'build', 'load', 'local'] }),
        f('state', 'Zustand', 'choice', { options: ['present', 'absent'] })
      ]
    },

    /* ---------------------------------------------------- Ablauf/Debug */
    {
      name: 'ansible.builtin.debug',
      label: 'Debug-Ausgabe',
      category: 'Ablauf & Debug',
      doc: 'Gibt eine Nachricht oder eine Variable aus.',
      fields: [
        f('msg', 'Nachricht', 'text'),
        f('var', 'Variable', 'str', { placeholder: 'ansible_facts' }),
        f('verbosity', 'Ab Verbosity-Level', 'int')
      ]
    },
    {
      name: 'ansible.builtin.set_fact',
      label: 'Fact setzen',
      category: 'Ablauf & Debug',
      doc: 'Definiert Variablen zur Laufzeit.',
      fields: [
        f('__inline_dict', 'Variablen', 'dict', { required: true, inline: true, typed: true })
      ]
    },
    {
      name: 'ansible.builtin.assert',
      label: 'Bedingung pruefen',
      category: 'Ablauf & Debug',
      doc: 'Bricht ab, wenn eine Bedingung nicht erfuellt ist.',
      fields: [
        f('that', 'Bedingungen', 'list', { required: true, placeholder: 'ansible_os_family == "Debian"' }),
        f('fail_msg', 'Fehlermeldung', 'str'),
        f('success_msg', 'Erfolgsmeldung', 'str')
      ]
    },
    {
      name: 'ansible.builtin.stat',
      label: 'Datei-Info (stat)',
      category: 'Ablauf & Debug',
      doc: 'Liest Informationen zu einer Datei. Mit "register" kombinieren.',
      fields: [
        f('path', 'Pfad', 'str', { required: true }),
        f('get_checksum', 'Pruefsumme ermitteln', 'bool')
      ]
    },
    {
      name: 'ansible.builtin.include_role',
      label: 'Rolle einbinden',
      category: 'Ablauf & Debug',
      doc: 'Bindet eine Rolle dynamisch innerhalb der Tasks ein.',
      fields: [
        f('name', 'Rollenname', 'str', { required: true }),
        f('tasks_from', 'Task-Datei', 'str'),
        f('apply', 'Apply-Optionen', 'dict', { typed: true })
      ]
    },
    {
      name: 'ansible.builtin.include_tasks',
      label: 'Task-Datei einbinden',
      category: 'Ablauf & Debug',
      doc: 'Bindet eine weitere Task-Datei ein.',
      fields: [
        f('file', 'Datei', 'str', { required: true, placeholder: 'tasks/setup.yml' })
      ]
    },
    {
      name: 'ansible.builtin.fail',
      label: 'Abbrechen',
      category: 'Ablauf & Debug',
      doc: 'Bricht die Ausfuehrung mit einer Meldung ab.',
      fields: [
        f('msg', 'Meldung', 'text')
      ]
    },
    {
      name: 'ansible.builtin.reboot',
      label: 'Neustart',
      category: 'Ablauf & Debug',
      doc: 'Startet das Zielsystem neu und wartet auf Erreichbarkeit.',
      fields: [
        f('reboot_timeout', 'Timeout (Sekunden)', 'int'),
        f('msg', 'Meldung', 'str'),
        f('pre_reboot_delay', 'Verzoegerung vorher (Sekunden)', 'int')
      ]
    },

    /* -------------------------------------------------------- Freiform */
    {
      name: '__custom',
      label: 'Eigenes Modul (freie Parameter)',
      category: 'Sonstige',
      doc: 'Beliebiges Modul mit frei definierten Parametern.',
      custom: true,
      fields: []
    }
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
      var seen = [];
      MODULES.forEach(function (m) {
        if (seen.indexOf(m.category) === -1) seen.push(m.category);
      });
      return seen;
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
