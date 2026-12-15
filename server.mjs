import http from 'node:http'
import { readFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { randomBytes } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { WebSocketServer } from 'ws'
import { Room } from './server/room.mjs'
import { themes } from './game.js'

export function createServer() {
  const rooms = new Map(),
    page = readFileSync(new URL('index.html', import.meta.url))
  const server = http.createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (!['/', '/index.html', '/hansu-omok.html'].includes(path)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(page)
  })
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 2048,
    verifyClient: ({ origin, req }) =>
      !origin ||
      ['https://', 'http://'].some((s) => origin === s + req.headers.host),
  })
  wss.on('connection', (ws) => {
    ws.alive = true
    ws.on('pong', () => (ws.alive = true))
    let room,
      last = Date.now(),
      count = 0
    const fail = (error) => ws.send(JSON.stringify({ error }))
    ws.on('error', () => ws.terminate())
    ws.on('close', () => room?.exit(ws))
    ws.on('message', (raw, binary) => {
      if (Date.now() - last >= 1000) {
        last = Date.now()
        count = 0
      }
      if (++count > 30 || binary) {
        ws.close(1008)
        return
      }
      let m
      try {
        m = JSON.parse(raw)
      } catch {
        return fail('잘못된 메시지')
      }
      if (!m || typeof m !== 'object' || Array.isArray(m))
        return fail('잘못된 요청')
      if (room) {
        if (!room.input(ws, m))
          fail('현재 차례, 사용 조건과 판 상태를 확인하세요.')
        return
      }
      if (
        m.host === true &&
        typeof m.theme === 'string' &&
        Object.hasOwn(themes, m.theme)
      ) {
        if (rooms.size >= 200) return fail('방이 가득 찼습니다.')
        let code
        do {
          code = randomBytes(4).toString('hex').toUpperCase()
        } while (rooms.has(code))
        room = new Room(code, m.theme)
        rooms.set(code, room)
        room.enter(ws)
      } else if (typeof m.code === 'string' && rooms.has(m.code)) {
        const target = rooms.get(m.code)
        if (m.key !== undefined && (typeof m.key !== 'string' || !m.key))
          return fail('잘못된 인증 정보')
        if (!target.enter(ws, m.key))
          return fail('자리가 없거나 재접속 인증에 실패했습니다.')
        room = target
      } else fail('방 코드를 확인하세요.')
    })
  })
  let n = 0
  const timer = setInterval(() => {
    n++
    for (const [code, r] of rooms) {
      r.advance()
      if (n % 2 === 0) r.clocks()
      if (Date.now() - r.activity > 30 * 60 * 1000) {
        rooms.delete(code)
        for (const p of [1, 2]) r.clients[p]?.close(4002, '방 만료')
      }
    }
    if (n % 300 === 0)
      for (const ws of wss.clients) {
        if (!ws.alive || ws.bufferedAmount > 524288) ws.terminate()
        else {
          ws.alive = false
          ws.ping()
        }
      }
  }, 50)
  server.on('close', () => {
    clearInterval(timer)
    wss.close()
  })
  return server
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const port = Number(process.env.PORT || 3000)
  createServer().listen(port, '0.0.0.0', () => {
    console.log(
      '증강오목 서버 실행 중 · 종료 Ctrl+C\n내 PC http://localhost:' + port,
    )
    for (const net of Object.values(networkInterfaces()).flat())
      if (net.family === 'IPv4' && !net.internal)
        console.log('같은 네트워크 http://' + net.address + ':' + port)
  })
}
