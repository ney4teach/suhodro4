// Конфигурация баланса прототипа — основа GDD_Tower_Defense_v2, настройки баланса прототипа
// «Данные баланса: JSON/ресурсы конфигурации — баланс без перекомпиляции»

import type {
  ArmorType,
  AttackType,
  CreepKind,
  MergeDef,
  TowerDef,
  Vec,
} from './types'

// ─── Матрица урона (GDD: «Матрица урона») ───────────────────────────────
// Специализированная атака бьёт «свою» броню на 150%,
// универсальная — любую на 80%, кроме универсальной брони.
export const DAMAGE_MATRIX: Record<AttackType, Record<ArmorType, number>> = {
  pierce: { light: 1.5, medium: 1.0, heavy: 0.7, universal: 0.9 },
  crush: { light: 0.7, medium: 1.5, heavy: 1.0, universal: 0.9 },
  magic: { light: 1.0, medium: 0.7, heavy: 1.5, universal: 0.9 },
  universal: { light: 0.8, medium: 0.8, heavy: 0.8, universal: 1.2 },
}

// Множители HP по типу брони (GDD: «Враги и броня»)
export const ARMOR_HP_MULT: Record<ArmorType, number> = {
  light: 0.7,
  medium: 1.0,
  heavy: 1.4,
  universal: 1.1,
}

export const ARMOR_SPEED: Record<ArmorType, number> = {
  light: 40,
  medium: 34,
  heavy: 28,
  universal: 34,
}

// ─── Виды врагов (GDD «Враги и броня»: бегуны и рои, пехота и наездники, латники и големы,
// порождения Разлома). Внутри типа брони два вида, множители парные — среднее по волне ≈ 1.
export interface CreepKindDef {
  name: string
  armor: ArmorType
  hpMult: number
  speedMult: number
  size: number // радиус, px
}

export const CREEP_KINDS: Record<CreepKind, CreepKindDef> = {
  scuttler: { name: 'Паровой паук', armor: 'light', hpMult: 1.15, speedMult: 0.95, size: 11 },
  swarm: { name: 'Заводной жук', armor: 'light', hpMult: 0.85, speedMult: 1.1, size: 9 },
  trooper: { name: 'Заводной пехотинец', armor: 'medium', hpMult: 1.1, speedMult: 0.95, size: 13 },
  rider: { name: 'Паровой наездник', armor: 'medium', hpMult: 0.9, speedMult: 1.1, size: 13 },
  juggernaut: { name: 'Котельный латник', armor: 'heavy', hpMult: 0.9, speedMult: 1.05, size: 15 },
  golem: { name: 'Клёпаный голем', armor: 'heavy', hpMult: 1.15, speedMult: 0.9, size: 16 },
  rift: { name: 'Кристалл Разлома', armor: 'universal', hpMult: 1.1, speedMult: 0.95, size: 13 },
  wisp: { name: 'Искра Разлома', armor: 'universal', hpMult: 0.9, speedMult: 1.1, size: 11 },
  titan: { name: 'Титан-ИИ', armor: 'heavy', hpMult: 1, speedMult: 1, size: 26 },
}

/** Виды врагов для брони волны (кроме босса) */
export const KINDS_BY_ARMOR: Record<ArmorType, CreepKind[]> = {
  light: ['scuttler', 'swarm'],
  medium: ['trooper', 'rider'],
  heavy: ['juggernaut', 'golem'],
  universal: ['rift', 'wisp'],
}

export const ARMOR_NAMES: Record<ArmorType, string> = {
  light: 'Лёгкая',
  medium: 'Средняя',
  heavy: 'Тяжёлая',
  universal: 'Универсальная',
}

export const ARMOR_COLORS: Record<ArmorType, string> = {
  light: '#d4b483',
  medium: '#9aa0a6',
  heavy: '#6b6f76',
  universal: '#7aa874',
}

export const ATTACK_NAMES: Record<AttackType, string> = {
  pierce: 'Пронзающая',
  crush: 'Сокрушающая',
  magic: 'Энергетическая',
  universal: 'Универсальная',
}

// ─── Формулы экономики (GDD: «Экономика») ───────────────────────────────
export const HP_BASE = 60
export const hpForWave = (n: number) =>
  HP_BASE * (1 + 0.15 * n) * Math.pow(1.1, n)

// Плейтест v2.1: волны проходятся слишком тяжело — глобальный −30% HP
export const HP_PLAYTEST_MULT = 0.7

// Кооп-скейлинг из GDD: HP волн при 2 игроках ×1.85 (3 игрока ×2.7, 4 ×3.55)
export const COOP_HP_MULT = 1.85

export const goldForKill = (n: number) => Math.floor(2 + n / 3)
export const waveBonus = (n: number) => 25 + 6 * n

export const START_GOLD = 150
export const START_LIVES = 20
export const BOSS_GOLD_MULT = 20

// ─── Уровни башен (GDD: «Башни и уровни») ───────────────────────────────
export const LEVEL_MULT = [1.0, 1.9, 3.2, 5.0, 7.5]
export const MAX_LEVEL = 5
export const UPGRADE_COST_MULT = [0.85, 1, 1.15, 1.4] as const
export const SELL_RATIO = 0.7
export const MERGE_MIN_LEVEL = 3

// Множитель урона и модификаторы уровня
export function levelDamageMult(level: number) {
  return LEVEL_MULT[level - 1]
}
export function levelRangeMult(level: number) {
  return level >= 4 ? 1.1 : level >= 2 ? 1.05 : 1.0
}
export function levelIntervalMult(level: number) {
  return level >= 3 ? 0.9 : 1.0
}

// ─── 15 боевых башен (GDD: «15 боевых башен») ───────────────────────────
// Первые 6 — из прототипа; остальные 9 добавлены по таблице GDD.
// Урон в секунду ~ пропорционален цене (ориентир GDD), числа — стартовые, под плейтест.
export const TOWERS: TowerDef[] = [
  {
    id: 'sentry',
    name: 'Дозорный автомат',
    attack: 'universal',
    price: 36,
    damage: 6,
    interval: 0.75,
    range: 125,
    projSpeed: 420,
    color: '#b0a08a',
    glyph: '⚙',
    role: 'Стартовая защита: недорогая, хороша против универсальной брони',
    l5: '+20% урона по боссам',
    merged: false,
  },
  {
    id: 'archer',
    name: 'Пневмострел',
    attack: 'pierce',
    price: 50,
    damage: 5,
    interval: 0.53,
    range: 135,
    projSpeed: 520,
    proj: 'bolt',
    color: '#8fae6b',
    glyph: '🎯',
    role: 'Быстрые выстрелы по одиночным целям с лёгкой бронёй',
    l5: 'Два дротика: в разные цели или оба в одну',
    merged: false,
  },
  {
    id: 'crossbow',
    name: 'Заклёпочник',
    attack: 'pierce',
    price: 90,
    damage: 15,
    interval: 1.08,
    range: 165,
    projSpeed: 680,
    proj: 'bolt',
    color: '#7f9bb3',
    glyph: '🔩',
    role: 'Дальняя стрельба. Каждый 6-й выстрел наносит ×1,65',
    l5: 'Крит ×2,4 каждый 5-й выстрел',
    merged: false,
  },
  {
    id: 'catapult',
    name: 'Шлакомёт',
    attack: 'crush',
    price: 70,
    damage: 13,
    interval: 1.65,
    range: 130,
    projSpeed: 240,
    proj: 'rock',
    splash: 52,
    color: '#c2874f',
    glyph: '💥',
    role: 'Дешёвый ответ на плотные группы средней брони',
    l5: 'Осколки долетают за пределы взрыва',
    merged: false,
  },
  {
    id: 'mauler',
    name: 'Паромолот',
    attack: 'crush',
    price: 105,
    damage: 22,
    interval: 1.1,
    range: 100,
    projSpeed: 480,
    proj: 'hammer',
    stunChance: 0.24,
    color: '#d09a4e',
    glyph: '🔨',
    role: 'Ближний контроль: 24% шанс оглушить при попадании',
    l5: 'Оглушает группу на 1,2 с, восстановление 8 с',
    merged: false,
  },
  {
    id: 'pyro',
    name: 'Топочная горелка',
    attack: 'magic',
    price: 70,
    damage: 6,
    interval: 1.0,
    range: 120,
    projSpeed: 380,
    proj: 'orb',
    burn: { dps: 5, dur: 3 },
    color: '#d4694f',
    glyph: '🔥',
    role: 'Поджог проходит через броню; сила растёт с уровнем',
    l5: 'При попадании поджигает ещё одного врага рядом',
    merged: false,
  },
  // ── новые башни из таблицы GDD ──
  {
    id: 'hunter',
    name: 'Пружинный сетемёт',
    attack: 'pierce',
    price: 115,
    damage: 8,
    interval: 0.9,
    range: 150,
    projSpeed: 540,
    targets: 3,
    proj: 'bolt',
    color: '#a3b86c',
    glyph: '🪤',
    role: 'До 3 разных целей. Узкая тропа для залпа не нужна',
    l5: 'Сеть снижает скорость целей на 30% на 2 с',
    merged: false,
  },
  {
    id: 'ballista',
    name: 'Болтомёт',
    attack: 'pierce',
    price: 155,
    damage: 28,
    interval: 1.6,
    range: 185,
    projSpeed: 0, // мгновенный болт по линии
    line: true,
    color: '#9c8f6a',
    glyph: '🔩',
    role: 'Болт пробивает до 3 врагов по прямой. Каждый следующий удар слабее',
    l5: 'До 5 врагов, длина болта +35%',
    merged: false,
  },
  {
    id: 'mortar',
    name: 'Чугунная мортира',
    attack: 'crush',
    price: 145,
    damage: 24,
    interval: 2.5,
    range: 210,
    projSpeed: 200,
    proj: 'rock',
    splash: 70,
    color: '#8c7a5b',
    glyph: '💣',
    role: 'Дальняя артиллерия против групп; слабее по одиночной цели',
    l5: 'До 3 разных целей: два дополнительных снаряда по 55%',
    merged: false,
  },
  {
    id: 'golem',
    name: 'Клёпаный таран',
    attack: 'crush',
    price: 150,
    damage: 66,
    interval: 2.45,
    range: 95,
    projSpeed: 420,
    proj: 'hammer',
    color: '#a07850',
    glyph: '🛞',
    role: 'Сильный одиночный удар вблизи, особенно по средней броне',
    l5: 'Бьёт до 3 целей на ближнем участке тропы',
    merged: false,
  },
  {
    id: 'frost',
    name: 'Криошпиль',
    attack: 'magic',
    price: 90,
    damage: 7,
    interval: 1.0,
    range: 130,
    projSpeed: 470,
    proj: 'orb',
    slow: { pct: 0.35, dur: 2 },
    color: '#7cc4e0',
    glyph: '❄',
    role: 'Сильное замедление одной цели: 35% на 2 с',
    l5: 'Замораживает группу на 1 с, восстановление 6 с',
    merged: false,
  },
  {
    id: 'lightning',
    name: 'Грозовая катушка',
    attack: 'magic',
    price: 125,
    damage: 11,
    interval: 1.3,
    range: 135,
    projSpeed: 0, // молния мгновенная
    chain: 3, // цель + 3 прыжка = 4 цели
    color: '#c9b8ff',
    glyph: '⚡',
    role: 'Молния на 4 цели. Урон падает с каждым прыжком',
    l5: 'Цепь на 8 целей',
    merged: false,
  },
  {
    id: 'chrono',
    name: 'Хронореле',
    attack: 'magic',
    price: 140,
    damage: 14,
    interval: 1.1,
    range: 140,
    projSpeed: 380,
    proj: 'orb',
    targets: 2,
    slow: { pct: 0.22, dur: 2 },
    color: '#b48ad8',
    glyph: '⏱',
    role: 'До 2 целей с мягким замедлением на 22% на 2 с',
    l5: 'Останавливает босса на 1 с, восстановление 8 с',
    merged: false,
  },
  {
    id: 'mech_guard',
    name: 'Заводной автомат',
    attack: 'universal',
    price: 95,
    damage: 11,
    interval: 0.65,
    range: 135,
    projSpeed: 520,
    proj: 'bolt',
    color: '#a9a39a',
    glyph: '🤖',
    role: 'Ровный темп и универсальный урон без зависимости от плотности группы',
    l5: 'Три попадания по 55% базового урона выстрела',
    merged: false,
  },
  {
    id: 'prism',
    name: 'Призмотрон',
    attack: 'universal',
    price: 165,
    damage: 17,
    interval: 0.95,
    range: 150,
    projSpeed: 0, // луч мгновенный
    waveGrowth: 0.07,
    color: '#8fe0d0',
    glyph: '💎',
    role: 'Луч усиливается на 7% за волну после первой',
    l5: 'До 3 целей: два боковых луча по 55% урона',
    merged: false,
  },
]

// ─── Слитые башни (GDD: «Слияние башен», все 12 рецептов) ───────────────
export const MERGED_TOWERS: MergeDef[] = [
  {
    id: 'flame_archer',
    name: 'Термострел',
    parents: ['archer', 'pyro'],
    price: 60,
    attacks: ['pierce', 'magic'],
    damage: 10,
    interval: 0.5,
    range: 145,
    projSpeed: 520,
    burn: { dps: 7, dur: 3 },
    proj: 'bolt',
    color: '#e0863f',
    glyph: '☄',
    desc: 'Пневматические дротики прожигают броню поджогом. Эффекты горения не складываются',
    l5: 'Горение на 60% сильнее',
    merged: true,
  },
  {
    id: 'volcano',
    name: 'Шлаковый реактор',
    parents: ['catapult', 'pyro'],
    price: 70,
    attacks: ['crush', 'magic'],
    damage: 24,
    interval: 1.65,
    range: 140,
    projSpeed: 240,
    proj: 'rock',
    splash: 60,
    burn: { dps: 7, dur: 3 },
    color: '#c74e2e',
    glyph: '🌋',
    desc: 'Взрыв поджигает группу. Урон взрыва снижается к краям',
    l5: 'Радиус взрыва +30%',
    merged: true,
  },
  // ── 10 рецептов, добавленных по таблице GDD ──
  {
    id: 'thunder_crossbow',
    name: 'Грозозаклёпочник',
    parents: ['crossbow', 'lightning'],
    price: 105,
    attacks: ['pierce', 'magic'],
    damage: 25,
    interval: 1.0,
    range: 155,
    projSpeed: 620,
    proj: 'bolt',
    critEvery: 4,
    color: '#a9b4ff',
    glyph: '🌩',
    desc: 'Каждый 4-й выстрел наносит ×2 и выпускает ослабевающую цепь',
    l5: 'Дуговой разряд поражает до 7 дополнительных целей',
    merged: true,
  },
  {
    id: 'frost_hunter',
    name: 'Криосеть',
    parents: ['hunter', 'frost'],
    price: 115,
    attacks: ['pierce', 'magic'],
    damage: 14,
    interval: 0.9,
    range: 145,
    projSpeed: 540,
    targets: 3,
    freeze: 0.45,
    proj: 'bolt',
    color: '#9ad8e8',
    glyph: '🧊',
    desc: 'До 3 охлаждённых дротиков. Каждый останавливает цель на 0,45 с',
    l5: 'Заморозка на 0,65 с',
    merged: true,
  },
  {
    id: 'siege_engine',
    name: 'Осадный станок',
    parents: ['ballista', 'golem'],
    price: 165,
    attacks: ['pierce', 'crush'],
    damage: 54,
    interval: 1.8,
    range: 200,
    projSpeed: 0,
    line: true,
    heavyBonus: 1.65,
    color: '#b08a5a',
    glyph: '🛞',
    desc: 'Пробивает строй. Тяжёлые цели получают ×1,65 урона',
    l5: 'До 5 врагов, длина болта +35%, ×2,2 по тяжёлым и меньше потери при пробитии',
    merged: true,
  },
  {
    id: 'time_guardian',
    name: 'Хрономолот',
    parents: ['mauler', 'chrono'],
    price: 130,
    attacks: ['crush', 'magic'],
    damage: 42,
    interval: 1.1,
    range: 115,
    projSpeed: 480,
    proj: 'hammer',
    stunChance: 0.25,
    stunSlow: { pct: 0.4, dur: 3 },
    color: '#c49ad0',
    glyph: '⏱',
    desc: 'Оглушает и замедляет цели ещё на 40% в течение 3 с',
    l5: 'Оглушает группу на 1,2 с, восстановление 8 с',
    merged: true,
  },
  {
    id: 'storm_mortar',
    name: 'Грозовая мортира',
    parents: ['mortar', 'lightning'],
    price: 135,
    attacks: ['crush', 'magic'],
    damage: 30,
    interval: 2.4,
    range: 210,
    projSpeed: 200,
    proj: 'rock',
    splash: 75,
    chain: 4,
    color: '#9f8fe0',
    glyph: '⛈',
    desc: 'Взрыв и разряд по 4 ближайшим врагам рядом с местом попадания',
    l5: 'До 2 целей: дополнительный снаряд по 55%',
    merged: true,
  },
  {
    id: 'steam_boiler',
    name: 'Паровой котёл',
    parents: ['frost', 'pyro'],
    price: 85,
    attacks: ['magic', 'magic'],
    damage: 11,
    interval: 1.2,
    range: 130,
    projSpeed: 340,
    proj: 'orb',
    splash: 52,
    slow: { pct: 0.2, dur: 2 },
    vuln: { bonus: 0.24, dur: 3 },
    color: '#d8d0c0',
    glyph: '♨',
    desc: 'Группа замедляется на 20% и получает на 24% больше урона',
    l5: 'Пар даёт +35% урона',
    merged: true,
  },
  {
    id: 'bastion',
    name: 'Паровой бастион',
    parents: ['sentry', 'mech_guard'],
    price: 70,
    attacks: ['universal', 'universal'],
    damage: 13,
    interval: 0.45,
    range: 145,
    projSpeed: 520,
    proj: 'bolt',
    aura: 0.1,
    color: '#c8b48a',
    glyph: '⚙',
    desc: 'Аура +10% урона соседям. Одинаковые ауры не складываются',
    l5: 'Пулемётная очередь из 3 попаданий по 55%; аура +20% к урону',
    merged: true,
  },
  {
    id: 'eternity_prism',
    name: 'Резонатор',
    parents: ['prism', 'chrono'],
    price: 165,
    attacks: ['universal', 'magic'],
    damage: 13,
    interval: 0.68,
    range: 160,
    projSpeed: 0,
    waveGrowth: 0.07,
    focus: { perHit: 0.09, max: 1.8 },
    color: '#c0a0f0',
    glyph: '💠',
    desc: 'Луч усиливается, пока держит цель',
    l5: 'Луч разгоняется до ×2,4 на одной цели',
    merged: true,
  },
  {
    id: 'auto_arsenal',
    name: 'Роторный автомат',
    parents: ['archer', 'mech_guard'],
    price: 75,
    attacks: ['pierce', 'universal'],
    damage: 13,
    interval: 0.54,
    range: 140,
    projSpeed: 560,
    ramp: 0.03,
    color: '#b0b890',
    glyph: '⚙',
    desc: 'Ускоряется с каждым выстрелом до ×1,8. Сбрасывается между волнами',
    l5: 'Разгон вдвое быстрее, предел ×2,2',
    merged: true,
  },
  {
    id: 'stone_titan',
    name: 'Сейсмопресс',
    parents: ['catapult', 'golem'],
    price: 115,
    attacks: ['crush', 'crush'],
    damage: 67,
    interval: 2.3,
    range: 115,
    projSpeed: 0,
    slam: true,
    color: '#9a8468',
    glyph: '💥',
    desc: 'Вбивает поршень в землю: поражает всех врагов на ближнем участке тропы',
    l5: 'Удар оглушает на 0,5 с',
    merged: true,
  },
]

// Параметры механик (общие для всех башен)
export const CHAIN_RANGE = 90 // дальность прыжка молнии
export const CHAIN_FALLOFF = 0.72 // каждый следующий прыжок слабее предыдущего
export const LINE_WIDTH = 16 // полуширина болта Баллисты
export const LINE_FALLOFF = 0.76
export const SPLASH_EDGE_DAMAGE = 0.52
export const BOSS_CONTROL_RECOVERY = 1.6
export const SLAM_STUN = 0.5
export const MIN_INTERVAL = 0.08 // предел разгона Арсенала (общий нижний предел интервала)

export const ALL_DEFS: Record<string, TowerDef | MergeDef> = Object.fromEntries(
  [...TOWERS, ...MERGED_TOWERS].map((d) => [d.id, d])
)

// ─── Поле и сетка ────────────────────────────────────────────────────────
// Тропа генерируется по зерну для каждой игры — см. map.ts (зерно 0 — классическая змейка)
export const MAP_W = 960
export const MAP_H = 600
export const CELL = 40 // сетка 24×15 клеток; одна башня — одна клетка

export const PATH_WIDTH = 36 // ширина настила тропы (меньше клетки — видны края)

export const SPOT_RADIUS = 18 // платформа башни внутри клетки
// Максимальная дистанция между башнями для слияния (аналог «соседних площадок»)
export const MERGE_DIST = 140

// ─── Волны прототипа: 10 волн до первого босса ──────────────────────────
// GDD: волны 1–10 — один тип брони за волну, по кругу;
// 9-я — денежная, 10-я — босс.
export interface WaveDef {
  n: number
  kind: 'normal' | 'money' | 'boss'
  armor: ArmorType
  count: number
  hpMult: number
  goldMult: number
  bonusMult: number
  spawnInterval: number
}

export const TOTAL_WAVES = 10

export const WAVES: WaveDef[] = (() => {
  const cycle: ArmorType[] = ['light', 'medium', 'heavy']
  const waves: WaveDef[] = []
  for (let n = 1; n <= 8; n++) {
    waves.push({
      n,
      kind: 'normal',
      armor: cycle[(n - 1) % 3],
      count: 20,
      hpMult: 1,
      goldMult: 1,
      bonusMult: 1,
      spawnInterval: 0.9,
    })
  }
  waves.push({
    n: 9,
    kind: 'money',
    armor: 'light',
    count: 30,
    hpMult: 0.5,
    goldMult: 3,
    bonusMult: 2,
    spawnInterval: 0.7,
  })
  waves.push({
    n: 10,
    kind: 'boss',
    armor: 'heavy',
    count: 9, // 1 босс + 8 сопровождающих
    hpMult: 1,
    goldMult: 1,
    bonusMult: 1,
    spawnInterval: 0.9,
  })
  return waves
})()

export const BOSS_HP_MULT = 15
export const BOSS_ESCORTS = 8
export const BOSS_SPEED = 24
export const BOSS_LIVES_COST = 10

// ─── Аватар «Охотница» (GDD: «Аватар и предметы») ───────────────────────
export const AVATAR = {
  name: 'Охотница',
  speed: 110,
  range: 110,
  damage: 6,
  interval: 0.8,
  abilityName: 'Метка добычи',
  abilityCd: 30,
  abilityDur: 8,
  abilityDesc: 'Цель получает +50% урона, золото за неё ×2',
  passive: '+1 золото за каждое убийство',
  passiveBonus: 1,
  xpRadius: 150,
  maxLevel: 10,
  // кумулятивный опыт для уровней 2..10
  xpThresholds: [0, 3, 7, 12, 18, 25, 33, 42, 52, 65],
}

export const markBonusForLevel = (level: number) => 0.5 + 0.05 * (level - 1)

// ─── Арсенал с роллом (отход от GDD «все башни доступны сразу») ─────────
// В продаже — пул из SHOP_SIZE разных башен; ролл за ROLL_COST золота меняет весь пул.
export const SHOP_SIZE = 5
export const ROLL_COST = 10

// Чит «бесконечное золото» для тестов: золото держится на этом уровне
export const INFINITE_GOLD = 99999

// Пауза между волнами (GDD: «Пауза 20 секунд»)
export const PREVIEW_TIME = 20
export const FIRST_PREVIEW_TIME = 12
