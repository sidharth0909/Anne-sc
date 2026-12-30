// Run the same offline algorithm as the browser. Input is a local Seurat CSV/TSV.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const page=read('../web/dist/Explore.html').replaceAll('\r\n','\n')
const start=page.indexOf('const db=')+9
const db=JSON.parse(page.slice(start,page.indexOf(';\n',start)))
const shared=read('../web/src/app.js').split('\n').filter(l=>l.startsWith('const group=')||l.startsWith('const dict=')).join('\n')
const {parseDEG,rankDEG}=runInNewContext('const uniq=a=>[...new Set(a.filter(Boolean))];\n'+shared+'\n'+read('../web/src/annotate.js')+'\n;({parseDEG,rankDEG})',{db})
const parsed=parseDEG(readFileSync(process.argv[2],'utf8'))
process.stdout.write(JSON.stringify([20,25,0].flatMap(n=>rankDEG(parsed,n,true))))
