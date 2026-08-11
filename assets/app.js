/*
 * Ansible Playbook Builder - UI-Logik.
 *
 * Alles läuft rein im Browser: kein Server, kein Build-Schritt, keine
 * externen Abhängigkeiten. Der Projektstand wird im localStorage gehalten.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'ansible-playbook-builder:v1';
  var INTRO_KEY = 'ansible-playbook-builder:intro';
  var EXPLAIN_KEY = 'ansible-playbook-builder:explain';

  // Globaler Schalter: klappt saemtliche "Wozu?"-Erklärungen auf einmal auf.
  var explainAll = false;
  var uidCounter = 0;

  // Kurzformen: t() liefert einen Text in der aktiven Sprache,
  // pick() wählt aus einem [de, en]-Paar des Modulkatalogs.
  var t = window.AnsibleI18n.t;
  var pick = window.AnsibleI18n.pick;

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
      name: t('default.newPlay'),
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
    play.name = t('default.firstPlay');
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

  // Fremde bzw. ältere Projektdaten auf das aktuelle Modell normalisieren,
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

  // Für Variablen wird der Typ erkannt: "false" muss als Boolean landen,
  // sonst wäre die Bedingung "when: meine_var" immer wahr. Werte mit
  // führender Null (z. B. 0644) bleiben absichtlich Strings.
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
  // entspricht der üblichen Schreibweise in Playbooks.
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
    out.name = trimmed(task.name) || t('default.unnamedTask');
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
    out.name = trimmed(play.name) || t('default.unnamedPlay');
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

  /* ------------------------------------------------------------ Prüfungen */

  function validate() {
    var issues = [];
    state.plays.forEach(function (play, playIndex) {
      var label = t('issue.playLabel', {
        n: playIndex + 1,
        name: trimmed(play.name) || t('issue.noName')
      });
      if (isBlank(play.hosts)) issues.push(t('issue.emptyHosts', { play: label }));
      if (isBlank(play.name)) issues.push(t('issue.playNoName', { play: label }));

      var handlerNames = play.handlers.map(function (handler) {
        return trimmed(handler.name);
      });
      handlerNames.forEach(function (name, index) {
        if (isBlank(name)) issues.push(t('issue.handlerNoName', { play: label, n: index + 1 }));
        else if (handlerNames.indexOf(name) !== index) {
          issues.push(t('issue.handlerDuplicate', { play: label, name: name }));
        }
      });

      play.tasks.concat(play.handlers).forEach(function (task) {
        if (task.enabled === false) return;
        var kind = t(task.kind === 'handler' ? 'issue.handlerWord' : 'issue.taskWord');
        var taskLabel = label + ' / ' + kind + ' "' + (trimmed(task.name) || t('issue.noName')) + '"';
        if (isBlank(task.name)) issues.push(t('issue.taskNoName', { task: taskLabel }));

        var mod = moduleOf(task);
        if (mod && mod.custom) {
          if (isBlank(task.customModule)) issues.push(t('issue.noModuleName', { task: taskLabel }));
        } else if (mod) {
          mod.fields.forEach(function (field) {
            if (!field.required) return;
            if (paramValue(field, task.params[field.key]) === undefined) {
              issues.push(t('issue.requiredEmpty', { task: taskLabel, field: pick(field.label) }));
            }
          });
        }

        cleanList(task.notify).forEach(function (name) {
          if (handlerNames.indexOf(name) === -1) {
            issues.push(t('issue.unknownHandler', { task: taskLabel, name: name }));
          }
        });
      });
    });
    return issues;
  }

  /* ------------------------------------------------------- Formular-Bausteine */

  // Die Erklärung steht bewusst ausserhalb des <label>: ein Klick innerhalb
  // eines Labels wandert sonst an das Eingabefeld weiter.
  function labelled(labelText, control, hint, why) {
    return el('div', { class: 'field' }, [
      el('label', { class: 'field-main' }, [
        el('span', { class: 'field-label', text: labelText }),
        control
      ]),
      hint ? el('span', { class: 'field-hint', text: hint }) : null,
      whyBlock(why)
    ]);
  }

  // "Wozu?" - aufklappbare Erklärung im Stil des k8s-wizard.
  function whyBlock(why) {
    var pair = typeof why === 'string' ? window.AnsibleWhy.get(why) : why;
    if (!pair) return null;
    var details = el('details', { class: 'why' }, [
      el('summary', { text: t('why.toggle') }),
      el('p', { text: pick(pair) })
    ]);
    if (explainAll) details.open = true;
    return details;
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
      { value: '', label: t('input.unset') },
      { value: 'true', label: 'true' },
      { value: 'false', label: 'false' }
    ], onChange);
  }

  function listInput(values, onChange, placeholder) {
    var area = el('textarea', { rows: 3, class: 'list-input' });
    area.value = (Array.isArray(values) ? values : []).join('\n');
    area.placeholder = placeholder
      ? placeholder + '\n' + t('input.onePerLine')
      : t('input.onePerLine');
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
        var keyInput = el('input', { type: 'text', value: pair[0] || '', placeholder: t('input.key') });
        var valInput = el('input', { type: 'text', value: pair[1] || '', placeholder: t('input.value') });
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
            title: t('input.removeRow'),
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
      }, [t('input.addEntry')]));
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
        var options = [{ value: '', label: t('input.default') }].concat(field.options.map(function (option) {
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
          moveButton(state.plays, playIndex, -1, t('tree.playUp')),
          moveButton(state.plays, playIndex, 1, t('tree.playDown')),
          el('button', {
            type: 'button',
            class: 'icon-btn danger',
            title: t('tree.playDelete'),
            onclick: function () {
              if (state.plays.length === 1) {
                alert(t('dialog.lastPlay'));
                return;
              }
              if (!confirm(t('dialog.deletePlay', { name: play.name || '' }))) return;
              state.plays.splice(playIndex, 1);
              state.selection = { playId: state.plays[0].id, itemId: null };
              render();
            }
          }, ['x'])
        ])
      ]);
      tree.appendChild(header);

      if (isActive) {
        tree.appendChild(renderBucket(play, 'tasks'));
        tree.appendChild(renderBucket(play, 'handlers'));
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
    }, [t('tree.addPlay')]));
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

  function renderBucket(play, bucket) {
    var items = play[bucket];
    var kind = bucket === 'handlers' ? 'handler' : 'task';
    var wrap = el('div', { class: 'tree-bucket' }, [
      el('div', {
        class: 'tree-bucket-title',
        text: t(kind === 'handler' ? 'tree.handlers' : 'tree.tasks', { n: items.length })
      })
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
          el('span', { class: 'tree-item-name', text: trimmed(item.name) || t('tree.unnamed') }),
          el('span', {
            class: 'tree-item-module',
            text: mod && mod.custom ? (item.customModule || t('tree.customModule')) : item.module
          })
        ]),
        el('div', { class: 'tree-item-actions' }, [
          el('button', {
            type: 'button',
            class: 'icon-btn',
            title: t(item.enabled === false ? 'tree.enable' : 'tree.disable'),
            onclick: function () {
              item.enabled = item.enabled === false;
              render();
            }
          }, [item.enabled === false ? '○' : '●']),
          moveButton(items, index, -1, t('tree.up')),
          moveButton(items, index, 1, t('tree.down')),
          el('button', {
            type: 'button',
            class: 'icon-btn',
            title: t('tree.duplicate'),
            onclick: function () {
              var copy = JSON.parse(JSON.stringify(item));
              copy.id = uid(kind);
              copy.name = item.name ? t('tree.copySuffix', { name: item.name }) : '';
              items.splice(index + 1, 0, copy);
              state.selection = { playId: play.id, itemId: copy.id };
              render();
            }
          }, ['⧉']),
          el('button', {
            type: 'button',
            class: 'icon-btn danger',
            title: t('tree.delete'),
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
    }, [t(kind === 'handler' ? 'tree.addHandler' : 'tree.addTask')]));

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
    editor.appendChild(el('h2', { text: t('editor.playSettings') }));

    editor.appendChild(el('div', { class: 'grid' }, [
      labelled(t('editor.name'), textInput(play.name, function (value) {
        play.name = value;
        touched();
        refreshTreeLabels();
      }, t('editor.namePlaceholderPlay')), null, 'play.name'),
      labelled(t('editor.hosts'), textInput(play.hosts, function (value) {
        play.hosts = value;
        touched();
        refreshTreeLabels();
      }, 'all, webservers'), t('editor.hostsHint'), 'play.hosts'),
      labelled(t('editor.remoteUser'), textInput(play.remote_user, function (value) {
        play.remote_user = value;
        touched();
      }, 'ansible'), null, 'play.remote_user'),
      labelled(t('editor.become'), boolInput(play.become, function (value) {
        play.become = value;
        touched();
      }), null, 'play.become'),
      labelled(t('editor.becomeUser'), textInput(play.become_user, function (value) {
        play.become_user = value;
        touched();
      }, 'root'), null, 'play.become_user'),
      labelled(t('editor.gatherFacts'), boolInput(play.gather_facts, function (value) {
        play.gather_facts = value;
        touched();
      }), t('editor.gatherFactsHint'), 'play.gather_facts'),
      labelled(t('editor.serial'), textInput(play.serial, function (value) {
        play.serial = value;
        touched();
      }, '1 / 25%'), t('editor.serialHint'), 'play.serial'),
      labelled(t('editor.strategy'), textInput(play.strategy, function (value) {
        play.strategy = value;
        touched();
      }, 'linear / free'), null, 'play.strategy')
    ]));

    editor.appendChild(section(t('editor.vars'), dictInput(play.vars, function (value) {
      play.vars = value;
      touched();
    }), false, 'play.vars'));

    editor.appendChild(el('div', { class: 'grid' }, [
      labelled(t('editor.varsFiles'), listInput(play.vars_files, function (value) {
        play.vars_files = value;
        touched();
      }, 'vars/main.yml'), null, 'play.vars_files'),
      labelled(t('editor.roles'), listInput(play.roles, function (value) {
        play.roles = value;
        touched();
      }, 'common'), null, 'play.roles'),
      labelled(t('editor.tags'), listInput(play.tags, function (value) {
        play.tags = value;
        touched();
      }, 'setup'), null, 'play.tags')
    ]));
  }

  function section(title, content, collapsed, why) {
    var details = el('details', { class: 'section' }, [
      el('summary', { text: title }),
      whyBlock(why),
      content
    ]);
    if (!collapsed) details.open = true;
    return details;
  }

  function renderTaskEditor(editor, task) {
    var play = activePlay();
    var isHandler = task.kind === 'handler';
    var mod = moduleOf(task);

    editor.appendChild(el('h2', { text: t(isHandler ? 'editor.editHandler' : 'editor.editTask') }));

    // Wird ein Handler umbenannt, ziehen die notify-Verweise im selben Play mit.
    var previousName = trimmed(task.name);
    editor.appendChild(labelled(t('editor.name'), textInput(task.name, function (value) {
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
    }, t(isHandler ? 'editor.namePlaceholderHandler' : 'editor.namePlaceholderTask')), null, 'task.name'));

    var moduleSelect = el('select', { class: 'module-select' });
    window.AnsibleModules.categories().forEach(function (category) {
      var group = el('optgroup', { label: t('category.' + category) });
      window.AnsibleModules.all.forEach(function (candidate) {
        if (candidate.category !== category) return;
        var opt = el('option', {
          value: candidate.name,
          text: pick(candidate.label) + (candidate.custom ? '' : '  -  ' + candidate.name)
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
    editor.appendChild(labelled(t('editor.module'), moduleSelect, mod ? pick(mod.doc) : '', 'task.module'));

    if (mod && mod.custom) {
      editor.appendChild(labelled(t('editor.moduleName'), textInput(task.customModule, function (value) {
        task.customModule = value;
        touched();
        refreshTreeLabels();
      }, 'community.general.timezone'), null, 'task.customModule'));
      editor.appendChild(section(t('editor.parameters'), dictInput(task.params.__custom_params, function (value) {
        task.params.__custom_params = value;
        touched();
      })));
    } else if (mod) {
      var fields = el('div', { class: 'grid' });
      mod.fields.forEach(function (field) {
        var control = fieldControl(field, task);
        var labelText = pick(field.label) + (field.required ? ' *' : '');
        var hint = field.key.indexOf('__') === 0 ? '' : field.key;
        var why = field.why || window.AnsibleWhy.lookup(mod.name, field.key);
        fields.appendChild(labelled(labelText, control, hint, why));
      });
      editor.appendChild(section(t('editor.moduleParameters'), fields));
    }

    /* --- Ablaufsteuerung --- */
    var flow = el('div', { class: 'grid' }, [
      labelled(t('editor.whenLabel'), textInput(task.when, function (value) {
        task.when = value;
        touched();
      }, 'ansible_os_family == "Debian"'), null, 'task.when'),
      labelled('register', textInput(task.register, function (value) {
        task.register = value;
        touched();
      }, 'result'), null, 'task.register'),
      labelled('loop', listInput(task.loop, function (value) {
        task.loop = value;
        touched();
      }, 'nginx'), null, 'task.loop'),
      labelled('loop_var', textInput(task.loop_var, function (value) {
        task.loop_var = value;
        touched();
      }, 'item'), null, 'task.loop_var'),
      labelled('changed_when', textInput(task.changed_when, function (value) {
        task.changed_when = value;
        touched();
      }, 'false'), null, 'task.changed_when'),
      labelled('failed_when', textInput(task.failed_when, function (value) {
        task.failed_when = value;
        touched();
      }, 'result.rc != 0'), null, 'task.failed_when'),
      labelled('until', textInput(task.until, function (value) {
        task.until = value;
        touched();
      }, 'result.status == 200'), null, 'task.until'),
      labelled('retries', textInput(task.retries, function (value) {
        task.retries = value;
        touched();
      }, '5'), null, 'task.retries'),
      labelled('delay', textInput(task.delay, function (value) {
        task.delay = value;
        touched();
      }, '10'), null, 'task.delay')
    ]);
    editor.appendChild(section(t('editor.flowControl'), flow, true));

    /* --- Ausführung --- */
    var execution = el('div', { class: 'grid' }, [
      labelled(t('editor.become'), boolInput(task.become, function (value) {
        task.become = value;
        touched();
      }), null, 'task.become'),
      labelled(t('editor.becomeUser'), textInput(task.become_user, function (value) {
        task.become_user = value;
        touched();
      }, 'root'), null, 'task.become_user'),
      labelled('ignore_errors', boolInput(task.ignore_errors, function (value) {
        task.ignore_errors = value;
        touched();
      }), null, 'task.ignore_errors'),
      labelled('run_once', boolInput(task.run_once, function (value) {
        task.run_once = value;
        touched();
      }), null, 'task.run_once'),
      labelled('no_log', boolInput(task.no_log, function (value) {
        task.no_log = value;
        touched();
      }), t('editor.noLogHint'), 'task.no_log'),
      labelled('delegate_to', textInput(task.delegate_to, function (value) {
        task.delegate_to = value;
        touched();
      }, 'localhost'), null, 'task.delegate_to'),
      labelled(t('editor.tags'), listInput(task.tags, function (value) {
        task.tags = value;
        touched();
      }, 'setup'), null, 'task.tags')
    ]);
    editor.appendChild(section(t('editor.execution'), execution, true));

    editor.appendChild(section(t('editor.taskVars'), dictInput(task.vars, function (value) {
      task.vars = value;
      touched();
    }), true, 'task.vars'));

    if (!isHandler) {
      editor.appendChild(section(t('editor.notify'), renderNotify(task, play), true, 'task.notify'));
    }
  }

  function renderNotify(task, play) {
    var wrap = el('div', { class: 'notify-list' });
    if (!play.handlers.length) {
      wrap.appendChild(el('p', {
        class: 'muted',
        text: t('editor.noHandlers')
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
      box.appendChild(el('span', { text: t('output.noIssues') }));
    } else {
      box.className = 'issues warn';
      box.appendChild(el('strong', { text: t('output.issueCount', { n: issues.length }) }));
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
    $('stats').textContent = t('output.stats', {
      plays: counts.plays,
      tasks: counts.tasks,
      handlers: counts.handlers,
      lines: yaml.split('\n').length
    });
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

  /* ------------------------------------------------------------- Sprache */

  // Setzt statische Texte, Dokumentsprache und Titel neu und zeichnet die
  // dynamischen Bereiche noch einmal - alles in der aktiven Sprache.
  function applyLanguage() {
    var lang = window.AnsibleI18n.lang;
    document.documentElement.setAttribute('lang', lang);
    document.title = t('app.title');

    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('app.metaDescription'));

    window.AnsibleI18n.applyStatic(document);

    window.AnsibleI18n.languages.forEach(function (code) {
      var button = $('lang-' + code);
      if (!button) return;
      var active = code === lang;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    updateExplainButton();
    render();
  }

  function updateExplainButton() {
    var button = $('btn-explain');
    if (!button) return;
    button.textContent = t('why.explainAll');
    button.setAttribute('title', t('why.explainTitle'));
    button.classList.toggle('active', explainAll);
    button.setAttribute('aria-pressed', explainAll ? 'true' : 'false');
  }

  function toggleExplain() {
    explainAll = !explainAll;
    try {
      localStorage.setItem(EXPLAIN_KEY, explainAll ? 'on' : 'off');
    } catch (err) {
      /* Speicher kann blockiert sein. */
    }
    updateExplainButton();
    renderEditor();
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
      button.textContent = t(ok ? 'toolbar.copied' : 'toolbar.copyFailed');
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
        alert(t('dialog.importFailed', { error: err.message }));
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
      play.name = t('tpl.web.play');
      play.hosts = 'webservers';
      play.become = 'true';
      play.vars = [['nginx_port', '80'], ['site_name', 'example.com']];
      play.tasks = [
        taskFrom({
          name: t('tpl.web.install'),
          module: 'ansible.builtin.apt',
          params: { name: ['nginx'], state: 'present', update_cache: 'true', cache_valid_time: '3600' }
        }),
        taskFrom({
          name: t('tpl.web.vhost'),
          module: 'ansible.builtin.template',
          params: { src: 'templates/site.conf.j2', dest: '/etc/nginx/conf.d/{{ site_name }}.conf', mode: '0644' },
          notify: [t('tpl.web.handler')]
        }),
        taskFrom({
          name: t('tpl.web.service'),
          module: 'ansible.builtin.service',
          params: { name: 'nginx', state: 'started', enabled: 'true' }
        }),
        taskFrom({
          name: t('tpl.web.firewall'),
          module: 'community.general.ufw',
          params: { rule: 'allow', port: '{{ nginx_port }}', proto: 'tcp' }
        })
      ];
      play.handlers = [
        taskFrom({
          kind: 'handler',
          name: t('tpl.web.handler'),
          module: 'ansible.builtin.service',
          params: { name: 'nginx', state: 'reloaded' }
        })
      ];
      return [play];
    },
    docker: function () {
      var play = newPlay();
      play.name = t('tpl.docker.play');
      play.hosts = 'docker';
      play.become = 'true';
      play.tasks = [
        taskFrom({
          name: t('tpl.docker.deps'),
          module: 'ansible.builtin.package',
          params: { name: ['docker.io', 'python3-docker'], state: 'present' }
        }),
        taskFrom({
          name: t('tpl.docker.service'),
          module: 'ansible.builtin.systemd_service',
          params: { name: 'docker', state: 'started', enabled: 'true' }
        }),
        taskFrom({
          name: t('tpl.docker.dir'),
          module: 'ansible.builtin.file',
          params: { path: '/srv/app', state: 'directory', mode: '0755' }
        }),
        taskFrom({
          name: t('tpl.docker.container'),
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
      play.name = t('tpl.base.play');
      play.hosts = 'all';
      play.become = 'true';
      play.vars = [['admin_user', 'deploy']];
      play.tasks = [
        taskFrom({
          name: t('tpl.base.packages'),
          module: 'ansible.builtin.package',
          params: { name: ['sudo', 'curl', 'vim', 'unattended-upgrades'], state: 'present' }
        }),
        taskFrom({
          name: t('tpl.base.user'),
          module: 'ansible.builtin.user',
          params: { name: '{{ admin_user }}', groups: ['sudo'], append: 'true', shell: '/bin/bash', create_home: 'true' }
        }),
        taskFrom({
          name: t('tpl.base.key'),
          module: 'ansible.posix.authorized_key',
          params: { user: '{{ admin_user }}', key: '{{ lookup("file", "~/.ssh/id_ed25519.pub") }}' }
        }),
        taskFrom({
          name: t('tpl.base.rootLogin'),
          module: 'ansible.builtin.lineinfile',
          params: {
            path: '/etc/ssh/sshd_config',
            regexp: '^#?PermitRootLogin',
            line: 'PermitRootLogin no',
            validate: '/usr/sbin/sshd -t -f %s'
          },
          notify: [t('tpl.base.handler')]
        }),
        taskFrom({
          name: t('tpl.base.password'),
          module: 'ansible.builtin.lineinfile',
          params: {
            path: '/etc/ssh/sshd_config',
            regexp: '^#?PasswordAuthentication',
            line: 'PasswordAuthentication no',
            validate: '/usr/sbin/sshd -t -f %s'
          },
          notify: [t('tpl.base.handler')]
        })
      ];
      play.handlers = [
        taskFrom({
          kind: 'handler',
          name: t('tpl.base.handler'),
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
    if (!confirm(t('dialog.loadTemplate'))) return;
    state.plays = factory();
    state.selection = { playId: state.plays[0].id, itemId: null };
    render();
  }

  /* ----------------------------------------------------------------- Setup */

  function init() {
    window.AnsibleI18n.init();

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
      if (!confirm(t('dialog.reset'))) return;
      state = newProject();
      $('filename').value = state.filename;
      render();
    });
    $('template-select').addEventListener('change', function (event) {
      var value = event.target.value;
      event.target.value = '';
      if (value) applyTemplate(value);
    });

    window.AnsibleI18n.languages.forEach(function (code) {
      var button = $('lang-' + code);
      if (button) {
        button.addEventListener('click', function () {
          window.AnsibleI18n.setLang(code);
        });
      }
    });
    window.AnsibleI18n.onChange(applyLanguage);

    try {
      explainAll = localStorage.getItem(EXPLAIN_KEY) === 'on';
    } catch (err) {
      explainAll = false;
    }
    var explainButton = $('btn-explain');
    if (explainButton) explainButton.addEventListener('click', toggleExplain);

    // Der Info-Bereich merkt sich, ob er zugeklappt wurde.
    var intro = $('intro');
    if (intro) {
      try {
        intro.open = localStorage.getItem(INTRO_KEY) !== 'closed';
      } catch (err) {
        intro.open = true;
      }
      intro.addEventListener('toggle', function () {
        try {
          localStorage.setItem(INTRO_KEY, intro.open ? 'open' : 'closed');
        } catch (err) {
          /* Speicher kann blockiert sein. */
        }
      });
    }
    var introHide = $('intro-hide');
    if (introHide && intro) {
      introHide.addEventListener('click', function () {
        intro.open = false;
      });
    }

    applyLanguage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
