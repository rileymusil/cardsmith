// Centralized balance constants (GDD §11.4). Tweak numbers here.
export const BALANCE = {
  handSize: 5,
  baseEnergyRegen: 2,
  energyCap: 12,
  baseMana: 3,
  potionEnergyCost: 2,

  // Quick-time attack
  qteMissMult: 0.5,
  qteGoodMult: 1.0,
  qtePerfectMult: 1.5,
  qteBasePerfectZone: 0.08, // fraction of bar
  qteBaseGoodZone: 0.34,
  qtePerfectPerPrc: 0.01,   // +1% per point of PRC above 10 (relative to zone)
  qteCritPerPrc: 0.02,      // +2% perfect damage per PRC above 10

  // Matchups
  effectiveMult: 1.3,
  resistedMult: 0.7,
  weakpointHunterBonus: 0.25,
  bludgeonVsBlock: 2.0,
  piercingIgnoreBlock: 0.3,
  slashingVsHp: 0.2,

  // Durability
  durabilityPerAction: 1,
  slashVsArmoredWear: 2,
  dulledMult: 0.5,

  // Intermission & defeat
  digestPerWalk: 25,
  respawnHpPct: 0.5,
  defeatGoldLossPct: 0.25,
  defeatResourceLossPct: 0.25,

  // Progression
  statPointsPerLevel: 3,
  skillPointsPerLevel: 1,
  xpForLevel: (level: number) => 60 + (level - 1) * 55,
  hpFromVit: 2.5,
  hpPerLevel: 2,

  // Economy
  cardRemovalBase: 50,
  respecCost: 120,
  innCost: 15,
  repairCostPerPoint: 2,
  sellRatio: 0.4,
  blackMarketSellRatio: 0.75,
  statusScale: 0.5, // stat scaling: + floor((stat-10) * statusScale)
} as const;

export const STARTING_TOWN = 'oakhaven';
export const SAVE_VERSION = '1.0.0';
