import {
  ARMOR_HP_MULT, ARMOR_SPEED, AVATAR, BOSS_ESCORTS, BOSS_GOLD_MULT, BOSS_HP_MULT,
  BOSS_SPEED, HP_PLAYTEST_MULT, START_GOLD, WAVES, goldForKill, hpForWave, waveBonus,
} from '../src/game/config'

// Референс checker: условная смешанная башня (не конкретная покупка), без аур,
// улучшений, утечек и переброса целей. Это грубая проверка кривой, не балансное доказательство.
const waves = WAVES.map(w => {
  const hp = hpForWave(w.n) * HP_PLAYTEST_MULT
  const bounty = goldForKill(w.n)
  return {
    clear_bonus: waveBonus(w.n) * w.bonusMult,
    groups: w.kind === 'boss' ? [
      { count: 1, hp: hp * BOSS_HP_MULT, speed: BOSS_SPEED, spacing: 3, bounty: bounty * BOSS_GOLD_MULT + AVATAR.passiveBonus },
      { count: BOSS_ESCORTS, hp: hp * ARMOR_HP_MULT.medium, speed: ARMOR_SPEED.medium, spacing: 1.2, bounty: bounty + AVATAR.passiveBonus },
    ] : [
      { count: w.count, hp: hp * w.hpMult * ARMOR_HP_MULT[w.armor], speed: ARMOR_SPEED[w.armor],
        spacing: w.spawnInterval, bounty: bounty * w.goldMult + AVATAR.passiveBonus },
    ],
  }
})
console.log(JSON.stringify({ start_gold: START_GOLD, tower: { cost: 100, dps: 18 }, kill_zone: 430, efficiency: 0.55, waves }))
