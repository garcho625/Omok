import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import WebSocket from 'ws'
import { createServer } from '../server.mjs'
import { Room } from '../server/room.mjs'

test(
  '실제 방 참가, 개인 정보, 재접속과 동기화',
  { timeout: 5000 },
  async (t) => {
    const server = createServer().listen(0, '127.0.0.1')
    await once(server, 'listening')
    const url = '127.0.0.1:' + server.address().port
    const clients = []
    t.after(() => {
      clients.forEach((c) => c.terminate())
      server.close()
    })
    async function join(m) {
      const c = new WebSocket('ws://' + url + '/ws')
      clients.push(c)
      const q = [],
        waiters = []
      c.on('message', (raw) => {
        const data = JSON.parse(raw)
        if (data.clocks) return
        if (waiters.length) waiters.shift()(data)
        else q.push(data)
      })
      c.take = () =>
        q.length ? q.shift() : new Promise((resolve) => waiters.push(resolve))
      c.post = (obj) => c.send(JSON.stringify(obj))
      await once(c, 'open')
      c.post(m)
      return c
    }
    const a = await join({ host: true, theme: 'night' })
    const { code, seat } = await a.take()
    assert.equal(seat, 1)
    assert.ok(!(await a.take()).ready)
    const b = await join({ code }),
      auth = await b.take()
    assert.equal(auth.seat, 2)
    let { state: s } = await a.take()
    assert.equal((await b.take()).state.options.length, 0)
    b.post({ action: { type: 'pick', id: s.options[0] }, version: s.version })
    assert.ok((await b.take()).error)
    const pick = (state) => ({
      action: { type: 'pick', id: state.options.find((id) => id !== 'tower') },
      version: state.version,
    })
    a.post(pick(s))
    a.post(pick(s))
    assert.equal((await a.take()).state.options.length, 0)
    assert.ok((await a.take()).error)
    b.post(pick((await b.take()).state))
    s = (await a.take()).state
    await b.take()
    a.post({
      version: s.version,
      action: { type: 'place', i: 112 },
      board: [2],
    })
    const sa = (await a.take()).state,
      sb = (await b.take()).state
    assert.deepEqual(sa.board, sb.board)
    assert.equal(sa.board[112], 1)
    b.close()
    assert.ok(!(await a.take()).ready)
    const bad = await join({ code, key: 'bad' })
    assert.ok((await bad.take()).error)
    const c = await join({ code, key: auth.key })
    assert.equal((await c.take()).seat, 2)
    assert.deepEqual((await c.take()).state.board, sa.board)
    assert.ok((await a.take()).ready)
  },
)
test('방 격리, 가위바위보 비공개, 양측 재대결 동의', () => {
  const a = new Room('A', 'spring'),
    b = new Room('B', 'summer')
  const u = { send() {} },
    v = { send() {} }
  a.enter(u)
  a.enter(v)
  a.g.phase = 'rps'
  a.g.hands = {}
  a.input(u, { version: a.g.version, action: { type: 'hand', i: 2 } })
  assert.equal(a.g.hands[1], 2)
  assert.ok(!('hands' in a.view(2)))
  assert.equal(b.g.phase, 'draft')
  for (const c of [u, v]) a.input(c, { version: a.g.version, rematch: true })
  assert.equal(a.g.phase, 'draft')
})
