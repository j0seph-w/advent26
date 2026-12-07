# Advent 2026
Static site, no build step.

Run locally: `cd /Users/joseph/advent && python3 admin_server.py`, then open http://localhost:8137
(or just double-click index.html). Add `?unlock=all` to the URL to open every door while building.
Set each day's game at http://localhost:8137/admin.html (saves to `days.js`, previous version in `days.js.bak`), or edit `days.js` by hand; add a game type by creating `games/<type>.js` that sets `window.startGame(root,data)`.
To give a game a settings form in the admin, add `games/<type>.fields.js` (see `games/wordle.fields.js`).

Krillion days: "Q:" starts each question, then "points: answer, answer" lines (rarer = more points, `|` between spellings of one answer).
Only listed answers score, so list generously.
