import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
const js =
  'const icons=' +
  read('assets/icons.json') +
  ';\n' +
  read('game.js') +
  '\n' +
  read('app.js').replace(/^import [\s\S]*?from ['"]\.\/game\.js['"];?/, '')
const css = read('style.css').replace(
  /asset\(([\w.]+)\)/g,
  (_, file) =>
    'url(data:' +
    (file.endsWith('.woff') ? 'font/woff' : 'image/webp') +
    ';base64,' +
    readFileSync('assets/' + file).toString('base64') +
    ')',
)
const licenses = ['OFL', 'LUCIDE']
  .map((f) => read('assets/' + f + '.txt'))
  .join('\n')
const html =
  read('template.html')
    .replace('/*CSS*/', () => css)
    .replace('/*JS*/', () => js) +
  '\n<!--\n' +
  licenses +
  '\n-->'
for (const name of ['index', 'hansu-omok']) writeFileSync(name + '.html', html)
