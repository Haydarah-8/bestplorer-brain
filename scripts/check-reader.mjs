import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import assert from 'node:assert/strict'
const req=createRequire(import.meta.url)
const plan=JSON.parse(readFileSync('app/plan.json','utf8'))
const source=readFileSync('app/workspace.jsx','utf8')
 .replace("useLocal('overview')","useLocal(globalThis.testRoute)")
 .replace('const shared=useWorkspace(offline)',"const shared={s:globalThis.snapshot,start:true,status:'Saved'}")
 .replace("useLocal('docs')","useLocal(globalThis.testMode || 'docs')")
const bund=await build({stdin:{contents:source+"\nexport {linkedIds}\nexport {makeVault} from './vault'",resolveDir:process.cwd()+'/app',loader:'jsx'},bundle:true,external:['react','react/*'],platform:'node',format:'cjs',write:false})
const mod={exports:{}}
new Function('module','require',bund.outputFiles[0].text)(mod,req)
const {default:Workspace,linkedIds}=mod.exports
globalThis.snapshot={notes:{'note-101':'## Daily notes\n[[Architecture]]\n- [ ] Review flow','00':'[[Project log]]'},decisions:{'note-101':'Project log'},marked:['setup','books/search-ranking-contract'],extra:[{id:'x100',phase:'01',t:'Custom task'}],flags:{},results:{},done:['00.1.1']}
const routes=['overview','explorer','tasks','maps','notes','doc/note-101','stack','schema','queries','settings','bookmarks','risks','refs','files','setup','library','books','roadmap',...plan.phases.map(p=>'phase/'+p.id),...plan.books.map(b=>'books/'+b.id)]
let links=new Set()
for(const r of routes){
 globalThis.testRoute=r
 const html=renderToStaticMarkup(React.createElement(Workspace,{offline:true})).split('class="printonly"')[0]
 assert(html.includes('<h1>'),r)
 assert(!html.includes('Note unavailable'),r)
 assert(!html.includes('>undefined<'),r)
 for(const m of html.matchAll(/href="#([^"]+)"/g))links.add(m[1])
}
assert.deepEqual([...links].filter(x=>!routes.includes(x.split('/')[0]==='maps'?'maps':x)),[])
assert.deepEqual(linkedIds('[[Architecture]] [[stack|alias]] `[[Database]]`',[{id:'stack',t:'Architecture'},{id:'schema',t:'Database'}]),['stack'])
console.log('Rendered',routes.length,'documents. Verified',links.size,'internal targets, personal notes, bookmarks and linked references.')
globalThis.testRoute='overview'
const render=()=>renderToStaticMarkup(React.createElement(Workspace,{offline:true}))
const css=readFileSync('app/studio.css','utf8')
for(const rule of [/\.terrain\s*\{\s*position:\s*absolute/,/--track:/,/\.guide-intro\s*\{/,/\.channels\s*\{/])assert.match(css,rule)
assert.match(render(),/class="terrain"/)
globalThis.testMode='notebook'
assert.match(render(),/workspace mode-notebook/)
globalThis.testMode='desktop'
assert.match(render(),/class="bd-dock"/)
globalThis.testMode='docs'
const snapshot=globalThis.snapshot
Object.assign(snapshot.decisions,{'folder-99':'Ideas','folder-100':'Next','parent-folder-100':'folder-99','parent-note-101':'folder-100'})
const vault=()=>Buffer.from(mod.exports.makeVault(snapshot)).toString('utf8')
assert(vault().includes('Notes/Folder Ideas/Folder Next/Note Project log.md'))
snapshot.decisions['trash-folder-99']='1'
assert(!vault().includes('Daily notes'))
globalThis.testRoute='doc/note-101'
assert.match(render(),/Note in Trash/)
delete snapshot.decisions['trash-folder-99']
assert(!render().includes('Note in Trash'))
assert(vault().includes('Daily notes'))
console.log('Verified mode shells, nested export, Trash and restore.')
