import test from 'node:test'
import assert from 'node:assert/strict'
import { act, ai, create, simulate, tick } from '../game.js'

function duel() {
  const g = create()
  g.phase = 'choice'
  assert.ok(act(g, { type: 'choose', id: 'duel' }))
  return g
}

test('AI 알까기는 가장자리 상대 돌을 밀어내고 내 돌을 남긴다', () => {
  const g = duel()
  g.board.fill(0)
  g.board[112] = 1
  g.board[118] = 2
  const shot = ai(g)
  assert.deepEqual(simulate(g.board, shot).lost, [118])
  assert.ok(act(g, shot))
  tick(g, 1800)
  assert.equal(g.winner, 1)
})

test('AI 알까기 선후공 모두 승리할 수 있고 재경기도 종료된다', (t) => {
  let seed = 20261216
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  })
  const wins = [0, 0, 0]
  for (let n = 0; n < 20; n++) {
    const g = duel()
    for (let turn = 0; turn < 160 && g.phase === 'duel'; turn++) {
      assert.ok(act(g, ai(g)))
      tick(g, 1800)
    }
    assert.equal(g.phase, 'end')
    wins[g.winner]++
  }
  assert.ok(wins[1] >= 4 && wins[2] >= 4, wins.join('/'))
})

test('일반 대국 AI는 기존 알까기 방향과 최대 세기를 유지한다', () => {
  const g = create()
  g.phase = 'play'
  g.players[1].owned.flick = 1
  g.players[1].gift = ''
  g.board[112] = 1
  g.board[118] = g.board[98] = 2
  const move = ai(g, 10)
  assert.deepEqual(move, { type: 'use', id: 'flick', i: 112, dx: 5, dy: 0 })
  assert.ok(act(g, move))
})
