// Core data contracts for CardSmith (GDD §11.3). All content is authored
// against these types so new cards/items/bosses need no engine changes.

export type PhysicalType = 'slashing' | 'piercing' | 'bludgeoning' | 'arcane';
export type Element = 'fire' | 'frost' | 'poison' | 'lightning' | 'holy' | 'dark';
export type DamageType = PhysicalType | Element | 'neutral';
export type StatKey = 'vit' | 'mgt' | 'prc' | 'arc' | 'res';
export type Stats = Record<StatKey, number>;

export type StatusId =
  | 'bleed' | 'poison' | 'burn' | 'shock' | 'weak' | 'vulnerable'
  | 'stagger' | 'strength' | 'marked' | 'regen' | 'thorns' | 'dodge';

export type EnemyFamily = 'beast' | 'goblin' | 'armored' | 'undead' | 'fae' | 'demon';

// ---------- Cards ----------
export type CardEffect =
  | { type: 'damage'; value: number; dmgType?: DamageType; hits?: number; scaling?: StatKey; bonusIfNoBlock?: number; random?: boolean; blockMult?: number }
  | { type: 'damageFromBlock' }
  | { type: 'block'; value: number; scaling?: StatKey }
  | { type: 'heal'; value: number; scaling?: StatKey }
  | { type: 'draw'; value: number; condition?: 'enemyAttacking' | 'lastPerfect' }
  | { type: 'gainEnergy'; value: number; nextTurn?: boolean; condition?: 'blockAbsorbs' | 'kill' }
  | { type: 'gainMana'; value: number }
  | { type: 'convertEnergy'; value: number }
  | { type: 'status'; status: StatusId; value: number; target?: 'enemy' | 'self' | 'all' }
  | { type: 'cleanse'; value: number }
  | { type: 'weaponBuff'; discount?: number; perfectBonusPct?: number; damageBonusPct?: number; perfectZonePct?: number }
  | { type: 'randomPotion' }
  | { type: 'buffScaledDamage'; base: number; perBuff: number }
  | { type: 'loseHp'; value: number }
  | { type: 'elementSurge'; value: number }
  | { type: 'stagger' };

export type CardCategory = 'attack' | 'skill' | 'power' | 'curse';
export type CardSource = 'starter' | 'gear' | 'skill_tree' | 'shop' | 'boss' | 'curse' | 'mystery';
export type CardTarget = 'single_enemy' | 'all_enemies' | 'self' | 'random_enemy';

export interface CardDef {
  id: string;
  name: string;
  manaCost: number;
  category: CardCategory;
  source: CardSource;
  target: CardTarget;
  effects: CardEffect[];
  description: string;
  exhaust?: boolean;
  unplayable?: boolean;
  icon: string; // icon key
  rarity?: 'common' | 'uncommon' | 'rare' | 'legendary';
}

// ---------- Equipment ----------
export type Slot = 'mainHand' | 'offHand' | 'head' | 'chest' | 'legs' | 'accessory';
export type WeaponClass = 'heavy' | 'light' | 'ranged' | 'arcane';

export interface WeaponDef {
  id: string; name: string; tier: number;
  weaponClass: WeaponClass;
  physicalType: PhysicalType;
  element?: Element;
  energyCost: number; baseDamage: number; maxDurability: number;
  qteSpeed: number;       // timing bar cursor speed multiplier
  qteHits: number;        // number of timing presses (light weapons hit more)
  boundCardIds: string[]; // injected into deck while equipped
  bonusEffects?: string[];
  onHitStatus?: { status: StatusId; value: number };
  icon: string;
  sprite: string;          // weapon sprite key drawn in hand
  description: string;
  price?: number;
}

export type ArmorWeight = 'heavy' | 'medium' | 'light';
export interface ArmorDef {
  id: string; name: string; tier: number;
  slot: 'offHand' | 'head' | 'chest' | 'legs' | 'accessory';
  weight?: ArmorWeight;
  boundCardIds: string[];
  passive?: Partial<PassiveMods>;
  icon: string;
  tint?: string; // color used on the player sprite
  description: string;
  price?: number;
}

/** Aggregated passive modifiers from gear, skills, buffs. */
export interface PassiveMods {
  maxEnergy: number; energyRegen: number; maxMana: number; maxHp: number;
  vit: number; mgt: number; prc: number; arc: number; res: number;
  perfectZonePct: number;     // added % to perfect zone
  weaponDamagePct: number;
  blockFlat: number;
  drawBonus: number;
  lootBonusPct: number;
  scouting: number;           // >0 reveals next wave
  goldFindPct: number;
  startBlock: number;
  durabilityLossMult: number; // multiplier, 1 = normal
}

// ---------- Items ----------
export type ItemKind = 'material' | 'food' | 'potion' | 'trophy' | 'barter' | 'weapon' | 'armor' | 'blueprint' | 'key' | 'essence';
export interface FoodDef { heal: number; healPct?: number; fullness: number; buff?: { name: string; encounters: number; effects: Partial<PassiveMods> } }
export interface PotionDef { energyCost: number; effects: CardEffect[]; target: CardTarget; infuse?: string }

export interface ItemDef {
  id: string; name: string; kind: ItemKind;
  tags: string[];
  value: number; // base gold value
  icon: string;
  description: string;
  food?: FoodDef;
  potion?: PotionDef;
  blueprintRecipeId?: string;
  rarity?: 'common' | 'uncommon' | 'rare' | 'legendary';
}

// ---------- Crafting ----------
export type StationId = 'forge' | 'kitchen' | 'apothecary' | 'enchanter' | 'witch' | 'master_forge' | 'field';
export interface RecipeDef {
  id: string; outputId: string; outputQty: number;
  station: StationId;
  inputs: Record<string, number>;
  starter?: boolean;
}

export interface WeaponMod {
  id: string; label: string; // e.g. "Fire-Infused"
  slotKind: 'element' | 'trophy';
  addElement?: Element;
  flatDamage?: number;
  damageBonusPct?: number;
  bonusMaxEnergy?: number;
  bonusDurability?: number;
  injectCardId?: string;
  onHitStatus?: { status: StatusId; value: number };
  description: string;
}

export interface CombinationRule {
  inputA: string; // exact itemId or 'tag:xxx'
  inputB: string;
  outputId?: string;        // a specific new item
  weaponModId?: string;     // mutation applied to the weapon input
  station?: StationId;      // where it can be done (undefined = anywhere in town)
  note?: string;
}

// ---------- Enemies ----------
export interface EnemyMove {
  id: string; name: string;
  kind: 'attack' | 'defend' | 'buff' | 'debuff' | 'steal' | 'summon' | 'heal' | 'special';
  damage?: number; hits?: number;
  block?: number;
  status?: { status: StatusId; value: number; target: 'player' | 'self' | 'allies' };
  stealGold?: number;
  stealFoodTurns?: number;
  insertCurse?: string;
  drainMana?: number;
  summon?: string;
  heal?: number;
  telegraph?: boolean; // finisher that can be interrupted by a Perfect strike
  revive?: boolean;
}

export interface EnemyPhase {
  hpPct: number; // phase starts when hp <= this fraction (1 = start)
  name?: string;
  pattern: 'cycle' | 'random';
  moves: EnemyMove[];
  weakTo?: DamageType[]; resists?: DamageType[]; // overrides for this phase
  onEnter?: EnemyMove;
}

export interface EnemyDef {
  id: string; name: string; family: EnemyFamily;
  maxHp: number; startBlock?: number;
  boss?: boolean;
  size: 48 | 64 | 96;
  sprite: string;
  phases: EnemyPhase[];
  drops: Array<{ itemId: string; qty: number; chance: number }>;
  gold: number; xp: number;
  bossCardId?: string;
  immune?: StatusId[];
  flying?: boolean;
}

// ---------- World ----------
export type LocationType = 'town' | 'castle_town' | 'castle' | 'forest' | 'witch_hut' | 'fairy_village' | 'gnome_village' | 'goblin_hideout' | 'dungeon' | 'citadel' | 'gather';
export type Biome = 'town' | 'woods' | 'mystic' | 'goblin' | 'dungeon' | 'crypt' | 'castle' | 'citadel';

export interface DungeonWave { name: string; enemies: string[] }
export interface DungeonDef {
  id: string; name: string; biome: Biome;
  waves: DungeonWave[];
  bossId?: string;
  clearFlag: string;
  firstClearItems?: Record<string, number>;
  repeatable: boolean;
  level: number;
}

export interface ShopEntry { kind: 'item' | 'card' | 'weapon' | 'armor' | 'blueprint'; id: string; price: number; currency?: string; stock?: number }

export interface LocationDef {
  id: string; name: string; type: LocationType; biome: Biome;
  region: string;
  x: number; y: number; // world map position (640x360 space)
  links: string[];
  requiresFlag?: string;
  description: string;
  dungeonId?: string;
  facilities?: string[]; // facility ids shown in settlement view
  shop?: ShopEntry[];
  barter?: boolean;
  gather?: Array<{ itemId: string; min: number; max: number; chance: number }>;
  npcs?: Array<{ id: string; name: string; lines: string[]; sprite: string }>;
}

export interface QuestDef {
  id: string; name: string; giver: string; main: boolean;
  description: string;
  requiresFlag?: string;
  completeFlag: string;
  rewardGold: number; rewardXp: number;
  rewardItems?: Record<string, number>;
  objective: { type: 'flag'; flag: string } | { type: 'kill'; family: EnemyFamily | 'any'; count: number } | { type: 'deliver'; itemId: string; qty: number };
  repeatable?: boolean;
}

// ---------- Skills ----------
export type BranchId = 'vanguard' | 'marksman' | 'mystic' | 'artisan';
export interface SkillNode {
  id: string; branch: BranchId; name: string; tier: number;
  kind: 'passive' | 'card';
  cardId?: string;
  passive?: Partial<PassiveMods>;
  flag?: string; // engine-checked behavior key
  description: string;
  requires?: string;
}

export interface ClassDef {
  id: 'swordsman' | 'ranger' | 'mage';
  name: string;
  description: string;
  stats: Stats;
  baseEnergy: number; energyRegen: number;
  mainHand: string; chest: string;
  deck: string[];
  sprite: { hair: string; skin: string; tunic: string };
}

// ---------- Save ----------
export interface FoodBuff { id: string; name: string; encountersLeft: number; effects: Partial<PassiveMods> }

export interface PlayerSaveState {
  version: string;
  name: string;
  classId: ClassDef['id'];
  currentNodeId: string; lastVisitedTownId: string;
  gold: number; level: number; xp: number;
  unspentStatPoints: number; unspentSkillPoints: number;
  stats: Stats;
  hp: number;
  fullness: number;
  activeFoodBuffs: FoodBuff[];
  equipped: { mainHand: string; offHand?: string; head?: string; chest?: string; legs?: string; accessory?: string };
  weaponDurability: Record<string, number>;
  deck: string[];
  unlockedSkillIds: string[];
  masteryRanks: Record<BranchId, number>;
  unlockedRecipeIds: string[];
  carriedInventory: Record<string, number>;
  globalChest: Record<string, number>;
  bankedGold: number;
  bossRespawnCounters: Record<string, number>;
  flags: Record<string, boolean>;
  activeQuests: string[];
  completedQuests: string[];
  killCounts: Record<string, number>;
  questProgress: Record<string, number>;
  day: number;
  gatheredToday: string[];
  discoveredCombos: string[];
  stats_meta: { battlesWon: number; deaths: number; perfects: number; crafted: number; playMs: number };
  wellRested: boolean;
  bountyBoard: string[];
}
