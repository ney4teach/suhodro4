import assert from 'node:assert/strict'
import { ALL_DEFS, MERGED_TOWERS, TOWERS } from '../src/game/config'
import { Game } from '../src/game/engine'
import { CLASSIC_MAP } from '../src/game/map'
import type { ArmorType, Creep, MergeDef, Vec } from '../src/game/types'

const fixtures: Record<string, { armor: ArmorType; targets: number; boss?: boolean; seconds?: number }> = {
  flame_archer: { armor: 'heavy', targets: 1 },
  volcano: { armor: 'medium', targets: 4 },
  thunder_crossbow: { armor: 'light', targets: 4 },
  frost_hunter: { armor: 'light', targets: 3 },
  siege_engine: { armor: 'heavy', targets: 3, boss: true },
  time_guardian: { armor: 'medium', targets: 1 },
  storm_mortar: { armor: 'medium', targets: 5 },
  steam_boiler: { armor: 'heavy', targets: 4 },
  bastion: { armor: 'universal', targets: 1 },
  eternity_prism: { armor: 'heavy', targets: 1, boss: true },
  auto_arsenal: { armor: 'medium', targets: 1, seconds: 40 },
  stone_titan: { armor: 'medium', targets: 4 },
}

type Simulation = {
  updateCreeps(dt: number): void
  updateTowers(dt: number): void
  updateProjectiles(dt: number): void
}
function creep(id: number, dist: number, armor: ArmorType, boss = false): Creep {
  const maxHp = 1e7 // замер урона за окно без переполнения урона по убитым целям
  return {
    uid: 1000 + id, dist, kind: boss ? 'titan' : 'trooper', armor, maxHp, hp: maxHp,
    speed: 0, size: 10, isBoss: boss, gold: 0, livesCost: 1,
    burnDps: 0, burnUntil: 0, burnSource: '', stunnedUntil: 0, markedUntil: 0,
    markedBonus: 0, goldMult: 1, slowPct: 0, slowUntil: 0, vulnBonus: 0, vulnUntil: 0,
  }
}
function arrange(recipe: MergeDef, level: number, fused: boolean, a: Vec, b: Vec) {
  const game = new Game()
  game.useMap(CLASSIC_MAP)
  game.beginPreview()
  game.unlockAllTowers()
  game.gold = 100000
  const p = game.build(a.x, a.y, recipe.parents[0]).towerId
  const q = game.build(b.x, b.y, recipe.parents[1]).towerId
  assert.ok(p && q)
  for (const id of [p, q]) {
    for (let n = 1; n < level; n++) assert.ok(game.upgrade(id).ok)
  }
  if (fused) {
    const budget = game.gold
    const combinedInvestment = game.towers.reduce((total, tower) => total + tower.invested, 0)
    assert.ok(game.merge(p, q).ok)
    assert.equal(game.gold, budget)
    assert.equal(game.towers.length, 1)
    assert.equal(game.towers[0].invested, combinedInvestment)
    assert.equal(game.towers[0].defId, recipe.id)
    assert.deepEqual({ x: game.towers[0].x, y: game.towers[0].y }, b)
  }
  return game
}
function run(game: Game, targets: Creep[], seconds: number) {
  game.creeps = targets
  game.wave = 6
  const s = game as unknown as Simulation
  const dt = 0.02
  for (let frame = 0; frame < Math.round(seconds / dt); frame++) {
    game.time += dt
    s.updateCreeps(dt)
    s.updateTowers(dt)
    s.updateProjectiles(dt)
    game.effects = []
    game.floats = []
  }
  return targets.map(c => c.maxHp - c.hp)
}
function damage(recipe: MergeDef, level: number, fused: boolean) {
  const spec = fixtures[recipe.id]
  assert.ok(spec, `Добавьте типовой сценарий для ${recipe.id}`)
  // Клетки смотрят на один отрезок, а дальний болт идёт вдоль него.
  const a = { x: 100, y: 180 }
  const b = { x: 140, y: 180 }
  const dists = recipe.id === 'siege_engine' || recipe.id === 'thunder_crossbow'
    ? [171, 190, 209, 228, 247]
    : [155, 176, 195, 216, 236]
  const targets = dists.slice(0, spec.targets).map((dist, index) => creep(index, dist, spec.armor, spec.boss === true && index === 0))
  return run(arrange(recipe, level, fused, a, b), targets, spec.seconds ?? 24)
    .reduce((sum, dealt) => sum + dealt, 0)
}

const initialRandom = Math.random
const comparisons: { name: string; ratio: number; level: number }[] = []
try {
  assert.equal(ALL_DEFS.archer.name, 'Пневмострел')
  assert.equal(new Set([...TOWERS, ...MERGED_TOWERS].map(d => d.name)).size, 27)
  for (const recipe of MERGED_TOWERS) {
    for (const level of [3, 5]) {
      function measure(fused: boolean) {
        let n = 12345
        Math.random = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296)
        return damage(recipe, level, fused)
      }
      const separate = measure(false), fused = measure(true)
      assert.ok(separate > 0)
      const ratio = fused / separate
      comparisons.push({ name: recipe.name, ratio, level })
      console.log(`${recipe.id} L${level}: ${separate.toFixed(1)} → ${fused.toFixed(1)} (×${ratio.toFixed(2)})`)
    }
  }
  const a = { x: 100, y: 180 }, b = { x: 220, y: 180 };
  const measureSplit = (fused: boolean) => run(
    arrange(MERGED_TOWERS[0], 3, fused, a, b),
    [creep(0, 30, 'light'), creep(1, 382, 'medium')],
    12
  )
  const split = measureSplit(false), joined = measureSplit(true)
  assert.ok(split[0] > 0 && split[1] > 0)
  assert.equal(joined[0], 0)
  assert.ok(joined[1] > 0)
  if (!process.argv.includes('--report-only')) {
    for (const { name, ratio, level } of comparisons) {
      assert.ok(ratio >= 1.12, `${name}, ур. ${level}: типовое слияние даёт только ×${ratio.toFixed(2)}`)
    }
  }
  console.log('✓ две отдельные клетки по-прежнему дают охват, который слияние теряет')
} finally {
  Math.random = initialRandom
}
