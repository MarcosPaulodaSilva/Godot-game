"""Compare real run possessions with catalog burst damage; no game state mutation."""
import itertools
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def resource(path):
    text = path.read_text(encoding="utf-8-sig")
    fields = {}
    for name, value in re.findall(r"^(\w+) = (.+)$", text, re.M):
        if value.startswith(('"', '&"')):
            fields[name] = value.strip('&"')
        else:
            try:
                fields[name] = float(value) if "." in value else int(value)
            except ValueError:
                pass
    attack = re.search(r'path="res://(resources/attacks/[^"]+)"', text)
    if attack:
        fields["attack"] = resource(ROOT/attack[1])
    return fields


def combinations(items):
    empty = {"id": "empty", "bonus_damage": 0}
    slots = [[i for i in items if i.get("category")==1 and i.get("equip_slot")==slot] or [empty] for slot in range(1,8)]
    for pieces in itertools.product(*slots):
        yield pieces, sum(i.get("bonus_damage",0) for i in pieces), sum(i.get("bonus_crit_chance",0) for i in pieces)


def optimum(items, progression_damage):
    weapons = [i for i in items if i.get("category",0)==0]
    best = None
    best_rank = (-1,)
    for pieces, damage, crit in combinations(items):
        for weapon in weapons:
            attack = weapon.get("attack",{})
            bow = weapon.get("weapon_type")==4
            base = 14 if bow else attack.get("damage",0)
            seconds = 0.6 if bow else sum(attack.get(k,0) for k in ("startup_time","active_time","recovery_time"))
            if seconds<=0:
                continue
            hit = base+progression_damage+damage+weapon.get("bonus_damage",0)
            chance = min(0.75,crit+weapon.get("bonus_crit_chance",0))
            expected = hit*(1-chance)+int(hit*1.5+0.5)*chance
            dps = expected/seconds
            defense = sum(i.get("bonus_defense",0) for i in pieces)+weapon.get("bonus_defense",0)
            hp = sum(i.get("bonus_hp",0) for i in pieces)+weapon.get("bonus_hp",0)
            rank = (dps,defense,hp)
            if rank > best_rank:
                best_rank = rank
                best = {"weapon":weapon["display_name"],"pieces":[i.get("display_name","empty") for i in pieces],"expected_hit":round(expected,3),"burst_dps":round(dps,3),"attack_stamina":14 if bow else attack.get("stamina_cost"),"hp_bonus":sum(i.get("bonus_hp",0) for i in pieces),"defense":sum(i.get("bonus_defense",0) for i in pieces)}
    return best


if __name__ == "__main__":
    items = [resource(p) for p in sorted((ROOT/"resources/items").glob("*.tres"))]
    run = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig"))
    owned_ids = set(run["events"][-1]["items"])
    owned = [i for i in items if i.get("id") in owned_ids]
    checkpoint = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8-sig"))
    progression = checkpoint["progression"]
    progression_damage = 3*progression.get("str_stat",0)+progression.get("level",1)-1
    result = {"note":"Theoretical burst DPS only. Excludes stamina recovery, range, misses, defense, parries, companion damage, encounter geometry and item availability. It is not a measured combat ranking.","progression":progression,"progression_damage":progression_damage,"owned_optimum":optimum(owned,progression_damage),"catalog_optimum":optimum(items,progression_damage),"owned":[i for i in owned],"catalog":items}
    Path(sys.argv[2]).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k not in ("catalog","owned")},ensure_ascii=False,indent=2))
