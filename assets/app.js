/*
 * Ansible Playbook Builder - UI-Logik.
 *
 * Alles laeuft rein im Browser: kein Server, kein Build-Schritt, keine
 * externen Abhaengigkeiten. Der Projektstand wird im localStorage gehalten.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'ansible-playbook-builder:v1';
  var uidCounter = 0;

  function uid(prefix) {
    uidCounter += 1;
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + uidCounter;
  }

  /* ------------------------------------------------------------ DOM-Hilfen */

  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key === 'html') node.innerHTML = value;
        else if (key.indexOf('on') === 0 && typeof value === 'function') {
          node.addEventListener(key.slice(2), value);
        } else if (value === true) node.setAttribute(key, '');
        else if (value !== false && value !== null && value !== undefined) {
          node.setAttribute(key, value);
        }
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function $(id) {
    return document.getElementById(id);
  }

  /* -------------------------------------------------------------- Modelle */

  function newTask(kind) {
    return {
      id: uid(kind || 'task'),
      kind: kind || 'task',
      name: '',
      module: 'ansible.builtin.package',
      customModule: '',
      params: {},
      enabled: true,
      when: '',
      loop: [],
      loop_var: '',
      register: '',
      notify: [],
      tags: [],
      become: '',
      become_user: '',
      ignore_errors: '',
      changed_when: '',
      failed_when: '',
      delegate_to: '',
      run_once: '',
      no_log: '',
      retries: '',
      delay: '',
      until: '',
      vars: []
    };
  }

  function newPlay() {
    return {
      id: uid('play'),
      name: 'Neues Play',
      hosts: 'all',
      remote_user: '',
      become: '',
      become_user: '',
      gather_facts: '',
      serial: '',
      strategy: '',
      tags: [],
      vars: [],
      vars_files: [],
      roles: [],
      tasks: [],
      handlers: []
    };
  }

  function newProject() {
    var play = newPlay();
    play.name = 'Server einrichten';
    return {
      filename: 'playbook.yml',
      plays: [play],
      selection: { playId: play.id, itemId: null }
    };
  }

  var state = newProject();

  /* ------------------------------------------------- Zustand laden/sichern */

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        filename: state.filename,
        plays: state.plays
      }));
    } catch (err) {
      /* localStorage kann blockiert sein - das Tool funktioniert trotzdem. */
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.plays) || data.plays.length === 0) return false;
      adoptProject(data);
      return true;
    } catch (err) {
      return false;
    }
  }

  // Fremde bzw. aeltere Projektdaten auf das aktuelle Modell normalisieren,
  // damit fehlende Felder nicht als undefined durch die UI wandern.
  function adoptProject(data) {
    var defaultsPlay = newPlay();
    var defaultsTask = newTask('task');

    function merge(defaults, incoming, skip) {
      var result = {};
      Object.keys(defaults).forEach(function (key) {
        if (skip.indexOf(key) !== -1) return;
        var value = incoming ? incoming[key] : undefined;
        if (value === undefined || value === null) result[key] = Array.isArray(defaults[key]) ? [] : defaults[key];
        else result[key] = value;
      });
      return result;
    }

    state.filename = data.filename || 'playbook.yml';
    state.plays = data.plays.map(function (rawPlay) {
      var play = merge(defaultsPlay, rawPlay, ['tasks', 'handlers', 'id']);
      play.id = rawPlay.id || uid('play');
      ['tasks', 'handlers'].forEach(function (bucket) {
        play[bucket] = (Array.isArray(rawPlay[bucket]) ? rawPlay[bucket] : []).map(function (rawTask) {
          var task = merge(defaultsTask, rawTask, ['id', 'params']);
          task.id = rawTask.id || uid(bucket);
          task.kind = bucket === 'handlers' ? 'handler' : 'task';
          task.params = rawTask.params && typeof rawTask.params === 'object' ? rawTask.params : {};
          return task;
        });
      });
      return play;
    });
    state.selection = { playId: state.plays[0].id, itemId: null };
  }

  /* ------------------------------------------------------------- Zugriffe */

  function activePlay() {
    var found = null;
    state.plays.forEach(function (play) {
      if (play.id === state.selection.playId) found = play;
    });
    if (!found && state.plays.length) found = state.plays[0];
    return found;
  }

  function selectedItem() {
    var play = activePlay();
    if (!play || !state.selection.itemId) return null;
    var found = null;
    play.tasks.concat(play.handlers).forEach(function (item) {
      if (item.id === state.selection.itemId) found = item;
    });
    return found;
  }

  function moduleOf(task) {
    return global_AnsibleModules().get(task.module) || null;
  }

  function global_AnsibleModules() {
    return window.AnsibleModules;
  }

  /* --------------------------------------------------- Werte -> YAML-Daten */

  function trimmed(value) {
    return typeof value === 'string' ? value.trim() : value;
  }

  function isBlank(value) {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string') return value.trim() === '';
    if (Array.isArray(value)) return value.length === 0;
    return false;
  }

  function triState(value) {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  }

  function toNumber(value) {
    var text = trimmed(value);
    if (isBlank(text)) return undefined;
    var num = Number(text);
    return isFinite(num) && text !== '' ? num : String(text);
  }

  function cleanList(list) {
    if (!Array.isArray(list)) return [];
    return list.map(trimmed).filter(function (entry) {
      return !isBlank(entry);
    });
  }

  // Fuer Variablen wird der Typ erkannt: "false" muss als Boolean landen,
  // sonst waere die Bedingung "when: meine_var" immer wahr. Werte mit
  // fuehrender Null (z. B. 0644) bleiben absichtlich Strings.
  function inferScalar(raw) {
    var text = trimmed(raw);
    if (typeof text !== 'string') return text;
    if (/^(true|false)$/i.test(text)) return text.toLowerCase() === 'true';
    if (/^-?(0|[1-9]\d*)$/.test(text)) return Number(text);
    if (/^-?(0|[1-9]\d*)\.\d+$/.test(text)) return Number(text);
    return text;
  }

  function pairsToObject(pairs, typed) {
    var out = {};
    (Array.isArray(pairs) ? pairs : []).forEach(function (pair) {
      var key = trimmed(pair && pair[0]);
      if (isBlank(key)) return;
      var value = pair[1] === undefined ? '' : pair[1];
      out[key] = typed ? inferScalar(value) : value;
    });
    return out;
  }

  // Listenfelder mit genau einem Eintrag werden als Skalar ausgegeben - das
  // entspricht der ueblichen Schreibweise in Playbooks.
  function listOrScalar(list) {
    var items = cleanList(list);
    if (items.length === 0) return undefined;
    if (items.length === 1) return items[0];
    return items;
  }

  function paramValue(field, raw) {
    switch (field.type) {
      case 'bool':
        return triState(raw);
      case 'int':
        return toNumber(raw);
      case 'list':
        return listOrScalar(raw);
      case 'dict':
        var obj = pairsToObject(raw, field.typed);
        return Object.keys(obj).length ? obj : undefined;
      case 'text':
        return isBlank(raw) ? undefined : String(raw).replace(/\s+$/, '');
      default:
        return isBlank(raw) ? undefined : trimmed(raw);
    }
  }

  function buildModuleArgs(task) {
    var mod = moduleOf(task);
    var args = {};
    if (!mod) return args;
    if (mod.custom) {
      return pairsToObject(task.params.__custom_params, true);
    }
    mod.fields.forEach(function (field) {
      var value = paramValue(field, task.params[field.key]);
      if (value === undefined) return;
      if (field.inline) {
        Object.keys(value).forEach(function (key) {
          args[key] = value[key];
        });
      } else {
        args[field.key] = value;
      }
    });
    return args;
  }

  function moduleName(task) {
    var mod = moduleOf(task);
    if (mod && mod.custom) return trimmed(task.customModule) || 'ansible.builtin.debug';
    return task.module;
  }

  function buildTask(task) {
    var out = {};
    out.name = trimmed(task.name) || 'Unbenannter Task';
    out[moduleName(task)] = buildModuleArgs(task);

    var loop = cleanList(task.loop);
    if (loop.length) {
      out.loop = loop;
      if (!isBlank(task.loop_var)) {
        out.loop_control = { loop_var: trimmed(task.loop_var) };
      }
    }
    if (!isBlank(task.when)) out.when = trimmed(task.when);

    var vars = pairsToObject(task.vars, true);
    if (Object.keys(vars).length) out.vars = vars;

    if (!isBlank(task.register)) out.register = trimmed(task.register);
    if (!isBlank(task.until)) out.until = trimmed(task.until);
    if (!isBlank(task.retries)) out.retries = toNumber(task.retries);
    if (!isBlank(task.delay)) out.delay = toNumber(task.delay);
    if (!isBlank(task.changed_when)) out.changed_when = trimmed(task.changed_when);
    if (!isBlank(task.failed_when)) out.failed_when = trimmed(task.failed_when);

    var ignore = triState(task.ignore_errors);
    if (ignore !== undefined) out.ignore_errors = ignore;
    var become = triState(task.become);
    if (become !== undefined) out.become = become;
    if (!isBlank(task.become_user)) out.become_user = trimmed(task.become_user);
    if (!isBlank(task.delegate_to)) out.delegate_to = trimmed(task.delegate_to);
    var runOnce = triState(task.run_once);
    if (runOnce !== undefined) out.run_once = runOnce;
    var noLog = triState(task.no_log);
    if (noLog !== undefined) out.no_log = noLog;

    var notify = listOrScalar(task.notify);
    if (notify !== undefined) out.notify = notify;

    var tags = cleanList(task.tags);
    if (tags.length) out.tags = tags;

    return out;
  }

  function buildPlay(play) {
    var out = {};
    out.name = trimmed(play.name) || 'Unbenanntes Play';
    out.hosts = trimmed(play.hosts) || 'all';
    if (!isBlank(play.remote_user)) out.remote_user = trimmed(play.remote_user);

    var become = triState(play.become);
    if (become !== undefined) out.become = become;
    if (!isBlank(play.become_user)) out.become_user = trimmed(play.become_user);
    var gather = triState(play.gather_facts);
    if (gather !== undefined) out.gather_facts = gather;
    if (!isBlank(play.serial)) out.serial = toNumber(play.serial);
    if (!isBlank(play.strategy)) out.strategy = trimmed(play.strategy);

    var tags = cleanList(play.tags);
    if (tags.length) out.tags = tags;

    var vars = pairsToObject(play.vars, true);
    if (Object.keys(vars).length) out.vars = vars;

    var varsFiles = cleanList(play.vars_files);
    if (varsFiles.length) out.vars_files = varsFiles;

    var roles = cleanList(play.roles);
    if (roles.length) out.roles = roles;

    var tasks = play.tasks.filter(function (task) {
      return task.enabled !== false;
    });
    if (tasks.length) out.tasks = tasks.map(buildTask);

    var handlers = play.handlers.filter(function (handler) {
      return handler.enabled !== false;
    });
    if (handlers.length) out.handlers = handlers.map(buildTask);

    return out;
  }

  function buildYaml() {
    var doc = state.plays.map(buildPlay);
    return '---\n' + window.AnsibleYaml.dump(doc);
  }

  /* ------------------------------------------------------------ Pruefungen */

  function validate() {
    var issues = [];
    state.plays.forEach(function (play, playIndex) {
      var label = 'Play ' + (playIndex + 1) + ' (' + (trimmed(play.name) || 'ohne Namen') + ')';
      if (isBlank(play.hosts)) issues.push(label + ': "hosts" ist leer.');
      if (isBlank(play.name)) issues.push(label + ': Das Play hat keinen Namen.');

      var handlerNames = play.handlers.map(function (handler) {
        return trimmed(handler.name);
      });
      handlerNames.forEach(function (name, index) {
        if (isBlank(name)) issues.push(label + ': Handler ' + (index + 1) + ' hat keinen Namen.');
        else if (handlerNames.indexOf(name) !== index) {
          issues.push(label + ': Handler-Name "' + name + '" kommt mehrfach vor.');
        }
      });

      play.tasks.concat(play.handlers).forEach(function (task) {
        if (task.enabled === false) return;
        var kind = task.kind === 'handler' ? 'Handler' : 'Task';
        var taskLabel = label + ' / ' + kind + ' "' + (trimmed(task.name) || 'ohne Namen') + '"';
        if (isBlank(task.name)) issues.push(taskLabel + ': Name fehlt (ansible-lint verlangt einen Namen).');

        var mod = moduleOf(task);
        if (mod && mod.custom) {
          if (isBlank(task.customModule)) issues.push(taskLabel + ': Kein Modulname angegeben.');
        } else if (mod) {
          mod.fields.forEach(function (field) {
            if (!field.required) return;
            if (paramValue(field, task.params[field.key]) === undefined) {
              issues.push(taskLabel + ': Pflichtfeld "' + field.label + '" ist leer.');
            }
          });
        }

        cleanList(task.notify).forEach(function (name) {
          if (handlerNames.indexOf(name) === -1) {
            issues.push(taskLabel + ': notify verweist auf unbekannten Handler "' + name + '".');
          }
        });
      });
    });
    return issues;
  }

  /* ------------------------------------------------------- Formular-Bausteine */

  function labelled(labelText, control, hint) {
    return el('label', { class: 'field' }, [
      el('span', { class: 'field-label', text: labelText }),
      control,
      hint ? el('span', { class: 'field-hint', text: hint }) : null
    ]);
  }

  function textInput(value, onChange, placeholder) {
    var input = el('input', { type: 'text', value: value === undefined ? '' : value });
    if (placeholder) input.placeholder = placeholder;
    input.addEventListener('input', function () {
      onChange(input.value);
    });
    return input;
  }

  function textArea(value, onChange, placeholder, rows) {
    var area = el('textarea', { rows: rows || 3 });
    area.value = value === undefined ? '' : value;
    if (placeholder) area.placeholder = placeholder;
    area.addEventListener('input', function () {
      onChange(area.value);
    });
    return area;
  }

  function selectInput(value, options, onChange) {
    var select = el('select');
    options.forEach(function (option) {
      var opt = el('option', { value: option.value, text: option.label });
      if (String(option.value) === String(value === undefined ? '' : value)) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', function () {
      onChange(select.value);
    });
    return select;
  }

  function boolInput(value, onChange) {
    return selectInput(value === undefined ? '' : value, [
      { value: '', label: '(nicht gesetzt)' },
      { value: 'true', label: 'true' },
      { value: 'false', label: 'false' }
    ], onChange);
  }

  function listInput(values, onChange, placeholder) {
    var area = el('textarea', { rows: 3, class: 'list-input' });
    area.value = (Array.isArray(values) ? values : []).join('\n');
    area.placeholder = placeholder ? placeholder + '\n(ein Eintrag pro Zeile)' : 'ein Eintrag pro Zeile';
    area.addEventListener('input', function () {
      onChange(area.value.split('\n'));
    });
    return area;
  }

  function dictInput(pairs, onChange) {
    var rows = Array.isArray(pairs) && pairs.length ? pairs.slice() : [];
    var wrap = el('div', { class: 'dict-input' });

    function commit() {
      onChange(rows.slice());
    }

    function renderRows() {
      clear(wrap);
      rows.forEach(function (pair, index) {
        var keyInput = el('input', { type: 'text', value: pair[0] || '', placeholder: 'Schluessel' });
        var valInput = el('input', { type: 'text', value: pair[1] || '', placeholder: 'Wert' });
        keyInput.addEventListener('input', function () {
          rows[index][0] = keyInput.value;
          commit();
        });
        valInput.addEventListener('input', function () {
          rows[index][1] = valInput.value;
          commit();
        });
        wrap.appendChild(el('div', { class: 'dict-row' }, [
          keyInput,
          valInput,
          el('button', {
            type: 'button',
            class: 'icon-btn',
            title: 'Zeile entfernen',
            onclick: function () {
              rows.splice(index, 1);
              commit();
              renderRows();
              renderOutput();
            }
          }, ['x'])
        ]));
      });
      wrap.appendChild(el('button', {
        type: 'button',
        class: 'link-btn',
        onclick: function () {
          rows.push(['', '']);
          commit();
          renderRows();
        }
      }, ['+ Eintrag']));
    }

    renderRows();
    return wrap;
  }

  function fieldControl(field, task) {
    var current = task.params[field.key];

    function set(value) {
      task.params[field.key] = value;
      touched();
    }

    switch (field.type) {
      case 'text':
        return textArea(current, set, field.placeholder, 4);
      case 'bool':
        return boolInput(current, set);
      case 'choice':
        var options = [{ value: '', label: '(Standard)' }].concat(field.options.map(function (option) {
          return { value: option, label: option };
        }));
        return selectInput(current, options, set);
      case 'list':
        return listInput(current, set, field.placeholder);
      case 'dict':
        return dictInput(current, set);
      case 'int':
        var input = el('input', { type: 'number', value: current === undefined ? '' : current });
        if (field.placeholder) input.placeholder = field.placeholder;
        input.addEventListener('input', function () {
          set(input.value);
        });
        return input;
      default:
        return textInput(current, set, field.placeholder);
    }
  }

  /* ---------------------------------------------------------- Render: Baum */

  function renderTree() {
    var tree = $('tree');
    clear(tree);

    state.plays.forEach(function (play, playIndex) {
      var isActive = play.id === state.selection.playId;
      var header = el('div', { class: 'tree-play' + (isActive && !state.selection.itemId ? ' selected' : '') }, [
        el('button', {
          type: 'button',
          class: 'tree-title',
          onclick: function () {
            state.selection = { playId: play.id, itemId: null };
            render();
          }
        }, [
          el('span', { class: 'tree-play-name', text: trimmed(play.name) || 'Play ' + (playIndex + 1) }),
          el('span', { class: 'tree-play-hosts', text: 'hosts: ' + (trimmed(play.hosts) || 'all') })
        ]),
        el('div', { class: 'tree-play-actions' }, [
          moveButton(state.plays, playIndex, -1, 'Play nach oben'),
          moveButton(state.plays, playIndex, 1, 'Play nach unten'),
          el('button', {
            type: 'button',
            class: 'icon-btn danger',
            title: 'Play loeschen',
            onclick: function () {
              if (state.plays.length === 1) {
                alert('Das letzte Play kann nicht geloescht werden.');
                return;
              }
              if (!confirm('Play "' + (play.name || '') + '" wirklich loeschen?')) return;
              state.plays.splice(playIndex, 1);
              state.selection = { playId: state.plays[0].id, itemId: null };
              render();
            }
          }, ['x'])
        ])
      ]);
      tree.appendChild(header);

      if (isActive) {
        tree.appendChild(renderBucket(play, 'tasks', 'Tasks'));
        tree.appendChild(renderBucket(play, 'handlers', 'Handler'));
      }
    });

    tree.appendChild(el('button', {
      type: 'button',
      class: 'wide-btn',
      onclick: function () {
        var play = newPlay();
        state.plays.push(play);
        state.selection = { playId: play.id, itemId: null };
        render();
      }
    }, ['+ Play hinzufuegen']));
  }

  function moveButton(list, index, delta, title) {
    var target = index + delta;
    return el('button', {
      type: 'button',
      class: 'icon-btn',
      title: title,
      disabled: target < 0 || target >= list.length,
      onclick: function () {
        var item = list.splice(index, 1)[0];
        list.splice(target, 0, item);
        render();
      }
    }, [delta < 0 ? '↑' : '↓']);
  }

  function renderBucket(play, bucket, title) {
    var items = play[bucket];
    var kind = bucket === 'handlers' ? 'handler' : 'task';
    var wrap = el('div', { class: 'tree-bucket' }, [
      el('div', { class: 'tree-bucket-title', text: title + ' (' + items.length + ')' })
    ]);

    items.forEach(function (item, index) {
      var mod = moduleOf(item);
      var row = el('div', {
        class: 'tree-item' + (state.selection.itemId === item.id ? ' selected' : '') +
          (item.enabled === false ? ' disabled' : '')
      }, [
        el('button', {
          type: 'button',
          class: 'tree-item-title',
          onclick: function () {
            state.selection = { playId: play.id, itemId: item.id };
            render();
          }
        }, [
          el('span', { class: 'tree-item-name', text: trimmed(item.name) || '(ohne Namen)' }),
          el('span', { class: 'tree-item-module', text: mod && mod.custom ? (item.customModule || 'eigenes Modul') : item.module })
        ]),
        el('div', { class: 'tree-item-actions' }, [
          el('button', {
            type: 'button',
            class: 'icon-btn',
            title: item.enabled === false ? 'Wieder aktivieren' : 'Aus der Ausgabe ausblenden',
            onclick: function () {
              item.enabled = item.enabled === false;
              render();
            }
          }, [item.enabled === false ? '○' : '●']),
          moveButton(items, index, -1, 'Nach oben'),
          moveButton(items, index, 1, 'Nach unten'),
          el('button', {
            type: 'button',
            class: 'icon-btn',
            title: 'Duplizieren',
            onclick: function () {
              var copy = JSON.parse(JSON.stringify(item));
              copy.id = uid(kind);
              copy.name = item.name ? item.name + ' (Kopie)' : '';
              items.splice(index + 1, 0, copy);
              state.selection = { playId: play.id, itemId: copy.id };
              render();
            }
          }, ['⧉']),
          el('button', {
            type: 'button',
            class: 'icon-btn danger',
            title: 'Loeschen',
            onclick: function () {
              items.splice(index, 1);
              if (state.selection.itemId === item.id) state.selection.itemId = null;
              render();
            }
          }, ['x'])
        ])
      ]);
      wrap.appendChild(row);
    });

    wrap.appendChild(el('button', {
      type: 'button',
      class: 'wide-btn small',
      onclick: function () {
        var item = newTask(kind);
        if (kind === 'handler') item.module = 'ansible.builtin.service';
        play[bucket].push(item);
        state.selection = { playId: play.id, itemId: item.id };
        render();
      }
    }, ['+ ' + (kind === 'handler' ? 'Handler' : 'Task')]));

    return wrap;
  }

  /* -------------------------------------------------------- Render: Editor */

  function renderEditor() {
    var editor = $('editor');
    clear(editor);

    var item = selectedItem();
    if (item) renderTaskEditor(editor, item);
    else renderPlayEditor(editor, activePlay());
  }

  function renderPlayEditor(editor, play) {
    if (!play) return;
    editor.appendChild(el('h2', { text: 'Play-Einstellungen' }));

    editor.appendChild(el('div', { class: 'grid' }, [
      labelled('Name', textInput(play.name, function (value) {
        play.name = value;
        touched();
        refreshTreeLabels();
      }, 'Webserver aufsetzen')),
      labelled('Hosts', textInput(play.hosts, function (value) {
        play.hosts = value;
        touched();
        refreshTreeLabels();
      }, 'all oder webservers'), 'Gruppe oder Muster aus dem Inventory'),
      labelled('Remote-Benutzer', textInput(play.remote_user, function (value) {
        play.remote_user = value;
        touched();
      }, 'ansible')),
      labelled('become (sudo)', boolInput(play.become, function (value) {
        play.become = value;
        touched();
      })),
      labelled('become_user', textInput(play.become_user, function (value) {
        play.become_user = value;
        touched();
      }, 'root')),
      labelled('gather_facts', boolInput(play.gather_facts, function (value) {
        play.gather_facts = value;
        touched();
      }), 'false spart Zeit, wenn keine Facts gebraucht werden'),
      labelled('serial', textInput(play.serial, function (value) {
        play.serial = value;
        touched();
      }, '1 oder 25%'), 'Rollierendes Deployment in Batches'),
      labelled('strategy', textInput(play.strategy, function (value) {
        play.strategy = value;
        touched();
      }, 'linear / free'))
    ]));

    editor.appendChild(section('Variablen (vars)', dictInput(play.vars, function (value) {
      play.vars = value;
      touched();
    })));

    editor.appendChild(el('div', { class: 'grid' }, [
      labelled('vars_files', listInput(play.vars_files, function (value) {
        play.vars_files = value;
        touched();
      }, 'vars/main.yml')),
      labelled('Rollen (roles)', listInput(play.roles, function (value) {
        play.roles = value;
        touched();
      }, 'common')),
      labelled('Tags', listInput(play.tags, function (value) {
        play.tags = value;
        touched();
      }, 'setup'))
    ]));
  }

  function section(title, content, collapsed) {
    var details = el('details', { class: 'section' }, [
      el('summary', { text: title }),
      content
    ]);
    if (!collapsed) details.open = true;
    return details;
  }

  function renderTaskEditor(editor, task) {
    var play = activePlay();
    var isHandler = task.kind === 'handler';
    var mod = moduleOf(task);

    editor.appendChild(el('h2', { text: isHandler ? 'Handler bearbeiten' : 'Task bearbeiten' }));

    // Wird ein Handler umbenannt, ziehen die notify-Verweise im selben Play mit.
    var previousName = trimmed(task.name);
    editor.appendChild(labelled('Name', textInput(task.name, function (value) {
      task.name = value;
      if (isHandler) {
        var nextName = trimmed(value);
        if (!isBlank(previousName) && !isBlank(nextName) && previousName !== nextName) {
          play.tasks.forEach(function (other) {
            other.notify = cleanList(other.notify).map(function (entry) {
              return entry === previousName ? nextName : entry;
            });
          });
        }
        if (!isBlank(nextName)) previousName = nextName;
      }
      touched();
      refreshTreeLabels();
    }, isHandler ? 'Restart nginx' : 'nginx installieren')));

    var moduleSelect = el('select', { class: 'module-select' });
    window.AnsibleModules.categories().forEach(function (category) {
      var group = el('optgroup', { label: category });
      window.AnsibleModules.all.forEach(function (candidate) {
        if (candidate.category !== category) return;
        var opt = el('option', {
          value: candidate.name,
          text: candidate.label + (candidate.custom ? '' : '  -  ' + candidate.name)
        });
        if (candidate.name === task.module) opt.selected = true;
        group.appendChild(opt);
      });
      moduleSelect.appendChild(group);
    });
    moduleSelect.addEventListener('change', function () {
      task.module = moduleSelect.value;
      task.params = {};
      touched();
      render();
    });
    editor.appendChild(labelled('Modul', moduleSelect, mod ? mod.doc : ''));

    if (mod && mod.custom) {
      editor.appendChild(labelled('Modulname', textInput(task.customModule, function (value) {
        task.customModule = value;
        touched();
        refreshTreeLabels();
      }, 'community.general.timezone')));
      editor.appendChild(section('Parameter', dictInput(task.params.__custom_params, function (value) {
        task.params.__custom_params = value;
        touched();
      })));
    } else if (mod) {
      var fields = el('div', { class: 'grid' });
      mod.fields.forEach(function (field) {
        var control = fieldControl(field, task);
        var labelText = field.label + (field.required ? ' *' : '');
        var hint = field.key.indexOf('__') === 0 ? '' : field.key;
        fields.appendChild(labelled(labelText, control, hint));
      });
      editor.appendChild(section('Modul-Parameter', fields));
    }

    /* --- Ablaufsteuerung --- */
    var flow = el('div', { class: 'grid' }, [
      labelled('when (Bedingung)', textInput(task.when, function (value) {
        task.when = value;
        touched();
      }, 'ansible_os_family == "Debian"')),
      labelled('register', textInput(task.register, function (value) {
        task.register = value;
        touched();
      }, 'result')),
      labelled('loop', listInput(task.loop, function (value) {
        task.loop = value;
        touched();
      }, 'nginx')),
      labelled('loop_var', textInput(task.loop_var, function (value) {
        task.loop_var = value;
        touched();
      }, 'item')),
      labelled('changed_when', textInput(task.changed_when, function (value) {
        task.changed_when = value;
        touched();
      }, 'false')),
      labelled('failed_when', textInput(task.failed_when, function (value) {
        task.failed_when = value;
        touched();
      }, 'result.rc != 0')),
      labelled('until', textInput(task.until, function (value) {
        task.until = value;
        touched();
      }, 'result.status == 200')),
      labelled('retries', textInput(task.retries, function (value) {
        task.retries = value;
        touched();
      }, '5')),
      labelled('delay', textInput(task.delay, function (value) {
        task.delay = value;
        touched();
      }, '10'))
    ]);
    editor.appendChild(section('Ablaufsteuerung', flow, true));

    /* --- Ausfuehrung --- */
    var execution = el('div', { class: 'grid' }, [
      labelled('become', boolInput(task.become, function (value) {
        task.become = value;
        touched();
      })),
      labelled('become_user', textInput(task.become_user, function (value) {
        task.become_user = value;
        touched();
      }, 'root')),
      labelled('ignore_errors', boolInput(task.ignore_errors, function (value) {
        task.ignore_errors = value;
        touched();
      })),
      labelled('run_once', boolInput(task.run_once, function (value) {
        task.run_once = value;
        touched();
      })),
      labelled('no_log', boolInput(task.no_log, function (value) {
        task.no_log = value;
        touched();
      }), 'Ausgabe unterdruecken, z. B. bei Passwoertern'),
      labelled('delegate_to', textInput(task.delegate_to, function (value) {
        task.delegate_to = value;
        touched();
      }, 'localhost')),
      labelled('Tags', listInput(task.tags, function (value) {
        task.tags = value;
        touched();
      }, 'setup'))
    ]);
    editor.appendChild(section('Ausfuehrung', execution, true));

    editor.appendChild(section('Task-Variablen (vars)', dictInput(task.vars, function (value) {
      task.vars = value;
      touched();
    }), true));

    if (!isHandler) {
      editor.appendChild(section('notify (Handler ausloesen)', renderNotify(task, play), true));
    }
  }

  function renderNotify(task, play) {
    var wrap = el('div', { class: 'notify-list' });
    if (!play.handlers.length) {
      wrap.appendChild(el('p', {
        class: 'muted',
        text: 'Dieses Play hat noch keine Handler. Lege links einen Handler an, um ihn hier auswaehlen zu koennen.'
      }));
      return wrap;
    }
    play.handlers.forEach(function (handler) {
      var name = trimmed(handler.name);
      if (isBlank(name)) return;
      var checkbox = el('input', { type: 'checkbox' });
      checkbox.checked = cleanList(task.notify).indexOf(name) !== -1;
      checkbox.addEventListener('change', function () {
        var list = cleanList(task.notify);
        var pos = list.indexOf(name);
        if (checkbox.checked && pos === -1) list.push(name);
        if (!checkbox.checked && pos !== -1) list.splice(pos, 1);
        task.notify = list;
        touched();
      });
      wrap.appendChild(el('label', { class: 'check' }, [checkbox, el('span', { text: name })]));
    });
    return wrap;
  }

  /* -------------------------------------------------------- Render: Ausgabe */

  function renderOutput() {
    var yaml = buildYaml();
    $('yaml-output').textContent = yaml;

    var issues = validate();
    var box = $('issues');
    clear(box);
    if (!issues.length) {
      box.className = 'issues ok';
      box.appendChild(el('span', { text: 'Keine Probleme gefunden.' }));
    } else {
      box.className = 'issues warn';
      box.appendChild(el('strong', { text: issues.length + ' Hinweis(e):' }));
      var list = el('ul');
      issues.forEach(function (issue) {
        list.appendChild(el('li', { text: issue }));
      });
      box.appendChild(list);
    }

    var counts = { plays: state.plays.length, tasks: 0, handlers: 0 };
    state.plays.forEach(function (play) {
      counts.tasks += play.tasks.length;
      counts.handlers += play.handlers.length;
    });
    $('stats').textContent = counts.plays + ' Play(s) - ' + counts.tasks + ' Task(s) - ' +
      counts.handlers + ' Handler - ' + yaml.split('\n').length + ' Zeilen';
  }

  // Nur die Beschriftungen im Baum aktualisieren, damit beim Tippen der Fokus
  // im Eingabefeld erhalten bleibt.
  function refreshTreeLabels() {
    renderTree();
  }

  function touched() {
    save();
    renderOutput();
  }

  function render() {
    renderTree();
    renderEditor();
    renderOutput();
    save();
  }

  /* ------------------------------------------------------------- Aktionen */

  function download() {
    var name = trimmed(state.filename) || 'playbook.yml';
    if (!/\.(ya?ml)$/i.test(name)) name += '.yml';
    var blob = new Blob([buildYaml()], { type: 'text/yaml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = el('a', { href: url, download: name });
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function copyYaml(button) {
    var text = buildYaml();
    var original = button.textContent;

    function done(ok) {
      button.textContent = ok ? 'Kopiert' : 'Fehlgeschlagen';
      setTimeout(function () {
        button.textContent = original;
      }, 1500);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }, function () {
        done(fallbackCopy(text));
      });
    } else {
      done(fallbackCopy(text));
    }
  }

  function fallbackCopy(text) {
    var area = el('textarea', { class: 'offscreen' });
    area.value = text;
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function exportProject() {
    var data = JSON.stringify({ filename: state.filename, plays: state.plays }, null, 2);
    var blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = el('a', { href: url, download: (trimmed(state.filename) || 'playbook').replace(/\.ya?ml$/i, '') + '.builder.json' });
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function importProject(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.plays) || !data.plays.length) {
          throw new Error('Keine Plays enthalten');
        }
        adoptProject(data);
        $('filename').value = state.filename;
        render();
      } catch (err) {
        alert('Projektdatei konnte nicht gelesen werden: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  /* ------------------------------------------------------------- Vorlagen */

  function taskFrom(spec) {
    var task = newTask(spec.kind || 'task');
    Object.keys(spec).forEach(function (key) {
      if (key === 'kind') return;
      task[key] = spec[key];
    });
    return task;
  }

  var TEMPLATES = {
    leer: function () {
      return newProject().plays;
    },
    webserver: function () {
      var play = newPlay();
      play.name = 'Nginx-Webserver bereitstellen';
      play.hosts = 'webservers';
      play.become = 'true';
      play.vars = [['nginx_port', '80'], ['site_name', 'example.com']];
      play.tasks = [
        taskFrom({
          name: 'Paketindex aktualisieren und nginx installieren',
          module: 'ansible.builtin.apt',
          params: { name: ['nginx'], state: 'present', update_cache: 'true', cache_valid_time: '3600' }
        }),
        taskFrom({
          name: 'Vhost-Konfiguration ausrollen',
          module: 'ansible.builtin.template',
          params: { src: 'templates/site.conf.j2', dest: '/etc/nginx/conf.d/{{ site_name }}.conf', mode: '0644' },
          notify: ['nginx neu laden']
        }),
        taskFrom({
          name: 'nginx starten und aktivieren',
          module: 'ansible.builtin.service',
          params: { name: 'nginx', state: 'started', enabled: 'true' }
        }),
        taskFrom({
          name: 'HTTP-Port in der Firewall freigeben',
          module: 'community.general.ufw',
          params: { rule: 'allow', port: '{{ nginx_port }}', proto: 'tcp' }
        })
      ];
      play.handlers = [
        taskFrom({
          kind: 'handler',
          name: 'nginx neu laden',
          module: 'ansible.builtin.service',
          params: { name: 'nginx', state: 'reloaded' }
        })
      ];
      return [play];
    },
    docker: function () {
      var play = newPlay();
      play.name = 'Docker-Host einrichten';
      play.hosts = 'docker';
      play.become = 'true';
      play.tasks = [
        taskFrom({
          name: 'Docker-Abhaengigkeiten installieren',
          module: 'ansible.builtin.package',
          params: { name: ['docker.io', 'python3-docker'], state: 'present' }
        }),
        taskFrom({
          name: 'Docker-Dienst aktivieren',
          module: 'ansible.builtin.systemd_service',
          params: { name: 'docker', state: 'started', enabled: 'true' }
        }),
        taskFrom({
          name: 'Anwendungsverzeichnis anlegen',
          module: 'ansible.builtin.file',
          params: { path: '/srv/app', state: 'directory', mode: '0755' }
        }),
        taskFrom({
          name: 'Anwendungscontainer starten',
          module: 'community.docker.docker_container',
          params: {
            name: 'app',
            image: 'nginx:latest',
            state: 'started',
            restart_policy: 'unless-stopped',
            ports: ['8080:80'],
            volumes: ['/srv/app:/usr/share/nginx/html:ro']
          }
        })
      ];
      return [play];
    },
    basis: function () {
      var play = newPlay();
      play.name = 'Grundkonfiguration und SSH-Haertung';
      play.hosts = 'all';
      play.become = 'true';
      play.vars = [['admin_user', 'deploy']];
      play.tasks = [
        taskFrom({
          name: 'Basis-Pakete installieren',
          module: 'ansible.builtin.package',
          params: { name: ['sudo', 'curl', 'vim', 'unattended-upgrades'], state: 'present' }
        }),
        taskFrom({
          name: 'Administrationsbenutzer anlegen',
          module: 'ansible.builtin.user',
          params: { name: '{{ admin_user }}', groups: ['sudo'], append: 'true', shell: '/bin/bash', create_home: 'true' }
        }),
        taskFrom({
          name: 'SSH-Schluessel hinterlegen',
          module: 'ansible.posix.authorized_key',
          params: { user: '{{ admin_user }}', key: '{{ lookup("file", "~/.ssh/id_ed25519.pub") }}' }
        }),
        taskFrom({
          name: 'Root-Login per SSH deaktivieren',
          module: 'ansible.builtin.lineinfile',
          params: {
            path: '/etc/ssh/sshd_config',
            regexp: '^#?PermitRootLogin',
            line: 'PermitRootLogin no',
            validate: '/usr/sbin/sshd -t -f %s'
          },
          notify: ['sshd neu starten']
        }),
        taskFrom({
          name: 'Passwort-Authentifizierung deaktivieren',
          module: 'ansible.builtin.lineinfile',
          params: {
            path: '/etc/ssh/sshd_config',
            regexp: '^#?PasswordAuthentication',
            line: 'PasswordAuthentication no',
            validate: '/usr/sbin/sshd -t -f %s'
          },
          notify: ['sshd neu starten']
        })
      ];
      play.handlers = [
        taskFrom({
          kind: 'handler',
          name: 'sshd neu starten',
          module: 'ansible.builtin.service',
          params: { name: 'sshd', state: 'restarted' }
        })
      ];
      return [play];
    }
  };

  function applyTemplate(key) {
    var factory = TEMPLATES[key];
    if (!factory) return;
    if (!confirm('Vorlage laden? Der aktuelle Stand wird ersetzt.')) return;
    state.plays = factory();
    state.selection = { playId: state.plays[0].id, itemId: null };
    render();
  }

  /* ----------------------------------------------------------------- Setup */

  function init() {
    if (!load()) {
      state = newProject();
      state.plays = TEMPLATES.webserver();
      state.selection = { playId: state.plays[0].id, itemId: null };
    }

    $('filename').value = state.filename;
    $('filename').addEventListener('input', function () {
      state.filename = $('filename').value;
      save();
    });

    $('btn-download').addEventListener('click', download);
    $('btn-copy').addEventListener('click', function (event) {
      copyYaml(event.currentTarget);
    });
    $('btn-export').addEventListener('click', exportProject);
    $('btn-import').addEventListener('click', function () {
      $('import-file').click();
    });
    $('import-file').addEventListener('change', function (event) {
      if (event.target.files && event.target.files[0]) importProject(event.target.files[0]);
      event.target.value = '';
    });
    $('btn-reset').addEventListener('click', function () {
      if (!confirm('Alles zuruecksetzen und mit einem leeren Playbook starten?')) return;
      state = newProject();
      $('filename').value = state.filename;
      render();
    });
    $('template-select').addEventListener('change', function (event) {
      var value = event.target.value;
      event.target.value = '';
      if (value) applyTemplate(value);
    });

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
