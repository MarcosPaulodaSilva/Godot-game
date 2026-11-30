# Precedents: codex and readable combat

## Hades — Codex entries that grow with discovery

Supergiant's official Hades updates add Codex entries for regions, foes,
artifacts, and characters as the player discovers them. That supports a compact
travel journal whose chapters appear as the player encounters story beats; it
does not require a quest framework or a second encyclopaedia system.

Source: [Hades: The Nighty Night Update patch notes](https://www.supergiantgames.com/blog/hades-the-nighty-night-update-patch-notes/).

## Sekiro — attack and deflection as one readable exchange

FromSoftware's official Sekiro guidance describes attacking and deflecting as
the rhythm of sword combat: pressure the enemy, then deflect at the right time
to break posture. This is relevant to Projeto R's stamina combat and shared
attack/block input. The current Projeto R control mapping is Marcos's explicit
choice and remains authoritative over the reference's button layout.

Source: [Sekiro official combat and item guidance](https://www.sekiro.jp/news_detail_190326_01.html).

## Hades and the prior Projeto R build — ranged and area abilities

Supergiant's official Hades notes treat the Heart-Seeking Bow as a distinct
ranged weapon and tune its damage, recovery, and stagger separately from
melee. The earlier Projeto R v0.16.0 prototype already had a stamina-cost
bow shot and a stamina-cost Arcane Pulse that damages and pushes nearby foes
with a seven-second cooldown. These are direct mechanical precedents for Q
and R; the Godot implementation reuses the current Hitbox/Hurtbox combat path
instead of copying the prototype runtime.

Source: [Hades: The High Speed Update patch notes](https://www.supergiantgames.com/blog/hades-the-high-speed-update-patch-notes/). The internal prototype is preserved in the former local source repository under `repo_temp/builds/v0.16/projeto-r-v0.16.0-vadronia.html`; its behavior is summarized here because the standalone prototype is not part of the active Godot runtime.

## Application to the current slice

- Keep the ESC menu to a few destinations. Put controls inside Settings and
  keep combat prompts out of the persistent HUD.
- The travel book reports only events the current save has reached. It may
  explain established world facts but must not resolve open mysteries.
- Keep these abilities as two small actions in the existing combat core; do
  not create a general skill framework for them.
