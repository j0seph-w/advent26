// Admin portal form for TimeGuessr. All values are saved as text; timeguessr.js parses them.
(window.GAME_FIELDS = window.GAME_FIELDS || {}).timeguessr = {
  fields: [
    {key: 'image', label: 'Photo', type: 'text', required: true, help: 'A path in this site (e.g. images/day3.png) or a full https:// link.'},
    {key: 'location', label: 'Answer location', type: 'text', required: true, help: 'Latitude, longitude, e.g. 51.5007, -0.1246 (right-click a spot in Google Maps to copy it).'},
    {key: 'year', label: 'Answer year', type: 'text', required: true, help: 'e.g. 1962'},
    {key: 'place', label: 'Place name', type: 'text', help: 'Shown with the answer, e.g. "Main Street, Smalltown, Ohio".'},
    {key: 'minYear', label: 'Slider start year', type: 'text', help: 'Default 1900.'},
    {key: 'maxYear', label: 'Slider end year', type: 'text', help: 'Default 2026.'},
    {key: 'hint', label: 'Hint', type: 'text', help: 'Optional. Shown above the photo.'},
    {key: 'reveal', label: 'Reveal note', type: 'textarea', help: 'Shown when the game ends.'}
  ],
  validate: function (data) {
    var e = {}, m = String(data.location || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180) e.location = 'Use "latitude, longitude", e.g. 51.5007, -0.1246.';
    var y = +data.year, lo = +(data.minYear || 1900), hi = +(data.maxYear || 2026);
    if (!/^\s*\d{3,4}\s*$/.test(String(data.year || ''))) e.year = 'A 3–4 digit year.';
    else if (y < lo || y > hi) e.year = 'Must be between the slider start and end years (' + lo + '–' + hi + ').';
    if (data.minYear && !/^\s*\d{3,4}\s*$/.test(data.minYear)) e.minYear = 'A 3–4 digit year.';
    if (data.maxYear && !/^\s*\d{3,4}\s*$/.test(data.maxYear)) e.maxYear = 'A 3–4 digit year.';
    if (!e.minYear && !e.maxYear && lo >= hi) e.maxYear = 'Must be after the start year.';
    return e;
  }
};
