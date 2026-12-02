class_name ItemData
extends Resource

enum Category { WEAPON, ARMOR, CONSUMABLE, QUEST }
enum Rarity { COMMON, UNCOMMON, RARE, EPIC, LEGENDARY }
enum WeaponType { NONE, SWORD, GREATSWORD, DAGGER, BOW }
enum EquipSlot { NONE, HEAD, CHEST, HANDS, LEGS, FEET, NECKLACE, RING, SECONDARY }

@export var id: StringName = &""
@export var display_name: String = ""
@export_multiline var description: String = ""
@export var category: Category = Category.WEAPON
@export var rarity: Rarity = Rarity.COMMON
@export var weapon_type: WeaponType = WeaponType.NONE
@export var equip_slot: EquipSlot = EquipSlot.NONE
@export var unique_item: bool = false
@export var attack_data: AttackData
@export var bonus_hp: int = 0
@export var bonus_stamina: float = 0.0
@export var bonus_damage: int = 0
@export var bonus_defense: int = 0
@export var bonus_crit_chance: float = 0.0
@export var bonus_dodge_stamina: float = 0.0
@export var bonus_block: float = 0.0
@export var bonus_parry: float = 0.0
@export var bonus_stamina_regen: float = 0.0
@export var bonus_ward: float = 0.0
@export var heal_amount: int = 0
@export var restore_stamina: float = 0.0
@export var value: int = 0
