export const cells = Array.from({ length: 225 }, (_, i) => i)
export const stars = [48, 56, 112, 168, 176],
  corners = [0, 14, 210, 224]
export const valid = (i) => Number.isInteger(i) && i >= 0 && i < 225
export const x = (i) => i % 15,
  y = (i) => Math.floor(i / 15)
export const pos = (a, b) =>
  a < 0 || a > 14 || b < 0 || b > 14 ? -1 : b * 15 + a
const dirs = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
]
const offset = (i, [a, b], d) => pos(x(i) + a * d, y(i) + b * d)
export const distance = (i, j) =>
  Math.max(Math.abs(x(i) - x(j)), Math.abs(y(i) - y(j)))
export function line(b, i, p, d) {
  const result = [i]
  for (const sign of [-1, 1]) {
    for (let k = sign; b[offset(i, d, k)] === p; k += sign)
      result[sign < 0 ? 'unshift' : 'push'](offset(i, d, k))
  }
  return result
}
// A threat is counted once per axis. The center is the hypothetical stone.
export function forbidden(b, i, p, free = false, hasCard = () => false) {
  if (!valid(i) || b[i]) return '빈 교차점을 선택하세요'
  if (free) return ''
  let three = 0,
    four = 0,
    win = false
  for (const d of dirs) {
    const n = line(b, i, p, d).length
    if (n > 5) return '장목 금지'
    if (n === 5 || (n === 4 && fourWins(d, hasCard))) win = true
    let s = ''
    for (let k = -5; k <= 5; k++) {
      const v = b[offset(i, d, k)]
      s += !k || v === p ? 'o' : v === 0 ? '.' : '#'
    }
    let a = false,
      f = false
    for (let j = 1; j <= 5; j++) {
      const w = s.slice(j, j + 5)
      if (
        !w.includes('#') &&
        w.split('o').length === 5 &&
        s[j - 1] !== 'o' &&
        s[j + 5] !== 'o'
      )
        f = true
      const z = s.slice(j, j + 6)
      if (
        z[0] === '.' &&
        z[5] === '.' &&
        !z.includes('#') &&
        z.split('o').length === 4 &&
        s[j - 1] !== 'o' &&
        s[j + 6] !== 'o'
      )
        a = true
    }
    if (f) four++
    else if (a) three++
  }
  return win ? '' : four >= 2 ? '4×4 금지' : three >= 2 ? '3×3 금지' : ''
}
const fourWins = ([dx, dy], owns) =>
  owns('four') || (dx !== 0 && dy !== 0 && owns('diagonal'))
export function winning(b, i, p, has = () => false) {
  for (const d of dirs) {
    const path = line(b, i, p, d)
    if (
      path.length === 5 ||
      (path.length > 5 && has('rulebreaker')) ||
      (path.length === 4 && fourWins(d, has))
    )
      return path
  }
}
export const cards = {}
function define(rows, theme = '') {
  for (const [id, name, icon, limit, desc, target = ''] of rows)
    cards[id] = { id, name, icon, limit, desc, target, theme }
}
define([
  [
    'tower',
    '돌탑',
    '♜',
    '시작',
    '첫 수 전 결정. 내 돌에 5층을 쌓으면 승리합니다. 일반·사목·대각선 승리 불가. 쌓을 때 패시브 미발동. 이동·물리 효과로 양쪽 모든 탑이 2층씩 낮아집니다(최소 1층).',
  ],
  [
    'double',
    '두 번의 기회',
    'Ⅱ',
    '격회',
    '획득 라운드부터 두 라운드 단위로 한 번, 이번 턴에 한 수를 더 둡니다. 추가 수는 턴 시간을 공유합니다.',
  ],
  ['remove', '돌 제거', '⊖', 1, '상대 돌 하나를 제거합니다.', 'enemy'],
  [
    'convert',
    '전향',
    '◑',
    '격회',
    '상대 돌 하나를 내 돌로 바꾸고 높이를 초기화합니다.',
    'enemy',
  ],
  ['relocate', '돌 이동', '↗', 1, '내 돌 하나를 빈자리로 옮깁니다.', 'move'],
  [
    'four',
    '사목',
    'Ⅳ',
    '지속',
    '7라운드 선택 한정. 어느 방향이든 정확히 네 돌을 이으면 승리합니다.',
  ],
  [
    'bomb',
    '폭탄',
    '✹',
    1,
    '지정한 칸과 상하좌우 한 칸의 모든 돌을 제거합니다.',
    'cross',
  ],
  ['triple', '폭풍의 세수', 'Ⅲ', '한번', '이번 턴에 두 수를 더 둡니다.'],
  [
    'diagonal',
    '대각선 특화',
    '⤢',
    '지속',
    '4·7라운드 선택 한정. 대각선으로 정확히 네 돌을 이으면 승리합니다.',
  ],
  [
    'row',
    '행 제거',
    '↔',
    1,
    '지정한 가로줄의 양쪽 돌을 모두 제거합니다.',
    'row',
  ],
  [
    'shake',
    '바둑판 흔들기',
    '≋',
    1,
    '판을 흔들어 모든 돌을 흩뜨립니다. 밖으로 튄 돌은 사라집니다.',
  ],
  [
    'flick',
    '알까기',
    '➶',
    '격회',
    '내 돌에서 발사할 방향으로 끌어 놓으세요. 멀리 끌수록 강해집니다.',
    'flick',
  ],
  [
    'swap',
    '위치 교환',
    '⇄',
    1,
    '내 돌과 상대 돌을 하나씩 골라 서로 바꿉니다.',
    'swap',
  ],
  [
    'tornado',
    '회오리',
    '⟳',
    1,
    '지정한 중심 주변 3×3을 시계 방향으로 90도 돌립니다. 가장자리는 선택 불가.',
    'rotate',
  ],
  [
    'conveyor',
    '컨베이어',
    '⇥',
    1,
    '선택한 가로줄을 오른쪽으로 두 칸 순환 이동합니다.',
    'row',
  ],
  [
    'pioneer',
    '개척자',
    '⚑',
    '지속',
    '라운드 첫 외곽선 착수 시 한 번 더 둡니다.',
  ],
  [
    'recharge',
    '재충전',
    'ϟ',
    '지속',
    '4·7라운드에 라운드 횟수형 증강(테마 포함)을 보유해야 등장합니다. 해당 증강마다 매 라운드 1회 추가합니다. 격회·게임 중 1회 제외.',
  ],
  [
    'rulebreaker',
    '룰 브레이커',
    '∞',
    '지속',
    '모든 금수를 무시하며 장목도 승리로 인정합니다.',
  ],
  [
    'capture',
    '포획',
    '⊗',
    '지속',
    '직접 착수로 상대 돌 두 개를 양쪽에서 감싸면 그 두 돌을 제거합니다.',
  ],
  [
    'opening',
    '선봉',
    '⚐',
    '지속',
    '라운드마다 내 첫 직접 착수 직후 한 번 더 둡니다.',
  ],
  [
    'tempo',
    '박자',
    '♫',
    '지속',
    '라운드 내 매 8번째 직접 착수 직후 한 번 더 둡니다.',
  ],
  [
    'twin',
    '쌍둥이',
    '◈',
    '지속',
    '라운드 첫 착수 때 점대칭 위치가 비고 합법이면 내 돌을 복제합니다.',
  ],
  [
    'revenge',
    '복수',
    '♨',
    '지속',
    '직전 라운드에 졌다면 첫 착수에 1수, 2연패 이상이면 2수를 더 둡니다.',
  ],
  [
    'outposts',
    '전초기지',
    '⚓',
    '지속',
    '매 라운드 첫 착수 직후 빈 비중앙 화점 하나에 합법인 내 돌을 보냅니다.',
  ],
  [
    'diagonal_master',
    '대각선의 달인',
    '⤡',
    '지속',
    '대각선 3연결을 직접 만들면 라운드당 한 번 더 둡니다.',
  ],
  [
    'center_bonus',
    '중앙 보너스',
    '◎',
    '지속',
    '중앙에 직접 착수하면 라운드당 한 번 더 둡니다.',
  ],
  [
    'survivor',
    '생존자',
    '♧',
    '지속',
    '상대 효과로 라운드 중 처음 제거된 내 돌 하나를 빈 인접 칸에 합법이면 복구합니다.',
  ],
  [
    'fake_game',
    '가짜 게임',
    '♠',
    '특수',
    '7라운드에 한 명만 획득. 가위바위보 또는 알까기로 전체 승부를 정합니다.',
  ],
  [
    'corners',
    '네 귀퉁이',
    '⛶',
    '특수',
    '네 모서리를 모두 점령하면 즉시 전체 승리합니다. 등장 가중치 0.35.',
  ],
  [
    'stars',
    '별의 계승자',
    '★',
    '특수',
    '화점 5개를 모두 차지하면 전체 승리합니다. 등장 가중치 0.25.',
  ],
  [
    'harvest',
    '파괴의 왕관',
    '♛',
    '특수',
    '획득 이후 내 효과로 상대 돌 10개 제거 시 전체 승리합니다. 환경 피해 제외. 1·4라운드 한정.',
  ],
  [
    'streak',
    '연승 특수승리',
    '♕',
    '특수',
    '4·7라운드 선택 한정. 획득 이후 3라운드 연속 승리하면 전체 승리합니다.',
  ],
  [
    'mirror',
    '거울 호수',
    '⇋',
    1,
    '선택한 가로줄의 모든 돌을 좌우로 뒤집습니다.',
    'row',
  ],
  [
    'magnet',
    '자석',
    '⊹',
    1,
    '선택한 곳에서 대각선 포함 8방향으로 두 칸 떨어진 양쪽 돌을 한 칸씩 끌어당깁니다. 이동할 칸이 비어 있어야 합니다.',
    'magnet',
  ],
  [
    'shadow',
    '그림자 분신',
    '◐',
    1,
    '내 돌을 선택하면 판 중앙을 기준으로 점대칭인 빈 합법 지점에 내 돌을 복제합니다.',
    'shadow',
  ],
  [
    'escape',
    '포위 탈출',
    '⤴',
    '지속',
    '상대 돌 두 개 사이에 직접 두면 한 수 더 둡니다. 대각선 포함, 라운드당 한 번.',
  ],
  [
    'bridge',
    '징검다리',
    '⋯',
    '지속',
    '상하좌우로 내 돌과 한 칸을 비워 두면 사이의 빈 합법 지점 한 곳을 무작위로 채웁니다. 직접 착수 시 라운드당 한 번.',
  ],
])
export const sides = [1, 2],
  color = (p) => ['무승부', '흑돌', '백돌'][p]
const random = (list) => list[Math.floor(Math.random() * list.length)]
export const has = (g, p, id) =>
  Object.hasOwn(g.players[p].owned, id) || g.players[p].gift === id
function player() {
  return { owned: {}, block: {}, losses: 0, score: 0, run: 0, chain: 0, kills: 0 }
}
export function create(theme = 'summer') {
  const g = {
    theme,
    round: 0,
    players: [null, player(), player()],
    version: 0,
  }
  begin(g)
  return g
}
const weights = { corners: 0.35, stars: 0.25 }
export function offer(g, p, old = []) {
  const late = [4, 7].includes(g.round)
  const u = g.players[p]
  const rechargeable = [...Object.keys(u.owned), u.gift].some(
    (id) => typeof cards[id]?.limit === 'number',
  )
  const pool = Object.values(cards).filter(
    (c) =>
      !c.theme &&
      !has(g, p, c.id) &&
      !old.includes(c.id) &&
      (c.id !== 'four' || g.round === 7) &&
      (!['diagonal', 'streak'].includes(c.id) || late) &&
      (c.id !== 'recharge' || (late && rechargeable)) &&
      (c.id !== 'fake_game' || (g.round === 7 && !has(g, 3 - p, c.id))) &&
      (c.id !== 'harvest' || g.round < 7),
  )
  const result = []
  const weight = (c) => weights[c.id] ?? 1
  for (let j = 0; j < 3; j++) {
    let n = Math.random() * pool.reduce((s, c) => s + weight(c), 0)
    result.push(
      pool.splice(
        pool.findIndex((c) => (n -= weight(c)) <= 0),
        1,
      )[0].id,
    )
  }
  return result
}
function begin(g) {
  g.round++
  changeTheme(g)
  Object.assign(g, {
    board: cells.map(() => 0),
    height: {},
    last: -1,
    turn: g.round % 2 ? 1 : 2,
    phase: 'play',
    extra: 0,
    aim: '',
    winner: 0,
    reason: '',
    path: [],
    shot: null,
    fx: null,
    time: 10000,
    weather: 20000,
    queue: [],
    options: [],
    moves: 0,
  })
  for (const p of sides) {
    Object.assign(g.players[p], {
      used: {},
      tower: false,
      count: 0,
      clock: 300000,
      flags: {},
    })
  }
  if ([1, 4, 7].includes(g.round)) {
    g.phase = 'draft'
    const whiteBehind = g.players[2].score < g.players[1].score
    g.draftFirst = g.round === 4 || (g.round === 7 && whiteBehind) ? 2 : 1
    g.turn = g.draftFirst
    g.options = offer(g, g.turn)
    g.rolled = false
  } else prepare(g)
}
function prepare(g) {
  g.queue = sides.filter((p) => has(g, p, 'tower'))
  g.phase = g.queue.length ? 'tower' : 'play'
  g.turn = g.queue[0] || (g.round % 2 ? 1 : 2)
  g.options = []
}
export function finish(g, p, reason, whole = false) {
  g.winner = p
  g.reason = reason
  g.aim = ''
  g.shot = null
  if (!whole) {
    for (const s of sides) {
      const u = g.players[s]
      u.losses = p === 3 - s ? u.losses + 1 : 0
      u.run = p === s ? u.run + 1 : 0
      u.chain = p === s && has(g, s, 'streak') ? u.chain + 1 : 0
    }
    if (p) g.players[p].score++
    if (p && g.players[p].chain >= 3) {
      whole = true
      g.reason = '연승 특수승리'
    } else if (g.round === 10) {
      const diff = g.players[1].score - g.players[2].score
      g.winner = diff > 0 ? 1 : diff < 0 ? 2 : 0
      g.reason =
        '최종 점수 · 마지막 라운드 ' +
        (p ? color(p) + ' 승리' : '무승부') +
        ' (' +
        reason +
        ')'
    }
  }
  g.phase = whole || g.round === 10 ? 'end' : 'round'
}
function pass(g) {
  g.turn = 3 - g.turn
  g.extra = 0
  g.aim = ''
  g.time = 10000
}
export const placementError = (g, i, p = g.turn, board = g.board) =>
  forbidden(board, i, p, has(g, p, 'rulebreaker'), (id) =>
    !g.players[p].tower && has(g, p, id),
  )
export const legal = (g, i, p = g.turn) =>
  valid(i) &&
  ((g.players[p].tower && g.board[i] === p) ||
    !placementError(g, i, p))
export function progress(g, p, id) {
  const u = g.players[p]
  if (id === 'harvest') return [u.kills, 10]
  if (id === 'streak') return [u.chain, 3]
  const points = id === 'corners' ? corners : stars
  return [points.filter((i) => g.board[i] === p).length, points.length]
}
function judge(g, p) {
  for (const s of [p, 3 - p])
    for (const id of ['corners', 'stars', 'harvest']) {
      if (!has(g, s, id)) continue
      const [n, goal] = progress(g, s, id)
      if (n >= goal) {
        finish(g, s, cards[id].name, true)
        return true
      }
    }
  for (const s of [p, 3 - p]) {
    const u = g.players[s]
    for (const i of cells)
      if (g.board[i] === s) {
        const path = u.tower
          ? g.height[i] >= 5
            ? [i]
            : null
          : winning(g.board, i, s, (id) => has(g, s, id))
        if (path) {
          g.path = path
          finish(g, s, u.tower ? '돌탑' : path.length === 4 ? '사목' : '오목')
          return true
        }
      }
  }
  if (!cells.some((i) => legal(g, i, p) || legal(g, i, 3 - p))) {
    finish(g, 0, '둘 곳 없음')
    return true
  }
  return false
}
function step(g, a, p) {
  const u = g.players[p],
    { type, id, i } = a
  if (g.phase === 'round' && type === 'next') {
    begin(g)
    return true
  }
  if (g.phase === 'draft') {
    if (type === 'roll' && !g.rolled) {
      g.options = offer(g, p, g.options)
      g.rolled = true
      return true
    }
    if (type !== 'pick' || !g.options.includes(id)) return false
    u.owned[id] = g.round
    if (id === 'fake_game') {
      g.phase = 'choice'
      g.options = []
      return true
    }
    if (p === g.draftFirst) {
      g.turn = 3 - p
      g.options = offer(g, g.turn)
      g.rolled = false
    } else prepare(g)
    return true
  }
  if (g.phase === 'tower' && type === 'tower' && typeof a.on === 'boolean') {
    u.tower = a.on
    g.queue.shift()
    g.turn = g.queue[0] || (g.round % 2 ? 1 : 2)
    if (!g.queue.length) g.phase = 'play'
    return true
  }
  if (g.shot) return false
  if (
    g.phase === 'choice' &&
    type === 'choose' &&
    ['rps', 'duel'].includes(id)
  ) {
    g.phase = id
    g.hands = {}
    g.mini = 0
    if (id === 'duel') setupDuel(g)
    return true
  }
  if (g.phase === 'rps' && type === 'hand' && [0, 1, 2].includes(i)) {
    g.hands[p] = i
    g.turn = 3 - p
    if (g.hands[g.turn] !== undefined) {
      const other = g.hands[g.turn],
        outcome = (i - other + 3) % 3
      const labels = ['가위', '바위', '보']
      g.reason =
        color(g.turn) + ' ' + labels[other] + ' · ' + color(p) + ' ' + labels[i]
      g.hands = {}
      if (outcome) finish(g, outcome === 1 ? p : g.turn, g.reason, true)
      else g.reason += ' · 비겼습니다. 다시 선택하세요.'
    }
    return true
  }
  if (g.phase === 'duel')
    return type === 'shoot' && launch(g, { i, dx: a.dx, dy: a.dy })
  if (g.phase !== 'play') return false
  if (type === 'aim' && remaining(g, p, id) && cards[id].target && !g.aim) {
    g.aim = id
    return true
  }
  if (type === 'cancel' && g.aim) {
    g.aim = ''
    return true
  }
  if (type === 'use' && (!g.aim || g.aim === id)) return use(g, a, p)
  if (g.aim || type !== 'place' || !legal(g, i)) return false
  const stacking = !!g.board[i]
  if (stacking) g.height[i] = (g.height[i] || 1) + 1
  g.board[i] = p
  g.last = i
  g.moves++
  u.count++
  if (!stacking) passive(g, p, i)
  if (!judge(g, p)) {
    if (g.extra > 0) g.extra--
    else pass(g)
  }
  return true
}
export function act(g, a, p = g.turn) {
  if (!a || p !== g.turn || !sides.includes(p) || !step(g, a, p)) return false
  g.version++
  return true
}
const roundBlock = (g, u, id) => Math.floor((g.round - u.owned[id]) / 2)
export function remaining(g, p, id) {
  if (typeof id !== 'string' || !Object.hasOwn(cards, id) || !has(g, p, id))
    return 0
  const u = g.players[p],
    limit = cards[id].limit
  if (limit === '격회')
    return u.block[id] === roundBlock(g, u, id) ? 0 : 1
  if (limit === '한번') return u[id] ? 0 : 1
  return typeof limit === 'number'
    ? limit + Number(has(g, p, 'recharge')) - (u.used[id] || 0)
    : 0
}
function spend(g, p, id) {
  const u = g.players[p]
  if (cards[id].limit === '격회') u.block[id] = roundBlock(g, u, id)
  else if (cards[id].limit === '한번') u[id] = true
  else u.used[id] = (u.used[id] || 0) + 1
}
function put(g, i, p) {
  g.board[i] = p
  delete g.height[i]
  if (i === g.last) g.last = -1
}
function bonus(g, p, places) {
  const i = random(places.filter((j) => !placementError(g, j, p)))
  if (valid(i)) put(g, i, p)
}
function protectedStone(g, owner, removal = false) {
  const flags = g.players[owner].flags
  if (has(g, owner, 'winter_armor') && !flags.armor) {
    flags.armor = true
    return true
  }
  if (removal && has(g, owner, 'battlefield_bunker') && !flags.bunker) {
    flags.bunker = true
    return true
  }
  return false
}
function damage(g, p, targets) {
  const protect = targets.find((i) => g.board[i] === 3 - p)
  if (valid(protect) && protectedStone(g, 3 - p, true))
    targets = targets.filter((i) => i !== protect)
  const victims = targets.filter((j) => g.board[j] === 3 - p)
  for (const i of targets) put(g, i, 0)
  if (has(g, p, 'harvest')) g.players[p].kills += victims.length
  const other = g.players[3 - p]
  if (victims.length && has(g, 3 - p, 'survivor') && !other.flags.saved) {
    other.flags.saved = true
    bonus(
      g,
      3 - p,
      cells.filter((i) => distance(i, victims[0]) === 1),
    )
  }
}
const orthogonal = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
const compass = [...orthogonal, [1, 1], [1, -1], [-1, 1], [-1, -1]]
function pairs(i, directions = compass) {
  return directions
    .map((d) => [offset(i, d, 2), offset(i, d, 1)])
    .filter(([a]) => valid(a))
}
function pulls(b, i) {
  return pairs(i).filter(([a, before]) => b[a] && !b[before])
}
function enclosed(b, i, p) {
  return dirs.some(
    (d) => b[offset(i, d, 1)] === 3 - p && b[offset(i, d, -1)] === 3 - p,
  )
}
function gaps(g, p, i) {
  return pairs(i, orthogonal)
    .filter(
      ([a, j]) =>
        g.board[a] === p && !placementError(g, j, p),
    )
    .map(([, j]) => j)
}
function passive(g, p, i) {
  const u = g.players[p],
    first = u.count === 1
  const once = (id, condition) => {
    if (has(g, p, id) && condition && !u.flags[id]) {
      g.extra++
      u.flags[id] = true
    }
  }
  once('escape', enclosed(g.board, i, p))
  if (has(g, p, 'bridge') && !u.flags.bridge) {
    const gap = random(gaps(g, p, i))
    if (valid(gap)) {
      put(g, gap, p)
      u.flags.bridge = true
    }
  }
  once('summer_surf', distance(i, 112) === 6)
  once('winter_camp', stars.includes(i))
  once(
    'autumn_harvest',
    cells.some((j) => distance(i, j) === 1 && g.board[j] === 3 - p),
  )
  if (u.flags.counter) {
    g.extra++
    u.flags.counter = false
  }
  if (has(g, p, 'night_nocturnal') && u.count === 6) g.extra++
  if (has(g, p, 'night_starlight') && u.count === 2) bonus(g, p, stars)
  if (has(g, p, 'autumn_golden') && u.count === 4) bonus(g, p, corners)
  if (has(g, p, 'spring_sprout') && [2, 5].includes(u.count))
    bonus(
      g,
      p,
      cells.filter((j) => distance(i, j) === 1),
    )
  once('pioneer', distance(i, 112) === 7)
  once('opening', first)
  if (first && has(g, p, 'revenge')) g.extra += Math.min(2, u.losses)
  once('center_bonus', i === 112)
  once(
    'diagonal_master',
    dirs.slice(2).some((d) => line(g.board, i, p, d).length >= 3),
  )
  if (has(g, p, 'tempo') && u.count % 8 === 0) g.extra++
  if (first && has(g, p, 'twin')) bonus(g, p, [224 - i])
  if (first && has(g, p, 'outposts'))
    bonus(
      g,
      p,
      stars.filter((j) => j !== 112),
    )
  if (has(g, p, 'capture')) {
    const taken = []
    for (const d of dirs)
      for (const sign of [1, -1]) {
        const [a, b, c] = [1, 2, 3].map((k) => offset(i, d, k * sign))
        if (g.board[a] === 3 - p && g.board[b] === 3 - p && g.board[c] === p)
          taken.push(a, b)
      }
    damage(g, p, taken)
  }
}
export function area(id, i) {
  if (!valid(i)) return []
  switch (cards[id]?.target) {
    case 'magnet':
      return pairs(i).flat()
    case 'shadow':
      return [i, 224 - i]
    case 'row':
      return cells.filter((j) => y(j) === y(i))
    case 'rotate':
    case 'square':
      return cells.filter((j) => distance(i, j) <= 1)
    case 'cross':
      return cells.filter(
        (j) => Math.abs(x(j) - x(i)) + Math.abs(y(j) - y(i)) <= 1,
      )
    case 'meteor':
      return cells.filter((j) => y(j) === y(i) && distance(i, j) <= 1)
    case 'petals':
      return cells.filter(
        (j) => Math.abs(x(i) - x(j)) === 1 && Math.abs(y(i) - y(j)) === 1,
      )
    case 'snow':
    case 'col':
      return cells.filter((j) => x(j) === x(i))
    default:
      return [i]
  }
}
// Keys are original positions. A missing destination means the stone left the board.
function lowerTowers(g, destination) {
  const next = {}
  for (const [key, height] of Object.entries(g.height)) {
    const to = destination(Number(key))
    if (valid(to) && height > 3) next[to] = height - 2
  }
  g.height = next
}
function rotate(g, list, to) {
  const b = g.board.slice()
  for (const i of list) g.board[to(i)] = b[i]
  lowerTowers(g, (i) => (list.includes(i) ? to(i) : i))
  g.last = -1
}
export function targetOK(g, id, i, j) {
  const p = g.turn,
    t = cards[id].target,
    b = g.board
  if (!t) return true
  if (!valid(i)) return false
  if (id === 'mirror')
    return area(id, i).some((k) => b[k] !== b[k + 14 - 2 * x(k)])
  if (t === 'magnet') return pulls(b, i).length > 0
  if (t === 'shadow')
    return b[i] === p && !placementError(g, 224 - i, p, b)
  if (t === 'push') return b[i] === 3 - p && x(i) < 14 && !b[i + 1]
  if (t === 'own')
    return (
      b[i] === p &&
      cells.some(
        (k) =>
          distance(k, i) === 1 && !placementError(g, k, p, b),
      )
    )
  if (t === 'petals') return area(id, i).some((k) => b[k] === 3 - p)
  if (t === 'enemy') return b[i] === 3 - p
  if (t === 'move') {
    if (b[i] !== p || !valid(j) || b[j]) return false
    const after = b.slice()
    after[i] = 0
    return !placementError(g, j, p, after)
  }
  if (t === 'swap') return b[i] === p && valid(j) && b[j] === 3 - p
  if (t === 'flick') return b[i] === p
  if (t === 'rotate' && distance(i, 112) === 7) return false
  return area(id, i).some((k) => b[k])
}
function use(g, a, p) {
  const { id, i, j } = a
  if (!remaining(g, p, id) || !targetOK(g, id, i, j)) return false
  const list = area(id, i)
  switch (id) {
    case 'shake':
    case 'flick':
      if (!launch(g, a)) return false
      break
    case 'double':
      g.extra++
      break
    case 'triple':
      g.extra += 2
      break
    case 'mirror':
      rotate(g, list, (k) => k + 14 - 2 * x(k))
      break
    case 'magnet': {
      const moves = new Map(pulls(g.board, i))
      lowerTowers(g, (k) => moves.get(k) ?? k)
      for (const [from, to] of moves) {
        g.board[to] = g.board[from]
        g.board[from] = 0
      }
      g.last = -1
      break
    }
    case 'shadow':
      put(g, 224 - i, p)
      break
    case 'summer_tide':
      rotate(g, list, (k) => pos(x(k), (y(k) + 2) % 15))
      break
    case 'summer_breeze':
      if (protectedStone(g, 3 - p)) break
      rotate(g, [i, i + 1], (k) => (k === i ? i + 1 : i))
      break
    case 'spring_bloom':
      bonus(
        g,
        p,
        cells.filter((k) => distance(i, k) === 1),
      )
      break
    case 'spring_petals':
      damage(
        g,
        p,
        list.filter((k) => g.board[k] === 3 - p),
      )
      break
    case 'autumn_gale':
      rotate(g, list, (k) => pos((x(k) + 12) % 15, y(k)))
      break
    case 'winter_avalanche':
      damage(g, p, list.filter((k) => g.board[k]).slice(0, 2))
      break
    case 'night_meteor':
    case 'battlefield_bombardment':
    case 'remove':
    case 'bomb':
    case 'row':
      damage(g, p, list)
      break
    case 'convert':
      if (!protectedStone(g, 3 - p)) put(g, i, p)
      break
    case 'swap':
    case 'relocate':
      rotate(g, [i, j], (k) => (k === i ? j : i))
      break
    case 'tornado':
      rotate(g, list, (k) => pos(x(i) + y(i) - y(k), y(i) + x(k) - x(i)))
      break
    case 'conveyor':
      rotate(g, list, (k) => pos((x(k) + 2) % 15, y(k)))
      break
    default:
      return false
  }
  spend(g, p, id)
  g.aim = ''
  g.fx = { id, list, seq: g.version + 1 }
  if (!g.shot) judge(g, p)
  return true
}
// Board units, equal masses, 120 Hz. Only initial conditions travel over the wire.
export function simulate(board, shot, record = false) {
  const pieces = cells
    .filter((i) => board[i])
    .map((i) => ({ i, p: board[i], a: x(i), b: y(i), u: 0, v: 0 }))
  let seed = shot.seed
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const s of pieces) {
    if (shot.shake) {
      const angle = rand() * Math.PI * 2,
        speed = 6 + rand() * 15
      s.u = Math.cos(angle) * speed
      s.v = Math.sin(angle) * speed
    } else if (s.i === shot.i) {
      s.u = shot.dx * 6
      s.v = shot.dy * 6
    }
  }
  const frames = [],
    lost = []
  let live = pieces
  for (let t = 0; t < 216; t++) {
    for (const s of live) {
      s.a += s.u / 120
      s.b += s.v / 120
      s.u *= 0.979
      s.v *= 0.979
    }
    const bins = new Map()
    for (const s of live) {
      const key = Math.floor(s.a) + 32 * Math.floor(s.b)
      for (let m = -1; m <= 1; m++)
        for (let n = -1; n <= 1; n++) {
          const bucket = bins.get(key + m + 32 * n)
          if (!bucket) continue
          for (const h of bucket) {
            const da = s.a - h.a,
              db = s.b - h.b,
              r2 = da * da + db * db
            if (r2 >= 0.84 * 0.84) continue
            const r = Math.sqrt(r2),
              na = r ? da / r : 1,
              nb = r ? db / r : 0
            const overlap = (0.84 - r) / 2,
              impulse = Math.min(0, (s.u - h.u) * na + (s.v - h.v) * nb) * 0.94
            s.a += na * overlap
            s.b += nb * overlap
            h.a -= na * overlap
            h.b -= nb * overlap
            s.u -= impulse * na
            s.v -= impulse * nb
            h.u += impulse * na
            h.v += impulse * nb
          }
        }
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(s)
    }
    live = live.filter((s) => {
      if (s.a >= -0.5 && s.a <= 14.5 && s.b >= -0.5 && s.b <= 14.5) return true
      lost.push(s.i)
      return false
    })
    if (record && t % 3 === 0) frames.push(live.map((s) => [s.a, s.b, s.p]))
  }
  const destinations = []
  const result = cells.map(() => 0)
  for (const s of live) {
    let best = Infinity,
      index
    for (const i of cells)
      if (!result[i]) {
        const r = (x(i) - s.a) ** 2 + (y(i) - s.b) ** 2
        if (r < best) {
          best = r
          index = i
        }
      }
    destinations[s.i] = index
    result[index] = s.p
  }
  return { frames, result, lost, destinations }
}
function launch(g, a) {
  const { i, dx, dy } = a,
    shake = a.id === 'shake'
  if (
    !shake &&
    (!valid(i) ||
      g.board[i] !== g.turn ||
      ![dx, dy].every(Number.isFinite) ||
      Math.hypot(dx, dy) < 0.15 ||
      Math.hypot(dx, dy) > 5.001)
  )
    return false
  g.shot = {
    i: shake ? -1 : i,
    dx: shake ? 0 : dx,
    dy: shake ? 0 : dy,
    shake,
    seed: Math.floor(Math.random() * 4294967296),
    left: 1800,
  }
  return true
}
function settle(g) {
  const { lost, result, destinations } = simulate(g.board, g.shot)
  const p = g.turn
  g.shot = null
  lowerTowers(g, (i) => destinations[i])
  g.last = -1
  const old = g.board
  g.board = result
  if (g.phase === 'duel') {
    duelEnd(g)
    return
  }
  const victims = lost.filter((i) => old[i] === 3 - p)
  if (has(g, p, 'harvest')) g.players[p].kills += victims.length
  if (
    victims.length &&
    has(g, 3 - p, 'survivor') &&
    !g.players[3 - p].flags.saved
  ) {
    g.players[3 - p].flags.saved = true
    bonus(
      g,
      3 - p,
      cells.filter((i) => distance(i, victims[0]) === 1),
    )
  }
  judge(g, p)
}
export function tick(g, ms) {
  while (ms > 0 && (g.phase === 'play' || (g.phase === 'duel' && g.shot))) {
    const u = g.players[g.turn],
      normal = g.phase === 'play',
      battle = normal && g.theme === 'battlefield'
    const counting = normal && !g.shot
    const dt = Math.min(
      ms,
      normal ? u.clock : Infinity,
      counting ? g.time : Infinity,
      g.shot?.left ?? Infinity,
      battle && !g.shot ? g.weather : Infinity,
    )
    ms -= dt
    if (normal) u.clock -= dt
    if (counting) g.time -= dt
    if (battle) g.weather = Math.max(0, g.weather - dt)
    if (normal && u.clock <= 0) {
      finish(g, 3 - g.turn, '시간패')
      g.version++
      break
    }
    if (g.shot && (g.shot.left -= dt) <= 0) {
      settle(g)
      g.version++
    }
    if (g.phase !== 'play') break
    if (battle && !g.shot && g.weather <= 0) {
      strike(g)
      g.weather = 20000
    }
    if (g.time <= 0) {
      pass(g)
      g.version++
    }
  }
}
function setupDuel(g) {
  g.board = cells.map(() => 0)
  g.mini = 0
  for (const col of [1, 4, 7, 10, 13]) {
    g.board[pos(col, 2)] = 2
    g.board[pos(col, 12)] = 1
  }
}
function duelEnd(g) {
  g.mini++
  g.turn = 3 - g.turn
  const [a, b] = sides.map((p) => g.board.filter((v) => v === p).length)
  if (!a || !b || g.mini >= 16) {
    if (a === b) {
      setupDuel(g)
      g.reason = '동점 재경기'
    } else finish(g, a > b ? 1 : 2, '알까기 ' + a + ' : ' + b, true)
  }
}
export const themes = {
  summer: '여름',
  spring: '봄',
  autumn: '가을',
  winter: '겨울',
  night: '밤',
  battlefield: '전쟁터',
}
define([
  [
    'summer_tide',
    '밀물',
    '≋',
    1,
    '선택한 세로줄을 아래로 두 칸 순환 이동합니다.',
    'col',
  ],
  [
    'summer_surf',
    '파도타기',
    '∿',
    '지속',
    '가장자리에서 두 번째 줄에 직접 두면 라운드당 한 번 더 둡니다.',
  ],
  [
    'summer_breeze',
    '바닷바람',
    '➳',
    1,
    '상대 돌 하나를 오른쪽 빈칸으로 한 칸 밉니다.',
    'push',
  ],
], 'summer')
define([
  [
    'spring_bloom',
    '개화',
    '✿',
    1,
    '내 돌 하나의 빈 인접 지점 중 무작위 합법 위치에 내 돌을 피웁니다.',
    'own',
  ],
  [
    'spring_sprout',
    '새싹',
    '♧',
    '지속',
    '2번째와 5번째 직접 착수 때마다 주변 빈 합법 위치 하나에 내 돌이 돋아납니다.',
  ],
  [
    'spring_petals',
    '꽃비',
    '❀',
    1,
    '선택한 칸의 대각선 한 칸에 있는 상대 돌을 제거합니다.',
    'petals',
  ],
], 'spring')
define([
  [
    'autumn_gale',
    '돌풍',
    '➜',
    1,
    '선택한 가로줄을 왼쪽으로 세 칸 순환 이동합니다.',
    'row',
  ],
  [
    'autumn_harvest',
    '수확',
    '♧',
    '지속',
    '상대 돌 옆에 직접 착수하면 라운드당 한 번 더 둡니다.',
  ],
  [
    'autumn_golden',
    '황금빛',
    '☀',
    '지속',
    '네 번째 직접 착수 때 빈 모서리 중 합법 위치 하나를 차지합니다.',
  ],
], 'autumn')
define([
  [
    'winter_avalanche',
    '눈사태',
    '❄',
    1,
    '선택한 세로줄의 가장 위쪽 돌부터 두 개를 제거합니다.',
    'snow',
  ],
  [
    'winter_camp',
    '설원 야영',
    '△',
    '지속',
    '화점에 직접 두면 라운드당 한 번 더 둡니다.',
  ],
  [
    'winter_armor',
    '얼음 갑옷',
    '◇',
    '지속',
    '라운드마다 상대의 직접 제거·전향·바닷바람 중 첫 효과에서 내 돌 하나를 보호합니다. 상대의 사용 횟수는 차감됩니다. 물리 효과 제외.',
  ],
], 'winter')
define([
  [
    'night_meteor',
    '유성',
    '☄',
    1,
    '지정한 곳과 좌우 한 칸의 양쪽 돌을 제거합니다.',
    'meteor',
  ],
  [
    'night_starlight',
    '별빛',
    '✧',
    '지속',
    '두 번째 직접 착수 때 빈 화점 중 합법 위치 하나를 차지합니다.',
  ],
  [
    'night_nocturnal',
    '야행성',
    '☾',
    '지속',
    '라운드의 내 6번째 직접 착수에 한 번 더 둡니다.',
  ],
], 'night')
define([
  [
    'battlefield_bombardment',
    '폭격',
    '✹',
    1,
    '선택한 위치 중심 3×3의 모든 돌을 제거합니다.',
    'square',
  ],
  [
    'battlefield_bunker',
    '방공호',
    '⬡',
    '지속',
    '라운드마다 첫 환경 피해와 상대의 첫 직접 제거를 각각 한 번 막습니다. 한 번에 내 돌 하나를 보호합니다.',
  ],
  [
    'battlefield_counter',
    '반격 명령',
    '↯',
    '지속',
    '환경 피해로 내 돌이 사라지면 다음 직접 착수에 한 수 추가합니다. 중첩 불가.',
  ],
], 'battlefield')
function changeTheme(g) {
  if ([4, 7, 10].includes(g.round))
    g.theme = random(Object.keys(themes).filter((t) => t !== g.theme))
  if ([1, 4, 7, 10].includes(g.round)) {
    const pool = Object.values(cards).filter((c) => c.theme === g.theme)
    for (const p of sides) g.players[p].gift = random(pool).id
  }
  g.projectile = null
}
export function strike(
  g,
  edge = Math.floor(Math.random() * 4),
  lane = Math.floor(Math.random() * 15),
) {
  const route = Array.from({ length: 15 }, (_, k) =>
    edge % 2 ? pos(lane, k) : pos(k, lane),
  )
  if (edge >= 2) route.reverse()
  const hit = route.find((i) => g.board[i]),
    p = g.board[hit]
  let blocked = false
  if (p) {
    const f = g.players[p].flags
    if (has(g, p, 'battlefield_bunker') && !f.shield) {
      f.shield = blocked = true
    } else {
      put(g, hit, 0)
      if (has(g, p, 'battlefield_counter')) f.counter = true
    }
  }
  g.projectile = { route, hit, blocked, seq: ++g.version }
}
export function difficulty(g, p, base, adaptive) {
  return Math.min(
    10,
    base + (adaptive ? Math.floor(g.players[3 - p].run / 2) : 0),
  )
}
export function aimVector(i, a, b) {
  const dx = a - x(i),
    dy = b - y(i),
    scale = Math.min(1, 5 / Math.hypot(dx, dy))
  return { dx: dx * scale, dy: dy * scale }
}
function aiShot(g, p) {
  const own = cells.filter((i) => g.board[i] === p)
  const enemy = cells.filter((i) => g.board[i] === 3 - p)
  // Ordinary flicks can involve a crowded board. Keep the original linear
  // scan of pairs here and reserve physics previews for the ten-stone duel.
  if (g.phase !== 'duel') {
    let best = -Infinity, move
    for (const i of own)
      for (const j of enemy) {
        const score = distance(j, 112) - distance(i, j) * 0.5
        if (score > best) {
          best = score
          move = {
            i,
            ...aimVector(i, x(i) + 6 * (x(j) - x(i)), y(i) + 6 * (y(j) - y(i))),
          }
        }
      }
    return move
  }

  const candidates = []
  for (const i of own)
    for (const j of enemy) {
      const dx = x(j) - x(i), dy = y(j) - y(i)
      const length = Math.hypot(dx, dy)
      const ux = dx / length, uy = dy / length
      // Estimate the total distance to the edge along the line of impact.
      const exit = Math.min(
        ux ? (ux > 0 ? 14.5 - x(j) : x(j) + 0.5) / Math.abs(ux) : Infinity,
        uy ? (uy > 0 ? 14.5 - y(j) : y(j) + 0.5) / Math.abs(uy) : Infinity,
      )
      const cost = length + exit + Math.random() * 3
      candidates.push({ i, ux, uy, length, cost })
    }
  candidates.sort((a, b) => a.cost - b.cost)
  let best = -Infinity, move
  // Preview at most eight shots. A softer approach can leave the shooter
  // near the center when a full hit would set up an easy counter.
  for (const { i, ux, uy, length } of candidates.slice(0, 4)) {
    for (const offset of [0, (Math.random() - 0.5) * 1.25]) {
      const angle = Math.atan2(uy, ux) + Math.asin(offset / length)
      const power = offset ? 2 + Math.random() * 2 : 5
      const shot = { i, dx: Math.cos(angle) * power, dy: Math.sin(angle) * power }
      const { lost, destinations } = simulate(g.board, shot)
      let score = Math.random() * 4
      for (const k of lost) score += g.board[k] === p ? -110 : 100
      const end = destinations[i]
      if (valid(end)) score -= distance(end, 112) * 1.5
      if (score > best) {
        best = score
        move = shot
      }
    }
  }
  return move
}
function tactic(g, p, id, enemy) {
  const t = cards[id].target,
    b = g.board,
    own = cells.filter((i) => b[i] === p)
  let i, j
  if (!t) {
    if (id === 'shake' && enemy.length < 5) return
  } else if (t === 'flick') {
    const move = aiShot(g, p)
    return move && { type: 'use', id, ...move }
  } else if (t === 'move' || t === 'swap') {
    i = own.at(-1)
    j =
      t === 'move'
        ? cells.find((k) => distance(k, 112) <= 3 && targetOK(g, id, i, k))
        : enemy[0]
  } else if (t === 'enemy') i = enemy[0]
  else {
    let best = -Infinity
    for (const k of cells)
      if (targetOK(g, id, k)) {
        const score =
          id === 'shadow'
            ? evaluate(g, 224 - k, p, true)
            : area(id, k).reduce(
                (sum, l) => sum + (b[l] === p ? -1 : b[l] ? 1 : 0),
                0,
              )
        if (score > best) {
          best = score
          i = k
        }
      }
  }
  if (targetOK(g, id, i, j)) return { type: 'use', id, i, j }
}
function evaluate(g, i, p, advanced) {
  const b = g.board
  if (g.players[p].tower) return b[i] === p ? 1e6 * (g.height[i] || 1) : 1
  let sum = 0,
    threats = 0
  for (const d of dirs) {
    const path = line(b, i, p, d),
      n = path.length
    if (
      n === 5 ||
      (n > 5 && has(g, p, 'rulebreaker')) ||
      (n === 4 && fourWins(d, (id) => has(g, p, id)))
    )
      return 1e8
    const open =
      Number(b[offset(path[0], d, -1)] === 0) +
      Number(b[offset(path.at(-1), d, 1)] === 0)
    sum += open * 12 ** n
    if (advanced) {
      if (n >= 3 && open) threats++
      for (let start = -4; start <= 0; start++) {
        let count = 1
        for (let k = start; k < start + 5; k++)
          if (k) {
            const v = b[offset(i, d, k)]
            if (v === p) count++
            else if (v !== 0) {
              count = 0
              break
            }
          }
        sum += 6 ** count
      }
    }
  }
  return sum + (threats >= 2 ? 5000 : 0)
}
export function ai(g, level = 5) {
  const p = g.turn,
    u = g.players[p]
  if (g.shot) return
  switch (g.phase) {
    case 'draft':
      return {
        type: 'pick',
        id:
          g.options.find((id) =>
            [
              'four',
              'diagonal',
              'tower',
              'opening',
              'triple',
              'fake_game',
              'streak',
            ].includes(id),
          ) || random(g.options),
      }
    case 'tower': {
      const threats = Object.values(cards).filter(
        ({ id, target }) =>
          (target || id === 'shake') &&
          !['shadow', 'own'].includes(target) &&
          remaining(g, 3 - p, id) > 0,
      ).length
      const chance = Math.max(0.2, 0.92 - threats * 0.18)
      return { type: 'tower', on: !has(g, p, 'four') && Math.random() < chance }
    }
    case 'choice':
      return { type: 'choose', id: random(['duel', 'rps']) }
    case 'duel':
      return { type: 'shoot', ...aiShot(g, p) }
    case 'rps':
      return { type: 'hand', i: random([0, 1, 2]) }
    case 'round':
      return { type: 'next' }
    case 'play':
      break
    default:
      return
  }
  const places = cells.filter((i) => legal(g, i)),
    enemy = cells.filter((i) => g.board[i] === 3 - p)
  const mistake = Math.random() < [0, 0.8, 0.6, 0.4, 0.2][level]
  if (mistake && places.length) return { type: 'place', i: random(places) }
  const advanced = Math.random() < (level - 5) / 5
  const priority = (i) =>
    Math.max(...dirs.map((d) => line(g.board, i, 3 - p, d).length)) +
    (g.height[i] || 0)
  enemy.sort((a, b) => priority(b) - priority(a))
  let score = -Infinity,
    best
  for (const i of places) {
    let attack = evaluate(g, i, p, advanced),
      defense = evaluate(g, i, 3 - p, advanced)
    if (defense >= 1e8 && !legal(g, i, 3 - p)) defense = 0
    for (const [id, points] of [
      ['corners', corners],
      ['stars', stars],
    ])
      if (points.includes(i)) {
        if (has(g, p, id))
          attack += progress(g, p, id)[0] === points.length - 1 ? 1e10 : 3000
        if (has(g, 3 - p, id))
          defense += progress(g, 3 - p, id)[0] === points.length - 1 ? 1e9 : 250
      }
    if (has(g, p, 'escape') && !u.flags.escape && enclosed(g.board, i, p))
      attack += 2200
    if (has(g, p, 'bridge') && !u.flags.bridge && gaps(g, p, i).length)
      attack += 1800
    const value =
      attack + defense * 0.88 - distance(i, 112) * 3 + Math.random() * 2
    if (value > score) {
      best = i
      score = value
    }
  }
  if (score < 1e8) {
    for (const id of [...Object.keys(u.owned), u.gift])
      if (remaining(g, p, id)) {
        const instant = id === 'double' || id === 'triple'
        if (!instant && enemy.length < 2) continue
        if (instant || advanced || Math.random() < 0.4 || score > 1e6) {
          const move = tactic(g, p, id, enemy)
          if (move) return move
        }
      }
  }
  if (valid(best)) return { type: 'place', i: best }
}
