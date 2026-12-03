#!/usr/bin/env python3
"""Build the Design canvas files in project/ from src/.

Inlines the shared helmet, top bar and helper JS into every screen, writes one
thin wrapper artboard per extra frame (dark, mobile, variants) that mounts the
screen with <dc-import>, and writes project/canvas.json.

Run: python3 docs/design/mocks/build.py
"""
import json
import pathlib
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT / "project"

HELMET = (SRC / "_helmet.html").read_text()
TOPBAR = (SRC / "_topbar.html").read_text()
SHARED_JS = (SRC / "_shared.js").read_text()

STATES = {
    "Main": ["success", "loading", "empty", "no-results", "starred-empty", "error", "end-of-list",
             "tags-popover", "filters-sheet", "avatar-menu"],
    "Skill": ["success", "loading", "not-found", "no-usage-notes", "all-warnings", "ten-versions",
              "report-dialog", "report-sent"],
    "Publish": ["empty", "dragging", "reading", "passed-with-warnings", "failed", "uploading",
                "server-rejected", "success"],
}
EXTRA_PROPS = {
    "Skill": {
        "role": (["member", "owner", "maintainer", "admin"], "member"),
        "install": (["agent", "command", "zip", "copied", "copy-failed", "zero-agents", "all-agents", "token-shown"], "agent"),
    },
    "Publish": {
        "mode": (["new", "version"], "new"),
        "errors": (["content", "structure", "package"], "content"),
    },
}
DEFAULT_STATE = {"Main": "success", "Skill": "success", "Publish": "passed-with-warnings"}

# Rows of boards: (screen, title, [(file, base, theme, width, overrides)])
ROWS = [
    ("Catalog", "Main", [
        ("Main", "Catalog · desktop · light", "light", 1440, {}),
        ("Catalog-dark", "Catalog · desktop · dark", "dark", 1440, {}),
        ("Catalog-mobile", "Catalog · mobile · light", "light", 390, {}),
        ("Catalog-mobile-dark", "Catalog · mobile · dark", "dark", 390, {}),
    ]),
    ("Skill page + Install panel", "Skill", [
        ("Skill", "Skill page · desktop · light", "light", 1440, {}),
        ("Skill-dark", "Skill page · desktop · dark", "dark", 1440, {}),
        ("Skill-mobile", "Skill page · mobile · light", "light", 390, {}),
        ("Skill-mobile-dark", "Skill page · mobile · dark", "dark", 390, {}),
    ]),
    ("Publish", "Publish", [
        ("Publish", "Publish · new skill · desktop · light", "light", 1440, {}),
        ("Publish-version", "Publish · new version · desktop · light", "light", 1440, {"mode": "version"}),
        ("Publish-dark", "Publish · new skill · desktop · dark", "dark", 1440, {}),
        ("Publish-mobile", "Publish · new skill · mobile · light", "light", 390, {}),
        ("Publish-mobile-dark", "Publish · new skill · mobile · dark", "dark", 390, {}),
    ]),
]

HEIGHTS_FILE = ROOT / "heights.json"
HEIGHTS = json.loads(HEIGHTS_FILE.read_text()) if HEIGHTS_FILE.exists() else {}


def props_json(base, theme, width, height, overrides):
    props = {
        "theme": {"editor": "enum", "options": ["light", "dark"], "default": theme, "section": "Mock"},
        "state": {"editor": "enum", "options": STATES[base], "default": DEFAULT_STATE[base], "section": "Mock"},
    }
    for name, (options, default) in EXTRA_PROPS.get(base, {}).items():
        props[name] = {"editor": "enum", "options": options, "default": overrides.get(name, default), "section": "Mock"}
    props["$preview"] = {"width": width, "height": height}
    return json.dumps(props, ensure_ascii=False, separators=(",", ":"))


def wrapper(file, base, title, theme, width, height, overrides):
    names = ["theme", "state", *EXTRA_PROPS.get(base, {}).keys()]
    attrs = " ".join(f'{n}="{{{{{n}}}}}"' for n in names)
    defaults = {"theme": theme, "state": DEFAULT_STATE[base]}
    for n, (_, d) in EXTRA_PROPS.get(base, {}).items():
        defaults[n] = overrides.get(n, d)
    vals = ", ".join(f"{n}: this.props.{n} ?? '{defaults[n]}'" for n in names)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title} — Infinum Skills</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: 100%">
<dc-import name="{base}" {attrs} hint-size="100%,{height}px"></dc-import>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{props_json(base, theme, width, height, overrides)}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{ {vals} }};
  }}
}}
</script>
</body>
</html>
"""


def build():
    OUT.mkdir(exist_ok=True)
    for src in sorted(SRC.glob("*.dc.html")):
        text = src.read_text()
        text = text.replace("<!--SHARED-HELMET-->", HELMET).replace("<!--TOPBAR-->", TOPBAR).replace("/*SHARED-JS*/", SHARED_JS)
        (OUT / src.name).write_text(text)

    boards, order, notes = {}, [], {}
    y = 0
    for i, (row_title, base, frames) in enumerate(ROWS):
        x = 0
        row_h = 0
        notes[f"row{i}"] = {"x": 0, "y": y - 300, "text": row_title, "kind": "title1", "maxW": 4000}
        for file, title, theme, width, overrides in frames:
            h = HEIGHTS.get(file, 2000)
            path = f"{file}.dc.html"
            if file != base:
                (OUT / path).write_text(wrapper(file, base, title, theme, width, h, overrides))
            boards[path] = {"x": x, "y": y, "w": width, "h": h, "title": title, "expand": "fill", "is_interactive": True}
            order.append(path)
            x += width + 80
            row_h = max(row_h, h)
        y += row_h + 120 + 300
    notes["howto"] = {
        "x": -560, "y": -300, "w": 440, "size": "m", "fill": "gray",
        "text": "Every frame has Tweaks: theme, state, and per screen role / install tab (Skill) or mode / error set (Publish). "
                "Frames are clickable in Play. Toasts, dialogs and sheets are drawn inside the first viewport "
                "(900 px desktop, 844 px mobile) so they show on a tall frame. Token values are provisional until mapped to the Infinum Design system.",
    }
    canvas = {
        "v": 3,
        "createdOnFiles": {"v": 1, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")},
        "title": "Skills Marketplace",
        "launch": {"view": "canvas"},
        "pages": [],
        "boards": boards,
        "order": order,
        "notes": notes,
        "designSystems": [],
    }
    (OUT / "canvas.json").write_text(json.dumps(canvas, ensure_ascii=False, indent=2) + "\n")
    print(f"built {len(order)} boards into {OUT}")


if __name__ == "__main__":
    build()
