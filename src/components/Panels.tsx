import { useEffect, useRef, useState } from 'react';
import { getPlayerSprite } from '../art/sprites';
import { CARDS } from '../data/cards';
import { RECIPES } from '../data/recipes';
import { BRANCHES, SKILLS } from '../data/skills';
import { QUESTS } from '../data/world';
import type { BranchId, PlayerSaveState, StatKey } from '../data/types';
import { questComplete, weaponDurability } from '../engine/dungeonFlow';
import { itemInfo, isGearKey } from '../engine/gear';
import { canBuyMastery, canUnlockSkill, computeDerived, masteryCost } from '../engine/progression';
import { currentStations, useGame } from '../store/gameStore';
import { Bar, CardView, Icon, ItemSlot, Modal, stationLabel, tipProps, canFullscreen, toggleFullscreen } from './ui';
import { CombineBench } from './SettlementView';

export function Panels() {
  const panel = useGame((s) => s.panel);
  const setPanel = useGame((s) => s.setPanel);
  const close = () => setPanel(null);
  switch (panel) {
    case 'character': return <Modal title="Equipment & Bag" icon="chest" onClose={close} width={620} height={334}><CharacterPanel /></Modal>;
    case 'deck': return <Modal title="Your Deck" icon="book" onClose={close} width={620} height={334}><DeckPanel /></Modal>;
    case 'recipes': return <Modal title="Recipe Book" icon="scroll" onClose={close} width={620} height={334}><RecipePanel /></Modal>;
    case 'skills': return <Modal title="Character & Skills" icon="star" onClose={close} width={620} height={334}><SkillsPanel /></Modal>;
    case 'quests': return <Modal title="Quest Log" icon="quill" onClose={close} width={460} height={300}><QuestPanel /></Modal>;
    case 'settings': return <Modal title="Settings & Save" icon="gear" onClose={close} width={420}><SettingsPanel /></Modal>;
  }
  return null;
}

function PlayerPreview({ save }: { save: PlayerSaveState }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 80, 80);
    ctx.drawImage(getPlayerSprite(save, 0), 0, 0);
  }, [save]);
  return <canvas ref={ref} width={80} height={80} style={{ width: 120, height: 120 }} />;
}

const SLOT_LABEL: Record<string, string> = { mainHand: 'Main Hand', offHand: 'Off-Hand', head: 'Head', chest: 'Chest', legs: 'Legs', accessory: 'Accessory' };

function CharacterPanel() {
  const save = useGame((s) => s.save)!;
  const screen = useGame((s) => s.screen);
  const equip = useGame((s) => s.equip);
  const unequip = useGame((s) => s.unequip);
  const eat = useGame((s) => s.eat);
  const learn = useGame((s) => s.learn);
  const [tab, setTab] = useState<'bag' | 'combine'>('bag');
  const d = computeDerived(save);
  const items = Object.entries(save.carriedInventory);
  const inDungeon = screen === 'dungeon';
  return (
    <div className="row" style={{ alignItems: 'stretch', gap: 6, minHeight: 0, flex: 1 }}>
      <div className="col" style={{ width: 200, gap: 4 }}>
        <div className="row" style={{ gap: 4, alignItems: 'flex-start' }}>
          <div className="inset"><PlayerPreview save={save} /></div>
          <div className="col tiny mono" style={{ gap: 1 }}>
            <span>HP {save.hp}/{d.maxHp}</span>
            <span>Energy {d.maxEnergy} (+{d.energyRegen}/t)</span>
            <span>Mana {d.maxMana}</span>
            <span>VIT {d.stats.vit} MGT {d.stats.mgt}</span>
            <span>PRC {d.stats.prc} ARC {d.stats.arc}</span>
            <span>RES {d.stats.res}</span>
            <span>Dur {Math.ceil(weaponDurability(save))}/{d.weapon.maxDurability}</span>
          </div>
        </div>
        {(Object.keys(SLOT_LABEL) as Array<keyof PlayerSaveState['equipped']>).map((slot) => {
          const k = save.equipped[slot];
          return (
            <div key={slot} className="row" style={{ gap: 4 }}>
              {k ? <ItemSlot k={k} /> : <div className="slot" />}
              <div className="col grow" style={{ gap: 0 }}>
                <span className="tiny muted">{SLOT_LABEL[slot]}</span>
                <span className="small">{k ? itemInfo(k).name : '—'}</span>
              </div>
              {k && slot !== 'mainHand' && !inDungeon && <button className="btn small" onClick={() => unequip(slot)}>Remove</button>}
            </div>
          );
        })}
      </div>
      <div className="col grow" style={{ minWidth: 0, gap: 4 }}>
        <div className="tabs">
          <button className={`tab ${tab === 'bag' ? 'on' : ''}`} onClick={() => setTab('bag')}>Bag</button>
          <button className={`tab ${tab === 'combine' ? 'on' : ''}`} onClick={() => setTab('combine')}>Combine</button>
        </div>
        {tab === 'bag' ? (
          <>
            <div className="tiny muted">Click gear to equip, food to eat, blueprints to read. Fullness {save.fullness}%.</div>
            <div className="row wrap scroll" style={{ gap: 3, alignContent: 'flex-start', flex: 1 }}>
              {items.map(([k, n]) => {
                const info = itemInfo(k);
                const action = isGearKey(k) ? (inDungeon ? 'Swap gear in Intermission' : 'Click to equip') : info.item?.food ? 'Click to eat' : info.item?.blueprintRecipeId ? 'Click to read' : undefined;
                return (
                  <ItemSlot key={k} k={k} qty={n} extraTip={action ? <span className="tiny gold-t">{action}</span> : undefined}
                    onClick={() => {
                      if (isGearKey(k)) equip(k);
                      else if (info.item?.food) eat(k);
                      else if (info.item?.blueprintRecipeId) learn(k);
                    }} />
                );
              })}
              {!items.length && <span className="small muted">Your bag is empty.</span>}
            </div>
          </>
        ) : <div className="scroll grow"><CombineBench stations={currentStations(save)} /></div>}
      </div>
    </div>
  );
}

function DeckPanel() {
  const save = useGame((s) => s.save)!;
  const d = computeDerived(save);
  return (
    <div className="col scroll" style={{ gap: 4 }}>
      <div className="small">Permanent cards: <b>{save.deck.length}</b> · Gear cards: <b>{d.gearCards.length}</b> · Total in battle: <b>{save.deck.length + d.gearCards.length}</b></div>
      <div className="h3">Permanent</div>
      <div className="row wrap" style={{ gap: 8, paddingLeft: 4, paddingTop: 4 }}>{save.deck.map((c, i) => <CardView key={i} id={c} />)}</div>
      <div className="h3">From equipped gear</div>
      <div className="row wrap" style={{ gap: 8, paddingLeft: 4, paddingTop: 4 }}>{d.gearCards.map((c, i) => <CardView key={i} id={c} gear />)}</div>
      <div className="tiny muted">Remove cards at a Card Scribe. Change gear to swap gear cards.</div>
    </div>
  );
}

function RecipePanel() {
  const save = useGame((s) => s.save)!;
  const craft = useGame((s) => s.craft);
  const stations = currentStations(save);
  const [filter, setFilter] = useState<string>('all');
  const recipes = Object.values(RECIPES).filter((r) => save.unlockedRecipeIds.includes(r.id) && (filter === 'all' || r.station === filter));
  const count = (id: string) => (save.carriedInventory[id] ?? 0) + (save.globalChest[id] ?? 0);
  const stationList = ['all', 'forge', 'kitchen', 'apothecary', 'enchanter', 'witch', 'master_forge'];
  return (
    <div className="col" style={{ gap: 4, minHeight: 0, flex: 1 }}>
      <div className="tabs">{stationList.map((s) => <button key={s} className={`tab ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>{s === 'all' ? 'All' : stationLabel(s)}</button>)}</div>
      <div className="tiny muted">Known recipes: {save.unlockedRecipeIds.length}. Stations here: {stations.filter((s) => s !== 'field').map(stationLabel).join(', ') || 'none (visit a town)'}.</div>
      <div className="row wrap scroll" style={{ gap: 4, alignContent: 'flex-start' }}>
        {recipes.map((r) => {
          const can = stations.includes(r.station) && Object.entries(r.inputs).every(([k, v]) => count(k) >= v);
          return (
            <div key={r.id} className="panel light row" style={{ width: 186, gap: 4 }}>
              <ItemSlot k={r.outputId} qty={r.outputQty} />
              <div className="col grow" style={{ gap: 1 }}>
                <div className="small"><b>{itemInfo(r.outputId).name}</b></div>
                <div className="row wrap" style={{ gap: 2 }}>
                  {Object.entries(r.inputs).map(([k, v]) => (
                    <span key={k} className="row" style={{ gap: 1 }} {...tipProps(() => itemInfo(k).name)}><Icon k={itemInfo(k).icon} size={10} /><span className={`tiny mono ${count(k) >= v ? 'good-t' : 'bad-t'}`}>{count(k)}/{v}</span></span>
                  ))}
                </div>
                <div className="tiny muted">{stationLabel(r.station)}</div>
              </div>
              <button className="btn small gold" disabled={!can} onClick={() => craft(r.id, stations)}>Craft</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const STAT_INFO: Record<StatKey, string> = {
  vit: 'Vitality: +2.5 Max HP per point; better food healing.',
  mgt: 'Might: melee weapon damage (+0.5 per point).',
  prc: 'Precision: bow/dagger damage, wider Perfect zone, bigger crits.',
  arc: 'Arcana: Max Mana (+1 per 4 above 10), spell and healing power.',
  res: 'Resolve: Block from cards and resistance on long runs.',
};

function SkillsPanel() {
  const save = useGame((s) => s.save)!;
  const alloc = useGame((s) => s.allocateStat);
  const learn = useGame((s) => s.learnSkill);
  const mastery = useGame((s) => s.mastery);
  const d = computeDerived(save);
  return (
    <div className="row" style={{ alignItems: 'stretch', gap: 6, minHeight: 0, flex: 1 }}>
      <div className="col" style={{ width: 150, gap: 3 }}>
        <div className="h3">Stats</div>
        <div className="small">Unspent: <b className="gold-t">{save.unspentStatPoints}</b></div>
        {(Object.keys(STAT_INFO) as StatKey[]).map((k) => (
          <div key={k} className="row" {...tipProps(() => STAT_INFO[k])}>
            <span className="mono small" style={{ width: 28 }}>{k.toUpperCase()}</span>
            <span className="mono small grow">{save.stats[k]}{d.stats[k] !== save.stats[k] && <span className="good-t"> ({d.stats[k]})</span>}</span>
            <button className="btn small" disabled={save.unspentStatPoints < 1} onClick={() => alloc(k)}>+</button>
          </div>
        ))}
        <div className="tiny muted">Each level: +3 stat points, +1 skill point.</div>
        <div className="inset tiny col" style={{ gap: 1 }}>
          <span>Battles won: {save.stats_meta.battlesWon}</span>
          <span>Perfect strikes: {save.stats_meta.perfects}</span>
          <span>Items crafted: {save.stats_meta.crafted}</span>
          <span>Defeats: {save.stats_meta.deaths}</span>
        </div>
      </div>
      <div className="col grow" style={{ gap: 3, minWidth: 0 }}>
        <div className="row"><div className="h3">Skill Tree</div><span className="small">Skill Points: <b className="gold-t">{save.unspentSkillPoints}</b></span></div>
        <div className="row grow" style={{ gap: 4, alignItems: 'stretch', minHeight: 0 }}>
          {(Object.keys(BRANCHES) as BranchId[]).map((b) => {
            const nodes = Object.values(SKILLS).filter((n) => n.branch === b).sort((x, y) => x.tier - y.tier);
            const mc = canBuyMastery(save, b);
            return (
              <div key={b} className="panel light col scroll" style={{ flex: 1, gap: 3, padding: 4 }}>
                <div className="col" style={{ gap: 0 }}>
                  <b style={{ color: BRANCHES[b].color }}>{BRANCHES[b].name}</b>
                  <span className="tiny muted">{BRANCHES[b].subtitle}</span>
                </div>
                {nodes.map((n) => {
                  const has = save.unlockedSkillIds.includes(n.id);
                  const can = canUnlockSkill(save, n.id);
                  return (
                    <div key={n.id} className="inset" style={{ padding: 3, cursor: can.ok ? 'pointer' : 'default', opacity: has ? 1 : can.ok ? 0.95 : 0.55, boxShadow: has ? `inset 0 0 0 1px ${BRANCHES[b].color}` : undefined }}
                      onClick={() => can.ok && learn(n.id)}
                      {...tipProps(() => <div className="col" style={{ gap: 2 }}><b>{n.name}</b><span>{n.description}</span>{n.cardId && CARDS[n.cardId] && <span className="gold-t">Card: {CARDS[n.cardId].description}</span>}{!has && !can.ok && <span className="bad-t">{can.reason}</span>}</div>)}>
                      <div className="row" style={{ gap: 2 }}>
                        <Icon k={n.kind === 'card' ? (CARDS[n.cardId!]?.icon ?? 'book') : 'star'} size={10} />
                        <span className="tiny" style={{ fontWeight: has ? 700 : 400 }}>{n.name}</span>
                        {has && <span className="tiny good-t">✓</span>}
                      </div>
                    </div>
                  );
                })}
                <div className="tiny muted" style={{ marginTop: 'auto' }}>Mastery Rank {save.masteryRanks[b]} · {BRANCHES[b].masteryDesc}</div>
                <button className="btn small" disabled={!mc.ok} onClick={() => mastery(b)} {...tipProps(() => mc.ok ? `Costs ${masteryCost(save.masteryRanks[b]).essence} Dungeon Essence` : mc.reason ?? '')}>Mastery +1</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function QuestPanel() {
  const save = useGame((s) => s.save)!;
  return (
    <div className="col scroll" style={{ gap: 4 }}>
      {save.activeQuests.map((qid) => {
        const q = QUESTS[qid];
        if (!q) return null;
        const done = questComplete(save, qid);
        const o = q.objective;
        return (
          <div key={qid} className="panel light col" style={{ gap: 1 }}>
            <div className="row"><Icon k={q.main ? 'crown' : 'scroll'} size={12} /><b>{q.name}</b>{q.main && <span className="tiny gold-t">MAIN</span>}{done && <span className="tiny good-t">{q.main ? 'COMPLETE' : 'READY TO TURN IN'}</span>}</div>
            <div className="small">{q.description}</div>
            {o.type === 'kill' && <Bar value={save.questProgress[qid] ?? 0} max={o.count} color="#8a6aff" width={120} label={`${Math.min(save.questProgress[qid] ?? 0, o.count)}/${o.count}`} />}
            {o.type === 'deliver' && <span className="tiny">Have {save.carriedInventory[o.itemId] ?? 0}/{o.qty} {itemInfo(o.itemId).name}</span>}
          </div>
        );
      })}
      {save.completedQuests.length > 0 && <div className="tiny muted">Completed: {save.completedQuests.map((q) => QUESTS[q]?.name).join(', ')}</div>}
    </div>
  );
}

function SettingsPanel() {
  const settings = useGame((s) => s.settings);
  const set = useGame((s) => s.setSettings);
  const exportSave = useGame((s) => s.exportSave);
  const importSave = useGame((s) => s.importSave);
  const del = useGame((s) => s.deleteSave);
  const toast = useGame((s) => s.toast);
  const setScreen = useGame((s) => s.setScreen);
  const setPanel = useGame((s) => s.setPanel);
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState(false);
  const download = () => {
    const blob = new Blob([exportSave()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cardsmith-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="col" style={{ gap: 5 }}>
      <div className="row"><span style={{ width: 60 }}>Music</span><input type="range" min={0} max={1} step={0.05} value={settings.music} onChange={(e) => set({ music: +e.target.value })} /></div>
      <div className="row"><span style={{ width: 60 }}>Sound FX</span><input type="range" min={0} max={1} step={0.05} value={settings.sfx} onChange={(e) => set({ sfx: +e.target.value })} /></div>
      <label className="row small"><input type="checkbox" checked={settings.qteAssist} onChange={(e) => set({ qteAssist: e.target.checked })} />Timing assist (slower timing bar)</label>
      <label className="row small"><input type="checkbox" checked={settings.screenShake} onChange={(e) => set({ screenShake: e.target.checked })} />Screen shake</label>
      {canFullscreen && <button className="btn small" style={{ alignSelf: 'flex-start' }} onClick={toggleFullscreen}>Toggle fullscreen</button>}
      <div className="h3" style={{ marginTop: 4 }}>Save</div>
      <div className="tiny muted">The game auto-saves to this browser. Export a backup to keep your hero safe or move to another device.</div>
      <div className="row"><button className="btn gold" onClick={download}>Export save file</button><button className="btn" onClick={() => { void navigator.clipboard?.writeText(exportSave()); toast('Save copied to clipboard.'); }}>Copy to clipboard</button></div>
      <textarea className="txt" style={{ height: 40 }} placeholder="Paste a save here to import" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button className="btn" disabled={!text} onClick={() => { if (importSave(text)) { toast('Save imported!'); setPanel(null); } else toast('Could not read that save.'); }}>Import</button>
        <div className="grow" />
        <button className="btn" onClick={() => { setPanel(null); setScreen('title'); }}>Title screen</button>
        {!confirm ? <button className="btn red" onClick={() => setConfirm(true)}>Delete save</button> : <button className="btn red" onClick={() => { del(); setPanel(null); }}>Really delete?</button>}
      </div>
    </div>
  );
}
