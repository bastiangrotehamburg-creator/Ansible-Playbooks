/*
 * Minimaler YAML-Serializer fuer Ansible-Playbooks.
 * Erzeugt Ausgabe im ueblichen Ansible-Stil (2 Leerzeichen Einrueckung,
 * eingerueckte Sequenzen, Block-Skalare fuer mehrzeilige Strings).
 */
(function (global) {
  'use strict';

  // Woerter, die YAML als Boolean/Null interpretieren wuerde und die deshalb
  // als String immer in Anfuehrungszeichen muessen.
  var RESERVED = /^(y|Y|yes|Yes|YES|n|N|no|No|NO|true|True|TRUE|false|False|FALSE|on|On|ON|off|Off|OFF|null|Null|NULL|~)$/;
  var NUMERIC = /^[-+]?(\.\d+|\d+(\.\d*)?)([eE][-+]?\d+)?$/;
  var SEXAGESIMAL = /^[-+]?\d+(:\d\d)+(\.\d*)?$/; // 12:30 wird sonst zur Zahl
  var INDICATORS = /^[-?:,\[\]{}#&*!|>'"%@`]/;

  function isScalar(v) {
    return v === null || typeof v !== 'object';
  }

  function hasControlChars(s) {
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 9 || c === 13 || c < 32 || c === 127) return true;
    }
    return false;
  }

  function needsQuotes(s) {
    if (s === '') return true;
    if (RESERVED.test(s)) return true;
    if (NUMERIC.test(s)) return true;
    if (SEXAGESIMAL.test(s)) return true;
    if (INDICATORS.test(s)) return true;
    if (/^\s|\s$/.test(s)) return true;
    if (s.indexOf(': ') !== -1 || /:$/.test(s)) return true;
    if (s.indexOf(' #') !== -1) return true;
    if (hasControlChars(s)) return true;
    return false;
  }

  function quote(s) {
    return '"' + s
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t') + '"';
  }

  // Mehrzeilige Strings werden als Block-Skalar ausgegeben, solange keine
  // Zeile fuehrende/abschliessende Leerzeichen oder Tabs enthaelt.
  function canUseBlock(s) {
    if (s.indexOf('\n') === -1) return false;
    if (/\r|\t/.test(s)) return false;
    var lines = s.replace(/\n+$/, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      if (/\s$/.test(lines[i])) return false;
      if (i === 0 && /^\s/.test(lines[i])) return false;
    }
    return true;
  }

  function formatBlock(s, indent) {
    var pad = new Array(indent + 1).join(' ');
    var trailing = /\n$/.test(s);
    var body = s.replace(/\n+$/, '');
    var header = trailing ? '|' : '|-';
    var lines = body.split('\n').map(function (l) {
      return l === '' ? '' : pad + l;
    });
    return header + '\n' + lines.join('\n');
  }

  function formatScalar(v, indent) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') {
      if (!isFinite(v)) return quote(String(v));
      return String(v);
    }
    var s = String(v);
    if (s.indexOf('\n') !== -1) {
      if (canUseBlock(s)) return formatBlock(s, indent);
      return quote(s);
    }
    return needsQuotes(s) ? quote(s) : s;
  }

  function formatKey(k) {
    var s = String(k);
    return needsQuotes(s) || s.indexOf('\n') !== -1 ? quote(s) : s;
  }

  function isEmptyValue(v) {
    if (v === undefined) return true;
    if (v === null) return true;
    if (typeof v === 'string' && v === '') return true;
    return false;
  }

  function dumpMapping(obj, indent) {
    var pad = new Array(indent + 1).join(' ');
    var out = '';
    Object.keys(obj).forEach(function (k) {
      var v = obj[k];
      if (isEmptyValue(v)) return;
      var key = formatKey(k);
      if (isScalar(v)) {
        out += pad + key + ': ' + formatScalar(v, indent + 2) + '\n';
      } else if (Array.isArray(v)) {
        if (v.length === 0) {
          out += pad + key + ': []\n';
        } else {
          out += pad + key + ':\n' + dumpSequence(v, indent + 2);
        }
      } else {
        var keys = Object.keys(v).filter(function (ck) {
          return !isEmptyValue(v[ck]);
        });
        if (keys.length === 0) {
          out += pad + key + ': {}\n';
        } else {
          out += pad + key + ':\n' + dumpMapping(v, indent + 2);
        }
      }
    });
    return out;
  }

  function dumpSequence(arr, indent) {
    var pad = new Array(indent + 1).join(' ');
    var out = '';
    arr.forEach(function (item) {
      if (isScalar(item)) {
        out += pad + '- ' + formatScalar(item, indent + 2) + '\n';
      } else if (Array.isArray(item)) {
        if (item.length === 0) {
          out += pad + '- []\n';
        } else {
          out += pad + '-\n' + dumpSequence(item, indent + 2);
        }
      } else {
        var body = dumpMapping(item, indent + 2);
        if (body === '') {
          out += pad + '- {}\n';
        } else {
          // Erste Zeile bekommt statt der Einrueckung den Listenstrich.
          out += pad + '- ' + body.slice(indent + 2);
        }
      }
    });
    return out;
  }

  function dump(value) {
    if (Array.isArray(value)) return dumpSequence(value, 0);
    if (value && typeof value === 'object') return dumpMapping(value, 0);
    return formatScalar(value, 0) + '\n';
  }

  var api = {
    dump: dump,
    formatScalar: formatScalar,
    needsQuotes: needsQuotes
  };

  global.AnsibleYaml = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
