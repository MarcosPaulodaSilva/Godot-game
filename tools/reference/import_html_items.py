"""Generate native item Resources from the audited HTML data export; no art changes."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
data = json.loads((ROOT / 'resources/reference/content.json').read_text(encoding='utf-8'))
slots = {'head': 1, 'torso': 2, 'hands': 3, 'legs': 4, 'boots': 5, 'amulet': 6, 'secondary': 8}
rarities = {'common': 0, 'uncommon': 1, 'rare': 2, 'epic': 3, 'legendary': 4}
stats = {'damage': 'bonus_damage', 'armor': 'bonus_defense', 'stamina': 'bonus_stamina', 'hp': 'bonus_hp', 'block': 'bonus_block', 'parry': 'bonus_parry', 'ward': 'bonus_ward', 'staminaRegen': 'bonus_stamina_regen', 'dodge': 'bonus_dodge_stamina'}
target = ROOT / 'resources/reference/items'
target.mkdir(parents=True, exist_ok=True)
for key, item in data['items'].items():
    weapon = item['type'] == 'weapon'
    category = 0 if weapon else (1 if item.get('slot') else (2 if item['type'] == 'consumable' else 3))
    lines = ['[gd_resource type="Resource" script_class="ItemData" load_steps=%d format=3]' % (3 if weapon else 2), '', '[ext_resource type="Script" path="res://scripts/data/item_data.gd" id="1"]']
    if weapon:
        lines.append('[ext_resource type="Resource" path="res://resources/reference/reference_slash.tres" id="2"]')
    lines += ['', '[resource]', 'script = ExtResource("1")', 'id = &"html_%s"' % key, 'display_name = ' + json.dumps(item['name'], ensure_ascii=False), 'description = ' + json.dumps(item.get('desc', ''), ensure_ascii=False), 'category = %d' % category, 'rarity = %d' % rarities[item['rarity']], 'value = %d' % item.get('price', 0)]
    if weapon:
        lines += ['weapon_type = 1', 'attack_data = ExtResource("2")']
    elif item.get('slot'):
        lines.append('equip_slot = %d' % slots[item['slot']])
    if item.get('unique'):
        lines.append('unique_item = true')
    for stat, value in item.get('stats', {}).items():
        if stat in stats:
            lines.append('%s = %s' % (stats[stat], value))
    if item.get('effect', {}).get('heal'):
        lines.append('heal_amount = %d' % item['effect']['heal'])
    (target / ('html_' + key + '.tres')).write_text('\n'.join(lines) + '\n', encoding='utf-8')
print('Generated %d native item Resources' % len(data['items']))
