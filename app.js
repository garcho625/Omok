import {
  cells,
  cards,
  themes,
  color,
  create,
  act,
  tick,
  ai,
  remaining,
  placementError,
  area,
  progress,
  difficulty,
  sides,
  aimVector,
  x,
  y,
  valid,
  pos,
  stars,
  simulate,
} from './game.js'
const $ = (selector) => document.querySelector(selector)
const app = $('#app'),
  modal = $('#modal')
const modes = ['로컬 2인', 'AI 대전', 'AI 관전', '온라인']
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
  icons[name]
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('') +
  '</svg>'
const btn = (cmd, label, cls = '', disabled = false) =>
  '<button class="' +
  cls +
  '" data-cmd="' +
  cmd +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  label +
  '</button>'
const tool = (cmd, name, title) =>
  '<button data-cmd="' +
  cmd +
  '" class="tool" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(name) +
  '</button>'
const arr = (list, fn) => list.map(fn).join('')
const themeKeys = Object.keys(themes),
  dot = (p) => '<i class="dot ' + (p === 2 ? 'white' : '') + '"></i>'
let mode = 1,
  theme = 'summer',
  g = null,
  paused = false,
  history = [],
  canvas,
  dialogType = '',
  toastId,
  ctx
let cfg = {
  sound: true,
  impact: true,
  motion: true,
  shake: true,
  adaptive: true,
  lv1: 5,
  lv2: 5,
  seen: false,
}
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('hansu-v1')))
} catch {}
function save() {
  try {
    localStorage.setItem('hansu-v1', JSON.stringify(cfg))
  } catch {}
}
let seat = 0,
  online = false,
  waiting = false
const robot = (p) => mode === 2 || (mode === 1 && p === 2)
const mine = () =>
  g &&
  !waiting &&
  !paused &&
  !g.shot &&
  (online ? seat === g.turn : !robot(g.turn))
const level = (p) => difficulty(g, p, cfg['lv' + p], cfg.adaptive)
function toast(s) {
  clearTimeout(toastId)
  $('#toast').textContent = s
  toastId = setTimeout(() => ($('#toast').textContent = ''), 2100)
}
function sound(kind) {
  if (!cfg.sound || !window.AudioContext) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  const freqs =
    kind === 'win'
      ? [523, 659, 784, 1046]
      : kind === 'place'
        ? [810, 1640]
        : [530]
  freqs.forEach((f, k) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + (kind === 'win' ? k * 0.13 : 0)
    osc.type = kind === 'place' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(f, t)
    if (kind === 'place')
      osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.045)
    gain.gain.setValueAtTime(0.11, t)
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      t + (kind === 'win' ? 0.6 : 0.095),
    )
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.65)
  })
}
function header() {
  $('#top').innerHTML =
    '<button class="brand" data-cmd="home"><span class="mark"><i></i><i></i><i></i><i></i></span>한수</button><div class="tools">' +
    (g
      ? tool('rules', 'book-open', '게임 규칙') +
        tool('book', 'library-big', '증강 도감')
      : '') +
    tool(
      'sound',
      cfg.sound ? 'volume-2' : 'volume-x',
      '효과음 ' + (cfg.sound ? '끄기' : '켜기'),
    ) +
    tool('settings', 'settings', '설정') +
    '</div>'
}
function scenery() {
  document.body.className =
    (g?.theme || theme) + (g ? ' playing' : '') + (cfg.motion ? '' : ' noanim')
  $('#air').innerHTML = cfg.motion
    ? arr(
        cells.slice(0, 30),
        (k) =>
          '<i style="left:' +
          Math.random() * 115 +
          '%;animation-delay:-' +
          Math.random() * 16 +
          's;animation-duration:' +
          (7 + Math.random() * 11) +
          's;top:' +
          (document.body.classList.contains('night')
            ? Math.random() * 90
            : -10) +
          '%"></i>',
      )
    : ''
  header()
}
function home() {
  toast('')
  disconnect()
  g = null
  seat = 0
  online = waiting = paused = false
  history = []
  canvas = null
  closeModal()
  scenery()
  resetPointer()
  const check = '<span class="check">' + icon('check') + '</span>'
  app.innerHTML =
    '<div class="hero"><section class="menu"><h1>증강오목<span class="seal">한<br>수</span></h1><p class="tag">한 수로 뒤집는 승부</p><div class="label">대전 모드</div><div class="modes">' +
    arr(modes, (name, i) =>
      btn(
        'mode:' + i,
        icon(['users-round', 'bot', 'eye', 'globe'][i]) +
          name +
          (mode === i ? check : ''),
        mode === i ? 'selected' : '',
      ),
    ) +
    '</div><div class="label">시작 테마</div><div class="themes">' +
    arr(themeKeys, (t, i) =>
      btn(
        'theme:' + t,
        '<b style="--level:' +
          Math.max(0, (i - 1) * 25) +
          '%"></b>' +
          themes[t] +
          (theme === t ? check : ''),
        theme === t ? 'selected' : '',
      ),
    ) +
    '</div>' +
    btn(
      'start',
      (mode === 3 ? '온라인 대전' : '게임 시작') + icon('arrow-right'),
      'primary start',
    ) +
    '<div class="links row">' +
    btn('rules', icon('book-open') + '게임 규칙') +
    '<span></span>' +
    btn('book', icon('library-big') + '증강 도감') +
    '</div></section></div>'
}
function closeModal() {
  modal.close()
  dialogType = ''
  lastTick = performance.now()
}
function show(type, title, html, closable = true, wide = false) {
  dialogType = type
  modal.className = wide ? 'wide' : ''
  modal.innerHTML =
    '<div class="between"><h2>' +
    title +
    '</h2>' +
    (closable ? tool('close', 'x', '닫기') : '') +
    '</div>' +
    html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.oncancel = (e) => {
  e.preventDefault()
  if (modal.querySelector('[data-cmd=close]')) {
    closeModal()
    if (g) phaseDialog()
  }
}
const rules = [
  [
    '기본 규칙',
    '15×15 교차점에 번갈아 한 돌씩 놓습니다. 가로·세로·대각선으로 5개를 이으면 승리합니다. 양쪽 모두 열린 3 두 방향, 4 두 방향, 장목(6개 이상)은 금수입니다. 정확한 5목과 사목·대각선 특화로 승리하는 4목은 3×3·4×4보다 우선하지만 장목과 동시에 만들면 둘 수 없습니다. 공식 렌주와 달리 방향별 모양을 세는 자체 규칙입니다.',
  ],
  [
    '라운드 진행',
    '홀수는 흑돌, 짝수는 백돌이 먼저 둡니다. 승리 1점, 무승부 0점. 10라운드를 모두 치른 뒤 점수가 높으면 승리하며 동점은 무승부입니다.',
  ],
  [
    '증강 시스템',
    '1·4·7라운드 시작 전 세 장 중 한 장을 고릅니다. 1라운드는 흑, 4라운드는 백, 7라운드는 점수가 낮은 쪽이 먼저 고릅니다. 7라운드 동점이면 흑이 먼저 고릅니다. 선택마다 한 번 교체할 수 있고 보유한 카드는 계속 유지됩니다. 사용형은 내 차례에 발동 후 착수합니다. 돌탑은 매 라운드 첫 수 전에 결정합니다. 돌탑을 쌓는 수도 직접 착수 횟수에 포함하지만 패시브는 빈칸에 놓을 때만 발동합니다. 이동·교환·회전·순환·자석·물리 효과가 적용되면 양쪽 모든 돌탑이 2층씩 낮아집니다(최소 1층). 움직인 돌은 남은 높이를 유지합니다.',
  ],
  [
    '특수승리',
    '해당 증강을 보유하고 네 귀퉁이 또는 화점 다섯 곳 점령, 상대 돌 누적 10개 제거, 3연승 중 해당 목표를 달성하면 점수와 관계없이 전체 승리합니다.',
  ],
  [
    '시간 제한',
    '추가 수를 포함해 한 턴에 10초, 각자 라운드당 5분입니다. 10초를 넘기면 추가 수까지 잃고 턴이 넘어갑니다. 총시간이 바닥나면 라운드 패배입니다. 조준 중에는 두 시계가 모두 흐릅니다. 물리 연출 중에는 턴 시간만 멈춥니다. 온라인에서는 설명을 열어도 시간이 흐릅니다.',
  ],
  [
    '테마 시스템',
    '처음 고른 테마가 4·7·10라운드에 다른 테마로 바뀝니다. 테마마다 개인별 무작위 전용 증강을 하나 받습니다. 전쟁터에서는 20초마다 무작위 직선 경로의 첫 돌이 사라집니다.',
  ],
]
function rulePage(first) {
  show(
    'rules',
    '게임 규칙',
    arr(
      rules,
      ([name, desc], i) =>
        '<h3>0' + (i + 1) + '　' + name + '</h3><p>' + desc + '</p>',
    ) +
      btn(
        first ? 'begin' : 'close',
        '확인' + (first ? '하고 시작' : ''),
        'primary',
      ),
  )
}
const limits = {
  시작: '매 라운드 시작',
  한번: '게임 중 1회',
  격회: '2라운드당 1회',
  지속: '지속 효과',
  특수: '특수승리',
}
const limitText = (c) => limits[c.limit] || '라운드당 ' + c.limit + '회'
function detail(c) {
  return (
    '<b><span class="glyph">' +
    c.icon +
    '</span>' +
    c.name +
    '</b><p>' +
    c.desc +
    '</p><small>' +
    limitText(c) +
    '</small>'
  )
}
function catalog() {
  show(
    'book',
    '증강 도감 · ' + Object.keys(cards).length + '종',
    '<input id="search" placeholder="증강 이름 또는 효과 검색" aria-label="증강 검색"><section id="catalog"></section>',
    true,
    true,
  )
  modal.classList.add('book')
  const update = () =>
    ($('#catalog').innerHTML = arr(['', ...themeKeys], (t) => {
      const list = Object.values(cards).filter(
        (c) =>
          c.theme === t &&
          (c.name + c.desc).includes($('#search').value.trim()),
      )
      return list.length
        ? '<h3>' +
            (themes[t] || '일반') +
            ' · ' +
            list.length +
            '</h3>' +
            arr(
              list,
              (c) => '<article class="ability">' + detail(c) + '</article>',
            )
        : ''
    }))
  $('#search').oninput = update
  update()
}
const toggle = (k) =>
  '<input type="checkbox" data-key="' +
  k +
  '" ' +
  (cfg[k] ? 'checked' : '') +
  '>'
function levels() {
  return (
    arr(
      sides,
      (p) =>
        '<label>' +
        color(p) +
        ' AI <select data-key="lv' +
        p +
        '">' +
        arr(
          cells.slice(1, 11),
          (n) =>
            '<option ' +
            (cfg['lv' + p] === n ? 'selected' : '') +
            ' value="' +
            n +
            '">' +
            n +
            '단계</option>',
        ) +
        '</select></label>',
    ) +
    '<label>적응형 ' +
    toggle('adaptive') +
    '</label>'
  )
}
function settings() {
  show(
    'settings',
    '설정',
    arr(
      Object.entries({
        impact: '착수 효과',
        sound: '효과음',
        shake: '화면 흔들림',
        motion: '애니메이션 효과',
      }),
      ([k, v]) => '<label class="field">' + v + toggle(k) + '</label>',
    ) +
      '<h3>AI 난이도</h3><section class="controls">' +
      levels() +
      '</section><p>적응형은 상대가 2연승할 때마다 한 단계씩 올라갑니다. 연승이 끝나면 기본값으로 돌아갑니다.</p>' +
      btn('close', '완료', 'primary'),
  )
}
document.onchange = (e) => {
  const el = e.target,
    k = el.dataset.key
  if (k) {
    cfg[k] = el.type === 'checkbox' ? el.checked : +el.value
    save()
    scenery()
    if (g) render()
  }
  if (el.id === 'modeSwitch' && +el.value !== mode) {
    const next = +el.value
    el.value = mode
    show(
      'confirm',
      '모드 변경',
      '<p>현재 대국을 끝내고 새 모드로 시작할까요?</p>' +
        btn('switch:' + next, '새 대국 시작', 'primary'),
    )
  }
}
function beginLocal() {
  history = []
  paused = false
  g = create(theme)
  lastTick = performance.now()
  resetPointer()
  scenery()
  render()
  window.scrollTo(0, 0)
}
function start() {
  closeModal()
  cfg.seen = true
  save()
  if (mode === 3) lobby()
  else beginLocal()
}
let lastTick = performance.now(),
  nextAI = 0,
  hover = -1,
  selected = -1,
  drag = null,
  animation = {},
  shotFrames = null,
  shotSeed,
  dirty = true
function resetPointer() {
  hover = selected = -1
  drag = null
  shotSeed = null
  animation = {}
  dirty = true
}
function sendAction(a) {
  if (online) {
    send({ action: a, version: g.version })
    return
  }
  if (paused || g.shot) return
  const remember = ['place', 'use'].includes(a.type) && !robot(g.turn)
  const before = remember ? structuredClone(g) : null
  if (!act(g, a)) {
    toast(
      a.type === 'place'
        ? placementError(g, a.i) ||
            '착수할 수 없습니다'
        : '대상과 사용 조건을 확인하세요',
    )
    return
  }
  if (remember) {
    before.aim = ''
    history.push(before)
    if (history.length > 200) history.shift()
  }
  if (a.type === 'next') {
    history = []
    scenery()
  }
  changed(a.type)
}
function changed(type) {
  if (type === 'place') sound('place')
  if (type === 'aim' && mine() && canvas?.getBoundingClientRect().top < 0)
    canvas.scrollIntoView({
      block: 'center',
      behavior: cfg.motion ? 'smooth' : 'instant',
    })
  if (['end', 'round'].includes(g.phase)) sound('win')
  if (type === 'use') {
    sound('use')
    if (g.fx) toast(cards[g.fx.id].name + ' 발동')
  }
  if (type === 'place' || type === 'use' || type === 'strike')
    animation[type] = performance.now()
  if (
    type !== 'strike' ||
    !g.aim ||
    (selected >= 0 && g.board[selected] !== g.turn)
  ) {
    selected = -1
    drag = null
  }
  if (g.shot && g.shot.seed !== shotSeed) {
    shotSeed = g.shot.seed
    shotFrames = simulate(g.board, g.shot, true).frames
  }
  nextAI =
    performance.now() +
    (g.phase === 'round' ? 1550 : g.phase === 'play' ? 460 : 820)
  render()
}
function ability(id, p) {
  const c = cards[id],
    u = g.players[p],
    n = remaining(g, p, id)
  if (!c) return ''
  const info =
    c.limit === '특수' && id !== 'fake_game'
      ? progress(g, p, id).join(' / ')
      : id === 'tower'
        ? u.tower
          ? '활성'
          : '비활성'
        : limitText(c)
  const usable =
    typeof c.limit === 'number' || ['한번', '격회'].includes(c.limit)
  return (
    '<article class="ability"><b><span class="glyph">' +
    c.icon +
    '</span>' +
    c.name +
    '</b><span class="small">' +
    c.desc +
    '</span><small>' +
    info +
    '</small>' +
    (usable
      ? btn(
          'use:' + id,
          g.aim === id
            ? '조준 취소'
            : n
              ? '사용 · ' + n + '회 남음'
              : '사용 완료',
          g.aim === id ? 'outline' : 'primary',
          !mine() ||
            g.phase !== 'play' ||
            g.turn !== p ||
            !n ||
            (g.aim && g.aim !== id),
        )
      : '') +
    '</article>'
  )
}
function side(p) {
  const u = g.players[p]
  return (
    '<div class="between"><h3>' +
    dot(p) +
    ' ' +
    color(p) +
    '</h3><b>' +
    (robot(p)
      ? 'AI ' + level(p) + '단계'
      : online
        ? seat === p
          ? '나'
          : '상대'
        : '사람') +
    '</b></div><div class="sub">' +
    themes[g.theme] +
    ' · 테마 증강</div>' +
    ability(u.gift, p) +
    '<div class="sub">보유 증강 · ' +
    Object.keys(u.owned).length +
    '/3</div>' +
    arr(Object.keys(u.owned), (id) => ability(id, p)) +
    (u.flags.counter ? '<small>반격 준비 완료</small>' : '')
  )
}
function stat(p) {
  return (
    '<div>' +
    dot(p) +
    ' <b>' +
    color(p) +
    '</b> <strong>' +
    g.players[p].score +
    '점</strong><br><b class="clock" id="clock' +
    p +
    '"></b></div>'
  )
}
function render() {
  if (!g) return
  if (!canvas) {
    app.innerHTML =
      '<section class="arena"><aside id="side1"></aside><div class="center"><div id="stats" class="panel stats"></div><div id="notice"></div><canvas width="1120" height="1120" aria-label="15×15 오목판"></canvas><div class="panel controls" id="controls"></div></div><aside id="side2"></aside></section>'
    canvas = $('canvas')
    bindBoard()
  }
  dirty = true
  const p = g.turn
  for (const s of sides) {
    const el = $('#side' + s)
    el.className = 'panel side' + (p === s ? ' active' : '')
    el.innerHTML = side(s)
  }
  $('#stats').innerHTML =
    stat(1) +
    '<div class="turn"><b>' +
    g.round +
    ' / 10 라운드</b><b>' +
    color(p) +
    ' 차례 ' +
    (g.extra ? ' · 추가 ' + g.extra : '') +
    ' <span id="turnTime"></span></b></div>' +
    stat(2)
  const aim = cards[g.aim],
    duel = g.phase === 'duel'
  let note = g.shot
    ? '돌이 움직이고 있습니다'
    : duel
      ? '알까기 · ' + g.mini + '/16수 · 내 돌에서 발사 방향으로 드래그'
      : aim
        ? aim.name +
          ' · ' +
          (selected >= 0
            ? aim.target === 'move'
              ? '빈칸 선택'
              : '상대 돌 선택'
            : ['move', 'swap'].includes(aim.target)
              ? '내 돌 먼저 선택'
              : aim.target === 'flick'
                ? '내 돌에서 원하는 방향으로 드래그'
                : '판에서 대상 선택') +
          btn('cancel', '취소')
        : g.phase === 'play'
          ? ''
          : color(p) +
            ' · ' +
            ({
              draft: '증강 선택 중',
              tower: '돌탑 결정 중',
              choice: '종목 결정 중',
              rps: '가위바위보',
              round: '라운드 종료',
              end: '대국 종료',
            }[g.phase] || '')
  if (g.theme === 'battlefield' && !duel)
    note = '<span id="weather"></span> ' + note
  $('#notice').innerHTML = note ? '<div class="notice">' + note + '</div>' : ''
  $('#controls').innerHTML =
    (online
      ? '<b>온라인 · 방 ' +
        roomCode +
        '</b>' +
        btn('copy', icon('copy') + '초대')
      : '<select id="modeSwitch" aria-label="대전 모드">' +
        arr(
          modes,
          (m, k) =>
            '<option value="' +
            k +
            '" ' +
            (mode === k ? 'selected' : '') +
            '>' +
            m +
            '</option>',
        ) +
        '</select>' +
        levels()) +
    (mode === 2
      ? btn(
          'pause',
          icon(paused ? 'play' : 'pause') + (paused ? '계속' : '일시정지'),
          'outline',
        )
      : '') +
    btn(
      'undo',
      icon('undo-2') + '무르기',
      'outline',
      online || mode === 2 || !history.length || g.shot || g.phase !== 'play',
    ) +
    btn(
      'restart',
      icon('rotate-ccw') + (online ? '재대결' : '재시작'),
      'outline',
      !!g.shot,
    ) +
    btn('home', icon('house') + '처음', 'outline')
  clocks()
  phaseDialog()
}
function textIfChanged(id, value) {
  const el = $(id)
  if (el && el.textContent !== value) el.textContent = value
}
const format = (ms) =>
  String(Math.floor(Math.ceil(ms / 1000) / 60)).padStart(2, '0') +
  ':' +
  String(Math.ceil(ms / 1000) % 60).padStart(2, '0')
function clocks() {
  for (const p of sides) textIfChanged('#clock' + p, format(g.players[p].clock))
  textIfChanged(
    '#turnTime',
    g.phase === 'play'
      ? (g.shot ? 'Ⅱ ' : '') + Math.ceil(g.time / 1000) + '초'
      : '',
  )
  textIfChanged('#weather', '환경 투사체 ' + Math.ceil(g.weather / 1000) + '초')
}
function phaseDialog() {
  if (modal.open && !['phase', 'wait'].includes(dialogType)) return
  if (waiting) return waitPage()
  if (dialogType === 'wait' || dialogType === 'phase') closeModal()
  const p = g.turn,
    who = color(p),
    phase = g.phase
  if (phase === 'round' || phase === 'end') {
    const end = phase === 'end',
      winner = g.winner ? color(g.winner) + ' 승리' : '무승부'
    show(
      'phase',
      end ? '최종 결과' : g.round + '라운드 결과',
      '<strong class="victory">' +
        icon('trophy') +
        winner +
        '</strong><p style="text-align:center">' +
        g.reason +
        ' · 흑돌 ' +
        g.players[1].score +
        ' : ' +
        g.players[2].score +
        ' 백돌</p>' +
        (end
          ? btn('restart', online ? '재대결 요청' : '다시 시작', 'primary')
          : mode === 2
            ? '<p>다음 라운드로 자동 진행합니다.</p>'
            : btn('next', '다음 라운드', 'primary')) +
        btn('view', '판 보기') +
        btn('home', '처음으로'),
      false,
    )
    return
  }
  if (!mine()) return
  const ask = (title, html, wide = false) =>
    show('phase', who + ' · ' + title, html, false, wide)
  if (phase === 'draft')
    ask(
      '증강 선택',
      '<p>' +
        g.round +
        '라운드 · 이번 대국이 끝날 때까지 사용할 카드를 한 장 고르세요.</p><div class="deck">' +
        arr(g.options, (id) => {
          const c = cards[id]
          return btn(
            'pick:' + id,
            '<span class="glyph">' +
              c.icon +
              '</span><b>' +
              c.name +
              '</b><p>' +
              c.desc +
              '</p><small>' +
              limitText(c) +
              '</small>',
            'card',
          )
        }) +
        '</div>' +
        btn(
          'roll',
          icon('refresh-cw') + (g.rolled ? '교체 완료' : '카드 교체 · 1회'),
          'primary',
          g.rolled,
        ) +
        btn('home', '처음으로'),
      true,
    )
  if (phase === 'tower')
    ask(
      '돌탑 활성화',
      '<p>' +
        cards.tower.desc +
        '</p>' +
        btn('tower:yes', '돌탑 사용', 'primary') +
        btn('tower:no', '이번 라운드 건너뛰기'),
    )
  if (phase === 'choice')
    ask(
      '가짜 게임',
      '<p>이 대결의 승자가 전체 게임을 가져갑니다. 알까기는 다섯 돌씩 시작해 상대 돌을 먼저 모두 밀어내거나 16수 뒤 더 많이 남기면 이깁니다. 동점은 재경기입니다.</p>' +
        btn('choose:rps', '가위바위보', 'primary') +
        btn('choose:duel', '알까기', 'primary'),
    )
  if (phase === 'rps')
    ask(
      '가위바위보',
      '<p>' +
        g.reason +
        ' 상대에게 보이지 않게 고르세요.</p>' +
        arr(['가위', '바위', '보'], (v, k) => btn('hand:' + k, v, 'primary')),
    )
}
const unit = 68,
  origin = 84,
  coord = (n) => origin + n * unit
function bindBoard() {
  const point = (e) => {
    const rect = canvas.getBoundingClientRect()
    const a = (((e.clientX - rect.left) * 1120) / rect.width - origin) / unit,
      b = (((e.clientY - rect.top) * 1120) / rect.height - origin) / unit
    return { a, b, i: pos(Math.round(a), Math.round(b)) }
  }
  const flick = () => g.aim === 'flick' || g.phase === 'duel'
  canvas.onpointermove = (e) => {
    const { i, a, b } = point(e)
    hover = i
    dirty = true
    if (drag) Object.assign(drag, aimVector(drag.i, a, b))
  }
  canvas.onpointerleave = () => {
    hover = -1
    dirty = true
  }
  canvas.onpointercancel = () => {
    drag = null
    dirty = true
  }
  canvas.onpointerdown = (e) => {
    if (online && socket?.readyState !== 1) return
    if (!mine() || e.button !== 0 || !e.isPrimary) return
    const { i } = point(e)
    if (!valid(i)) return
    if (flick()) {
      if (g.board[i] !== g.turn) return toast('내 돌에서 시작하세요')
      drag = { i, dx: 0, dy: 0 }
      canvas.setPointerCapture(e.pointerId)
      return
    }
    if (g.phase !== 'play') return
    if (!g.aim) return sendAction({ type: 'place', i })
    if (['move', 'swap'].includes(cards[g.aim].target)) {
      if (g.board[i] === g.turn) {
        selected = i
        render()
        return
      }
      if (selected < 0) return toast('내 돌을 먼저 고르세요')
      return sendAction({ type: 'use', id: g.aim, i: selected, j: i })
    }
    sendAction({ type: 'use', id: g.aim, i })
  }
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return
    const { a, b } = point(e),
      { i } = drag,
      v = aimVector(i, a, b)
    drag = null
    dirty = true
    if (mine() && flick() && Math.hypot(v.dx, v.dy) >= 0.15)
      sendAction({
        type: g.phase === 'duel' ? 'shoot' : 'use',
        id: 'flick',
        i,
        ...v,
      })
  }
}
function draw(now) {
  if (!canvas) return
  const elapsed = (k) =>
    cfg.motion && animation[k] ? now - animation[k] : Infinity
  const landing = cfg.impact ? elapsed('place') : Infinity,
    burst = elapsed('use'),
    flight = elapsed('strike')
  if (!dirty && !g.shot && Math.min(landing, burst, flight) > 950) return
  dirty = false
  const c = canvas.getContext('2d'),
    night = g.theme === 'night'
  const ink = night ? '#d3ebff' : '#533820',
    glow = getComputedStyle(document.body).getPropertyValue('--particle')
  const circle = (a, b, r, col) => {
    c.beginPath()
    c.arc(a, b, r, 0, Math.PI * 2)
    c.fillStyle = col
    c.fill()
  }
  function stroke(a, b, d, e, col, w) {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.moveTo(a, b)
    c.lineTo(d, e)
    c.stroke()
  }
  function label(text, a, b, size, col) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = col
    c.fillText(text, a, b)
  }
  c.clearRect(0, 0, 1120, 1120)
  c.lineCap = 'round'
  for (let n = 0; n < 15; n++) {
    const k = coord(n),
      w = n === 0 || n === 14 ? 3 : 1.55
    stroke(origin, k, 1036, k, ink, w)
    stroke(k, origin, k, 1036, ink, w)
    label(n + 1, k, 37, 24, ink)
    label(n + 1, 38, k, 24, ink)
    label(n + 1, k, 1084, 24, ink)
    label(n + 1, 1082, k, 24, ink)
  }
  for (const i of stars) circle(coord(x(i)), coord(y(i)), 7, ink)
  function stone(a, b, p, r = 29) {
    const fill = c.createRadialGradient(
      a - r * 0.36,
      b - r * 0.42,
      r * 0.04,
      a,
      b,
      r,
    )
    fill.addColorStop(0, p === 1 ? '#646e78' : 'white')
    fill.addColorStop(0.48, p === 1 ? '#222932' : '#fffefb')
    fill.addColorStop(1, p === 1 ? '#080b12' : '#c1c2c3')
    c.shadowColor = '#1d130991'
    c.shadowBlur = 6
    c.shadowOffsetY = 5
    circle(a, b, r, fill)
    c.shadowColor = 'transparent'
  }
  const preview = mine() && valid(hover) && g.phase === 'play'
  if (preview && g.aim) {
    c.fillStyle = '#f2563285'
    for (const i of area(g.aim, hover))
      c.fillRect(coord(x(i)) - 33, coord(y(i)) - 33, 66, 66)
  }
  const shaking = g.shot?.shake && cfg.motion && cfg.shake
  canvas.style.transform = shaking
    ? 'translate(' +
      Math.sin(now * 0.09) * 5 +
      'px,' +
      Math.cos(now * 0.07) * 5 +
      'px)'
    : ''
  if (g.shot && shotFrames && cfg.motion) {
    for (const [a, b, p] of shotFrames[
      Math.min(71, Math.max(0, Math.floor((1800 - g.shot.left) / 25)))
    ])
      stone(coord(a), coord(b), p)
  } else {
    for (const i of cells)
      if (g.board[i]) {
        const a = coord(x(i)),
          b = coord(y(i)),
          p = g.board[i],
          last = i === g.last
        const bounce =
          last && landing < 230
            ? Math.abs(Math.cos(landing / 54)) * Math.pow(1 - landing / 230, 2)
            : 0
        stone(a, b - 32 * bounce, p, 29 + 6 * bounce)
        if (g.height[i] > 1)
          label(g.height[i], a, b, 31, p === 1 ? 'white' : 'black')
        else if (last) circle(a, b - 32 * bounce, 7, '#f55b45')
        if (i === selected) circle(a, b, 12, '#19d2c0')
        if (last && landing < 530) ripple(a, b, landing / 530, glow)
      }
  }
  if (preview && !g.aim && !g.board[hover]) {
    c.globalAlpha = 0.45
    stone(coord(x(hover)), coord(y(hover)), g.turn)
    c.globalAlpha = 1
  }
  function ripple(a, b, t, col) {
    c.save()
    c.globalAlpha = 1 - t
    c.beginPath()
    c.arc(a, b, 28 + 56 * t, 0, 7)
    c.strokeStyle = col
    c.lineWidth = 5
    c.stroke()
    for (let n = 0; n < 10; n++) {
      const d = 30 + t * 87
      circle(
        a + d * Math.cos(n * 0.63),
        b + d * Math.sin(n * 0.63) + t * t * 16,
        5 * (1 - t),
        col,
      )
    }
    c.restore()
  }
  if (g.path.length > 1) {
    const [i, j] = [g.path[0], g.path.at(-1)]
    stroke(coord(x(i)), coord(y(i)), coord(x(j)), coord(y(j)), '#f05c31', 9)
  }
  if (g.fx && burst < 640)
    for (const i of g.fx.list)
      ripple(coord(x(i)), coord(y(i)), burst / 640, '#fc6b22')
  if (g.projectile && flight < 940) {
    const { hit, route, blocked } = g.projectile,
      i = route[0],
      j = hit ?? route[14],
      t = Math.min(flight / 490, 1)
    const a = coord(x(i)) + (x(i) - x(route[1])) * 80,
      b = coord(y(i)) + (y(i) - y(route[1])) * 80
    const d = a + (coord(x(j)) - a) * t,
      e = b + (coord(y(j)) - b) * t
    stroke(a, b, d, e, '#ff6523', 10)
    circle(d, e, 14, '#ffef99')
    if (t === 1 && valid(hit))
      ripple(d, e, (flight - 490) / 450, blocked ? 'cyan' : 'orange')
  }
  if (drag) {
    const { i, dx, dy } = drag,
      a = coord(x(i)),
      b = coord(y(i)),
      d = a + dx * unit,
      e = b + dy * unit,
      angle = Math.atan2(dy, dx)
    stroke(a, b, d, e, '#e9472e', 10)
    for (const sign of [-1, 1])
      stroke(
        d,
        e,
        d - 30 * Math.cos(angle + sign * 0.55),
        e - 30 * Math.sin(angle + sign * 0.55),
        '#e9472e',
        10,
      )
    label(
      Math.round(Math.hypot(dx, dy) * 20) + '%',
      a,
      Math.max(35, b - 50),
      30,
      ink,
    )
  }
}
function leave() {
  if (!g) return home()
  show(
    'confirm',
    '대국 나가기',
    '<p>진행 중인 대국에서 나가시겠습니까?</p>' +
      btn('leave', '처음으로', 'primary'),
  )
}
document.onclick = (e) => {
  const button = e.target.closest('[data-cmd]')
  if (!button || button.disabled) return
  const [cmd, id] = button.dataset.cmd.split(':')
  if (!ctx && cfg.sound && cmd !== 'sound') sound('click')
  switch (cmd) {
    case 'start':
      return cfg.seen ? start() : rulePage(true)
    case 'mode':
      mode = +id
      return home()
    case 'theme':
      theme = id
      return home()
    case 'settings':
      return settings()
    case 'sound':
      cfg.sound = !cfg.sound
      save()
      header()
      return sound('click')
    case 'rules':
      return rulePage(false)
    case 'book':
      return catalog()
    case 'close':
      closeModal()
      if (g) phaseDialog()
      return
    case 'begin':
      return start()
    case 'leave':
      return home()
    case 'home':
      return leave()
    case 'switch':
      mode = +id
      home()
      return start()
    case 'pause':
      paused = !paused
      lastTick = performance.now()
      return render()
    case 'undo':
      if (!online && history.length && g.phase === 'play' && !g.shot) {
        const prev = history.pop()
        if (prev.turn === g.turn) {
          prev.time = Math.min(g.time, prev.time)
          prev.players[g.turn].clock = Math.min(
            g.players[g.turn].clock,
            prev.players[g.turn].clock,
          )
        }
        g = prev
        resetPointer()
        render()
      }
      return
    case 'restart':
      if (online) return send({ rematch: true })
      return show(
        'confirm',
        '재시작',
        '<p>점수와 증강을 초기화하고 새 대국을 시작할까요?</p>' +
          btn('begin', '재시작', 'primary'),
      )
    case 'view':
      closeModal()
      $('#notice').innerHTML =
        '<div class="notice">' +
        g.reason +
        btn('result', '결과 보기') +
        '</div>'
      return
    case 'result':
      return phaseDialog()
    case 'use':
      return sendAction(
        g.aim === id
          ? { type: 'cancel' }
          : { type: cards[id].target ? 'aim' : 'use', id },
      )
    case 'hand':
      return sendAction({ type: cmd, i: +id })
    case 'tower':
      return sendAction({ type: cmd, on: id === 'yes' })
    case 'join':
    case 'host':
    case 'copy':
    case 'reconnect':
      return networkCmd(cmd)
    default:
      return sendAction({ type: cmd, id })
  }
}
function loop(now) {
  const ms = Math.max(0, now - lastTick)
  lastTick = now
  if (g && canvas) {
    if (!online && !paused && (!modal.open || dialogType === 'phase')) {
      const version = g.version,
        seq = g.projectile?.seq
      tick(g, ms)
      if (g.version !== version)
        changed(seq !== g.projectile?.seq ? 'strike' : 'tick')
      if (
        now >= nextAI &&
        !g.shot &&
        ((robot(g.turn) && g.phase !== 'round') ||
          (mode === 2 && g.phase === 'round')) &&
        g.phase !== 'end'
      ) {
        const a = ai(g, level(g.turn))
        nextAI = now + 500
        if (a) sendAction(a)
      }
    }
    clocks()
    draw(now)
  }
  requestAnimationFrame(loop)
}
let socket,
  roomCode = '',
  auth = '',
  retry,
  invite = new URLSearchParams(location.search).get('room') || ''
function disconnect() {
  clearTimeout(retry)
  const old = socket
  socket = null
  old?.close()
}
function lobby(error = '') {
  if (!['http:', 'https:'].includes(location.protocol)) {
    show(
      'lobby',
      '온라인 대전',
      '<p>서버시작.bat 실행 후 서버 주소를 브라우저에서 열어 주세요. 같은 PC는 http://localhost:3000, 초대받았다면 초대 링크로 접속하세요.</p>',
    )
    return
  }
  let saved = ''
  try {
    saved = sessionStorage.getItem('lastRoom') || ''
  } catch {}
  show(
    'lobby',
    '온라인 대전',
    '<p id="error"></p><p>방장이 흑돌, 참가자가 백돌입니다. 시작 테마는 방장이 고릅니다.</p>' +
      btn('host', '방 만들기 · ' + themes[theme], 'primary') +
      '<h3>방 코드로 참가</h3><div class="row"><input id="code" maxlength="8" placeholder="8자리 방 코드" aria-label="방 코드">' +
      btn('join', '참가', 'outline') +
      '</div>' +
      (saved ? btn('reconnect', '최근 방 재접속') : ''),
  )
  $('#code').value = invite
  $('#error').textContent = error
}
function waitPage() {
  show(
    'wait',
    socket?.readyState === 1 ? '상대방 연결 대기' : '서버 재접속 중',
    '<p>내 자리 · ' +
      color(seat) +
      '</p><h3>방 코드　' +
      roomCode +
      '</h3><p>상대가 연결되면 대국이 진행됩니다.</p>' +
      btn('copy', icon('copy') + '초대 링크 복사', 'primary') +
      btn('leave', '처음으로'),
    false,
  )
}
function send(msg) {
  if (socket?.readyState === 1)
    socket.send(JSON.stringify({ version: g?.version, ...msg }))
  else toast('서버 연결을 확인하세요')
}
async function networkCmd(cmd) {
  if (cmd === 'copy') {
    const url = location.origin + '/?room=' + roomCode
    try {
      await navigator.clipboard.writeText(url)
      if (dialogType === 'wait')
        $('#modal h3').textContent = '복사 완료 · ' + roomCode
      else toast('초대 링크를 복사했습니다')
    } catch {
      window.prompt('초대 링크를 복사하세요', url)
    }
    return
  }
  if (cmd === 'host') return connect({ host: true, theme })
  if (cmd === 'reconnect') {
    try {
      const code = sessionStorage.getItem('lastRoom')
      return connect({ code, key: sessionStorage.getItem('room:' + code) })
    } catch {
      return lobby('저장된 인증 정보가 없습니다.')
    }
  }
  const code = $('#code').value.trim().toUpperCase()
  if (!/^[A-F0-9]{8}$/.test(code)) return lobby('8자리 방 코드를 입력하세요.')
  connect({ code })
}
function connect(request) {
  disconnect()
  const ws = (socket = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') +
      location.host +
      '/ws',
  ))
  ws.onopen = () => {
    if (ws === socket) send(request)
  }
  ws.onmessage = (e) => {
    if (ws !== socket) return
    const m = JSON.parse(e.data)
    if (m.error) {
      if (!seat || waiting) {
        home()
        mode = 3
        lobby(m.error)
      } else toast(m.error)
      return
    }
    if (m.seat) {
      seat = m.seat
      roomCode = m.code
      auth = m.key
      try {
        sessionStorage.setItem('lastRoom', roomCode)
        sessionStorage.setItem('room:' + roomCode, auth)
      } catch {}
      online = true
      closeModal()
      return
    }
    if (m.state) {
      const fresh =
        !g ||
        g.round !== m.state.round ||
        g.theme !== m.state.theme ||
        (m.event === 'rematch' && !m.again.length)
      g = m.state
      waiting = !m.ready
      if (fresh) {
        scenery()
        resetPointer()
        window.scrollTo(0, 0)
      }
      if (m.event === 'rematch' && m.again.length) {
        show(
          'phase',
          '재대결',
          m.again.includes(seat)
            ? '<p>상대의 동의를 기다립니다.</p>'
            : btn('restart', '재대결 수락', 'primary'),
          true,
        )
        return
      }
      changed(m.event)
      return
    }
    if (g && m.version === g.version) {
      g.time = m.time
      g.weather = m.weather
      for (const p of sides) g.players[p].clock = m.clocks[p - 1]
      if (g.shot) g.shot.left = m.left
    }
  }
  ws.onclose = (e) => {
    if (ws !== socket) return
    if (!seat || [4001, 4002].includes(e.code)) {
      home()
      mode = 3
      lobby(
        e.code === 4001
          ? '다른 창에서 접속했습니다.'
          : e.code === 4002
            ? '방이 만료되었습니다.'
            : '서버에 연결할 수 없습니다.',
      )
      return
    }
    waiting = true
    waitPage()
    retry = setTimeout(() => connect({ code: roomCode, key: auth }), 1800)
  }
}
if (/^[A-F0-9]{8}$/.test(invite)) mode = 3
home()
requestAnimationFrame(loop)
if (mode === 3) cfg.seen ? start() : rulePage(true)
