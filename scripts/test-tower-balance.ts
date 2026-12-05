import assert from 'node:assert/strict'
import { ALL_DEFS, BOSS_CONTROL_RECOVERY, LEVEL_MULT, START_GOLD } from '../src/game/config'
import { Game, rollPool, upgradeCost } from '../src/game/engine'
import { CLASSIC_MAP, pointAtLength } from '../src/game/map'
import type { Creep, Tower, TowerDefinition } from '../src/game/types'

type Internals = {
  updateTowers(dt: number): void
  fireTower(tower: Tower, def: TowerDefinition, targets: Creep[], range: number): void
  updateProjectiles(dt: number): void
  applyStun(creep: Creep, duration: number, fullBossDuration?: boolean): boolean
  applySlow(creep: Creep, pct: number, duration: number): void
  applyBurn(creep: Creep, burn: { dps: number; dur: number }, source: string): void
}
function creep(uid: number, dist: number, boss = false): Creep {
  return {
    uid, dist, kind: boss ? 'titan' : 'trooper', armor: boss ? 'heavy' : 'medium',
    hp: 10000, maxHp: 10000, speed: 0, size: 10, isBoss: boss,
    gold: 0, livesCost: 1, burnDps: 0, burnUntil: 0, burnSource: '', stunnedUntil: 0,
    markedUntil: 0, markedBonus: 0, goldMult: 1, slowPct: 0, slowUntil: 0, vulnBonus: 0, vulnUntil: 0,
  }
}
function setup(id: string, level: number) {
  const g = new Game()
  g.useMap(CLASSIC_MAP)
  g.unlockAllTowers()
  if (!g.shop.includes(id)) g.shop.push(id)
  g.beginPreview()
  g.gold = 10000
  const built = g.build(300, 200, id)
  assert.ok(built.ok && built.towerId)
  const t = g.towerById(built.towerId)!
  t.level = level
  return { g, t, i: g as unknown as Internals, d: ALL_DEFS[id] }
}
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

{
  for (let n = 0; n < 128; n++) {
    const pool = rollPool(true)
    assert.equal(new Set(pool).size, 5)
    assert.ok(pool.includes('sentry') && pool.includes('archer'))
    assert.ok(ALL_DEFS.sentry.price + ALL_DEFS.archer.price <= START_GOLD)
    for (const attack of ['crush', 'magic']) {
      assert.ok(pool.some(id => {
        const d = ALL_DEFS[id]
        return !d.merged && d.attack === attack && d.price <= START_GOLD
      }))
    }
  }
  const { g, t, d } = setup('archer', 1)
  for (let n = 1; n < 5; n++) {
    const before = g.gold
    const cost = upgradeCost(d, n)
    assert.ok(g.upgrade(t.id).ok)
    assert.equal(before - g.gold, cost)
    if (n > 1) assert.ok(cost > upgradeCost(d, n - 1))
  }
}
{
  for (const id of ['mortar', 'storm_mortar']) {
    const { g, t, i, d } = setup(id, 5)
    const targets = [creep(100, 100), creep(101, 140), creep(102, 180)]
    i.fireTower(t, d, [targets[0]], d.range)
    assert.equal(g.projectiles.length, 1)
    g.projectiles.length = 0
    i.fireTower(t, d, targets, d.range)
    const count = id === 'mortar' ? 3 : 2
    assert.deepEqual(g.projectiles.map(p => p.targetUid), targets.slice(0, count).map(c => c.uid))
    near(g.projectiles[1].damage / g.projectiles[0].damage, 0.55)
  }
}
{
  const { g, t, i, d } = setup('catapult', 5)
  const targets = [creep(100, 100), creep(101, 145), creep(102, 176), creep(103, 207)]
  g.creeps = targets
  i.fireTower(t, d, targets, d.range)
  Object.assign(g.projectiles[0], pointAtLength(targets[0].dist))
  i.updateProjectiles(0.01)
  const dealt = targets.map(c => c.maxHp - c.hp)
  assert.ok(dealt[0] > dealt[1] && dealt[1] > dealt[2], dealt.join(','))
  assert.ok(dealt[2] > 0, 'осколки за краем взрыва должны наносить урон')
  assert.equal(dealt[3], 0)
}
{
  const { g, t, i, d } = setup('ballista', 1)
  const origin = pointAtLength(20)
  Object.assign(t, origin)
  const targets = [55, 85, 115, 145, 175, 205, 235].map((dist, index) => creep(100 + index, dist))
  g.creeps = targets
  i.fireTower(t, d, [targets[1]], d.range)
  const damage = () => targets.map(c => c.maxHp - c.hp)
  assert.equal(damage().filter(Boolean).length, 3)
  assert.ok(damage()[0] > damage()[1] && damage()[1] > damage()[2])
  for (const c of targets) c.hp = c.maxHp
  t.level = 5
  i.fireTower(t, d, [targets[1]], d.range)
  assert.equal(damage().filter(Boolean).length, 5)
}
{
  const c = creep(100, 100, true)
  const { g, i } = setup('chrono', 5)
  assert.equal(i.applyStun(c, 1.2), true)
  near(c.stunnedUntil, 0.65)
  g.time = 0.7
  assert.equal(i.applyStun(c, 1, true), false)
  g.time = 0.65 + BOSS_CONTROL_RECOVERY
  assert.equal(i.applyStun(c, 1, true), true)
  near(c.stunnedUntil, g.time + 1)
  i.applySlow(c, 0.3, 2)
  near(c.slowPct, 0.3 * 0.55)
}
{
  const { g, t, i, d } = setup('pyro', 5)
  const target = creep(100, 100), nearTarget = creep(101, 141)
  g.creeps = [target, nearTarget]
  i.fireTower(t, d, [target], d.range)
  assert.equal(nearTarget.burnDps, 0, 'огонь перескакивает только при попадании')
  Object.assign(g.projectiles[0], pointAtLength(target.dist))
  i.updateProjectiles(.01)
  near(nearTarget.burnDps, d.burn!.dps * Math.sqrt(LEVEL_MULT[4]))
  g.time = 1
  i.applyBurn(nearTarget, { dps: 1, dur: 20 }, 'weaker')
  near(nearTarget.burnUntil, 3)
  i.applySlow(nearTarget, 0.35, 2)
  g.time = 2
  i.applySlow(nearTarget, 0.2, 20)
  near(nearTarget.slowPct, 0.35)
  near(nearTarget.slowUntil, 3)
}
{
  for (const [id, level, shot, multiplier] of [
    ['crossbow', 1, 6, 1.65],
    ['crossbow', 5, 5, 2.4],
    ['thunder_crossbow', 3, 4, 2],
  ] as const) {
    const { g, t, i, d } = setup(id, level)
    t.shotCount = shot
    i.fireTower(t, d, [creep(100, 90)], d.range)
    const p = g.projectiles[0]
    assert.ok(p.crit)
    near(p.damage, d.damage * LEVEL_MULT[level - 1] * multiplier)
    if (id === 'thunder_crossbow') {
      assert.equal(p.chain, 3)
      near(p.chainDamage!, d.damage * LEVEL_MULT[level - 1] * 0.85)
    }
  }
}
{
  const { g, t, i } = setup('auto_arsenal', 5)
  g.creeps = [creep(100, 330), creep(101, 310)]
  for (let j = 0; j < 80; j++) {
    t.cooldown = 0
    i.updateTowers(0.05)
    assert.equal(g.projectiles.at(-1)?.targetUid, 100)
  }
  near(t.rampMult, 2.2)
}
console.log('✓ 8 balance regression groups passed')
