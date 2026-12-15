import { randomBytes } from 'node:crypto'
import { act, create, tick, sides } from '../game.js'

const types = new Set([
  'pick',
  'roll',
  'tower',
  'place',
  'aim',
  'cancel',
  'use',
  'choose',
  'hand',
  'shoot',
  'next',
])
export class Room {
  constructor(code, theme) {
    this.code = code
    this.theme = theme
    this.clients = [null, null, null]
    this.keys = [null, null, null]
    this.again = new Set()
    this.reset()
  }
  reset() {
    this.g = create(this.theme)
    // A rematch must not accept delayed commands from a previous game.
    this.g.version = this.base = (this.base || 0) + 10000000
    this.again.clear()
    this.last = performance.now()
    this.activity = Date.now()
  }
  get ready() {
    return !!(this.clients[1] && this.clients[2])
  }
  enter(ws, key) {
    const p = key ? this.keys.indexOf(key) : this.keys.indexOf(null, 1)
    if (p < 1) return false
    this.advance()
    const previous = this.clients[p]
    this.keys[p] ??= randomBytes(32).toString('hex')
    this.clients[p] = ws
    if (previous) previous.close(4001, '새 연결')
    ws.send(JSON.stringify({ seat: p, code: this.code, key: this.keys[p] }))
    this.broadcast('connect')
    return true
  }
  exit(ws) {
    const p = this.clients.indexOf(ws)
    if (p < 1) return
    this.advance()
    this.clients[p] = null
    this.broadcast('leave')
  }
  advance() {
    const now = performance.now(),
      g = this.g,
      version = g.version,
      seq = g.projectile?.seq
    if (this.ready) tick(g, now - this.last)
    this.last = now
    if (version !== g.version)
      this.broadcast(seq !== g.projectile?.seq ? 'strike' : 'tick')
  }
  view(p) {
    const { hands, options, ...game } = this.g
    return { ...game, options: p === game.turn ? options : [] }
  }
  broadcast(event) {
    this.activity = Date.now()
    for (const p of sides)
      this.clients[p]?.send(
        JSON.stringify({
          state: this.view(p),
          event,
          ready: this.ready,
          again: [...this.again],
        }),
      )
  }
  clocks() {
    if (!this.ready || !['play', 'duel'].includes(this.g.phase)) return
    const g = this.g
    const msg = JSON.stringify({
      version: g.version,
      time: g.time,
      weather: g.weather,
      clocks: sides.map((p) => g.players[p].clock),
      left: g.shot?.left,
    })
    for (const p of sides)
      if (this.clients[p].bufferedAmount < 8192) this.clients[p].send(msg)
  }
  input(ws, msg) {
    this.advance()
    const p = this.clients.indexOf(ws),
      g = this.g
    if (!this.ready || p < 1 || msg.version !== g.version) return false
    if (msg.rematch === true) {
      this.again.add(p)
      if (this.again.size === 2) this.reset()
      this.broadcast('rematch')
      return true
    }
    const a = msg.action
    if (!a || !types.has(a.type) || Array.isArray(a)) return false
    if (a.id !== undefined && (typeof a.id !== 'string' || a.id.length > 40))
      return false
    if (a.type === 'next' && g.phase !== 'round') return false
    if (!act(g, a, a.type === 'next' ? g.turn : p)) return false
    this.again.clear()
    this.broadcast(a.type)
    return true
  }
}
