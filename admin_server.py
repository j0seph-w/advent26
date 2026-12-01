#!/usr/bin/env python3
"""Local dev server for the advent site, plus the admin portal's save endpoint.

Run:  python3 admin_server.py [port]      (default: $PORT, else 8137)
Site:  http://localhost:8137/
Admin: http://localhost:8137/admin.html

Listens on 127.0.0.1 only. Standard library only.
"""
import http.server
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
DAYS_FILE = os.path.join(ROOT, "days.js")
GAMES_DIR = os.path.join(ROOT, "games")
TYPE_RE = re.compile(r"^[a-z0-9_]+$")
ALLOWED_HOSTS = {"localhost", "127.0.0.1", "[::1]"}

HEADER = """// One entry per day. type = file name in /games. data = what that game needs.
// Written by the admin portal (admin.html). Hand edits are fine; the admin rewrites this file on save
// and keeps the previous version in days.js.bak.
window.DAYS = [
"""


def validate_days(days):
    if not isinstance(days, list):
        raise ValueError("expected a list of days")
    seen = set()
    clean = []
    for d in days:
        if not isinstance(d, dict):
            raise ValueError("each day must be an object")
        n = d.get("day")
        if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= 24:
            raise ValueError("day must be a whole number from 1 to 24")
        if n in seen:
            raise ValueError("day %d appears twice" % n)
        seen.add(n)
        t = d.get("type")
        if not isinstance(t, str) or not TYPE_RE.match(t):
            raise ValueError("day %d: type must be lowercase letters, digits or _" % n)
        if not isinstance(d.get("title", ""), str):
            raise ValueError("day %d: title must be text" % n)
        if "data" in d and not isinstance(d["data"], dict):
            raise ValueError("day %d: data must be an object" % n)
        clean.append(d)
    clean.sort(key=lambda d: d["day"])
    return clean


def render_days(days):
    lines = []
    for d in days:
        # Keep day/type/title first for readability, then anything else (data, future keys).
        ordered = {k: d[k] for k in ("day", "type", "title") if k in d}
        ordered.update({k: v for k, v in d.items() if k not in ordered})
        lines.append("  " + json.dumps(ordered, ensure_ascii=False))
    return HEADER + ",\n".join(lines) + "\n];\n"


def list_games():
    games = []
    for name in sorted(os.listdir(GAMES_DIR)):
        m = re.match(r"^([a-z0-9_]+)\.js$", name)
        if m:
            t = m.group(1)
            games.append({"type": t, "fields": os.path.exists(os.path.join(GAMES_DIR, t + ".fields.js"))})
    return games


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        # Never cache while building, so the site always shows the latest days.js.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def local_request(self):
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
        return host in ALLOWED_HOSTS

    def do_GET(self):
        if self.path.split("?")[0] == "/api/games":
            if not self.local_request():
                return self.send_json(403, {"error": "forbidden"})
            return self.send_json(200, list_games())
        return super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] != "/api/days":
            return self.send_json(404, {"error": "not found"})
        # JSON content type means a cross-site page can't post here without a CORS preflight,
        # which this server never approves.
        if not self.local_request() or not (self.headers.get("Content-Type") or "").startswith("application/json"):
            return self.send_json(403, {"error": "forbidden"})
        try:
            length = int(self.headers.get("Content-Length") or 0)
            days = validate_days(json.loads(self.rfile.read(length) or b"null"))
        except (ValueError, json.JSONDecodeError) as e:
            return self.send_json(400, {"error": str(e)})
        if os.path.exists(DAYS_FILE):
            shutil.copy2(DAYS_FILE, DAYS_FILE + ".bak")
        fd, tmp = tempfile.mkstemp(dir=ROOT, suffix=".tmp")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(render_days(days))
        os.replace(tmp, DAYS_FILE)
        return self.send_json(200, {"ok": True, "count": len(days)})


if __name__ == "__main__":
    port = int(sys.argv[1] if len(sys.argv) > 1 else os.environ.get("PORT") or 8137)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print("Advent site:  http://localhost:%d/" % port)
    print("Admin portal: http://localhost:%d/admin.html" % port, flush=True)
    server.serve_forever()
