// Admin portal form for Connections. Same shape as wordle.fields.js (fields + validate), but the
// game's data is nested (groups[4] of {name, words[4], note}), so this file also provides:
//   toForm(data)   -> flat {key: string} values for the fields below
//   fromForm(vals) -> the nested data object to save into days.js
// Words are entered comma-separated, one group per row. Groups go easiest (1) to hardest (4).
(function () {
  var fields = [{key: 'hint', label: 'Hint', type: 'text', help: 'Optional. Shown above the grid.'}];
  for (var i = 1; i <= 4; i++) {
    var lvl = ['easiest', 'medium', 'harder', 'hardest'][i - 1];
    fields.push(
      {key: 'g' + i + '_name', label: 'Group ' + i + ' name (' + lvl + ')', type: 'text', required: true},
      {key: 'g' + i + '_words', label: 'Group ' + i + ' words', type: 'text', required: true, help: '4 words, comma-separated.'},
      {key: 'g' + i + '_note', label: 'Group ' + i + ' note', type: 'text', help: 'Optional. Shown when this group is solved.'}
    );
  }
  fields.push({key: 'reveal', label: 'Reveal note', type: 'textarea', help: 'Shown when the game ends.'});

  function splitWords(s) {
    return String(s || '').split(',').map(function (w) { return w.trim(); }).filter(Boolean);
  }

  (window.GAME_FIELDS = window.GAME_FIELDS || {}).connections = {
    fields: fields,
    toForm: function (data) {
      var v = {hint: data.hint || '', reveal: data.reveal || ''};
      (data.groups || []).slice(0, 4).forEach(function (g, i) {
        v['g' + (i + 1) + '_name'] = g.name || '';
        v['g' + (i + 1) + '_words'] = (g.words || []).join(', ');
        v['g' + (i + 1) + '_note'] = g.note || '';
      });
      return v;
    },
    fromForm: function (v) {
      var data = {};
      var hint = String(v.hint || '').trim(), reveal = String(v.reveal || '').trim();
      if (hint) data.hint = hint;
      data.groups = [];
      for (var i = 1; i <= 4; i++) {
        var g = {name: String(v['g' + i + '_name'] || '').trim(), words: splitWords(v['g' + i + '_words'])};
        var note = String(v['g' + i + '_note'] || '').trim();
        if (note) g.note = note;
        data.groups.push(g);
      }
      if (reveal) data.reveal = reveal;
      return data;
    },
    // Takes the nested data (as saved in days.js); error keys match the form fields.
    validate: function (data) {
      var e = {}, seen = {}, groups = data.groups || [];
      for (var i = 1; i <= 4; i++) {
        var g = groups[i - 1] || {}, words = g.words || [];
        if (!String(g.name || '').trim()) e['g' + i + '_name'] = 'Give this group a name.';
        if (words.length !== 4) { e['g' + i + '_words'] = 'Needs exactly 4 words (has ' + words.length + ').'; continue; }
        words.forEach(function (w) {
          var k = String(w).trim().toUpperCase();
          if (!k) e['g' + i + '_words'] = 'One of the words is blank.';
          else if (seen[k]) e['g' + i + '_words'] = '"' + w + '" is also in group ' + seen[k] + '.';
          else seen[k] = i;
        });
      }
      return e;
    }
  };
})();
