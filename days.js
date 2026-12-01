// One entry per day. type = file name in /games. data = what that game needs.
// Written by the admin portal (admin.html). Hand edits are fine; the admin rewrites this file on save
// and keeps the previous version in days.js.bak.
window.DAYS = [
  {"day": 1, "type": "wordle", "title": "WORDLE", "data": {"answer": "ADVENT", "reveal": "It's going to be a long 24 days! xx"}},
  {"day": 2, "type": "wordle", "title": "Wordle", "data": {"answer": "PLACES", "hint": "Replace me", "reveal": "Day 2 note."}},
  {"day": 3, "type": "connections", "title": "Connections", "data": {"groups": [{"name": "Christmas trees", "words": ["FIR", "SPRUCE", "PINE", "CEDAR"], "note": "Placeholder note for group 1."}, {"name": "Reindeer", "words": ["DASHER", "COMET", "CUPID", "VIXEN"]}, {"name": "Things that are wrapped", "words": ["PRESENT", "BURRITO", "MUMMY", "SCARF"]}, {"name": "___ cake", "words": ["CUP", "PAN", "CHEESE", "SPONGE"]}], "g1_name": "beings with k", "g1_words": "k, kk, kkk, kkkk", "g2_name": "I", "g2_words": "I, ii, iii, iiii", "g3_name": "r", "g3_words": "r, rr, rrr, rrrr", "g4_name": "a", "g4_words": "a, aa, aaa, aaaa"}},
  {"day": 4, "type": "crossword", "title": "Mini crossword", "data": {"hint": "PLACEHOLDER: replace this puzzle with your own", "grid": "#SHED\nSTOVE\nEATEN\nAGENT\nMELT#", "across": "1. Garden hut where the sledge lives\n5. Where the sprouts get boiled\n6. Like every mince pie by Boxing Day\n7. Secret ___ (Bond's job)\n8. What snowmen do in a thaw", "down": "1. Where the nativity play happens\n2. Inn, only bigger\n3. Big occasion\n4. Mark on a car bumper\n5. Line of stitching on a stocking", "reveal": "PLACEHOLDER: personal note for day 4."}},
  {"day": 5, "type": "krillion", "title": "Krillion"},
  {"day": 6, "type": "timeguessr", "title": "TimeGuessr"},
  {"day": 7, "type": "shrimply", "title": "Shrimply"},
  {"day": 24, "type": "connections", "title": "Connections (finale)", "data": {"hint": "PLACEHOLDER: replace these groups with your own", "groups": [{"name": "Snow ___", "words": ["MAN", "BALL", "FLAKE", "DRIFT"]}, {"name": "Things on a Christmas table", "words": ["CRACKER", "GRAVY", "CANDLE", "STUFFING"]}, {"name": "Bells", "words": ["JINGLE", "SLEIGH", "DOOR", "BLUE"]}, {"name": "Hidden numbers", "words": ["OFTEN", "WEIGHT", "PHONE", "STONE"], "note": "oFTEN has TEN, wEIGHT has EIGHT…"}], "reveal": "PLACEHOLDER: personal note for the finale."}}
];
