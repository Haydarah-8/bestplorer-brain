"use client"
import React,{useState as useLocal,useEffect,useRef} from 'react'
import {PanelLeft,Route,LayoutDashboard,Database,ArrowUpRight,Search,BookOpen,ChevronRight,ChartNoAxesCombined,CircleCheck,Plus,Sun,Moon,NotebookPen,CloudCheck,CloudOff,Loader2,FolderOpen,PenLine,Settings2,FileText,Menu,X,ChevronDown,Download,Upload,SquareCheckBig,Bookmark,Network,Layers3,Play,CheckCircle2,ShieldCheck,Code2,Table2,FlaskConical,Library,Monitor,Inbox,Trash2,Printer,Clipboard,Globe,Circle} from 'lucide-react'
import {Boxes,ShoppingBag,PanelRight,Link2,ArrowRight} from 'lucide-react'
import {downloadVault} from './vault'
import {DocTabs} from './doc-tabs'
import {NoteEditor,linkedIds} from './note-editor'
import {IndexRail,Tree,Facet,relationships} from './reader'
import {Preferences,Guide} from './studio'
import {Palette} from './palette'
import {Focus,Minimize2} from 'lucide-react'
import {Desktop} from './desktop'
import {Explorer,isTrashed} from './explorer'
import {modes,ChannelRail,ModeTitle} from './modes'
import model from './plan.json'
import {Diagram,groups,maps,colors,groupOf} from './maps'
import {useWorkspace,decode,mergeProgress,BackupError,maxBookmarks} from './state'
const {phases,extras,refs,queries,books,stack,schema,commands,files,risks}=model
const root='https://bestplorer.layth-thayman.chatgpt.site/'
const path=['00','01','02','03','04','05','06','13','14','15','16']
const tabs=[
 ['overview','Overview',LayoutDashboard],['roadmap','Roadmap',Route],['tasks','Task list',SquareCheckBig],['maps','Diagrams',Network],['notes','Notes',NotebookPen],
 ['stack','Architecture',Layers3],['schema','Database',Database],['queries','Search lab',FlaskConical],['books','Playbooks',BookOpen],['library','Library',Library],
 ['settings','Data & settings',Settings2],['risks','Risk register',ShieldCheck],['setup','Setup guide',Code2],['files','Codebase',FolderOpen],['refs','Sources',Globe],['bookmarks','Bookmarks',Bookmark],['explorer','Files',FolderOpen]]
const tNames=Object.fromEntries(tabs.map(([k,v])=>[k,v]))
const match=(txt,q)=>q.trim().toLowerCase().split(/\s+/).every(w=>txt.toLowerCase().includes(w))
const toggle=(arr,val)=>arr.includes(val)?arr.filter(x=>x!==val):[...arr,val]
function Ico({icon:Icon=Layers3,color}){return <span className="ni" style={{'--c':color||'var(--brand)'}}><Icon/></span>}
function Button({icon:Icon,children,className='',...props}){return <button className={'btn '+className} {...props}>{Icon&&<Icon/>}{children}</button>}
function Finder({text,val,set}){return <label className="finder"><Search/><input placeholder={text} type="search" aria-label={text} value={val} onChange={e=>set(e.target.value)}/></label>}
function Pill({label,kind}){return <span className={'pill '+(kind||'')}>{label}</span>}
function Title({title,desc,action,icon}){return <div className="title"><div><h1>{title}</h1>{desc&&<p>{desc}</p>}</div><div className="line">{action}</div></div>}
function Meter({n,d,color}){return <div className="meter" style={{'--c':color||'var(--brand)'}}><span style={{width:(d?n/d*100:0)+'%'}}/></div>}
function Surface({dialog,close,children}){
 const box=useRef()
 useEffect(()=>{let el=box.current;el.showModal();return ()=>el.close()},[])
 return <dialog ref={box} aria-label={dialog.title||'Workspace'} className={['search','newnote','rename'].includes(dialog.type)?'palette':'drawer'} onClick={e=>{if(e.target===box.current)close()}} onCancel={close}>
  <div className="inside">{children}</div>
 </dialog>
}
const definition={
 stack:['Layer','Current release','Proposed direction'],schema:['Table','Fields and relationships','Rules and access'],
 queries:['Search query','Current result','Acceptance criteria'],risks:['Risk','Trigger','Response'],files:['Source','Purpose','What to preserve']
}
const content={stack,schema,queries,risks,files}
const navref=['setup','files','risks','refs','stack','schema','books','queries']
const refDesc=['Environment and commands','The live release, file by file','Eight risks and recovery plans','Official references and policies','Current and proposed services','Proposed tables and access rules','Worked examples and reviews','30 shopper queries']
export default function Workspace({offline=false,signInPath=''}){
 const shared=useWorkspace(offline)
 return <Space shared={shared} offline={offline} signInPath={signInPath}/>
}
function Space({shared,offline,signInPath='',embed=null,navigate,isActive=true,parentZoom=0,searchTerm}){
 const [locationId,R]=useLocal('overview'),[mobile,M]=useLocal(false),[slim,L]=useLocal(false),[dark,D]=useLocal(false),[dialog,O]=useLocal(null),[kind,K]=useLocal(0),[filter,F]=useLocal(''),[state,T]=useLocal('All'),[q,Q]=useLocal(''),[feedback,G]=useLocal(''),[group,B]=useLocal(-1),[add,A]=useLocal(''),[temp,U]=useLocal(null),[phaseID,V]=useLocal('all')
 const {s,update,status,start,save}=shared
 const route=embed||locationId
 const [mode,setMode]=useLocal('docs'),[term,termFor]=useLocal(null)
 const lastDocs=useRef('overview'),lastNotes=useRef('notes')
 function switchMode(to){
  M(false);close();focusMode(false)
  if(to!==mode){
   if(mode==='docs')lastDocs.current=route
   if(mode==='notebook')lastNotes.current=route
   setMode(to)
   try{localStorage.setItem('bp.brain.mode',to)}catch{}
   if(to==='notebook')go(lastNotes.current)
   if(to==='docs'&&mode!=='desktop')go(lastDocs.current)
   if(to==='docs'&&mode==='desktop'&&route==='explorer')go('overview')
  }else if(to==='docs')go('overview')
  else if(to==='notebook')go('notes')
 }
 const [focus,focusMode]=useLocal(false),[zoom,zoomTo]=useLocal(0),progress=useRef(null),positions=useRef(new Map()),previous=useRef('overview')
 const [hidden,hide]=useLocal(false),body=useRef()
 const upload=useRef(),timer=useRef(),top=useRef()
 const close=()=>{O(null);Q('');A('')}
 function notify(msg){G(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>G(''),3200)}
 function open(d){O(d);Q('');A('')}
 function resize(z){zoomTo(z);try{localStorage.setItem('bp.reader.zoom',String(z))}catch{}}
 function swapFocus(){M(false);focusMode(f=>!f)}
 function go(r){
  if(embed){close();navigate(r);return}
  if(mode==='desktop'&&route===r){
   close()
   window.dispatchEvent(new CustomEvent('bpdesk:open',{detail:r}))
  }else if(location.hash==='#'+r)change()
  else location.hash=r
 }
 function change(){
  positions.current.set(previous.current,window.scrollY)
  const key=location.hash.slice(1)||'overview'
  const [a,b]=key.split('/')
  M(false);close();F('');B(-1);T('All');if(a==='tasks')V('all')
  K(a==='maps'&&+b>=0&&+b<5?+b:0)
  R(/^(?:overview|roadmap|tasks|maps(?:\/[0-4])?|notes|stack|schema|queries|books(?:\/[\w-]+)?|library|settings|risks|setup|files|refs|bookmarks|explorer|phase\/[01]\d|doc\/note-\d+)$/.test(key)?key:'overview');previous.current=key
 }
 useEffect(()=>{
  if(!embed)return
  F('');T('All');V('all');K(/^maps\/[0-4]$/.test(route)?+route.split('/')[1]:0);close()
  const pane=body.current?.closest('.bd-body')
  if(pane)pane.scrollTop=0
 },[embed])
 useEffect(()=>{if(embed&&searchTerm?.id===embed){F(searchTerm.term);const pane=body.current?.closest('.bd-body');if(pane)pane.scrollTop=0}},[embed,searchTerm])
 useEffect(()=>{
  if(embed)return
  const restore=history.scrollRestoration;history.scrollRestoration='manual'
  change()
  try{const old=localStorage.getItem('bp.brain.mode');if(modes.some(([id])=>id===old))setMode(old)
   if(!location.hash&&old==='notebook'){location.hash='notes'}
  }catch{}
  const keys=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();open({type:'search',title:'Search the workspace'})}
  if(e.defaultPrevented||document.querySelector('dialog[open],.bdt-menu,.diagram.dg-full'))return
  if(e.key==='Escape'){M(false);focusMode(false)}
  if(!document.querySelector('.bpdesk')&&e.key==='F'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();swapFocus()}}
  window.addEventListener('hashchange',change);window.addEventListener('keydown',keys)
  try{const z=Number(localStorage.getItem('bp.reader.zoom'));if(Number.isInteger(z)&&z>=-1&&z<=3)zoomTo(z);D(localStorage.getItem('bp.theme')==='dark');hide(localStorage.getItem('bp.rail')==='off');L(localStorage.getItem('bp.sidebar')==='off')}catch{}
  return ()=>{history.scrollRestoration=restore;window.removeEventListener('hashchange',change);window.removeEventListener('keydown',keys)}
 },[])
 useEffect(()=>{if(embed)return;document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('bp.theme',dark?'dark':'light')}catch{}},[dark])
 useEffect(()=>{
  if(!start||embed||mode==='desktop')return
  const el=progress.current
  const paint=()=>{if(el){const max=document.documentElement.scrollHeight-window.innerHeight;el.style.transform='scaleX('+(max>0?Math.min(1,Math.max(0,window.scrollY/max)):0)+')'}}
  const observer=new ResizeObserver(paint)
  if(body.current)observer.observe(body.current)
  const raf=requestAnimationFrame(()=>{window.scrollTo(0,positions.current.get(route)||0);paint()})
  window.addEventListener('scroll',paint,{passive:true})
  return ()=>{observer.disconnect();cancelAnimationFrame(raf);window.removeEventListener('scroll',paint)}
 },[route,start,mode])
 useEffect(()=>{
   if(embed)return
   function request(e){if(modes.some(([id])=>id===e.detail))switchMode(e.detail)}
   window.addEventListener('bp-mode',request)
   return ()=>window.removeEventListener('bp-mode',request)
 })
 const [page,sub]=route.split('/')
 const ps=phases.map(p=>{
  const b=p.blocks.map((block,j)=>({...block,items:block.tasks.map((t,i)=>({t,id:`${p.id}.${j+1}.${i+1}`,phase:p.id,topic:block.title}))}))
  const custom=s.extra.filter(x=>x.phase===p.id).map(x=>({...x,topic:'Added tasks'}))
  if(custom.length)b.push({title:'Added tasks',items:custom})
  const tasks=b.flatMap(b=>b.items),n=tasks.filter(x=>s.done.includes(x.id)).length
  return {...p,b,tasks,n,d:tasks.length,done:n===tasks.length,color:colors[groupOf(p.id)]}
 })
 const by=id=>ps.find(p=>p.id===id)
 const ready=p=>p.deps.every(id=>by(id).done&&ready(by(id)))
 const summary=p=>p.done&&ready(p)?'Complete':(p.n&&!ready(p))||p.tasks.some(t=>s.flags[t.id]==='blocked')?'Blocked':p.n||p.tasks.some(t=>s.flags[t.id]==='active')?'In progress':+p.id>16?'Optional':ready(p)?'Ready':'Planned'
 const launch=path.map(by)
 const all=ps.flatMap(p=>p.tasks)
 const core=launch.flatMap(p=>p.tasks),num=core.filter(t=>s.done.includes(t.id)).length,percent=Math.round(100*num/core.length)
 const next=launch.find(x=>!x.done&&ready(x))||launch.find(x=>!x.done)||ps[16]
 const curr=page==='phase'?by(sub):null
 const book=page==='books'?books.find(b=>b.id===sub):null
 const crumb=curr?'Roadmap':book?'Playbooks':tNames[page]||'Overview'
 const blank=msg=><div className="empty"><Inbox/>{msg}</div>
 function setDetail(key,id,v){const items={...s[key]};if(v)items[id]=v;else delete items[id];update({[key]:items})}
 function tick(t){
  if(!s.done.includes(t.id)&&s.done.length>=1200)return notify('The workspace already has 1,200 completed tasks.')
  const flags={...s.flags};delete flags[t.id]
  update({done:toggle(s.done,t.id),flags})
 }
 function newNote(value){
  const name=value.trim().replace(/[\[\]|\r\n]/g,'').replace(/\s+/g,' ').slice(0,90).trim()
  if(!name)return
  const existing=pages.concat(allDocs).find(x=>[x.t,x.id].some(v=>v.toLowerCase()===name.toLowerCase()))
  if(existing){close();if(isTrashed(s,existing.id)){notify('A note with this title is in Trash. Restore it from Files.');return go('explorer')}return go(existing.id)}
  const k='note-'+Date.now()
  update({decisions:{...s.decisions,[k]:name,...(dialog?.folder&&s.decisions[dialog.folder]?{['parent-'+k]:dialog.folder}:{})}});close();go('doc/'+k)
 }
 function renameNote(){
  const cleaned=add.replace(/[\[\]|]/g,'').trim().replace(/\s+/g,' ')
  if(!cleaned||!renamed)return
  if(pages.concat(allDocs).some(p=>p.id!==renameId&&[p.t,p.id].some(v=>v.toLowerCase()===cleaned.toLowerCase())))return
  const notes={...s.notes}
  for(const [id,value] of Object.entries(notes)){
   let literal=false
   notes[id]=value.split('\n').map(line=>{
    if(/^\s*\x60\x60\x60/.test(line)){literal=!literal;return line}
    if(literal)return line
    return line.replace(/\x60[^\x60]*\x60|\[\[([^\[\]|\n]+)(\|[^\[\]\n]*)?\]\]/g,(str,title,other)=>title?.trim().replace(/\s+/g,' ').toLowerCase()===renamed.t.toLowerCase()?'[['+cleaned+(other||'')+']]':str)
   }).join('\n')
  }
  if(Object.values(notes).some(v=>v.length>24000)||JSON.stringify({...s,notes}).length>590000){close();return notify('Shorten the title or your notes before renaming.')}
  update({notes,decisions:{...s.decisions,[renameId.slice(4)]:cleaned}});close();notify('Note and links updated')
 }
 function note(id,label='Decisions & notes',full=false){
  return <>{!full&&<h3 className="ne-label">{label}</h3>}<NoteEditor key={id} id={id} label={label} full={full} disabled={!start} value={s.notes[id]||''} set={v=>setDetail('notes',id,v)} pages={pages} go={go} create={newNote}/></>
 }
 function mark(id){
  const marked=s.marked.includes(id)
  return <button disabled={!start} className="ico border" title={marked?'Remove bookmark':'Bookmark'} aria-label="Bookmark" aria-pressed={marked} onClick={()=>{
   if(!marked&&s.marked.length>=maxBookmarks)return notify('Remove a bookmark before adding another. The limit is 500.')
   update({marked:toggle(s.marked,id)})
  }}><Bookmark fill={marked?'currentColor':'none'}/></button>
 }
 function task(t,full=false){
  const done=s.done.includes(t.id)
  return <div className={'task '+(done?'checked':'')} key={t.id}>
   <input type="checkbox" checked={done} aria-label={'Complete '+t.t} disabled={!start} onChange={()=>tick(t)}/>
   <button onClick={()=>open({type:'task',id:t.id})}>{full&&<small>{by(t.phase).name} · {t.id[0]==='x'?'Personal':t.id}</small>}<span>{t.t}</span></button>
   {s.flags[t.id]&&<Pill label={s.flags[t.id]==='active'?'In progress':'Blocked'} kind={s.flags[t.id]}/>}
   <button className="ico" aria-label="Task details" onClick={()=>open({type:'task',id:t.id})}><ChevronRight/></button>
  </div>
 }
 const phaseRow=p=><a className="pr" key={p.id} href={'#phase/'+p.id}><span className="seq" style={{'--c':p.color}}>{p.id}</span><span className="grow"><b>{p.name}</b><small>{p.n} of {p.d} tasks</small></span><Meter {...p}/><Pill label={summary(p)} kind={summary(p).toLowerCase().replace(' ','')}/><ChevronRight/></a>
 const showDiagram=(wide=false)=><Diagram kind={kind} setKind={i=>page==='maps'?go('maps/'+i):K(i)} ps={ps} schema={schema} only={wide} open={n=>open({...n,type:'node'})}/>
 const headerActions=<><Button icon={Plus} onClick={()=>{V(next.id);open({type:'add',title:'New task'})}}>Add task</Button><Button className="primary" icon={Play} onClick={()=>go('phase/'+next.id)}>{num===core.length?'Review plan':next.n?'Resume phase':'Start phase'} {next.id}</Button></>
 function overview(){return <Guide ps={ps} launch={launch} next={next} num={num} total={core.length} market={root}/>}
  function links(ids){return <div className="tiles">{ids.map(id=><a href={'#'+id} className="paper tile" key={id}><Ico icon={tabs.find(t=>t[0]===id)[2]} color={colors[navref.indexOf(id)%6]}/><h3>{tNames[id]}</h3><p>{refDesc[navref.indexOf(id)]}</p></a>)}</div>}
 function chips(values){return <div className="chiprow">{values.map(v=><button key={v} aria-pressed={state===v} onClick={()=>T(v)}>{v}</button>)}</div>}
 function roadmap(){
  return <><Title title="Roadmap" desc="Choose a phase to review its prerequisites, tasks and acceptance checks." action={headerActions}/>
   <div className="paper pad"><div className="between"><h3>Core launch path</h3><b>{num} / {core.length} tasks</b></div><div className="segments">{launch.map(p=><a key={p.id} href={'#phase/'+p.id} style={{'--c':p.color}} className={p.done?'done':p.id===next.id?'currentseg':''} title={p.name}>{p.id}</a>)}</div><p>Phases 00–06 and 13–16. Database, partner and advanced features can ship independently.</p></div>
   {chips(['All','Core path','Ready','In progress','Blocked','Complete'])}
   {groups.map(([label,Icon,a,b],i)=>{
    const list=ps.filter(p=>+p.id>=a&&+p.id<=b&&(state==='All'||(state==='Core path'?path.includes(p.id):summary(p)===state)))
    return list.length?<div key={i} className="group"><h3 className="with"><Icon color={colors[i]}/>{label}</h3><section className="paper">{list.map(phaseRow)}</section></div>:null
   })}
   {!['All','Core path'].includes(state)&&!ps.some(p=>summary(p)===state)&&blank('No phases in this state.')}</>
 }
 function tasks(){
  const shown=all.filter(t=>match([t.t,t.topic,t.id,by(t.phase).name].join(' '),filter)&&(phaseID==='all'||t.phase===phaseID)&&(state==='All'||(state==='Complete'?s.done.includes(t.id):state==='Open'?!s.done.includes(t.id):state==='Blocked'?s.flags[t.id]==='blocked':s.flags[t.id]==='active')))
  return <><Title title="Task list" desc={shown.length+' matching tasks · Select a task to add a note or flag a blocker.'} action={<Button className="primary" icon={Plus} onClick={()=>{if(phaseID==='all')V(next.id);open({type:'add',title:'New task'})}}>Add task</Button>}/>
   <div className="line"><Finder text="Filter tasks" val={filter} set={F}/><select aria-label="Filter by phase" value={phaseID} onChange={e=>V(e.target.value)}><option value="all">All phases</option>{ps.map(p=><option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}</select></div>
   {chips(['All','Open','In progress','Blocked','Complete'])}
   <section className="paper">{shown.length?shown.map(t=>task(t,true)):blank('No matching tasks. Change the filters to see more.')}</section></>
 }
 function phase(p){
  const extra=extras[p.id], prerequisites=p.deps.map(by)
  return <><div className="kicker">Phase {p.id} / {p.group}</div>
  <Title title={p.name} desc={p.goal} action={<><Button icon={Plus} onClick={()=>{V(p.id);open({type:'add',title:'New task'})}}>Add task</Button></>}/>
  <div className="phasegrid"><div className="pile"><section className="paper pad phase-summary"><div className="between"><h2>{p.n} of {p.d} tasks complete</h2><Pill label={summary(p)} kind={summary(p).toLowerCase().replace(' ','')}/></div><Meter {...p} color={p.color}/></section>
   {!ready(p)&&<div className="notice">Earlier phases still have open work. Your checks are saved, but this phase cannot be signed off until its prerequisites are complete.</div>}
   {p.b.map((b,i)=><details key={p.id+i} open className="paper"><summary><ChevronDown/>{b.title}<small>{b.items.filter(t=>s.done.includes(t.id)).length}/{b.items.length}</small></summary>{b.items.map(t=>task(t))}</details>)}
   <section className="paper pad article"><h2>Worked example</h2><p>{extra.example}</p><h3>What can go wrong</h3><p>{extra.pitfall}</p><h3>Acceptance checks</h3>{extra.checks.map((x,i)=><div className="testline" key={x}><label><input disabled={!start} type="checkbox" checked={s.results[p.id+'-'+i]==='pass'} onChange={e=>setDetail('results',p.id+'-'+i,e.target.checked?'pass':null)}/>{x}</label></div>)}<small>Evidence checks are tracked separately from task progress.</small></section>
   {note(p.id)}
  </div><div className="pile">
   <section className="paper pad article"><h3>Responsible role</h3><p>{extra.owner}</p><h3>Deliverable</h3><p>{extra.deliverable}</p><h3>Proof of completion</h3><p>{p.evidence}</p></section>
   {prerequisites.length>0&&<section className="paper pad"><h3>Prerequisites</h3>{prerequisites.map(x=><a key={x.id} className="ref" href={'#phase/'+x.id}>{x.done&&ready(x)?<CheckCircle2/>:<Circle/>}{x.id} · {x.name}</a>)}</section>}
   <section className="paper pad"><h3>Related knowledge</h3>{books.filter(b=>b.phase===p.id).map(b=><a className="ref" href={'#books/'+b.id} key={b.id}><BookOpen/>{b.name}</a>)}<a className="ref" href={+p.id<2?'#setup':+p.id<7?'#queries':+p.id<12?'#schema':'#risks'}><Layers3/>Open reference</a>{p.refs.map(k=><a className="ref" key={k} href={refs[k][1]} target="_blank" rel="noreferrer"><Globe/>{refs[k][0]}</a>)}</section>
   {+p.id<19&&<a className="paper pad jump" href={'#phase/'+ps[+p.id+1].id}><small>Next phase</small><h3>{ps[+p.id+1].name}</h3></a>}
  </div></div></>
 }


 function reference(){
  const labels=definition[page],rows=content[page]
  const selected=rows?.map((row,i)=>({row,i})).filter(({row,i})=>match(row.join(' '),filter)&&(page!=='queries'||state==='All'||(state==='Untested'?!s.results['q'+i]:state.toLowerCase()===s.results['q'+i])))
  return <><Title title={tNames[page]} desc={page==='schema'?'Proposed · 22 tables. Select a table in the diagram to inspect its relationships.':page==='queries'?'30 diagnostic examples from v1. Record your own checks against the target behaviour.':page==='stack'?'The current marketplace and the proposed path to a larger catalogue.':refDesc[navref.indexOf(page)]} />
  {['schema','queries','stack'].includes(page)&&<div className="diagramLink"><a href={'#maps/'+({schema:3,queries:2,stack:1}[page])}><Network/>View {({schema:'data model',queries:'search flow',stack:'architecture'})[page]} diagram<ArrowRight/></a></div>}
  {page==='queries'&&<><div className="between"><h2>Test matrix</h2><small>{queries.filter((_,i)=>s.results['q'+i]).length} of 30 reviewed</small></div>{chips(['All','Untested','Pass','Fail'])}</>}
  {rows&&<><Finder text={'Filter '+tNames[page].toLowerCase()} val={filter} set={F}/><div className="paper table"><table><thead><tr>{labels.map(t=><th key={t}>{t}</th>)}{page==='queries'&&<th>Result</th>}</tr></thead><tbody>{selected.map(({row,i})=><tr key={i}>{row.map((v,j)=><td data-label={labels[j]} key={j}>{v}</td>)}{page==='queries'&&<td><select aria-label={'Result for '+row[0]} value={s.results['q'+i]||''} disabled={!start} onChange={e=>setDetail('results','q'+i,e.target.value)}><option value="">Untested</option><option value="pass">Pass</option><option value="fail">Fail</option></select></td>}</tr>)}</tbody></table>{!selected.length&&blank('No matching rows.')}</div></>}
  {page==='library'&&links(navref)}
  {page==='setup'&&<div className="pile"><p>Reference commands for the marketplace. Run only the steps for the current phase. The local database reset deletes its development data.</p>{commands.map(([title,desc,cmds])=><section className="paper pad article" key={title}><div className="between"><h3>{title}</h3><Button icon={Clipboard} onClick={async()=>{try{await navigator.clipboard.writeText(cmds.join('\n'));notify('Commands copied')}catch{notify('Select and copy the commands manually.')}}}>Copy</Button></div><p>{desc}</p><pre>{cmds.join('\n')}</pre></section>)}</div>}
  {page==='refs'&&<><Finder val={filter} set={F} text="Filter sources"/><section className="paper pad margin">{Object.values(refs).filter(x=>match(x.join(' '),filter)).map(([label,url])=><a className="ref" key={label} href={url} target="_blank" rel="noreferrer"><Globe/>{label}</a>)}</section></>}
  {page==='books'&&!book&&<div className="tiles">{books.map((b,i)=><a className="paper tile" key={b.id} href={'#books/'+b.id}><Ico icon={[Search,Boxes,Table2,ShoppingBag,ShieldCheck,ChartNoAxesCombined][i]} color={colors[i]}/><h3>{b.name}</h3><p>{b.summary}</p><small>Phase {b.phase} · {b.sections.length} sections</small></a>)}</div>}
  </>
 }
 function article(){return <><Title title={book.name} desc={book.summary} /><div className="pile read">{book.sections.map((x,i)=><section className="paper pad article" key={i}><h2>{x.name}</h2><p>{x.text}</p><ul>{x.items.map(item=><li key={item}>{item}</li>)}</ul></section>)}<div className="paper">{phaseRow(by(book.phase))}</div>{note(book.id)}</div></>}
 function exportFile(){
  const blob=new Blob([JSON.stringify({version:2,data:s},null,2)],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Bestplorer-Brain-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
 }
 async function loadFile(e){
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  U(null)
  if(file.size>2200000)return notify('Choose a plan or backup under 2.2 MB.')
  try{const value=decode(await file.text());U(value)}catch(err){notify(err instanceof BackupError||err.message.includes('Save copy')?err.message:'This file does not contain a compatible backup.')}
 }
 function merge(){
  try{const value=mergeProgress(s,temp);update(value);U(null);notify('Progress merged')}
  catch(err){notify(err instanceof BackupError?err.message:'Could not merge this backup.')}
 }
 function settings(){return <><Title title="Data & settings" desc={offline?'This offline edition stores progress only in this browser.':'Your private workspace saves changes to your signed-in account.'}/>
  <div className="pile read">
    <section className="paper pad article"><h2>Back up progress</h2><p>Export tasks, notes, bookmarks and test results. Keep the file private. You can also import a saved HTML copy from the original Bestplorer plan.</p>
    <div className="line"><Button icon={Download} disabled={!start} onClick={exportFile}>Export JSON</Button><Button icon={Upload} disabled={!start} onClick={()=>upload.current.click()}>Import progress</Button><input type="file" hidden accept=".json,.html" ref={upload} onChange={loadFile}/></div>
    {temp&&<div className="notice"><p>Found {temp.done.length} completed tasks and {Object.keys(temp.notes).length} notes. Merge adds completed tasks and appends different notes. Existing results take priority.</p><div className="line"><Button onClick={merge} className="primary">Merge progress</Button><Button onClick={()=>U(null)}>Cancel</Button></div></div>}</section>
    <section className="paper pad article"><h2>Open in Obsidian</h2>
    <p>Download a private copy of the handbook, playbooks, linked notes and checklists as Markdown. Extract the ZIP, open the folder as a vault and start with <strong>00 Bestplorer Brain.md</strong>. Edits in Obsidian stay in that copy.</p>
    <Button icon={Download} disabled={!start} onClick={()=>{try{downloadVault(s)}catch{notify('Could not create the vault. Export JSON to save your work.')}}}>Export Obsidian vault</Button></section>
    <section className="paper pad article"><h3>Moving from the original plan</h3><p>Open the original file in the browser you used before. Choose Save copy, then import that saved HTML file here. Review the counts before merging. The original file stays intact.</p><p>Checklists record your progress. They never run commands, spend money or change the marketplace. Keep API keys and personal data out of notes.</p></section>
    <section className="paper pad article"><h2>Workspace modes</h2><p>Choose Docs for the handbook, Notebook to organise files or Desktop to arrange several pages at once. Notes and progress are shared between modes. Window positions, tabs and appearance stay in this browser.</p><div className="line">{modes.map(([id,name,,Icon])=><Button key={id} icon={Icon} onClick={()=>{if(embed){window.dispatchEvent(new CustomEvent('bp-mode',{detail:id}))}else switchMode(id)}}>{name}</Button>)}</div></section>
   <section className="paper pad article"><h3>Working with tabs and notes</h3><p>Type / in a note to insert a block. Use the tab group menu to save a set of pages or reopen a closed tab. Tab groups stay in this browser. The exported backup includes your note text and titles. Write [[Architecture]] to link a note to a page, then open the reading view to follow it.</p></section>
    <section className="paper pad article"><h3>Appearance</h3><p>The theme is a preference for this device. Press Ctrl or ⌘ and K to search from any page.</p><div className="line"><Button icon={dark?Sun:Moon} onClick={()=>D(!dark)}>{dark?'Light':'Dark'} mode</Button><Button icon={Printer} onClick={()=>window.print()}>Print workspace</Button></div></section>
    <section className="paper pad article"><h3>How progress works</h3><p>The overview tracks phases 00–06 and 13–16, including personal tasks in those phases. Platform work, commercial activation and later features are counted in the full roadmap. Playbook checks and search results are independent of task progress.</p></section>
  </div></>}
 const notes=Object.entries(s.notes).filter(([id,v])=>v?.trim()&&!isTrashed(s,id))
 const allDocs=Object.entries(s.decisions).filter(([key,v])=>/^note-\d+$/.test(key)&&v.trim()).map(([key,t])=>({id:'doc/'+key,t,desc:'Personal note',body:s.notes[key]||''}))
 const docs=allDocs.filter(d=>!isTrashed(s,d.id.slice(4)))
 const pages=[...tabs.map(([id,t])=>({id,t})),...ps.map(p=>({id:'phase/'+p.id,t:p.name})),...books.map(b=>({id:'books/'+b.id,t:b.name})),...docs]
 const current=page==='maps'?'maps':route
 const active=pages.find(x=>x.id===current)
 const noteHome=id=>by(id)?'phase/'+id:books.some(b=>b.id===id)?'books/'+id:docs.find(x=>x.id==='doc/'+id)?.id||'notes'
 const graph=relationships(ps,books,docs,notes.map(([id,t])=>[noteHome(id),linkedIds(t,pages)]))
 const name=page==='maps'&&kind?maps[kind][0]:active?.t||'Overview'
 const openNote=folder=>{M(false);open({type:'newnote',title:'New note',folder:typeof folder==='string'?folder:''})}
 const renameDoc=id=>{const item=docs.find(d=>d.id===id);if(item){M(false);open({type:'rename',title:'Rename note',id});A(item.t)}}
 const browser=compact=><Explorer {...{s,update,pages,openNote,route,compact}} go={id=>{M(false);go(id)}} docs={allDocs} renameNote={renameDoc}/>
 const renameId=dialog?.type==='rename'&&dialog.id?dialog.id:current, renamed=docs.find(d=>d.id===renameId)
 const find=()=>{M(false);open({type:'search',title:'Search the workspace'})}
 useEffect(()=>{if(start&&!embed)document.title=name+' · Bestplorer Brain'+(offline?' · Offline':'')},[start,name,offline])
 function notebook(){
  const related=notes.filter(([id])=>id!=='journal'&&!docs.some(x=>x.id==='doc/'+id))
  return <><Title title="Notes" desc="Capture a decision, record a test or link two ideas with [[page titles]]." action={<Button className="primary" icon={Plus} onClick={openNote}>New note</Button>}/>
   <div className="pile read">
   {docs.length>0&&<section><h2>My notes</h2>{docs.map((d,i)=>result({...d,desc:d.body.slice(0,120)||'Empty note'},i))}</section>}
   {note('journal','Project notebook')}
   {!!related.length&&<h2>Notes from other pages</h2>}
   {related.map(([id])=><div key={id}>{note(id,by(id)?.name||books.find(b=>b.id===id)?.name||all.find(t=>t.id===id)?.t||id)}</div>)}</div></>
 }
  const resources=[
  ...docs,
  ...tabs.map(([id,t])=>({id,t,desc:'Workspace'})),
  ...ps.map(p=>({id:'phase/'+p.id,t:p.name,desc:'Phase '+p.id+' · '+p.goal,body:JSON.stringify(extras[p.id])})),
  ...books.map(b=>({id:'books/'+b.id,t:b.name,desc:b.summary,body:JSON.stringify(b.sections)})),
  ...all.map(t=>({id:t.id,t:t.t,desc:'Task · '+t.topic,task:true})),
  ...Object.keys(content).flatMap(id=>content[id].map(row=>({id,t:row[0],desc:tNames[id]+' · '+row[1],body:row[2],term:row[0]}))),
  ...Object.values(refs).map(([t,url])=>({id:'refs',t,desc:url,term:t})),
  ...notes.filter(([id])=>!docs.some(d=>d.id==='doc/'+id)).map(([id,t])=>({id:noteHome(id),t,desc:'Note · '+(pages.find(x=>x.id===noteHome(id))?.t||id)}))
 ]
 const bookmarks=s.marked.map(key=>resources.find(x=>x.id===key)).filter(Boolean)
 function chooseResult(x){
  if(x.task){open({type:'task',id:x.id});return}
  close()
  if(x.term){positions.current.set(x.id,0);termFor({id:x.id,term:x.term})}else termFor(null)
  go(x.id)
  if(x.term)setTimeout(()=>{F(x.term);window.scrollTo(0,0)},45)
 }
 function result(x,i){
  return <button className="result" key={i} onClick={()=>chooseResult(x)}><span><b>{x.t}</b><small>{x.desc}</small></span><ChevronRight/></button>
 }
 function modal(){
  if(!dialog)return null
  const selected=dialog.type==='task'?all.find(t=>t.id===dialog.id):null
  const related=dialog.phases?.map(p=>by(p.id))||[]
  if(dialog.type==='search')return <Surface key="search" dialog={dialog} close={close}>
   <Palette resources={resources} bookmarks={bookmarks} select={chooseResult} close={close} commands={[
    ...modes.map(([id,t])=>({t:'Switch to '+t+' mode',run:()=>switchMode(id)})),
    ...(mode==='desktop'?[]:[{t:focus?'Exit focus mode':'Enter focus mode',run:swapFocus,shortcut:'Shift F'}]),
    {t:'New note',run:openNote},
    {t:'Add task',run:()=>{V(curr?.id||next.id);open({type:'add',title:'New task'})}},
    {t:dark?'Use light mode':'Use dark mode',run:()=>D(!dark)},
    {t:'Open project map',run:()=>go('maps/0')},
    {t:'Open search flow',run:()=>go('maps/2')},
    {t:'Review data model',run:()=>go('maps/3')},
    {t:'Export Obsidian vault',run:()=>downloadVault(s)}
   ]}/>
  </Surface>
  return <Surface key={dialog.type} dialog={dialog} close={close}>
   <div className="between"><b className="kicker">{dialog.type==='search'?'Quick search':selected?'Phase '+selected.phase:['newnote','rename'].includes(dialog.type)?'Notebook':dialog.type==='add'?'Workspace':'Explore'}</b><button onClick={close} className="ico" aria-label="Close"><X/></button></div>
   {dialog.type==='rename'&&<form onSubmit={e=>{e.preventDefault();renameNote()}}><h2>Rename note</h2><label>Title<input autoFocus className="note-title" value={add} maxLength={90} required onChange={e=>A(e.target.value.replace(/[\[\]|]/g,''))}/></label>
    {pages.concat(allDocs).some(p=>p.id!==renameId&&[p.t,p.id].some(v=>v.toLowerCase()===add.trim().replace(/\s+/g,' ').toLowerCase()))?<p>This title is already in use.</p>:<><p>Links from your other notes will follow the new title.</p><Button disabled={!add.trim()} className="primary">Save title</Button></>}</form>}
   {dialog.type==='newnote'&&<form onSubmit={e=>{e.preventDefault();newNote(add)}}><h2>New note</h2><label>Title<input autoFocus type="text" className="note-title" placeholder="For example, Launch decisions" value={add} required maxLength={90} onChange={e=>A(e.target.value.replace(/[\[\]|]/g,''))}/></label><Button className="primary" disabled={!add.trim()||!start}>{pages.some(x=>x.t.toLowerCase()===add.trim().toLowerCase())?'Open existing page':'Create note'}</Button></form>}
   {dialog.type==='node'&&<><Ico icon={dialog.icon} color={dialog.color}/><h2>{dialog.title}</h2><p>{dialog.description}</p>
    {dialog.fields&&<><h3>Fields</h3><pre>{dialog.fields.split(', ').join('\n')}</pre><h3>Linked tables</h3><div className="line">{dialog.related.map(t=><Button key={t} onClick={()=>{const [title,fields,description]=schema.find(r=>r[0]===t);open({...dialog,title,fields,description,related:schema.filter(([n,f])=>n!==t&&(f.includes('→ '+t)||fields.includes('→ '+n))).map(([n])=>n)})}}>{t}</Button>)}</div></>}
    {dialog.phase&&<><h3>Related phase</h3>{phaseRow(by(dialog.phase))}</>}
    {related.length>0&&<><h3>Phases</h3>{related.map(phaseRow)}</>}
    </>}
   {dialog.type==='add'&&<form onSubmit={e=>{e.preventDefault();if(!add.trim()||s.extra.length>=300)return;update({extra:[...s.extra,{id:'x'+Date.now(),phase:phaseID,t:add.trim()}]});close();go('phase/'+phaseID);notify('Task added')}}><h2>New task</h2><label>Phase<select value={phaseID} onChange={e=>V(e.target.value)}>{ps.map(p=><option value={p.id} key={p.id}>{p.id} · {p.name}</option>)}</select></label><label>Task<textarea autoFocus required value={add} maxLength={500} placeholder="What needs to happen?" onChange={e=>A(e.target.value)}/></label><Button className="primary" disabled={!start||!add.trim()||s.extra.length>=300}>Add task</Button></form>}
   {selected&&<>
    <h2>{selected.topic}</h2><p>{selected.t}</p>
    <div className="line">
     <Button icon={CircleCheck} onClick={()=>tick(selected)}>{s.done.includes(selected.id)?'Reopen':'Complete'}</Button>
     {!s.done.includes(selected.id)&&['active','blocked'].map(v=><Button key={v} aria-pressed={s.flags[selected.id]===v} onClick={()=>setDetail('flags',selected.id,s.flags[selected.id]===v?null:v)}>{v==='active'?'In progress':'Blocked'}</Button>)}
    </div>
    {note(selected.id,'Task notes')}<a href={'#phase/'+selected.phase} onClick={close}>Open phase {selected.phase}</a>
    {selected.id.startsWith('x')&&<Button icon={Trash2} onClick={()=>{if(confirm('Remove this task and its notes?')){const n={...s.notes},f={...s.flags};delete n[selected.id];delete f[selected.id];update({extra:s.extra.filter(t=>t.id!==selected.id),done:s.done.filter(i=>i!==selected.id),notes:n,flags:f});close()}}}>Remove personal task</Button>}</>}
   </Surface>
 }
 function navItem(id,label,Icon=tabs.find(t=>t[0]===id)?.[2]||FileText){
  return <a key={id} aria-current={current===id?'page':undefined} href={'#'+id} title={label} onClick={()=>{M(false);close();if(id==='tasks')V('all')}}><Icon/><span>{label}</span></a>
 }
  function view(){
  if(page==='doc'){
   if(active)return <><Title title={active.t} action={<button className="ico" title="Rename note" aria-label="Rename note" onClick={()=>renameDoc(current)}><PenLine/></button>}/>{note(sub,active.t,true)}</>
   if(isTrashed(s,sub))return <><Title title="Note in Trash" desc="Open Trash in Files to restore this note or its folder."/><a className="inlinelink" href="#explorer">Open Files</a></>
   return <><Title title="Note unavailable" desc="This note may belong to another copy of the workspace."/><a className="inlinelink" href="#notes">Open notes</a></>
  }
  if(curr)return phase(curr)
  if(page==='roadmap')return roadmap()
  if(page==='tasks')return tasks()
  if(page==='maps')return <><Title title="Diagrams" desc="Follow a search, inspect the proposed database or check which phases depend on each other."/> {showDiagram(true)}<section className="paper pad article margin"><h3>Reading this diagram</h3><p>{['The central product connects to six work areas. Open a branch to see its phases and progress.','The current site builds static pages from JSON. Editorial tools, PostgreSQL and live offers are proposed additions.','The query splits into two paths depending on the quality of the available evidence.','Each link represents a relationship in the proposed schema. Select a table for its fields and related records.','Every node is a phase. Connections show which phases must come first. Select one for its detailed checklist.'][kind]}</p></section></>
  if(page==='explorer')return browser(false)
  if(page==='notes')return notebook()
  if(page==='settings')return settings()
  if(page==='bookmarks')return <><Title title="Bookmarks" desc="Your pinned phases, resources and playbooks."/><section className="paper">{bookmarks.length?bookmarks.map(result):blank('Use the bookmark icon on a phase or reference to save it here.')}</section></>
  if(book)return article()
  if(navref.includes(page)||page==='library')return reference()
  return overview()
 }
 const toast=feedback&&<div role="status" className="toast">{feedback}</div>
 const storageFull=status==='Storage full'
 const saveWarning=storageFull?'Storage limit reached. Export your unsaved changes, then shorten notes to resume saving.':
  status==='Unsaved'?'Changes could not be saved.':status==='Conflict'?'A newer version was saved elsewhere. Export changes, refresh, then merge your backup.':
  status==='Unavailable'?'Storage is unavailable. Changes last only for this session. Export before leaving.':''
 if(embed){
  return <div className={'embedded page-'+page} style={{'--read-scale':1+parentZoom/10}} onClick={e=>{
    if(e.defaultPrevented||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
    const a=e.target.closest('a[href^="#"]')
    if(a){e.preventDefault();go(a.getAttribute('href').slice(1))}
  }}><div ref={body} key={route} className="docbody">{view()}</div>{modal()}{toast}</div>
 }
 if(mode==='desktop'&&start)return <div className="desk-wrap" style={{'--read-scale':1+zoom/10}}>
  <Desktop {...{pages,route,go,find,status,openNote}} theme={dark} toggleTheme={()=>D(!dark)} exit={()=>switchMode('docs')}
   renderPage={(id,navigate,isActive)=><Space shared={shared} embed={id} parentZoom={zoom} isActive={isActive} navigate={navigate} offline={offline} searchTerm={term}/>}/>
  {saveWarning&&<div className="desk-warning" role="alert">{storageFull?'Storage full. Export changes and shorten notes.':'Changes may be unsaved.'} <button onClick={exportFile}>Export backup</button> <button onClick={()=>switchMode('docs')}>Review in Docs</button></div>}
  {modal()}{toast}
 </div>
 return <div style={{'--read-scale':1+zoom/10}} className={'workspace mode-'+mode+' '+(focus?'focused ':'')+((slim||focus)?'slim ':'')+(mobile?'mobile':'')}>
  {mobile&&<button aria-label="Close navigation" className="scrim" onClick={()=>M(false)}/>}
  <aside>
   <ChannelRail {...{mode,switchMode,find,dark,go}} theme={()=>D(!dark)} add={openNote}/>
   <div className="file-pane">
   <ModeTitle mode={mode} switchMode={switchMode}><Facet/></ModeTitle>
   <button className="searchbtn" onClick={find} aria-label="Search workspace"><Search/><span>Search</span><kbd>Ctrl K</kbd></button>
   {mode==='notebook'?browser(true):<Tree route={route} ps={ps} books={books} pages={pages} docs={docs} link={navItem} add={openNote}/>}
   <div className="base">{navItem('bookmarks','Bookmarks')}<a className="marketlink" href={root} target="_blank" rel="noreferrer" title="Visit Bestplorer"><ArrowUpRight/><span>Live site</span></a></div>
   </div>
  </aside>
  <div className="app">
  <header className="topbar">
   <button className="ico hidephone" aria-label="Toggle sidebar" aria-pressed={!slim&&!focus} onClick={()=>{if(focus){focusMode(false);return}L(!slim);try{localStorage.setItem('bp.sidebar',slim?'on':'off')}catch{}}}><PanelLeft/></button><button className="ico phone" aria-label="Menu" onClick={()=>M(true)}><Menu/></button>
   <DocTabs route={route} pages={pages} go={go} find={find} ready={start}/>
   {slim&&<button className="ico mode-access" title="Switch workspace mode" aria-label="Choose mode" onClick={()=>{L(false);focusMode(false)}}><LayoutDashboard/></button>}
   <button className="ico quickfind" title="Search workspace" aria-label="Find page" onClick={find}><Search/></button>
   <button className="ico sync" title={status} aria-label={status} onClick={()=>go('settings')}>{status==='Loading'||status==='Saving'?<Loader2 className="spin"/>:status==='Saved'?<CloudCheck/>:status==='Local'?<Monitor/>:<CloudOff/>}</button>
   <Preferences {...{focus,zoom,resize,swapFocus}} theme={dark} toggleTheme={()=>D(!dark)}/>
   <button className="ico railbtn" aria-label="Toggle page outline" title="Toggle page outline" aria-pressed={!hidden&&!focus} onClick={()=>{if(focus){focusMode(false);return}hide(!hidden);try{localStorage.setItem('bp.rail',hidden?'on':'off')}catch{}}}><PanelRight/></button>
   <div className="read-progress" ref={progress}/>
  </header>
  <div className="docpath"><div><a href="#overview">Bestplorer</a><ChevronRight/>{(curr||book||page==='doc'||(page==='maps'&&kind>0))&&<><a href={curr?'#roadmap':book?'#books':page==='maps'?'#maps':'#notes'}>{curr?'Roadmap':book?'Playbooks':page==='maps'?'Diagrams':'Notes'}</a><ChevronRight/></>}<span>{name}</span></div>
  <button className="ico focus-toggle" title={focus?'Exit focus mode (Esc)':'Focus mode (Shift F)'} aria-label={focus?'Exit focus mode':'Focus mode'} aria-pressed={focus} onClick={swapFocus}>{focus?<Minimize2/>:<Focus/>}</button>
  {active&&mark(current)}<button className="ico" title="Copy page link" aria-label="Copy page link" onClick={async()=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#'+route);notify('Page link copied')}catch{notify('Copy the URL from the address bar.')}}}><Link2/></button></div>
    <main ref={top} className={'docmain page-'+page+((hidden||focus)?' norail':'')}>
  {saveWarning&&<div className="notice" role="alert">{saveWarning} <button onClick={exportFile}>Export</button> {status==='Unavailable'&&signInPath&&<a href={signInPath} target="_top">Sign in again</a>} {(status==='Unsaved'||storageFull)&&<button onClick={save}>Retry</button>}</div>}
  {start?<div className="doclayout"><div className="docbody" ref={body} key={route}>{view()}</div>
  {!hidden&&!focus&&page!=='maps'&&<IndexRail key={'idx'+route} pages={pages} graph={graph} body={body} route={route} ready={start}/>}</div>:<div className="empty"><Loader2 className="spin"/>Opening workspace…</div>}
  </main></div>{modal()}
  {toast}
  <div className="printonly"><h1>Bestplorer Brain</h1>{ps.map(p=><section key={p.id}><h2>{p.id} · {p.name}</h2><p>{p.goal}</p>{p.tasks.map(t=><p key={t.id}>{s.done.includes(t.id)?'☑':'☐'} {t.t} {s.notes[t.id]}</p>)}<p>{p.evidence}</p><p>{s.notes[p.id]}</p></section>)}<p>{s.notes.journal}</p></div>
 </div>
}
