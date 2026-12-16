import test from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  create,
  cards,
  finish,
  offer,
  tick,
  legal,
  remaining,
  stars,
  ai,
  difficulty,
} from '../game.js'
function start(...ids) {
  const g = create()
  g.phase = 'play'
  for (const p of [1, 2]) g.players[p].gift = ''
  for (const id of ids) g.players[1].owned[id] = 1
  return g
}
const place = (g, i) => assert.ok(act(g, { type: 'place', i }))
const use = (g, id, i, j) => assert.ok(act(g, { type: 'use', id, i, j }))
const count = (g, p) => g.board.filter((v) => v === p).length

for (const id of ['four', 'diagonal', 'diagonal_master']) {
  test(id + ' 대각선 연속', () => {
    const g = start(id)
    g.board[0] = g.board[16] = 1
    if (id !== 'diagonal_master') g.board[48] = 1
    place(g, 32)
    if (id === 'diagonal_master') assert.equal(g.turn, 1)
    else assert.equal(g.phase, 'round')
  })
}
for (const [id, i, k = 0] of [
  ['pioneer', 0],
  ['tempo', 30, 5],
  ['center_bonus', 112],
  ['revenge', 43],
  ['summer_surf', 16],
  ['autumn_harvest', 5],
  ['winter_camp', 112],
  ['night_nocturnal', 46, 4],
]) {
  test(id + ' 보너스 착수', () => {
    const g = start(id)
    g.previous = 2
    g.players[1].count = k
    g.board[4] = 2
    place(g, i)
    assert.equal(g.turn, 1)
  })
}
for (const [id, k = 0] of [
  ['twin'],
  ['outposts'],
  ['spring_sprout', 1],
  ['autumn_golden', 3],
  ['night_starlight', 2],
]) {
  test(id + ' 자동 배치', () => {
    const g = start(id)
    g.players[1].count = k
    place(g, 25)
    assert.equal(count(g, 1), 2)
  })
}
for (const [id, src, dest] of [
  ['summer_tide', 15, 45],
  ['summer_breeze', 15, 16],
  ['autumn_gale', 15, 27],
  ['conveyor', 15, 17],
  ['tornado', 15, 1],
]) {
  test(id + ' 이동과 높이 초기화', () => {
    const g = start(id)
    g.board[src] = 2
    g.height[src] = 3
    g.height[35] = 2
    g.board[35] = 1
    use(g, id, id === 'tornado' ? 16 : src)
    assert.equal(g.board[dest], 2)
    assert.deepEqual(g.height, {})
  })
}
for (const [id, enemy] of [
  ['bomb', 97],
  ['row', 117],
  ['spring_petals', 128],
  ['winter_avalanche', 7],
  ['night_meteor', 113],
  ['battlefield_bombardment', 96],
  ['remove', 112],
]) {
  test(id + ' 파괴의 왕관 집계', () => {
    const g = start(id, 'harvest')
    g.players[1].kills = 9
    g.board[enemy] = 2
    use(g, id, 112)
    assert.equal(g.phase, 'end')
    assert.equal(g.players[1].kills, 10)
    assert.equal(remaining(g, 1, id), 0)
  })
}
test('교환·전향·이동과 무효 사용', () => {
  const g = start('swap', 'convert', 'relocate')
  g.board[0] = 1
  g.board[5] = 2
  g.height[0] = 3
  assert.ok(!act(g, { type: 'use', id: 'swap', i: 0, j: 999 }))
  use(g, 'swap', 0, 5)
  assert.equal(g.board[0], 2)
  g.height[0] = 4
  use(g, 'convert', 0)
  assert.equal(g.board[0], 1)
  assert.deepEqual(g.height, {})
  use(g, 'relocate', 0, 6)
  assert.equal(g.board[6], 1)
  assert.equal(remaining(g, 1, 'relocate'), 1)
})
for (const id of ['survivor', 'winter_armor'])
  test(id + ' 방어', () => {
    const g = start('remove')
    g.players[2].gift = id
    g.board[16] = 2
    use(g, 'remove', 16)
    assert.equal(count(g, 2), 1)
    assert.equal(g.board[16], id === 'survivor' ? 0 : 2)
  })
test('개화와 폭풍의 세수', () => {
  const g = start('triple', 'spring_bloom', 'recharge')
  g.board[112] = 1
  use(g, 'spring_bloom', 112)
  assert.equal(count(g, 1), 2)
  use(g, 'triple')
  for (const i of [0, 3, 6]) place(g, i)
  assert.equal(g.turn, 2)
  finish(g, 0, '동점')
  act(g, { type: 'next' })
  assert.equal(remaining(g, 1, 'triple'), 0)
})
test('돌탑 선언 중 정지 및 일반 승리 무효', () => {
  const g = start('tower', 'four')
  g.phase = 'tower'
  g.queue = [1]
  tick(g, 9000)
  act(g, { type: 'tower', on: true })
  assert.equal(g.time, 10000)
  g.board.fill(1, 0, 4)
  place(g, 4)
  assert.equal(g.phase, 'play')
})
test('별의 계승자', () => {
  const g = start('stars')
  for (const i of stars.slice(1)) g.board[i] = 1
  place(g, stars[0])
  assert.equal(g.phase, 'end')
})
test('획득 뒤에만 연승 집계', () => {
  const g = start()
  g.players[1].run = 2
  g.players[1].owned.streak = 1
  for (let k = 1; k <= 3; k++) {
    finish(g, 1, '오목')
    assert.equal(g.players[1].chain, k)
    if (k < 3) assert.ok(act(g, { type: 'next' }))
  }
  assert.equal(g.phase, 'end')
})
test('7라운드 제한과 중복 제외', () => {
  const g = start('tower')
  for (const r of [1, 4, 7]) {
    g.round = r
    for (let n = 0; n < 100; n++) {
      const ids = offer(g, 1)
      assert.equal(new Set(ids).size, 3)
      for (const id of ids)
        assert.ok(
          !cards[id].theme &&
            id !== 'tower' &&
            id !== (r === 7 ? 'harvest' : 'fake_game'),
        )
    }
  }
})
test('환경 이벤트 지연 및 전체 시간 차감', () => {
  const g = start('shake')
  g.theme = 'battlefield'
  g.weather = 500
  use(g, 'shake')
  tick(g, 1000)
  assert.equal(g.projectile, null)
  tick(g, 800)
  assert.ok(g.projectile)
  assert.equal(g.players[1].clock, 298200)
  assert.equal(g.time, 10000)
})
test('알까기 미니게임 자동 조작', () => {
  const g = start()
  g.phase = 'choice'
  act(g, { type: 'choose', id: 'duel' })
  for (let n = 0; n < 64 && g.phase !== 'end'; n++) {
    assert.ok(act(g, ai(g)))
    tick(g, 1800)
  }
  assert.equal(g.phase, 'end')
})
test('가득 찬 판과 최종 동점', () => {
  const g = start()
  g.round = 10
  g.board = g.board.map(
    (_, i) => 1 + ((Math.floor(i / 15) + Math.floor((i % 15) / 2)) % 2),
  )
  g.board[0] = 0
  place(g, 0)
  assert.equal(g.phase, 'end')
  assert.equal(g.winner, 0)
})
test('돌 초기화와 게임 종료 후 차단', () => {
  const g = start('rulebreaker')
  g.board.fill(1, 0, 5)
  assert.ok(legal(g, 5))
  place(g, 5)
  assert.equal(g.phase, 'round')
  assert.ok(!act(g, { type: 'place', i: 20 }))
  const fresh = create()
  assert.equal(fresh.players[1].score, 0)
  assert.equal(count(fresh, 1), 0)
  assert.equal(fresh.time, 10000)
  assert.equal(fresh.last, -1)
})
for (let n = 1; n <= 10; n++)
  test('AI ' + n + '단계 합법 착수', () => {
    const g = start()
    assert.equal(difficulty(g, 1, n, true), n)
    assert.ok(act(g, ai(g, n)))
  })
test('추가 수는 남은 턴 시간만 사용', () => {
  const g = start('triple')
  tick(g, 7500)
  use(g, 'triple')
  place(g, 0)
  assert.equal(g.time, 2500)
  tick(g, 2500)
  assert.equal(g.turn, 2)
  assert.equal(g.extra, 0)
})
test('이동 시 원래 칸은 금수 판정에서 제외', () => {
  const g = start('relocate')
  g.board.fill(1, 0, 5)
  use(g, 'relocate', 0, 5)
  assert.equal(g.winner, 1)
})

test('사목은 첫 선택과 교체에서 제외하고 4·7라운드부터 허용', () => {
  const g = create()
  const others = Object.values(cards)
    .filter(
      (c) => !c.theme && !['four', 'opening', 'tower', 'tempo'].includes(c.id),
    )
    .map((c) => c.id)
  for (const p of [1, 2]) {
    g.round = 1
    assert.deepEqual(offer(g, p, others).sort(), ['opening', 'tempo', 'tower'])
    for (const round of [4, 7]) {
      g.round = round
      assert.ok(offer(g, p, [...others, 'tower']).includes('four'))
    }
  }
})
test('거울 호수는 한 줄의 양쪽 돌을 뒤집는다', () => {
  const g = start('mirror')
  g.board[15] = 1
  g.board[29] = 2
  use(g, 'mirror', 15)
  assert.equal(g.board[15], 2)
  assert.equal(g.board[29], 1)
  assert.equal(remaining(g, 1, 'mirror'), 0)
})
test('자석은 빈칸으로만 당기고 양쪽 높이를 초기화한다', () => {
  const g = start('magnet')
  g.board[110] = 1
  g.board[114] = 2
  g.board[113] = 1
  g.board[82] = 2
  g.height[82] = 4
  use(g, 'magnet', 112)
  assert.deepEqual(
    [110, 111, 113, 114, 82, 97].map((i) => g.board[i]),
    [0, 1, 1, 2, 0, 2],
  )
  assert.deepEqual(g.height, {})
})
test('그림자 분신은 빈 대칭점에 복제한다', () => {
  const g = start('shadow')
  g.board[1] = 1
  g.board[223] = 2
  assert.ok(!act(g, { type: 'use', id: 'shadow', i: 1 }))
  g.board[223] = 0
  use(g, 'shadow', 1)
  assert.equal(g.board[223], 1)
  assert.equal(g.board[1], 1)
})
test('포위 탈출은 대각선을 포함해 한 번만 발동한다', () => {
  const g = start('escape')
  for (const i of [96, 128, 4, 6]) g.board[i] = 2
  place(g, 112)
  assert.equal(g.turn, 1)
  place(g, 5)
  assert.equal(g.turn, 2)
})
test('징검다리는 빈 곳 한 칸만 자동 연결한다', () => {
  const g = start('bridge')
  g.board[110] = 1
  place(g, 112)
  assert.equal(g.board[111], 1)
  place(g, 0)
  place(g, 114)
  assert.equal(g.board[113], 0)
})
