// Admin portal form for Wordle. Each game that has settings gets a <type>.fields.js like this.
// fields: key = name in the day's data; type = text | textarea; upper = force capitals.
// validate(data) returns {key: 'error message'} for anything wrong (empty object = all good).
// (No word-list check: wordle.js always accepts the answer as a guess.)
(window.GAME_FIELDS = window.GAME_FIELDS || {}).wordle = {
  fields: [
    {key: 'answer', label: 'Answer', type: 'text', upper: true, required: true, help: 'Exactly 6 letters.'},
    {key: 'hint', label: 'Hint', type: 'text', help: 'Shown above the board.'},
    {key: 'reveal', label: 'Reveal note', type: 'textarea', help: 'Shown when the game ends.'}
  ],
  validate: function (data) {
    var e = {};
    if (!/^[A-Z]{6}$/.test(String(data.answer || '').toUpperCase())) e.answer = 'Must be exactly 6 letters (A–Z).';
    return e;
  }
};
