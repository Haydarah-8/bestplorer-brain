"use client"

import React,{useEffect,useRef,useState} from 'react'
import {AppWindow, BookOpen, Bookmark, Boxes, BrainCircuit, ChevronDown, CloudCheck, CloudOff, Code2, Columns2, Database, FileText, FlaskConical, FolderOpen, Globe, LayoutGrid, Layers3, Library, ListChecks, Minus, Moon, Network, NotebookPen, PanelsTopLeft, Plus, Route, Search, Settings2, ShieldCheck, Square, SquarePen, Sun, X, Copy, Monitor} from 'lucide-react'

const icons={overview:PanelsTopLeft, roadmap:Route, tasks:ListChecks, explorer:FolderOpen, notes:NotebookPen, maps:Network, stack:Layers3, schema:Database, queries:FlaskConical, books:BookOpen, library:Library, settings:Settings2, risks:ShieldCheck, setup:Code2, files:Boxes, refs:Globe, bookmarks:Bookmark,phase:Route,doc:FileText}
const storage='bestplorer.desktop.windows.v1'
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const current=windows=>windows.slice().reverse().find(w=>!w.min)
const norm=id=>id==='maps/0'?'maps':id
const safe=id=>typeof id==='string'&&/^[\w./-]{1,110}$/.test(id)
const lift=(list,w)=>[...list.filter(x=>x.key!==w.key),{...w,min:false}]
const initial={w:1120,h:660}

function bounds(r,{w,h}){
 const width=clamp(r.w,Math.min(w,335),w),height=clamp(r.h,Math.min(h,205),h)
 return {x:clamp(r.x,0,w-width),y:clamp(r.y,0,h-height),w:width,h:height}
}
function rectangle(win,area){
 const {w,h}=area
 if(w<700||win.mode==='max')return {x:0,y:0,w,h}
 if(win.mode==='left'||win.mode==='right')return {x:win.mode==='left'?0:Math.ceil(w/2)+2,y:0,w:Math.floor(w/2)-2,h}
 return bounds(win,area)
}
function restore(pages){
 try{
   const seen=new Set(), stored=JSON.parse(localStorage.getItem(storage))
   if(!Array.isArray(stored))return []
   return stored.slice(-25).flatMap(({id,mode,min,x,y,w,h},i)=>{
     if(!safe(id)||seen.has(id)||(!pages.some(p=>p.id===id)&&!/^maps\/[0-4]$/.test(id)))return []
     if(![x,y,w,h].every(Number.isFinite))return []
     seen.add(id)
     return [{key:'saved'+i,id,x,y,w,h,min:min===true,mode:['max','left','right'].includes(mode)?mode:''}]
   })
 }catch{return []}
}

// A small contour study of a mountain lake. The upper-right peak stays clear of the first window.
const Landscape=React.memo(function Landscape(){
 const grain=React.useId().replace(/[^a-zA-Z0-9]/g,'')
 const ridge='M-40 407 Q36 351 121 390 T314 437 Q460 438 511 375 T700 404 Q845 481 944 353 T1104 257 Q1167 276 1213 203 T1362 163 Q1450 143 1490 51'
 const coast='M-40 245 Q69 232 174 399 T441 518 Q636 500 700 577 T997 631 Q1082 618 1168 545 T1365 458 Q1421 467 1480 428'
 return <svg className="bd-land" aria-hidden="true" viewBox="0 0 1440 870" preserveAspectRatio="none">
   <defs>
     <linearGradient id={grain+'sky'} x2="0" y2="1"><stop stopColor="var(--sky)"/><stop offset=".67" stopColor="var(--haze)"/><stop offset="1" stopColor="var(--lake)"/></linearGradient>
     <pattern id={grain+'graticule'} width="120" height="110" patternUnits="userSpaceOnUse">
       <path d="M56 55h8m-4 -4v8" fill="none" stroke="currentColor" strokeWidth=".85"/>
     </pattern>
   </defs>
   <rect width="1440" height="870" fill={'url(#'+grain+'sky)'}/>
   <path d={ridge+' V900 H-40Z'} fill="var(--lake)" opacity=".55"/>
   <path d={coast+' V900 H-40Z'} fill="var(--hill)" opacity=".42"/>
   <g fill="none" stroke="var(--contour)" strokeWidth=".8">
     {Array.from({length:40},(_,i)=><path key={i} d={ridge} opacity={i%5?.25:.5} transform={'translate('+Math.round(Math.sin(i/6)*20)+' '+i*8+')'}/>)}
     {Array.from({length:38},(_,i)=><path key={i} d={coast} opacity={i%5?.26:.52} transform={'translate('+Math.round(Math.sin(i/5)*20)+' '+i*11+')'}/>)}
     <path d="M-30 799Q102 793 185 675 T537 594 T937 396 Q1146 346 1170 238 T1480 95" strokeWidth="1.6" strokeDasharray="6 6" opacity=".74"/>
     <circle cx="1170" cy="238" r="9"/><circle cx="1170" cy="238" r="3" fill="var(--contour)"/>
   </g>
   <rect width="1440" height="870" fill={'url(#'+grain+'graticule)'} opacity=".21"/>
 </svg>
})

function Clock(){
 const [now,set]=useState(null)
 useEffect(()=>{set(new Date());const timer=setInterval(()=>set(new Date()),15000);return()=>clearInterval(timer)},[])
 return now&&<time dateTime={now.toISOString()}><span>{now.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</span> {now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</time>
}

// Moving the frame should not re-render a whole project document.
const Page=React.memo(function Page({id,frame,renderPage,openRef,active}){
 return renderPage(id,to=>openRef.current(to,frame),active)
})

export function Desktop({pages,route,go,renderPage,exit,find,theme,toggleTheme,status,openNote}){
 const [wins,setWins]=useState([]), [area,resize]=useState(initial),[menu,show]=useState(''),[snap,preview]=useState('')
 const [ready,start]=useState(false),[query,search]=useState('')
 const surface=useRef(),drag=useRef(),next=useRef(0),openRef=useRef()
 const top=current(wins), mobile=area.w<700
 const gridCols=Math.max(1,Math.floor(area.w/339)),gridRows=Math.max(1,Math.floor(area.h/209))
 const visible=wins.filter(w=>!w.min)
 const capacity=gridCols*gridRows
 const dark=theme===true||theme==='dark'
 const info=id=>pages.find(p=>p.id===id)||pages.find(p=>p.id===id.split('/')[0])||{t:id}
 const title=id=>id.startsWith('doc/')&&info(id).t===id?'Unavailable note':info(id).t
 const icon=id=>icons[id.split('/')[0]]||FileText
 const programs=['overview','explorer','tasks','notes','maps','roadmap','files'].filter(id=>pages.some(p=>p.id===id))
 const pinned=programs.slice(0,5)
 const closeMenu=()=>{show('');search('')}
 function navigate(id,key,updateURL=true){
   if(!safe(id))return
   closeMenu()
   const uid=++next.current
   setWins(list=>{
     const found=list.find(w=>norm(w.id)===norm(id))||list.find(w=>w.key===key)
     if(found)return lift(list,{...found,id})
     const n=list.length%6, w=Math.min(895,Math.round(area.w*.72)),h=Math.min(820,Math.round(area.h*.91))
     const frame={key:uid,id,mode:'',x:Math.max(116,(area.w-w)/2)+n*23,y:(area.h-h)/2+n*23,w,h}
     return lift(list,frame)
   })
   if(updateURL&&id!==route)go(id)
 }
 openRef.current=navigate
 useEffect(()=>{
   const node=surface.current
   const observe=()=>resize({w:node.clientWidth,h:node.clientHeight})
   const observer=new ResizeObserver(observe)
   observer.observe(node);observe()
   setWins(restore(pages));start(true)
   const launch=e=>openRef.current(e.detail,undefined,false)
   window.addEventListener('bpdesk:open',launch)
   return()=>{observer.disconnect();window.removeEventListener('bpdesk:open',launch)}
 },[])
 useEffect(()=>{if(ready)openRef.current(route||'overview',undefined,false)},[ready,route])
 useEffect(()=>{
   if(!ready||drag.current)return
   try{localStorage.setItem(storage,JSON.stringify(wins.map(({id,x,y,w,h,min,mode})=>({id,x,y,w,h,min,mode}))))}catch{}
 },[wins,ready])
 const focus=w=>{
   if(top?.key===w.key)return
   setWins(list=>lift(list,w));if(route!==w.id)go(w.id)
 }
 function hide(w,remove=false){
   const list=remove?wins.filter(x=>x.key!==w.key):wins.map(x=>x.key===w.key?{...x,min:true}:x)
   setWins(list)
   const active=current(list)
   if(active&&route!==active.id)go(active.id)
 }
 const patch=(key,changes)=>setWins(list=>list.map(w=>w.key===key?{...w,...changes}:w))
 function arrange(w,mode){closeMenu();if(!w)return;focus(w);patch(w.key,{mode})}
 function tile(){
   closeMenu()
   const shown=visible.slice(-capacity)
   if(shown.length<2)return
   const cols=clamp(Math.ceil(Math.sqrt(shown.length*area.w/area.h*.65)),Math.ceil(shown.length/gridRows),Math.min(shown.length,gridCols))
   const rows=Math.ceil(shown.length/cols)
   const w=Math.floor(area.w/cols),h=Math.floor(area.h/rows)
   setWins(wins.map(win=>{
     const i=shown.indexOf(win)
     return i<0?{...win,min:true}:{...win,x:(i%cols)*w,y:Math.floor(i/cols)*h,w:w-4,h:h-4,mode:''}
   }))
 }
 function begin(e,win,edge=''){
   if(mobile||e.button!==0||e.target.closest('button'))return
   const r=rectangle(win,area),node=surface.current.getBoundingClientRect()
   drag.current={win,edge,r,node,x:e.clientX,y:e.clientY}
   e.currentTarget.setPointerCapture(e.pointerId)
 }
 function move(e){
   const d=drag.current
   if(!d)return
   const {win,edge,r,node}=d
   const dx=e.clientX-d.x,dy=e.clientY-d.y
   if(!d.moved&&Math.abs(dx)+Math.abs(dy)<4)return
   d.moved=true
   let {x,y,w,h}=r
   if(!edge){
     if(win.mode){
       const normal=bounds(win,area)
       w=normal.w;h=normal.h
       x=e.clientX-node.left-(d.x-node.left-r.x)/r.w*w
       y=e.clientY-node.top-17
     }else{x+=dx;y+=dy}
     d.snap=e.clientY-node.top<12?'max':e.clientX-node.left<14?'left':node.right-e.clientX<14?'right':''
     preview(d.snap)
   }else{
     if(edge.includes('e'))w+=dx
     if(edge.includes('s'))h+=dy
     if(edge.includes('w')){x=clamp(x+dx,0,x+w-335);w=r.w+r.x-x}
     if(edge.includes('n')){y=clamp(y+dy,0,y+h-205);h=r.h+r.y-y}
     w=Math.min(w,area.w-x);h=Math.min(h,area.h-y)
   }
   patch(win.key,{...bounds({x,y,w,h},area),mode:''})
 }
 function end(cancel=false){
   const d=drag.current
   if(!d)return
   drag.current=null;preview('')
   if(d.moved)patch(d.win.key,cancel?d.win:{mode:d.snap||''})
 }
 useEffect(()=>{
   const key=e=>{
     if(e.defaultPrevented||document.querySelector('dialog[open],.dg-full'))return
     if(e.key==='Escape'){
       if(menu)closeMenu()
       else if(drag.current)end(true)
       else if(top?.mode)arrange(top,'')
     }
     if(e.altKey&&e.shiftKey&&!mobile&&top&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
       e.preventDefault()
       arrange(top,({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'max',ArrowDown:''})[e.key])
     }
   }
   window.addEventListener('keydown',key)
   return()=>window.removeEventListener('keydown',key)
 })
 const btn=(Icon,label,action,cls='')=><button type="button" className={cls} aria-label={label} title={label} onClick={action}><Icon/></button>
 const switchMenu=name=>{search('');show(menu===name?'':name)}
 const popAction=fn=>()=>{closeMenu();fn()}
 const shortcuts=programs.filter(id=>id!=='overview')
 const dock=[...pinned,...wins.map(w=>w.id).filter(id=>!pinned.includes(norm(id)))]
 const filtered=pages.filter(p=>p.t.toLowerCase().includes(query.trim().toLowerCase()))
 const renderIcon=(id,shortcut=false)=>{
   const Icon=icon(id),w=wins.find(x=>norm(x.id)===norm(id)),active=w&&w.key===top?.key
   return <button type="button" key={id} aria-label={title(id)} title={title(id)} data-open={!!w} data-active={!!active}
     onClick={()=>active&&!shortcut?hide(w):navigate(w?.id||id)}><Icon/>{shortcut&&<span>{title(id)}</span>}</button>
 }
 const position=r=>({left:r.x,top:r.y,width:r.w,height:r.h})
 return <div className="bpdesk" onPointerDown={e=>{if(menu&&!e.target.closest('.bd-pop,[data-menu]'))closeMenu()}}>
   <Landscape/>
   <div className="bd-menubar">
     <button type="button" className="bd-logo" data-menu="" onClick={()=>switchMenu('apps')} aria-expanded={menu==='apps'}><BrainCircuit/>Bestplorer <span>Brain</span><ChevronDown/></button>
     <button type="button" data-menu="" onClick={()=>switchMenu('windows')} aria-expanded={menu==='windows'}>Windows<ChevronDown/></button>
     <button type="button" onClick={exit}><BookOpen/>Docs</button>
     <div className="bd-status">{status&&<>{status==='Saved'?<CloudCheck/>:['Unsaved','Unavailable','Conflict'].includes(status)?<CloudOff/>:null}{status}</>}</div>
     {btn(Search,'Find a page',find)}{btn(dark?Sun:Moon,dark?'Light mode':'Dark mode',toggleTheme)}
     <Clock/>
   </div>
   <div className="bd-surface" ref={surface} onPointerMove={move} onPointerUp={()=>end()} onPointerCancel={()=>end(true)} onLostPointerCapture={()=>end()}>
     <div className="bd-icons">{shortcuts.map(id=>renderIcon(id,true))}</div>
     {wins.slice().sort((a,b)=>String(a.key).localeCompare(String(b.key))).map(w=>{
       const active=w.key===top?.key,r=rectangle(w,area),Icon=icon(w.id),name=title(w.id)
       return <section key={w.key} hidden={w.min||mobile&&!active} className="bd-window" role="region" aria-label={name} data-front={active}
         style={{...position(r),zIndex:wins.indexOf(w)+1}} onPointerDownCapture={e=>{if(!e.target.closest('.bd-buttons'))focus(w)}} onFocusCapture={e=>{if(!e.target.closest('.bd-buttons'))focus(w)}}>
         <div className="bd-caption" onPointerDown={e=>begin(e,w)} onDoubleClick={e=>{if(!mobile&&!e.target.closest('button'))arrange(w,w.mode==='max'?'':'max')}}>
           <Icon/><strong>{name}</strong>
           <div className="bd-buttons">
             {btn(Minus,'Minimise '+name,()=>hide(w))}
             {!mobile&&btn(w.mode==='max'?Copy:Square,(w.mode==='max'?'Restore ':'Maximise ')+name,()=>arrange(w,w.mode==='max'?'':'max'))}
             {btn(X,'Close '+name,()=>hide(w,true),'bd-close')}
           </div>
         </div>
         <div className={'bd-body page-'+w.id.split('/')[0]} key={w.id}><Page id={w.id} frame={w.key} renderPage={renderPage} openRef={openRef} active={active}/></div>
         {!mobile&&!w.mode&&['e','w','n','s','ne','nw','se','sw'].map(edge=><div key={edge} className={'bd-resize bd-'+edge} onPointerDown={e=>begin(e,w,edge)}/>)}
       </section>
     })}
     {snap&&<div className="bd-preview" style={position(rectangle({mode:snap},area))}/>}
   </div>
   <div className="bd-dock">
     <button type="button" data-menu="" className="bd-launch" title="All pages" aria-label="All pages" aria-expanded={menu==='dock'} onClick={()=>switchMenu('dock')}><LayoutGrid/></button>
     <div className="bd-running">{dock.map(id=>renderIcon(id))}</div>
     {btn(SquarePen,'New note',()=>openNote())}
     {btn(Monitor,'Show desktop',()=>setWins(wins.map(w=>({...w,min:true}))))}
   </div>
   {(menu==='apps'||menu==='dock')&&<div className={'bd-pop bd-apps'+(menu==='dock'?' bd-above':'')} role="dialog" aria-label="All pages">
     <label><Search/><input autoFocus aria-label="Filter pages" value={query} placeholder="Find an app or page" onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&filtered[0])navigate(filtered[0].id)}}/></label>
     <div className="bd-results">{filtered.map(({id,t})=>{const Icon=icon(id);return <button type="button" key={id} onClick={()=>navigate(id)}><Icon/>{t}</button>})}
     {!filtered.length&&<p>No pages found</p>}</div>
     <div className="bd-actions">
       <button type="button" onClick={popAction(openNote)}><Plus/>New note</button>
       <button type="button" onClick={popAction(()=>window.dispatchEvent(new CustomEvent('bp-mode',{detail:'notebook'})))}><NotebookPen/>Notebook mode</button>
     </div>
   </div>}
   {menu==='windows'&&<div className="bd-pop bd-arrange" role="dialog" aria-label="Windows">
     {!mobile&&top&&<>
       <button type="button" onClick={()=>arrange(top,'left')}><Columns2/>Snap left<kbd>Alt Shift ←</kbd></button>
       <button type="button" onClick={()=>arrange(top,'right')}><Columns2/>Snap right<kbd>Alt Shift →</kbd></button>
       <button type="button" onClick={()=>arrange(top,'')}><AppWindow/>Restore size</button>
       <button type="button" disabled={Math.min(capacity,visible.length)<2} onClick={tile}><LayoutGrid/>{capacity<visible.length?'Tile last '+capacity+' windows':'Tile windows'}</button>
     </>}
     <button type="button" onClick={popAction(()=>setWins(wins.map(w=>({...w,min:true}))))}><Monitor/>Show desktop</button>
     {wins.length>0&&<div className="bd-results">{wins.slice().reverse().map(w=>{const Icon=icon(w.id);return <button type="button" key={w.key} onClick={()=>navigate(w.id)}><Icon/>{title(w.id)}{w.min&&<Minus/>}</button>})}</div>}
   </div>}
 </div>
}
