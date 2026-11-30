class_name ItemData
extends Resource

enum Category { WEAPON, ARMOR, CONSUMABLE }

@export var id: StringName = &""
@export var display_name: String = ""
@export var category: Category = Category.WEAPON
@export var unique_item: bool = false
@export var attack_data: AttackData
@export var bonus_hp: int = 0
@export var bonus_stamina: float = 0.0
@export var heal_amount: int = 0
