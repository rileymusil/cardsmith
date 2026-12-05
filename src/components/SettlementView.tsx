import { useEffect, useMemo, useRef, useState } from 'react';
import { getScene, sceneKindFor } from '../art/backgrounds';
import { getSprite } from '../art/sprites';
import { BALANCE } from '../data/balance';
import { CARDS, SHOP_CARD_POOL } from '../data/cards';
import { RECIPES } from '../data/recipes';
import { FACILITY_INFO, FORGE_STOCK, LOCATIONS, QUESTS } from '../data/world';
import type { ShopEntry, StationId } from '../data/types';
import { combinationPreview } from '../engine/craftingEngine';
import { availableQuests, questComplete, repairCost, weaponDurability } from '../engine/dungeonFlow';
import { itemInfo, resolveWeapon } from '../engine/gear';
import { currentStations, useGame } from '../store/gameStore';
import { CardView, GoldLabel, Icon, ItemSlot, Modal, tipProps, stationLabel } from './ui';

export function SettlementView() {
  const save = useGame((s) => s.save)!;
  const facility = useGame((s) => s.facility);
  const open = useGame((s) => s.openFacility);
  const talk = useGame((s) => s.talkTo);
  const loc = LOCATIONS[save.currentNodeId];
  const facilities = loc.facilities ?? [];
  const scene = useMemo(() => getScene(sceneKindFor(loc.type), facilities, loc.biome), [loc.type, facilities, loc.biome]);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0; let t = 0;
    const loop = () => {
      const c = ref.current; if (!c) return;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(scene.canvas, 0, 0);
      t++;
      // chimney smoke & sparkles
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.3 + i * 20) % 120;
        ctx.fillStyle = `rgba(220,220,230,${0.5 - k / 260})`;
        for (const sp of scene.spots) if (sp.id === 'forge' || sp.id === 'tavern' || sp.id === 'master_forge') ctx.fillRect(Math.round(sp.x + sp.w * 0.75 + Math.sin((t + i * 30) / 30) * 3), Math.round(sp.y - k / 2 + 10), 3, 3);
      }
      // NPCs idle
      (loc.npcs ?? []).forEach((n, i) => {
        const img = getSprite(n.sprite, 0, i % 2 === 1);
        ctx.drawImage(img, 70 + i * 170, 238 + (Math.floor((t + i * 40) / 40) % 2) * 0);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scene, loc.npcs]);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <canvas ref={ref} width={640} height={360} style={{ position: 'absolute', inset: 0 }} />
      <div className="panel" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 26, padding: '2px 10px' }}>
        <span className="h2">{loc.name}</span>
      </div>
      {scene.spots.map((sp) => (
        <div key={sp.id} className="hotspot" style={{ left: sp.x, top: sp.y, width: sp.w, height: sp.h }} onClick={() => open(sp.id)} {...tipProps(() => FACILITY_INFO[sp.id]?.blurb ?? '')}>
          <div className="label">{FACILITY_INFO[sp.id]?.name ?? sp.id}</div>
        </div>
      ))}
      {(loc.npcs ?? []).map((n, i) => (
        <div key={n.id} className="hotspot" style={{ left: 96 + i * 170, top: 292, width: 36, height: 44 }} onClick={() => talk(n.id)}>
          <div className="label">{n.name}</div>
        </div>
      ))}
      {facility && <FacilityModal id={facility} />}
    </div>
  );
}

// ------------------------------------------------------------------
function FacilityModal({ id }: { id: string }) {
  const close = useGame((s) => s.openFacility);
  const info = FACILITY_INFO[id];
  const tabsFor: Record<string, string[]> = {
    tavern: ['Inn', 'Quests', 'Notice Board'],
    forge: ['Shop', 'Forge', 'Combine', 'Repair', 'Sell'],
    master_forge: ['Shop', 'Forge', 'Combine', 'Repair', 'Sell'],
    apothecary: ['Shop', 'Brew & Cook', 'Combine', 'Sell'],
    scribe: ['Buy Cards', 'Remove Cards', 'Guild'],
    bank: ['Chest'],
    enchanter: ['Enchant', 'Combine'],
    fairy_shop: ['Barter'],
    gnome_shop: ['Barter', 'Tinker'],
    witch: ['Cauldron', 'Dark Forging', 'Shop', 'Lift Curses'],
    black_market: ['Fence', 'Barter'],
    royal_court: ['Court'],
  };
  const tabs = tabsFor[id] ?? ['Shop'];
  const [tab, setTab] = useState(tabs[0]);
  return (
    <Modal title={info?.name ?? id} icon={info?.icon} onClose={() => close(null)} width={600} height={330}>
      <div className="tabs" style={{ marginBottom: 4 }}>
        {tabs.map((t) => <button key={t} className={`tab ${t === tab ? 'on' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div className="grow scroll" style={{ minHeight: 0 }}>
        <FacilityTab facility={id} tab={tab} />
      </div>
    </Modal>
  );
}

function FacilityTab({ facility, tab }: { facility: string; tab: string }) {
  const save = useGame((s) => s.save)!;
  const loc = LOCATIONS[save.currentNodeId];
  const stations = currentStations(save);
  switch (tab) {
    case 'Inn': return <InnTab />;
    case 'Quests': return <QuestTab />;
    case 'Notice Board': return <BountyTab />;
    case 'Shop':
      if (facility === 'forge' || facility === 'master_forge') return <ShopList entries={FORGE_STOCK[facility === 'master_forge' ? 'master' : 'basic']} />;
      return <ShopList entries={loc.shop ?? []} />;
    case 'Barter': return <ShopList entries={(loc.shop ?? []).filter((e) => facility !== 'black_market' || e.currency)} />;
    case 'Forge': return <CraftList stations={stations} filter={['forge', 'master_forge']} />;
    case 'Brew & Cook': return <CraftList stations={stations} filter={['apothecary', 'kitchen']} />;
    case 'Enchant': return <CraftList stations={stations} filter={['enchanter']} />;
    case 'Cauldron': return <CraftList stations={stations} filter={['witch', 'apothecary']} />;
    case 'Tinker': return <CraftList stations={[...stations, 'forge']} filter={['forge']} note="Fizzlebolt lets you use the burrow's workbench as a Forge." />;
    case 'Combine': case 'Dark Forging': return <CombineBench stations={stations} />;
    case 'Repair': return <RepairTab master={facility === 'master_forge'} />;
    case 'Sell': return <SellList ratio={BALANCE.sellRatio} />;
    case 'Fence': return <><div className="small muted" style={{ marginBottom: 4 }}>The fences pay {Math.round(BALANCE.blackMarketSellRatio * 100)}% of value for anything. They also sell mystery cards.</div><ShopList entries={[{ kind: 'card', id: 'mystery', price: 60 }, ...(loc.shop ?? []).filter((e) => !e.currency)]} /><div className="h3" style={{ margin: '6px 0 2px' }}>Sell</div><SellList ratio={BALANCE.blackMarketSellRatio} black /></>;
    case 'Buy Cards': return <CardShop />;
    case 'Remove Cards': case 'Lift Curses': return <RemoveCards discount={facility === 'witch'} />;
    case 'Guild': return <GuildTab />;
    case 'Chest': return <ChestTab />;
    case 'Court': return <CourtTab />;
  }
  return null;
}

// ---------- Tavern ----------
function InnTab() {
  const save = useGame((s) => s.save)!;
  const rest = useGame((s) => s.restAtInn);
  const loc = LOCATIONS[save.currentNodeId];
  const rumors = [
    'They say the Big Monkey King hoards a banana of solid gold.',
    'Combine a potion with a weapon at a station and it takes on the potion\'s element.',
    'Armored foes laugh at swords. Bring a mace, or lightning.',
    'Undead don\'t feel poison. Holy water, though... that stings them.',
    'A Perfect strike can interrupt a boss\'s big telegraphed attack!',
    'Old Mag in the Mistwood will Dark Forge your weapon, for a price.',
    'Fairies don\'t take coin. Bring shiny trinkets.',
    'Eating dense, crafted meals beats stuffing yourself with berries.',
  ];
  const r = rumors[(save.day + loc.x) % rumors.length];
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="row panel light" style={{ gap: 8 }}>
        <Icon k="mug" size={32} />
        <div className="col grow" style={{ gap: 2 }}>
          <div className="h3">Rest at the Inn · {BALANCE.innCost}g</div>
          <div className="small">Restore all HP, digest some food, and start a new day (gathering spots and the notice board refresh). You leave Well-Rested: +5% Perfect zone and +1 Resolve for your next dungeon.</div>
        </div>
        <button className="btn gold" onClick={rest}>Rest</button>
      </div>
      <div className="panel light small"><b>Rumor:</b> "{r}"</div>
      <div className="small muted">Day {save.day}</div>
    </div>
  );
}

function QuestRow({ qid, action }: { qid: string; action?: React.ReactNode }) {
  const save = useGame((s) => s.save)!;
  const q = QUESTS[qid];
  const done = questComplete(save, qid);
  const o = q.objective;
  const progress = o.type === 'kill' ? `${Math.min(save.questProgress[qid] ?? 0, o.count)}/${o.count}` : o.type === 'deliver' ? `${Math.min(save.carriedInventory[o.itemId] ?? 0, o.qty)}/${o.qty}` : done ? 'Done' : '';
  return (
    <div className="panel light row" style={{ gap: 6 }}>
      <Icon k={q.main ? 'crown' : q.repeatable ? 'coin' : 'scroll'} />
      <div className="col grow" style={{ gap: 1 }}>
        <div className="row"><b>{q.name}</b>{q.main && <span className="tiny gold-t">MAIN</span>}{progress && <span className={`small ${done ? 'good-t' : 'muted'}`}>{progress}</span>}</div>
        <div className="small">{q.description}</div>
        <div className="tiny muted">Reward: {q.rewardGold}g, {q.rewardXp} XP{q.rewardItems ? ', ' + Object.entries(q.rewardItems).map(([k, v]) => `${v}× ${itemInfo(k).name}`).join(', ') : ''}</div>
      </div>
      {action}
    </div>
  );
}

function QuestTab() {
  const save = useGame((s) => s.save)!;
  const accept = useGame((s) => s.acceptQuest);
  const turnIn = useGame((s) => s.turnIn);
  const avail = availableQuests(save, 'tavern').filter((q) => !q.main);
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="h3">Active</div>
      {save.activeQuests.filter((q) => QUESTS[q]?.giver !== 'board').map((q) => (
        <QuestRow key={q} qid={q} action={!QUESTS[q].main && questComplete(save, q) ? <button className="btn gold" onClick={() => turnIn(q)}>Turn in</button> : undefined} />
      ))}
      {avail.length > 0 && <div className="h3">Available</div>}
      {avail.map((q) => <QuestRow key={q.id} qid={q.id} action={<button className="btn" onClick={() => accept(q.id)}>Accept</button>} />)}
    </div>
  );
}

function BountyTab() {
  const save = useGame((s) => s.save)!;
  const accept = useGame((s) => s.acceptQuest);
  const turnIn = useGame((s) => s.turnIn);
  const active = save.activeQuests.filter((q) => QUESTS[q]?.giver === 'board');
  const avail = availableQuests(save, 'board');
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="small muted">Repeatable bounties. The board refreshes each new day.</div>
      {active.map((q) => <QuestRow key={q} qid={q} action={questComplete(save, q) ? <button className="btn gold" onClick={() => turnIn(q)}>Claim</button> : undefined} />)}
      {avail.map((q) => <QuestRow key={q.id} qid={q.id} action={<button className="btn" onClick={() => accept(q.id)}>Take</button>} />)}
      {!active.length && !avail.length && <div className="small muted">No bounties posted. Check back tomorrow.</div>}
    </div>
  );
}

// ---------- Shops ----------
function entryKey(e: ShopEntry) { return e.id; }

function ShopList({ entries }: { entries: ShopEntry[] }) {
  const save = useGame((s) => s.save)!;
  const buy = useGame((s) => s.buy);
  const learn = useGame((s) => s.learn);
  return (
    <div className="row wrap" style={{ gap: 4, alignItems: 'stretch' }}>
      {entries.map((e, i) => {
        const have = e.currency ? (save.carriedInventory[e.currency] ?? 0) : save.gold;
        const afford = have >= e.price;
        if (e.kind === 'card') {
          const name = e.id === 'mystery' ? 'Mystery Card' : CARDS[e.id].name;
          return (
            <div key={i} className="panel light col" style={{ width: 138, gap: 2 }}>
              <div className="row"><Icon k={e.id === 'mystery' ? 'coin' : CARDS[e.id].icon} /><b className="small">{name}</b></div>
              <div className="tiny">{e.id === 'mystery' ? 'A random black-market card. Who knows?' : CARDS[e.id].description}</div>
              <div className="row"><GoldLabel n={e.price} currency={e.currency} /><div className="grow" /><button className="btn small gold" disabled={!afford} onClick={() => buy(e)}>Buy</button></div>
            </div>
          );
        }
        const info = itemInfo(entryKey(e));
        const known = e.kind === 'blueprint' && info.item?.blueprintRecipeId && false;
        return (
          <div key={i} className="panel light row" style={{ width: 138, gap: 4 }}>
            <ItemSlot k={e.id} />
            <div className="col grow" style={{ gap: 1, minWidth: 0 }}>
              <div className="small" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{info.name}</div>
              <div className="row"><GoldLabel n={e.price} currency={e.currency} />{(save.carriedInventory[e.id] ?? 0) > 0 && <span className="tiny muted">have {save.carriedInventory[e.id]}</span>}</div>
            </div>
            <div className="col" style={{ gap: 2 }}>
              <button className="btn small gold" disabled={!afford || !!known} onClick={() => buy(e)}>Buy</button>
              {e.kind === 'blueprint' && (save.carriedInventory[e.id] ?? 0) > 0 && <button className="btn small" onClick={() => learn(e.id)}>Read</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SellList({ ratio, black }: { ratio: number; black?: boolean }) {
  const save = useGame((s) => s.save)!;
  const sell = useGame((s) => s.sell);
  const items = Object.entries(save.carriedInventory).filter(([k]) => itemInfo(k).kind !== 'trophy' || black);
  if (!items.length) return <div className="small muted">You have nothing to sell.</div>;
  return (
    <div className="row wrap" style={{ gap: 4 }}>
      {items.map(([k, n]) => {
        const price = Math.max(1, Math.floor(itemInfo(k).value * ratio));
        return (
          <div key={k} className="panel light row" style={{ width: 112, gap: 3 }}>
            <ItemSlot k={k} qty={n} />
            <div className="col grow" style={{ gap: 1 }}><GoldLabel n={price} /></div>
            <div className="col" style={{ gap: 1 }}>
              <button className="btn small" onClick={() => sell(k, 1, black)}>Sell</button>
              {n > 1 && <button className="btn small" onClick={() => sell(k, n, black)}>All</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Crafting ----------
export function CraftList({ stations, filter, note }: { stations: StationId[]; filter: StationId[]; note?: string }) {
  const save = useGame((s) => s.save)!;
  const craft = useGame((s) => s.craft);
  const recipes = Object.values(RECIPES).filter((r) => filter.includes(r.station) && save.unlockedRecipeIds.includes(r.id));
  const count = (id: string) => (save.carriedInventory[id] ?? 0) + (save.globalChest[id] ?? 0);
  return (
    <div className="col" style={{ gap: 3 }}>
      {note && <div className="small muted">{note}</div>}
      <div className="tiny muted">Materials are taken from your bag first, then from the Global Linked Chest.</div>
      <div className="row wrap" style={{ gap: 4 }}>
        {recipes.map((r) => {
          const can = stations.includes(r.station) && Object.entries(r.inputs).every(([k, v]) => count(k) >= v);
          return (
            <div key={r.id} className="panel light row" style={{ width: 186, gap: 4 }}>
              <ItemSlot k={r.outputId} qty={r.outputQty} />
              <div className="col grow" style={{ gap: 1 }}>
                <div className="small"><b>{itemInfo(r.outputId).name}</b></div>
                <div className="row wrap" style={{ gap: 2 }}>
                  {Object.entries(r.inputs).map(([k, v]) => (
                    <span key={k} className="row" style={{ gap: 1 }} {...tipProps(() => itemInfo(k).name)}>
                      <Icon k={itemInfo(k).icon} size={10} /><span className={`tiny mono ${count(k) >= v ? 'good-t' : 'bad-t'}`}>{count(k)}/{v}</span>
                    </span>
                  ))}
                </div>
                {!stations.includes(r.station) && <div className="tiny bad-t">Needs {stationLabel(r.station)}</div>}
              </div>
              <button className="btn small gold" disabled={!can} onClick={() => craft(r.id, stations)}>Craft</button>
            </div>
          );
        })}
        {!recipes.length && <div className="small muted">No recipes known for this station. Find blueprints from bosses and shops.</div>}
      </div>
    </div>
  );
}

export function CombineBench({ stations }: { stations: StationId[] }) {
  const save = useGame((s) => s.save)!;
  const combine = useGame((s) => s.combine);
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const pool: Array<[string, number]> = [[save.equipped.mainHand, 1], ...Object.entries(save.carriedInventory)];
  const pick = (k: string) => { if (!a) setA(k); else if (!b && k !== a) setB(k); else { setA(k); setB(null); } };
  const prev = a && b ? combinationPreview(a, b) : null;
  return (
    <div className="col" style={{ gap: 5 }}>
      <div className="small muted">Combine two items: infuse weapons with potions or boss trophies, or upgrade meals. Your equipped weapon is listed first.</div>
      <div className="row" style={{ gap: 6, justifyContent: 'center' }}>
        <div className="slot" style={{ width: 30, height: 30 }} onClick={() => setA(null)}>{a && <Icon k={itemInfo(a).icon} />}</div>
        <span className="h2">+</span>
        <div className="slot" style={{ width: 30, height: 30 }} onClick={() => setB(null)}>{b && <Icon k={itemInfo(b).icon} />}</div>
        <span className="h2">=</span>
        <div className="panel light" style={{ width: 230, minHeight: 30 }}>
          {prev ? (prev.ok ? <div className="col" style={{ gap: 1 }}><b className="small good-t">{prev.name}</b><span className="tiny">{prev.description}</span>{prev.station && !stations.includes(prev.station) && <span className="tiny bad-t">Requires {stationLabel(prev.station)}</span>}</div> : <span className="small bad-t">{prev.reason}</span>) : <span className="small muted">Pick two items below.</span>}
        </div>
        <button className="btn gold" disabled={!prev?.ok} onClick={() => { if (a && b) { combine(a, b, stations); setA(null); setB(null); } }}>Combine</button>
      </div>
      <div className="row wrap" style={{ gap: 2 }}>
        {pool.map(([k, n]) => <ItemSlot key={k} k={k} qty={n} selected={k === a || k === b} onClick={() => pick(k)} />)}
      </div>
      {save.discoveredCombos.length > 0 && <div className="tiny muted">Discovered combinations: {save.discoveredCombos.length}</div>}
    </div>
  );
}

function RepairTab({ master }: { master: boolean }) {
  const save = useGame((s) => s.save)!;
  const repair = useGame((s) => s.repair);
  const reinforce = useGame((s) => s.reinforce);
  const w = resolveWeapon(save.equipped.mainHand);
  const dur = weaponDurability(save);
  const cost = repairCost(save);
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="panel light row" style={{ gap: 8 }}>
        <ItemSlot k={save.equipped.mainHand} size={30} />
        <div className="col grow">
          <b>{w.name}</b>
          <div className="small">Durability {Math.ceil(dur)}/{w.maxDurability}{dur <= 0 && <span className="bad-t"> · DULLED (50% damage, no Perfect crits)</span>}</div>
        </div>
        <button className="btn gold" disabled={cost <= 0} onClick={repair}>Repair · {cost}g</button>
      </div>
      {master && (
        <div className="panel light row" style={{ gap: 8 }}>
          <Icon k="anvil" size={24} />
          <div className="col grow"><b>Master Reinforcement</b><div className="small">The master smith tempers your equipped weapon and fully repairs it. (One time per weapon, 150g.)</div></div>
          <button className="btn gold" disabled={!!save.flags[`reinforced_${save.equipped.mainHand}`]} onClick={reinforce}>Reinforce</button>
        </div>
      )}
      <div className="small muted">Tip: Repair Kits (crafted at a Forge) let you fix your weapon between dungeon waves.</div>
    </div>
  );
}

// ---------- Scribe ----------
function CardShop() {
  const save = useGame((s) => s.save)!;
  const buy = useGame((s) => s.buy);
  const castle = LOCATIONS[save.currentNodeId].type === 'castle_town';
  const pool = castle ? SHOP_CARD_POOL : SHOP_CARD_POOL.slice(0, 8);
  const price = (id: string) => (CARDS[id].manaCost >= 2 ? 70 : 45) + (castle ? 10 : 0) - (id === 'field_bandage' ? 10 : 0);
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="small muted">Cards bought here are permanent additions to your deck.{castle ? ' The Grand Library stocks every card.' : ''}</div>
      <div className="row wrap" style={{ gap: 8, paddingLeft: 4, paddingTop: 4 }}>
        {pool.map((id) => (
          <div key={id} className="col" style={{ alignItems: 'center', gap: 3 }}>
            <CardView id={id} />
            <button className="btn small gold" disabled={save.gold < price(id)} onClick={() => buy({ kind: 'card', id, price: price(id) })}>{price(id)}g</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RemoveCards({ discount }: { discount: boolean }) {
  const save = useGame((s) => s.save)!;
  const remove = useGame((s) => s.removeCard);
  const cost = BALANCE.cardRemovalBase + (save.flags.removals_done ? 25 : 0) - (discount ? 20 : 0);
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="small muted">Trim weak cards from your permanent deck ({cost}g each{discount ? ', Old Mag\'s discount' : ''}). Gear cards come from equipment and can't be removed here.</div>
      <div className="row wrap" style={{ gap: 8, paddingLeft: 4, paddingTop: 4 }}>
        {save.deck.map((id, i) => (
          <div key={i} className="col" style={{ alignItems: 'center', gap: 3 }}>
            <CardView id={id} />
            <button className="btn small red" disabled={save.gold < cost || save.deck.length <= 5} onClick={() => remove(i)}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function GuildTab() {
  const save = useGame((s) => s.save)!;
  const respec = useGame((s) => s.respecSkills);
  const trade = useGame((s) => s.tradeSigil);
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="panel light row" style={{ gap: 8 }}>
        <Icon k="star" size={24} />
        <div className="col grow"><b>Skill Respec · {BALANCE.respecCost}g</b><div className="small">Refund every Skill Point to pivot your build. Skill cards leave your deck.</div></div>
        <button className="btn gold" disabled={!save.unlockedSkillIds.length || save.gold < BALANCE.respecCost} onClick={respec}>Respec</button>
      </div>
      <div className="panel light row" style={{ gap: 8 }}>
        <Icon k="sigil" size={24} />
        <div className="col grow"><b>Sigil Exchange</b><div className="small">Trade an Ascended Sigil from an Apex bounty for 3 Dungeon Essence (spent on Mastery Ranks).</div></div>
        <button className="btn gold" disabled={!(save.carriedInventory.ascended_sigil ?? 0)} onClick={trade}>Trade</button>
      </div>
    </div>
  );
}

// ---------- Bank ----------
function ChestTab() {
  const save = useGame((s) => s.save)!;
  const deposit = useGame((s) => s.deposit);
  const withdraw = useGame((s) => s.withdraw);
  const dg = useGame((s) => s.depositGold);
  const wg = useGame((s) => s.withdrawGold);
  return (
    <div className="col" style={{ gap: 5 }}>
      <div className="small muted">Every bank shares one Global Linked Chest. Anything stored here is safe if you fall in battle. Click an item to move one; right-click to move all.</div>
      <div className="row" style={{ alignItems: 'flex-start', gap: 6 }}>
        <div className="panel light col grow" style={{ gap: 3 }}>
          <div className="row"><b>Carried</b><div className="grow" /><GoldLabel n={save.gold} /><button className="btn small" onClick={() => dg(save.gold)}>Bank all gold</button></div>
          <div className="row wrap" style={{ gap: 2 }}>
            {Object.entries(save.carriedInventory).map(([k, n]) => (
              <div key={k} onContextMenu={(e) => { e.preventDefault(); deposit(k, n); }}><ItemSlot k={k} qty={n} onClick={() => deposit(k, 1)} /></div>
            ))}
          </div>
          <button className="btn small" onClick={() => { for (const [k, n] of Object.entries(save.carriedInventory)) if (itemInfo(k).kind === 'material' || itemInfo(k).kind === 'trophy' || itemInfo(k).kind === 'essence') deposit(k, n); }}>Deposit all materials & trophies</button>
        </div>
        <div className="panel light col grow" style={{ gap: 3 }}>
          <div className="row"><b>Global Chest</b><div className="grow" /><GoldLabel n={save.bankedGold} /><button className="btn small" onClick={() => wg(save.bankedGold)}>Withdraw gold</button></div>
          <div className="row wrap" style={{ gap: 2 }}>
            {Object.entries(save.globalChest).map(([k, n]) => (
              <div key={k} onContextMenu={(e) => { e.preventDefault(); withdraw(k, n); }}><ItemSlot k={k} qty={n} onClick={() => withdraw(k, 1)} /></div>
            ))}
            {!Object.keys(save.globalChest).length && <span className="small muted">Empty</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

function CourtTab() {
  const save = useGame((s) => s.save)!;
  const talk = useGame((s) => s.talkTo);
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="panel light row" style={{ gap: 8 }}>
        <Icon k="crown" size={24} />
        <div className="col grow"><b>King Aldric</b><div className="small">{save.flags.boss_demon_king ? 'The realm is saved! But Ascended horrors stir. The Crown offers Apex bounties at every boss lair (select the lair on the world map).' : 'The King awaits news of your progress.'}</div></div>
        <button className="btn gold" onClick={() => talk('king')}>Speak</button>
      </div>
      <div className="panel light small">
        <b>Royal Bounties:</b> {save.flags.boss_demon_king ? 'Apex bounties are open for every regional boss. They drop Ascended Sigils and Dungeon Essence for infinite Mastery Ranks.' : 'Defeat the Demon King to unlock Apex bounties.'}
      </div>
    </div>
  );
}
