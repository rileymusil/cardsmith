import { LOCATIONS } from '../data/world';
import { computeDerived, xpToNext } from '../engine/progression';
import { readyQuests } from '../engine/dungeonFlow';
import { useGame, type Panel } from '../store/gameStore';
import { Bar, GoldLabel, Icon, tipProps } from './ui';

export function Hud() {
  const save = useGame((s) => s.save)!;
  const screen = useGame((s) => s.screen);
  const setPanel = useGame((s) => s.setPanel);
  const travel = useGame((s) => s.travel);
  const setScreen = useGame((s) => s.setScreen);
  const d = computeDerived(save);
  const loc = LOCATIONS[save.currentNodeId];
  const ready = readyQuests(save).length;
  const btn = (p: Panel, icon: string, label: string, badge?: number | boolean) => (
    <button className="btn icon small" onClick={() => setPanel(p)} style={{ position: 'relative' }} {...tipProps(() => label)}>
      <Icon k={icon} size={12} />
      <span>{label}</span>
      {badge ? <span style={{ position: 'absolute', right: -3, top: -3, background: '#e0444a', color: '#fff', fontSize: 6, padding: '0 2px', boxShadow: '0 0 0 1px #0e0a14' }}>{typeof badge === 'number' ? badge : '!'}</span> : null}
    </button>
  );
  return (
    <div className="panel row" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 20, padding: '2px 5px', gap: 6, zIndex: 20 }}>
      <div className="col" style={{ gap: 0, minWidth: 64 }}>
        <span className="small" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{save.name}</span>
        <span className="tiny muted mono">Lv {save.level}</span>
      </div>
      <div className="col" style={{ gap: 1 }} {...tipProps(() => `HP ${save.hp}/${d.maxHp}`)}>
        <Bar value={save.hp} max={d.maxHp} color="var(--hp)" label={`${save.hp}/${d.maxHp}`} width={70} />
        <Bar value={save.xp} max={xpToNext(save.level)} color="#8a6aff" width={70} height={3} />
      </div>
      <div {...tipProps(() => `Fullness ${save.fullness}%. Food fills you up; walking between dungeon fights digests 25%.`)}>
        <Bar value={save.fullness} max={100} color="#d8a03a" label={`Full ${save.fullness}%`} width={52} />
      </div>
      <GoldLabel n={save.gold} />
      {save.activeFoodBuffs.length > 0 && (
        <div className="row" style={{ gap: 1 }} {...tipProps(() => save.activeFoodBuffs.map((b) => `${b.name} (${b.encountersLeft} fights)`).join(', '))}>
          {save.activeFoodBuffs.map((b) => <Icon key={b.id} k="star" size={10} />)}
        </div>
      )}
      {save.wellRested && <span className="tiny good-t" {...tipProps(() => 'Well-Rested: +5% Perfect zone and +1 Resolve until your next dungeon.')}>RESTED</span>}
      <div className="grow" />
      {screen === 'settlement'
        ? <button className="btn icon small gold" onClick={() => setScreen('world')}><Icon k="scroll" size={12} />World Map</button>
        : loc?.facilities && (loc.type !== 'goblin_hideout' || save.flags.liberated_grimtooth) && <button className="btn icon small gold" onClick={() => travel(loc.id)}><Icon k="mug" size={12} />Enter {loc.type === 'goblin_hideout' ? 'Market' : 'Town'}</button>}
      {btn('character', 'chest', 'Gear', false)}
      {btn('deck', 'book', 'Deck')}
      {btn('recipes', 'scroll', 'Recipes')}
      {btn('skills', 'star', 'Skills', save.unspentSkillPoints + save.unspentStatPoints)}
      {btn('quests', 'quill', 'Quests', ready)}
      {btn('settings', 'gear', '')}
    </div>
  );
}
