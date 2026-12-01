// Crossword: admin form, plus the puzzle parser the game itself also uses (crossword.js loads this file).
//
// data = {
//   grid:   "SHED#\nSTOVE\n..."  one row per line, letters A–Z, # (or .) for a black square. 3–11 squares each way.
//   across: "1. Clue\n5. Clue"  one clue per line, starting with its number ("1.", "1)", "1:" or just "1").
//   down:   same as across.
//   hint?, reveal?
// }
// Clue numbers come from the grid (standard numbering: left to right, top to bottom), so you only
// write the grid and the clue text. Validation tells you which numbers it expects.
(function () {
  var MIN = 3, MAX = 11;

  function parseClues(text, label) {
    var map = {}, err = '';
    String(text || '').split(/\r?\n/).forEach(function (line) {
      if (err || !line.trim()) return;
      var m = /^\s*(\d+)\s*[.):\-–]?\s*(.*)$/.exec(line);
      if (!m) { err = '"' + line.trim().slice(0, 30) + '" needs to start with its clue number, like "1. ' + line.trim().slice(0, 12) + '…".'; return; }
      var n = +m[1], t = m[2].trim();
      if (!t) err = label + ' clue ' + n + ' is blank.';
      else if (map[n]) err = 'There are two ' + label + ' clues numbered ' + n + '.';
      else map[n] = t;
    });
    return {map: map, err: err};
  }

  // Returns {rows, cols, sol:[letter|null], nums:[n|0], words:[{dir,num,cells,clue}], errors:{grid?,across?,down?}}
  function parse(data) {
    data = data || {};
    var out = {rows: 0, cols: 0, sol: [], nums: [], words: [], errors: {}}, e = out.errors;
    var lines = String(data.grid || '').split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, '').toUpperCase(); }).filter(Boolean);
    if (!lines.length) { e.grid = 'Type the filled-in grid: one row per line, # for black squares.'; return out; }
    for (var i = 0; i < lines.length; i++) {
      var bad = /[^A-Z#.]/.exec(lines[i]);
      if (bad) { e.grid = 'Row ' + (i + 1) + ' has "' + bad[0] + '". Use letters A–Z, and # for black squares.'; return out; }
      if (lines[i].length !== lines[0].length) { e.grid = 'Row ' + (i + 1) + ' has ' + lines[i].length + ' squares but row 1 has ' + lines[0].length + '. Every row must be the same length.'; return out; }
    }
    var R = lines.length, C = lines[0].length;
    if (R < MIN || C < MIN || R > MAX || C > MAX) { e.grid = 'The grid is ' + C + ' wide × ' + R + ' tall; it must be between ' + MIN + ' and ' + MAX + ' each way.'; return out; }
    out.rows = R; out.cols = C;
    lines.join('').split('').forEach(function (ch) { out.sol.push(/[A-Z]/.test(ch) ? ch : null); });
    var sol = out.sol;
    function white(r, c) { return r >= 0 && c >= 0 && r < R && c < C && sol[r * C + c] !== null; }

    var n = 0, inWord = [];
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var idx = r * C + c; out.nums[idx] = 0;
      if (!white(r, c)) continue;
      var a = !white(r, c - 1) && white(r, c + 1), d = !white(r - 1, c) && white(r + 1, c);
      if (!a && !d) continue;
      out.nums[idx] = ++n;
      [[a, 'across', 0, 1], [d, 'down', 1, 0]].forEach(function (s) {
        if (!s[0]) return;
        var cells = [];
        for (var rr = r, cc = c; white(rr, cc); rr += s[2], cc += s[3]) { cells.push(rr * C + cc); inWord[rr * C + cc] = true; }
        out.words.push({dir: s[1], num: n, cells: cells, answer: cells.map(function (k) { return sol[k]; }).join('')});
      });
    }
    for (var k = 0; k < sol.length; k++) if (sol[k] && !inWord[k]) {
      e.grid = 'The square at row ' + (Math.floor(k / C) + 1) + ', column ' + (k % C + 1) + ' isn’t part of any answer (answers need 2+ letters).';
      return out;
    }

    ['across', 'down'].forEach(function (dir) {
      var p = parseClues(data[dir], dir === 'across' ? 'Across' : 'Down');
      if (p.err) { e[dir] = p.err; return; }
      var want = out.words.filter(function (w) { return w.dir === dir; }), nums = want.map(function (w) { return w.num; });
      var missing = nums.filter(function (x) { return !p.map[x]; });
      var extra = Object.keys(p.map).map(Number).filter(function (x) { return nums.indexOf(x) < 0; });
      var label = dir === 'across' ? 'Across' : 'Down';
      if (missing.length || extra.length) {
        e[dir] = (missing.length ? 'Missing ' + label + ' clue' + (missing.length > 1 ? 's' : '') + ' for ' + missing.join(', ') + '. ' : '') +
          (extra.length ? 'The grid has no ' + extra.join(', ') + ' ' + label + '. ' : '') +
          'The grid’s ' + label + ' numbers are: ' + want.map(function (w) { return w.num + ' (' + w.answer + ')'; }).join(', ') + '.';
      }
      want.forEach(function (w) { w.clue = p.map[w.num] || ''; });
    });
    return out;
  }

  (window.GAME_FIELDS = window.GAME_FIELDS || {}).crossword = {
    parse: parse,
    fields: [
      {key: 'grid', label: 'Grid', type: 'textarea', upper: true, required: true,
        help: 'The filled-in answers, one row per line. Use # for black squares. From 3×3 up to 11×11. Clue numbers are worked out from this.'},
      {key: 'across', label: 'Across clues', type: 'textarea', required: true, help: 'One per line, starting with its number, e.g. "1. Garden hut".'},
      {key: 'down', label: 'Down clues', type: 'textarea', required: true, help: 'Same format as Across. Save once to see which numbers the grid expects.'},
      {key: 'hint', label: 'Hint', type: 'text', help: 'Optional. Shown above the grid.'},
      {key: 'reveal', label: 'Reveal note', type: 'textarea', help: 'Shown when the puzzle is solved.'}
    ],
    validate: function (data) { return parse(data).errors; }
  };
})();
