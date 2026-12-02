# Earlier Project R references

The following materials were carried into this repository to preserve useful
world, character, design, and visual information from the two prior project
lines. They are references; the Godot `docs/project-state/PROJECT_STATE.md`
remains the record of what currently exists in this game.

## Unity design repository

`unity-design/` contains the prior project's design documents, including its
vision, content rules, decisions, architecture, roadmap, contracts, and the
0.16.1 state/prompt snapshots. Use these for lore and intent, not as executable
implementation instructions where they conflict with Godot's current state.

## Earlier Godot repository

`godot-art-reference/` contains the earlier Godot README, project state, and
visual reference images for the protagonist, village NPCs, and Morigan castle.
The images are reference captures/assets from that prototype, not screenshots
of the current Godot-game build and not integrated game art.

The same snapshot also preserves the full [world/lore bible](previous-godot/docs/lore/biblia-historia-mundo-lore-projeto-r.txt),
[pre-production bible](previous-godot/docs/design/biblia-projeto-r-pre-producao-unity-pos-auditoria.txt),
[original super-prompt](previous-godot/docs/prompts/super-master-prompt-projeto-r-base-v0.15-cloud.txt),
README, build notes, audit reports, and project-state snapshots. The Unity
branch's planning documents, README, agent instructions, and 0.16.1 snapshot
are preserved in `unity-design/`.

## Character images and music

- [Visual reference index](CHARACTER_VISUAL_INDEX.md) links each copied
  protagonist, village-NPC, and castle reference. The source did not reliably
  identify each numbered village image, so identities are not guessed.
- `music/` contains six original tracks and `.gdignore` keeps Godot from
  importing them as project audio. Their purpose and source hashes are in
  [previous-godot/assets/music/](previous-godot/assets/music/README.md).
- The full lore and project history remain available in the copied documents;
  the summarized canon is in [`../world/WORLD_AND_CAST_REFERENCE.md`](../world/WORLD_AND_CAST_REFERENCE.md).

## Current summarized canon

See [`../world/WORLD_AND_CAST_REFERENCE.md`](../world/WORLD_AND_CAST_REFERENCE.md)
for the cross-project summary and open questions. If a copied file conflicts
with `AGENTS.md`, the current project's canon rules take precedence.
