// Krillion: admin form, plus the question parser and answer matcher the game also uses (krillion.js loads this file).
//
// data = {
//   questions: "Q: Name one of Santa's reindeer\n10: Rudolph\n15: Dasher, Dancer\n100: Donner | Donder\nNote: optional",
//   seconds?: "25" (0 = no timer), hint?, reveal?
// }
// "Q:" starts a question. Each "points: answers" line lists answers worth that many points (1–100),
// separated by commas. Use | between other spellings of the same answer. "Note:" is shown once answered.
(function () {
  // "The Muppet Christmas-Carol!" -> "muppetchristmascarol"
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
      .replace(/^(the|a|an) (?=.)/, '').replace(/ /g, '');
  }

  function parse(data) {
    var out = {questions: [], errors: {}}, q = null, seen, err = '';
    String((data && data.questions) || '').split(/\r?\n/).forEach(function (raw, i) {
      var line = raw.trim(), at = 'Line ' + (i + 1) + ': ', m;
      if (err || !line) return;
      if ((m = /^q\s*:\s*(.*)$/i.exec(line))) {
        if (!m[1]) { err = at + 'the question is blank.'; return; }
        q = {q: m[1], note: '', answers: []}; seen = {}; out.questions.push(q); return;
      }
      if (!q) { err = at + 'start with a question, like "Q: Name a reindeer".'; return; }
      if ((m = /^note\s*:\s*(.*)$/i.exec(line))) { q.note = m[1]; return; }
      m = /^(\d+)\s*:\s*(.+)$/.exec(line);
      if (!m) { err = at + 'use "Q: …", "Note: …" or "points: answer, answer".'; return; }
      var pts = +m[1];
      if (pts < 1 || pts > 100) { err = at + 'points must be from 1 to 100.'; return; }
      m[2].split(',').forEach(function (item) {
        var names = item.split('|').map(function (n) { return n.trim(); }).filter(Boolean);
        if (err || !names.length) return;
        var a = {name: names[0], points: pts, keys: []};
        names.forEach(function (n) {
          var k = norm(n);
          if (!k) err = at + '"' + n + '" needs at least one letter or number (A–Z, 0–9).';
          else if (seen[k] && seen[k] !== a) err = at + '"' + n + '" is listed twice for this question.';
          else if (!seen[k]) { seen[k] = a; a.keys.push(k); }
        });
        q.answers.push(a);
      });
    });
    if (!err && !out.questions.length) err = 'Add at least one question, starting "Q: ".';
    if (!err) out.questions.forEach(function (x) {
      if (!err && !x.answers.length) err = '"' + x.q + '" has no answers.';
    });
    if (err) out.errors.questions = err;

    var s = String((data && data.seconds) || '').trim();
    if (s && !(/^\d+$/.test(s) && (+s === 0 || (+s >= 5 && +s <= 300)))) out.errors.seconds = 'A number from 5 to 300, or 0 for no timer.';
    out.seconds = s ? +s : 25;
    return out;
  }

  // Edits between two strings (insert, delete, swap letter, swap neighbours).
  function distance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }

  function lookup(question, key) {
    var found = null;
    question.answers.forEach(function (a) {
      if (a.keys.some(function (k) { return k === key || k === key + 's' || k + 's' === key; })) found = found || a;
    });
    return found;
  }

  // The accepted answer for what was typed, or null. Forgives capitals, punctuation, "the", plurals,
  // words repeated from the question ("Jubilee line") and small typos in longer words.
  function match(question, typed) {
    var key = norm(typed);
    if (!key) return null;
    var hit = lookup(question, key);
    if (hit) return hit;

    var asked = {};
    question.q.toLowerCase().split(/[^a-z0-9]+/).forEach(function (w) {
      if (w.length > 2) asked[w] = asked[w.replace(/s$/, '')] = asked[w + 's'] = true;
    });
    var words = String(typed).trim().split(/\s+/);
    while (words.length > 1 && asked[words[0].toLowerCase()]) words.shift();
    while (words.length > 1 && asked[words[words.length - 1].toLowerCase()]) words.pop();
    hit = lookup(question, norm(words.join(' ')));
    if (hit) return hit;

    if (/\d/.test(key)) return null;
    var best = 9, tied = false;
    question.answers.forEach(function (a) {
      a.keys.forEach(function (k) {
        var allowed = k.length >= 10 ? 2 : k.length >= 5 ? 1 : 0;
        if (!allowed) return;
        var d = distance(key, k);
        if (d > allowed) return;
        if (d < best) { best = d; hit = a; tied = false; }
        else if (d === best && a !== hit) tied = true;
      });
    });
    return tied ? null : hit;
  }

  (window.GAME_FIELDS = window.GAME_FIELDS || {}).krillion = {
    parse: parse,
    match: match,
    fields: [
      {key: 'questions', label: 'Questions', type: 'textarea', rows: 18, required: true,
        placeholder: 'Q: Name one of Santa’s reindeer\n10: Rudolph\n30: Prancer, Comet\n100: Donner | Donder\nNote: Optional, shown once answered',
        help: '"Q:" starts a question (7 is the classic number). Then "points: answer, answer" lines, 1–100 points, rarer = more. Use | for other spellings of one answer. Only listed answers score.'},
      {key: 'seconds', label: 'Seconds per question', type: 'text', help: 'Default 25. Use 0 for no timer.'},
      {key: 'hint', label: 'Hint', type: 'text', help: 'Optional. Shown on the start screen.'},
      {key: 'reveal', label: 'Reveal note', type: 'textarea', help: 'Shown with the final score.'}
    ],
    validate: function (data) { return parse(data).errors; }
  };
})();
