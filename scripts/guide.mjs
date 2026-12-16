import { cards, themes } from '../game.js'
import { writeFileSync } from 'node:fs'
const limits = {
  시작: '매 라운드 시작',
  한번: '게임 중 1회',
  격회: '2라운드당 1회',
  지속: '지속',
  특수: '전체 승리',
}
const exact = new Set([
  'tower',
  'double',
  'triple',
  'rulebreaker',
  'recharge',
  'shake',
  'flick',
  'corners',
  'stars',
  'streak',
  'harvest',
  'battlefield_bombardment',
  'battlefield_bunker',
  'battlefield_counter',
])
let md = `# 증강오목 도감

## 획득과 발동

- 일반 37종은 1·4·7라운드 시작 전 각자 3장 중 1장을 선택합니다. 보유 카드와 교체 전 3장은 다시 나오지 않습니다. 선택마다 교체는 한 번이며 일반 카드는 대국이 끝날 때까지 유지합니다.
- 테마 18종은 선택 목록에서 제외합니다. 해당 테마 시작 시 3종 중 하나를 각각 무작위로 받습니다. 양쪽이 같을 수 있고 4·7·10라운드에 이전 테마와 함께 교체됩니다.
- 횟수형은 내 차례에 사용하고 이어서 직접 착수합니다. 추가 수는 같은 턴의 10초를 공유합니다. 지정한 대상이 없거나 유효하지 않으면 소모되지 않습니다. 직접 착수는 자동 복제와 증강으로 옮긴 돌을 제외하며 돌탑 쌓기는 포함합니다.
- 이동·교환·회전·순환·물리 효과는 양쪽 돌탑의 높이를 1로 초기화합니다. 제거와 전향은 대상의 높이만 지웁니다. 영역이 판 밖으로 넘어가면 안쪽만 적용합니다. 회오리는 3×3 전체가 판 안에 있어야 합니다.
- 화점은 (4,4), (12,4), (8,8), (4,12), (12,12)입니다. 전향은 제거가 아닙니다. 환경 피해는 파괴의 왕관에 포함하지 않습니다. 생존자는 제거 후 복구하므로 제거 수에 포함되지만 얼음 갑옷으로 막은 돌은 제외합니다.
- 특수승리는 일반 승리보다 우선합니다. 이동으로 양쪽이 같은 등급의 승리를 동시에 만들면 행동한 쪽을 먼저 판정합니다. 가짜 게임의 알까기는 각자 5개로 시작해 상대를 전멸시키거나 총 16수 뒤 더 많이 남기면 승리합니다. 동률은 재경기입니다.
- ‘기록’은 제공된 주요 규칙을 따른 항목입니다. ‘재설계’는 세부 범위, 횟수 또는 조건을 새로 정한 항목입니다. 가짜 게임은 미니게임 종료 조건을 보완했습니다. 이전 버전과 완전히 동일하다는 의미는 아닙니다.
`
let n = 0
for (const theme of ['', ...Object.keys(themes)]) {
  md +=
    '\n## ' +
    (themes[theme] || '일반') +
    '\n\n|번호|이름 · ID|종류·사용|효과와 조건|기준|\n|---:|---|---|---|---|\n'
  for (const c of Object.values(cards).filter((c) => c.theme === theme)) {
    md +=
      '|' +
      ++n +
      '|' +
      c.name +
      ' · ' +
      c.id +
      '|' +
      (limits[c.limit] || '라운드당 ' + c.limit + '회') +
      '|' +
      c.desc +
      '|' +
      (c.id === 'four'
        ? '등장 조정'
        : ['mirror', 'magnet', 'shadow', 'escape', 'bridge'].includes(c.id)
          ? '신규'
          : exact.has(c.id)
            ? '기록'
            : c.id === 'fake_game'
              ? '일부 보완'
              : '재설계') +
      '|\n'
  }
}
if (n !== 55) throw Error('증강 수 확인 필요')
writeFileSync('AUGMENTS.md', md)
