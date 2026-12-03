"""Exports the Grünwald layout (from the old Godot project) to JSON for the new engine.
Usage: python tools/export_layout.py <path-to-old-project>/tools/art  game/data/grunwald.json
After the migration this file is the source of truth; edit the JSON directly."""
import json, sys
sys.path.insert(0, sys.argv[1])
import grunwald_layout as L
data = {
    "ground": "grunwald_ground", "size": [1280, 720],
    "structures": [{"id": n, "sprite": k, "x": x, "y": y, "w": w, "foot": list(fp) if fp else None} for n, k, x, y, w, fp in L.STRUCTURES],
    "trees": [{"id": n, "sprite": k, "x": x, "y": y, "w": w} for n, k, x, y, w in L.trees()],
    "decor": [{"sprite": k, "x": x, "y": y, "w": w} for k, x, y, w in L.DECOR],
    "props": [{"sprite": k, "x": x, "y": y, "w": w} for k, x, y, w in L.STORY_PROPS],
}
json.dump(data, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in data.items() if isinstance(v, list)})
