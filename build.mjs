import {readFileSync,writeFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const js=read('game.js')+'\n'+read('app.js').replace(/^import .*from '.\/game.js'.*$/m,'')
const html=read('template.html').replace('/*CSS*/',()=>read('style.css')).replace('/*JS*/',()=>js)
for (const name of ['index','hansu-omok']) writeFileSync(name+'.html',html)
