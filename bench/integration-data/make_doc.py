#!/usr/bin/env python3
# make_doc.py ANALYSIS_DIR HEAD.md CHANGES.md OUT : INTEGRATION.md = head (summary and method) + the
# generated tables (tables.md, split at its ### sections) + the change list.
import os, sys

an, head, changes, out = sys.argv[1:5]
t = open(os.path.join(an, "tables.md")).read()
secs = {}
for part in t.split("\n### ")[0:]:
    part = part.lstrip("# ")
    title, _, body = part.partition("\n")
    secs[title.strip()] = body.strip("\n")
h = open(head).read()
for k, v in secs.items():
    h = h.replace("{{" + k + "}}", v)
missing = [k for k in secs if "{{" + k + "}}" not in open(head).read()]
if missing:
    print("tables not placed:", missing)
open(out, "w").write(h.rstrip("\n") + "\n\n" + open(changes).read())
