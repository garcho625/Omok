import test from 'node:test'
import assert from 'node:assert/strict'
import { forbidden, winning } from '../game.js'
for (const d of [1, 15, 14, 16])
  test('오목 방향 ' + d, () => {
    const b = Array(225).fill(0)
    for (let k = -2; k <= 2; k++) b[112 + k * d] = 1
    assert.equal(winning(b, 112, 1).length, 5)
    assert.ok(forbidden(b, 112, 1))
  })
for (const p of [1, 2])
  test('금수 ' + p, () => {
    const b = Array(225).fill(0)
    for (const d of [-1, 1, 15, -15]) b[112 + d] = p
    assert.match(forbidden(b, 112, p), /3×3/)
    b[114] = b[142] = p
    assert.match(forbidden(b, 112, p), /4×4/)
    b[110] = p
    assert.equal(forbidden(b, 112, p), '')
    b[109] = p
    assert.match(forbidden(b, 112, p), /장목/)
    assert.equal(forbidden(b, 112, p, true), '')
  })
import { create, act, finish } from '../game.js'
export function ready(g = create()) {
  while (g.phase === 'draft')
    act(g, {
      type: 'pick',
      id: g.options.find((id) => !['tower', 'fake_game'].includes(id)),
    })
  return g
}
test('리롤과 열 라운드', () => {
  const g = create(),
    old = g.options
  assert.equal(g.board.length, 225)
  assert.ok(act(g, { type: 'roll' }))
  assert.ok(!act(g, { type: 'roll' }))
  assert.ok(g.options.every((id) => !old.includes(id)))
  for (let r = 1; r <= 10; r++) {
    ready(g)
    assert.equal(g.turn, r % 2 ? 1 : 2)
    delete g.players[1].owned.streak
    finish(g, 1, '승')
    assert.equal(act(g, { type: 'next' }), r !== 10)
  }
  assert.equal(g.players[1].score, 10)
  assert.equal(g.phase, 'end')
  assert.ok(!act(g, { type: 'place', i: 0 }))
})
