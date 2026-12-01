# World and cast reference — Projeto R

This document consolidates canon and story context from the earlier Project R
repositories for use by the Godot project. It is a reference, not a claim that
all of this content is already playable. The current Godot campaign reaches
Grünwald, the Cripta do Marco Partido, the capital Vadronia, and the Morigan
audience. The Chapter 2 account records which places and characters are in play.

## Player experience

The protagonist starts as an ordinary 18-year-old whose importance is earned
through actions. The world continues to have its own needs and relationships;
the player is not chosen by prophecy. The game is a 2D top-down action RPG with
real-time stamina combat, autonomous companions, a persistent overworld,
hand-authored dungeon modules arranged procedurally, and a day/night cycle.

## World at a glance

Vadronia, Migriard, and Vitehria are independent kingdoms. At the opening there
is no war between them. Vadronia has the capital Vadronia, the city Eisenbruck,
and the villages Grünwald and Nebelheim. Grünwald is a small settlement on a
forest-and-mountain road. Its people depend on the road, local patrols, and one
another; the current Godot slice establishes its square, residents, danger at
night, and the old stone site east of town.

Migriard's capital is Migriard; Eisenfjord is its city, with Skallvik and
Weissental as villages. Its culture draws on northern and Germanic influences.
Vitehria's capital is Vitehria; Drakenwald is its city, with Rabenheim and
Dornhagen as villages. Vitehria is shadowed in atmosphere, but its society is
ordinary and alive, not an evil kingdom.

## Vadronian royal family

The Morigan family rules Vadronia. Heinrich died about two years before the
opening after an incurable magical affliction; the cause and responsible party
are deliberately unresolved. Beatrice is the regent. Henry and Julian both
have legitimate claims to succession; neither is a villain by convenience.
Kian is a young member of the family, and Nicasia is observant, organized, and
interested in the reports arriving from villages such as Grünwald.

The three Great Houses are Falkenberg, Eichenwald, and Silberhain. They can
influence the succession, but no house is inherently friend or foe. The
player's standing with the Crown is earned through deeds, local relationships,
Nicasia's independent judgment, and at most one Great House's support.

## Other royal families

- **Migriard / Haldren:** Eirik and Astrid; their children Sigrid, Leif, and
  Freya. Sigrid is the heir and keeps the throne. The intended route is tied to
  Sigrid and the role of king-consort.
- **Vitehria / Nachtwald:** Alaric and Helena; Viktor, Elara, and Emilia.
  Viktor is the heir in the supplied reference, while the succession question
  remains open. Elara is the intended relationship route. Vitehria's central
  tension is isolation versus openness.

The source notes disagree on a few ages because they were written at different
times. Keep current ages in one canonical source before putting them in player
facing text. The Godot project's `AGENTS.md` is the active authority for fixed
canon and open mysteries.

## Story facts available in the current slice

The player is in Grünwald, where residents warn about traveling after sunset.
Reports describe an old stone marker with unfamiliar writing. People disagree
about when it broke, and nobody in the village can read its marks. The Guild
records the ruins without claiming to understand them. The Cripta do Marco
Partido and the Guardião Sem Nome are the current playable dungeon content.

The earlier Vadronia prototype informed the Royal Road, the great hall and
the report room. In the Godot campaign, the audience concerns the caravans
between Grünwald and the capital. Nicasia keeps those accounts apart from the
unresolved reports about the ruins. The final event is the first shipment
reaching Grünwald. [Chapter 2](../reports/2026-12-01-capitulo-2-vadronia.md)

## Open questions that must stay open

- The true name and complete explanation of the ancient civilization.
- Who caused Heinrich's death and why.
- The origin of the dark night threat.
- Vitehria's succession question.

## Source repositories

The snapshots and documents copied under `docs/references/` preserve their
source names and version dates. They are kept for comparison, while this file
provides the concise cross-project reference. Reimplement behavior in idiomatic
GDScript; do not copy Unity or browser game code into the Godot runtime.
