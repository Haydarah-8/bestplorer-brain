import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
import {decode,empty} from "../app/state.js"
const raw=readFileSync("app/plan.json","utf8")
const data=JSON.parse(raw)
assert(!/(C:\/Users\/|C:\\\\Users|Bearer |\.env\.local=|sk-[a-zA-Z0-9]{16,})/i.test(raw))
const {phases,schema,queries,books,extras,refs}=data
assert.equal(phases.length,20)
assert.equal(new Set(phases.map(p=>p.id)).size,20)
let count=0,core=0
let keys=[]
for(const [i,p] of phases.entries()){
 assert.equal(+p.id,i)
 for(const prev of p.deps)assert(+prev<i)
 for(const code of p.refs)assert(refs[code])
 assert.equal(extras[p.id].checks.length,3)
 for(const [b,block] of p.blocks.entries())for(const [t,item] of block.tasks.entries()){
   count++
   if(i<7||i>12&&i<17)core++
   keys.push(p.id+'.'+(b+1)+'.'+(t+1))
 }
}
assert.equal(count,151)
assert.equal(core,87)
assert.deepEqual(keys.slice(0,6),empty().done)
assert.equal(schema.length,22)
assert.equal(queries.length,30)
assert.equal(books.length,6)
for(const b of books){assert(phases.some(p=>p.id===b.phase));assert(b.sections.length>=3)}
const fixture={done:['00.1.1','01.1.2'],notes:{'01':'sample note'}}
let imported=decode('<script id="initial" type="application/json">'+JSON.stringify(fixture)+'</script>')
assert.deepEqual(imported.notes,fixture.notes)
assert.deepEqual(imported.done,fixture.done)
const example={...empty(),marked:['phase/02','books/source-a-product'],extra:[{id:'x1111',t:'hello',phase:'01'}],flags:{'00.1.1':'active'},results:{q1:'pass'},notes:{journal:'example'}}
assert.deepEqual(decode(JSON.stringify({version:2,data:example})),example)
assert.throws(()=>decode('<script>alert(0)</script>'))
console.log('Passed content, links, task IDs, v1 import, v2 export round trip. Core path '+core+', total '+count)
