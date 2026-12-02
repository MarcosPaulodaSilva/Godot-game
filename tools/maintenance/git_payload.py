"""Small GitHub connector helper: manifest, or chunk OID INDEX (18000 bytes)."""
import base64
import json
import subprocess
import sys


def git(*args):
    return subprocess.check_output(["git", *args])


if len(sys.argv) == 4 and sys.argv[1] == "chunk":
    raw = git("cat-file", "blob", sys.argv[2])
    offset = int(sys.argv[3]) * 18000
    print(base64.b64encode(raw[offset:offset + 18000]).decode("ascii"))
elif len(sys.argv) == 1 or sys.argv[1:] == ["manifest"]:
    rows = git("diff", "--cached", "--raw", "--no-renames", "--abbrev=40", "-z").decode("utf-8").split("\0")
    entries = []
    for index in range(0, len(rows) - 1, 2):
        _, mode, _, oid, status = rows[index].split()
        entry = {"path": rows[index + 1], "mode": "100644" if mode == "000000" else mode,
                 "sha": None if status == "D" else oid}
        if entry["sha"] is not None:
            entry["size"] = int(git("cat-file", "-s", oid))
        entries.append(entry)
    print(json.dumps(entries))
else:
    raise SystemExit("Usage: git_payload.py [manifest | chunk OID INDEX]")
