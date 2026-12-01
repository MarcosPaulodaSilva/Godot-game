"""Apply the building/castle pass to the existing sources. Run from the project root:

    python tools/art/apply_visual_pass.py

It is idempotent: edits already applied are skipped, and a missing anchor is reported
instead of guessed. Afterwards `python tools/art/draw_grunwald.py` (and draw_vadronia.py)
regenerate everything with the new buildings and castle.
"""
from pathlib import Path

EDITS = {
    "scenes/levels/capital_district.gd": [
        ('_prop("capital/castelo", Vector2(0, -188), 332, Vector2(255, 32))',
         '_prop("capital/castelo", Vector2(0, -190), 480, Vector2(430, 34))'),
        ('["hall",258,-181,117]', '["hall",305,-181,117]'),
        ('["guild",397,-196,120]', '["guild",420,-196,120]'),
        ('["store",526,-181,108]', '["store",538,-181,108]'),
        ('["flowers",-180,-211,27]', '["flowers",-205,-150,27]'),
        ('["flowers",173,-214,28]', '["flowers",205,-150,28]'),
        ('Vector2(-73,-178), Vector2(75,-178)', 'Vector2(-80,-150), Vector2(80,-150)'),
    ],
    "tools/art/draw_grunwald.py": [
        ('    for key in ROOFS:\n        save(house(key),f"world/{key}.png")',
         '    from draw_buildings import house as new_house\n    for key in ROOFS:\n        save(new_house(key),f"world/{key}.png")'),
    ],
    "tools/art/draw_vadronia.py": [
        ('    castle()\n    furniture()',
         '    castle()\n    from draw_buildings import castle as new_castle\n    new_castle().save(OUT / "castelo.png", optimize=True)\n    furniture()'),
    ],
}

for name, edits in EDITS.items():
    path = Path(name)
    if not path.exists():
        print(f"AUSENTE  {name}"); continue
    text = path.read_text(encoding="utf-8")
    for old, new in edits:
        if new in text:
            print(f"ja feito {name}: {old[:40]!r}")
        elif old in text:
            text = text.replace(old, new, 1)
            print(f"ok       {name}: {old[:40]!r}")
        else:
            print(f"NAO ACHEI {name}: {old[:40]!r}")
    path.write_text(text, encoding="utf-8", newline="\n")
