"use client"
import React,{useEffect,useId,useMemo,useRef,useState} from 'react'
import {Search,X,ArrowUp,ArrowDown,CornerDownLeft,FileText,BookOpen,SquareCheck,NotebookPen,
  Command,Route,Database,Bookmark,Globe,Layers,Network,Table2,Settings2,Code2} from 'lucide-react'

const filters=['All','Pages','Tasks','Notes','Actions']
const priority=['overview','roadmap','setup','maps','queries','schema','notes','stack']
const icons={roadmap:Route,stack:Layers,schema:Database,maps:Network,notes:NotebookPen,
  books:BookOpen,refs:Globe,bookmarks:Bookmark,settings:Settings2,files:Code2,phase:Route}
const compact=s=>String(s||'').replace(/\s+/g,' ').trim()
const lower=s=>compact(s).toLowerCase()
const typeOf=x=>x.run?'Actions':x.task?'Tasks':x.id?.startsWith('doc/')||x.desc?.startsWith('Note ·')?'Notes':'Pages'

function indexResource(item) {
  const type=typeOf(item)
  const title=compact(item.t)
  const desc=compact(item.desc)
  let body=item.body||''
  if(typeof body==='string'&&/^[{[]/.test(body)&&type==='Pages'&&!item.term) {
    // Flatten structured playbook and phase text for natural snippets.
    try {
      const strings=v=>v&&typeof v==='object'?Object.values(v).map(strings).join(' '):String(v??'')
      body=strings(JSON.parse(body))
    } catch {}
  }
  body=compact(body)
  const id=String(item.id||'')
  const root=id.split('/')[0]
  const Icon=type==='Actions'?Command:type==='Notes'?NotebookPen:item.task?SquareCheck:
    item.term&&root!=='refs'?Table2:icons[root]||FileText
  const context=item.task?(/^\d\d\./.test(id)?'Task '+id:'Task'):root==='phase'?desc.split(' · ')[0]:
    root==='books'?'Playbook':type==='Notes'?'Note':type==='Actions'?'Action':item.term?
      (root==='refs'?'Source':desc.split(' · ')[0]):'Page'
  return {item,type,Icon,title,desc,body,context,
    name:lower(title), meta:lower([id,desc,context].join(' ')), text:lower(body)}
}

function rank(row,query,words) {
  if(!words.length)return 0
  let score=0
  for(const word of words) {
    const i=row.name.indexOf(word)
    if(i>=0)score+=i===0?18:row.name[i-1]===' '?13:9
    else if(row.meta.includes(word))score+=5
    else if(row.text.includes(word))score+=2
    else return -1
  }
  return score+(row.name===query?120:row.name.startsWith(query)?50:row.name.includes(query)?25:0)
}

function excerpt(text,words,limit=115){
  if(text.length<=limit)return text
  const lc=text.toLowerCase()
  const at=words.map(w=>lc.indexOf(w)).find(n=>n>=0)??0
  const start=Math.max(0,Math.min(at-25,text.length-limit))
  return (start?'…':'')+text.slice(start,start+limit)+(start+limit<text.length?'…':'')
}

function paint(text,words){
  if(!words.length)return text
  const lc=text.toLowerCase(),parts=[]
  let cursor=0
  while(cursor<text.length){
    let next=-1,len=0
    for(const word of words){
      const i=lc.indexOf(word,cursor)
      if(i>=0&&(next<0||i<next||i===next&&word.length>len)){next=i;len=word.length}
    }
    if(next<0)break
    parts.push(text.slice(cursor,next),<mark key={next}>{text.slice(next,next+len)}</mark>)
    cursor=next+len
  }
  return [...parts,text.slice(cursor)]
}

export function Palette({resources=[],bookmarks=[],commands=[],select,close}){
  const [text,setText]=useState(''),[filter,setFilter]=useState('All'),[cursor,setCursor]=useState(0)
  const input=useRef(null), list=useRef(null),base=useId()
  const isCommand=text.trimStart().startsWith('>')
  const category=isCommand?'Actions':filter
  const query=lower(isCommand?text.trimStart().slice(1):text)
  const words=useMemo(()=>Array.from(new Set(query.split(' ').filter(Boolean))),[query])
  const index=useMemo(()=>[...resources,...commands].map(indexResource),[resources,commands])
  const pins=useMemo(()=>new Set(bookmarks.map(x=>x.id)),[bookmarks])
  const rows=useMemo(()=>{
    if(!query&&category==='All'){
      const result=[]
      for(const x of [...bookmarks,...priority.map(id=>resources.find(x=>x.id===id&&!x.term))]){
        if(x&&!result.some(r=>r.item.id===x.id))result.push(indexResource(x))
        if(result.length>=6)break
      }
      return [...result,...index.filter(row=>row.type==='Actions')]
    }
    return index.filter(x=>category==='All'||x.type===category)
      .map(row=>({row,score:rank(row,query,words)})).filter(r=>r.score>=0)
      .sort((a,b)=>b.score-a.score).map(r=>r.row)
  },[category,query,words,index,bookmarks,resources])
  const active=Math.max(0,Math.min(cursor,rows.length-1))
  const current=rows[active]
  const optId=i=>base+'-option-'+i
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>input.current?.focus({preventScroll:true}))
    return ()=>cancelAnimationFrame(frame)
  },[])
  useEffect(()=>{if(list.current)list.current.scrollTop=0},[category,query])
  function choose(row){
    if(!row)return
    if(row.item.run){close();row.item.run()}
    else select(row.item)
  }
  function scope(next) {
    if(isCommand)setText(text.trimStart().slice(1).trimStart())
    setFilter(next);setCursor(0)
    input.current?.focus({preventScroll:true})
  }
  function key(e){
    if(e.nativeEvent.isComposing)return
    if(e.key==='Enter'){e.preventDefault();choose(current);return}
    if(!rows.length)return
    let n=active
    if(e.key==='ArrowDown')n=(active+1)%rows.length
    else if(e.key==='ArrowUp')n=(active+rows.length-1)%rows.length
    else if(e.key==='PageDown')n=Math.min(active+6,rows.length-1)
    else if(e.key==='PageUp')n=Math.max(active-6,0)
    else return
    e.preventDefault();setCursor(n)
    document.getElementById(optId(n))?.scrollIntoView({block:'nearest'})
  }
  return <div className="bp-palette">
    <div className="bp-cmd-entry">
      <Search aria-hidden="true"/>
      <input ref={input} autoFocus autoComplete="off" spellCheck={false} role="combobox"
        placeholder="Search pages, tasks, notes or actions…" aria-label="Search workspace"
        aria-autocomplete="list" aria-expanded="true" aria-controls={base}
        aria-activedescendant={current?optId(active):undefined} maxLength={200}
        value={text} onChange={e=>{setText(e.target.value);setCursor(0)}} onKeyDown={key}/>
      {text&&<button type="button" aria-label="Clear search" onClick={()=>{setText('');setCursor(0);input.current?.focus()}}><X/></button>}
      <button type="button" aria-label="Close" onClick={close}><kbd>Esc</kbd></button>
    </div>
    <div className="bp-cmd-scopes" role="group" aria-label="Search in">
      {filters.map(f=><button key={f} type="button" aria-pressed={category===f} onClick={()=>scope(f)}>{f}</button>)}
    </div>
    <div className="bp-cmd-list" role="listbox" id={base} ref={list} aria-label="Matches">
      {rows.map((row,i)=>{
        const {Icon,item,title,desc,body,context}=row
        const bodyMatch=words.some(w=>!row.name.includes(w)&&row.text.includes(w))
        const hint=bodyMatch?body:desc==='Workspace'||desc==='Personal note'?'':desc
        const pinned=pins.has(item.id)&&!item.term&&!item.task&&!item.desc?.startsWith('Note ·')
        return <div key={i} id={optId(i)} role="option" aria-selected={i===active}
          onMouseMove={()=>{if(i!==active)setCursor(i)}} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(row)}>
          <Icon aria-hidden="true"/>
          <div className="bp-cmd-label"><span>{paint(excerpt(title,words,100),words)}</span>
            {hint&&<span>{paint(excerpt(hint,words),words)}</span>}</div>
          {pinned&&<Bookmark className="bp-cmd-pin" aria-label="Bookmarked"/>}
          <span className="bp-cmd-context">{item.shortcut?<kbd>{item.shortcut}</kbd>:context}</span>
          <CornerDownLeft className="bp-cmd-return" aria-hidden="true"/>
        </div>
      })}
    </div>
    {!rows.length&&<div className="bp-cmd-empty">
      <span>{query?'No matches':category==='Notes'?'No notes yet':'Nothing here yet'}</span>
      {category!=='All'?<button type="button" onClick={()=>scope('All')}>Search everywhere</button>:
        <button type="button" onClick={()=>{setText('');setCursor(0);input.current?.focus()}}>Clear search</button>}
    </div>}
    <div className="bp-cmd-footer">
      <span role="status" aria-live="polite">{!query&&category==='All'?'Quick access':rows.length+(rows.length===1?' match':' matches')}</span>
      <span><ArrowUp/><ArrowDown/> Navigate</span>
      <span><CornerDownLeft/> {current?.item.run?'Run':'Open'}</span>
    </div>
  </div>
}
