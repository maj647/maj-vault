#!/usr/bin/env python3
"""Stamp cache-busting versions before publishing.

Every local file a page loads gets ?v=<first 8 of its sha1>, and both service workers get a new
cache name, so phones pick up the new code on their next open. Run from the repo root:

    python3 tools/release.py && git commit -am "..." && git push

Copyright (c) 2026 Adil Majarali.
"""
import hashlib
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html", "clients/index.html"]
WORKERS = ["sw.js", "clients/sw.js"]


def sha(path, n=8):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:n]


def stamp_page(page):
    base = os.path.dirname(os.path.join(ROOT, page))
    with open(os.path.join(ROOT, page)) as f:
        html = f.read()

    def repl(m):
        attr, url = m.group(1), m.group(2)
        path = os.path.normpath(os.path.join(base, url))
        return f'{attr}="{url}?v={sha(path)}"' if os.path.exists(path) else m.group(0)

    html = re.sub(r'(src|href|data-src)="([^"?:#]+\.(?:js|css))\?v=[0-9a-f]+"', repl, html)
    with open(os.path.join(ROOT, page), "w") as f:
        f.write(html)


def main():
    for p in PAGES:
        stamp_page(p)
    everything = hashlib.sha1()
    for dirpath, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d != "tools")
        for name in sorted(files):
            if name.endswith((".js", ".css", ".html")) and name != "sw.js":
                with open(os.path.join(dirpath, name), "rb") as f:
                    everything.update(f.read())
    version = everything.hexdigest()[:10]
    for w in WORKERS:
        path = os.path.join(ROOT, w)
        with open(path) as f:
            src = f.read()
        src = re.sub(r"(mv-c?shell-)[0-9a-f]{10}", lambda m: m.group(1) + version, src)
        with open(path, "w") as f:
            f.write(src)
    print("version", version)


if __name__ == "__main__":
    main()
