import plan from './plan.json'

// ZIP stored entries, UTF-8 names, no compression or runtime dependencies.
const crcTable = Uint32Array.from({length:256}, (_, n) => {
  for (let j=0;j<8;j++) n=(n>>>1)^((n&1)?0xedb88320:0)
  return n
})
function pack(files) {
  const encoder = new TextEncoder(), parts=[], directory=[]
  let offset=0, size=0
  const header = (n, signature) => {
    const data = new DataView(new ArrayBuffer(n))
    data.setUint32(0,signature,true)
    return data
  }
  if(files.size >= 65535) throw Error('Too many vault pages')
  for(const [path,text] of files) {
    const name=encoder.encode(path+'.md'), bytes=encoder.encode(text)
    let crc=0xffffffff
    for(const b of bytes) crc=(crc>>>8)^crcTable[(crc^b)&255]
    const local=header(30,0x04034b50), dir=header(46,0x02014b50)
    local.setUint16(4,20,true)
    local.setUint16(6,0x800,true)
    local.setUint16(12,33,true) // Deterministic DOS date, 1980-01-01.
    local.setUint32(14,crc^0xffffffff,true)
    local.setUint32(18,bytes.length,true)
    local.setUint32(22,bytes.length,true)
    local.setUint16(26,name.length,true)
    dir.setUint16(4,20,true)
    new Uint8Array(dir.buffer,6,26).set(new Uint8Array(local.buffer,4))
    dir.setUint32(42,offset,true)
    parts.push(new Uint8Array(local.buffer),name,bytes)
    directory.push(new Uint8Array(dir.buffer),name)
    offset+=30+name.length+bytes.length
    size+=46+name.length
    if(offset+size+22 >= 0xffffffff) throw Error('Vault exceeds standard ZIP size')
  }
  const end=header(22,0x06054b50)
  end.setUint16(8,files.size,true)
  end.setUint16(10,files.size,true)
  end.setUint32(12,size,true)
  end.setUint32(16,offset,true)
  const zip=new Uint8Array(offset+size+22)
  let pos=0
  for(const part of [...parts,...directory,new Uint8Array(end.buffer)]) {
    zip.set(part,pos)
    pos+=part.length
  }
  return zip
}

const normal = value => value.trim().replace(/\s+/g,' ').toLowerCase()
const label = value => value.replace(/[\[\]|<>\r\n]/g,' ').trim()
const bullet = values => values.map(v=>'- '+v).join('\n')
const safeName = name => Array.from(name.normalize('NFKC')
  .replace(/[^\p{L}\p{M}\p{N} ()_-]/gu,' ').replace(/\s+/g,' ').trim())
  .slice(0,65).join('').trim() || 'Untitled'
const table = (head,rows) => [head,head.map(()=>'---'),...rows]
  .map(row=>'| '+row.map(cell=>String(cell).replace(/\|/g,'\\|').replace(/\r?\n/g,' ')).join(' | ')+' |').join('\n')
const phaseKey=id=>'phase/'+id, bookKey=id=>'books/'+id

export function makeVault(s={}) {
  const {phases,books,refs,commands,extras}=plan
  const {notes={},decisions={},extra=[],flags={},results={},marked=[]}=s
  const done=new Set(s.done||[]), consumed=new Set(), files=new Map()
  const pages=new Map(), byTitle=new Map(), used=new Set()
  function register(id,t,folder='',base=t) {
    const stem=(folder?folder+'/':'')+safeName(base)
    let path=stem, n=1
    while(used.has(path.toLowerCase())) path=stem+' '+(++n)
    used.add(path.toLowerCase())
    pages.set(id,{path,t})
    const k=normal(t)
    byTitle.set(k,byTitle.has(k)?null:id)
  }
  register('overview','Overview','','00 Bestplorer Brain')
  const reference = {
    stack:['Architecture','Layer','Current release','Proposed direction'],
    schema:['Database','Table','Fields and relationships','Rules and access'],
    files:['Codebase','Source','Purpose','What to preserve'],
    risks:['Risk register','Risk','Trigger','Response'],
    queries:['Search lab','Search query','Current result','Acceptance criteria','Review']
  }
  for(const [id,[title]] of Object.entries(reference)) register(id,title,'Engineering')
  register('refs','Sources','Engineering')
  register('setup','Setup guide','Engineering')
  register('notes','Notes','Notes','Project notebook')
  for(const p of phases) register(phaseKey(p.id),p.name,'Roadmap',p.id+' '+p.name)
  for(const b of books) register(bookKey(b.id),b.name,'Playbooks')
  const hierarchy=(id)=>{
    const seen=new Set([id]),parts=[]
    while(id){
      if(decisions['trash-'+id]==='1')return null
      id=decisions['parent-'+id]
      if(!/^folder-\d+$/.test(id)||seen.has(id)||!decisions[id])break
      seen.add(id);parts.unshift('Folder '+safeName(decisions[id]).slice(0,25))
    }
    return ['Notes',...parts.slice(0,4)].join('/')
  }
  const docs=Object.entries(decisions).filter(([id,t])=>/^note-\d+$/.test(id)&&t.trim()&&hierarchy(id))
  docs.forEach(([id,t])=>register('doc/'+id,t,hierarchy(id),'Note '+t))
  for(const id of pages.keys()) byTitle.set(normal(id),id)
  for(const k of ['Roadmap','Task list','Playbooks','Library','Bookmarks','Files','Diagrams','Data & settings']) {
    if(!byTitle.has(normal(k))) byTitle.set(normal(k),'overview')
  }
  const link = (id,alias) => {
    const p=pages.get(id)
    return p ? '[['+p.path+'|'+(label(alias||p.t)||'Note')+']]' : ''
  }
  function markdown(raw) {
    let fenced=false
    return raw.replace(/\r\n?/g,'\n').split('\n').map(line=>{
      if(/^\s*```/.test(line)) { fenced=!fenced; return line }
      if(fenced) return line
      return line.replace(/`[^`]*`|\[\[([^\[\]]+)\]\]|</g,(all,inside)=>{
        if(!inside) return all==='<' ? '&lt;' : all
        const [title,...alias]=inside.split('|')
        const id=byTitle.get(normal(title))
        return id?link(id,alias.join('|')||title):all
      })
    }).join('\n')
  }
  const note=id=>{
    consumed.add(id)
    return notes[id]?markdown(notes[id]):''
  }
  const add=(id,sections)=>{
    const p=pages.get(id)
    files.set(p.path,['# '+(id==='overview'?'Bestplorer Brain':label(p.t)),id!=='overview'&&link('overview','Bestplorer Brain'),...sections]
      .filter(Boolean).join('\n\n')+'\n')
  }
  const source=key=>{
    const [title,url]=refs[key]
    return '['+title+']('+url+')'
  }
  const rows=[]
  for(const p of phases) {
    const e=extras[p.id], groups=p.blocks.map((b,j)=>({
      title:b.title, tasks:b.tasks.map((t,i)=>({t,id:p.id+'.'+(j+1)+'.'+(i+1)}))
    }))
    const personal=extra.filter(t=>t.phase===p.id)
    if(personal.length) groups.push({title:'Added tasks',tasks:personal})
    const all=groups.flatMap(g=>g.tasks)
    const progress=all.filter(t=>done.has(t.id)).length+' / '+all.length
    rows.push('- '+link(phaseKey(p.id),p.id+' · '+p.name)+' · '+progress+' tasks complete')
    const sections=[p.group+' · '+progress+' tasks complete',p.goal,
      p.deps.length&&'**Depends on** '+p.deps.map(id=>link(phaseKey(id))).join(' · '),
      '## Completion evidence',p.evidence,'**Suggested owner** '+e.owner,e.deliverable]
    const taskNotes=[]
    for(const group of groups) {
      sections.push('## '+group.title,group.tasks.map(({t,id})=>{
        const info=note(id)
        if(info) taskNotes.push('### '+id+' · '+label(t).slice(0,85),info)
        const flag=flags[id]
        return '- ['+(done.has(id)?'x':' ')+'] '+id+' · '+markdown(t.replace(/\s*\n\s*/g,' '))+
          (flag==='blocked'?' **Blocked**':flag==='active'?' **In progress**':'')
      }).join('\n'))
    }
    sections.push('## Worked example',e.example,'**Watch for** '+e.pitfall,'## Evidence checks',
      e.checks.map((text,i)=>{
        const status=results[p.id+'-'+i]
        return '- ['+(status==='pass'?'x':' ')+'] '+text+(status==='fail'?' **Failed**':'')
      }).join('\n'))
    const related=books.filter(b=>b.phase===p.id).map(b=>link(bookKey(b.id)))
    if(related.length) sections.push('## Playbooks',bullet(related))
    if(p.refs.length) sections.push('## Sources',bullet(p.refs.map(source)))
    if(taskNotes.length) sections.push('## Task notes',...taskNotes)
    if(notes[p.id]) sections.push('## Phase notes',note(p.id))
    add(phaseKey(p.id),sections)
  }
  for(const b of books) add(bookKey(b.id),[
    b.summary,link(phaseKey(b.phase)),...b.sections.flatMap(section=>['## '+section.name,section.text,bullet(section.items)]),
    notes[b.id]&&'## Notes',note(b.id)
  ])
  for(const [id,[, ...head]] of Object.entries(reference)) {
    const data=id==='queries'?plan.queries.map((r,i)=>[...r,results['q'+i]||'Untested']):plan[id]
    add(id,[table(head,data)])
  }
  add('setup',commands.flatMap(([title,desc,lines])=>['## '+title,desc,'```powershell\n'+lines.join('\n')+'\n```']))
  add('refs',[bullet(Object.keys(refs).map(source))])
  for(const [id] of docs) add('doc/'+id,[note(id)])
  const journal=[note('journal')]
  for(const [id,v] of Object.entries(notes)) if(v && !consumed.has(id)&&hierarchy(id)) journal.push('## '+label(id),note(id))
  add('notes',journal)
  const bookmarks=marked.map(id=>link(id)||link('overview',id)).filter(Boolean)
  add('overview',[
    'A private snapshot of your workspace. Edits here stay in this vault. Use the workspace JSON backup to restore progress in Bestplorer Brain.',
    bookmarks.length&&'## Bookmarks',bullet(bookmarks),
    '## Roadmap',rows.join('\n'),
    '## Playbooks',bullet(books.map(b=>link(bookKey(b.id)))),
    '## Engineering',bullet(['setup',...Object.keys(reference),'refs'].map(id=>link(id))),
    '## Notes',bullet([link('notes','Project notebook'),...docs.map(([id])=>link('doc/'+id))])
  ])
  return pack(files)
}

export function downloadVault(s) {
  const href=URL.createObjectURL(new Blob([makeVault(s)],{type:'application/zip'}))
  const a=document.createElement('a')
  a.href=href
  a.download='Bestplorer-Brain-Obsidian.zip'
  document.body.append(a)
  try { a.click() } finally {
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(href),60000)
  }
}
