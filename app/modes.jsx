import React,{useEffect,useState,useRef} from 'react'
import {BookOpen,ChevronDown,Check,FolderOpen,Plus,Search,Monitor,Command,Settings2,Moon,Sun,Network,PanelsTopLeft,SquarePen,NotebookPen,Files,PanelLeftClose} from 'lucide-react'

export const modes=[
 ['docs','Docs','Handbook, roadmap and guides',BookOpen],
 ['notebook','Notebook','Files, folders and linked notes',FolderOpen],
 ['desktop','Desktop','Tools in movable windows',Monitor]
]

export function ChannelRail({mode,switchMode,add,find,dark,theme,go}){
 return <div className="channels" role="navigation" aria-label="Workspace modes">
  {modes.map(([id,name,desc,Icon])=><button key={id} aria-current={id===mode?'true':undefined} aria-label={name+' mode'} data-label={name} title={name+' · '+desc} onClick={()=>switchMode(id)}><Icon/></button>)}
  <span/>
  <button aria-label="New note" data-label="New note" title="New note" onClick={()=>add()}><SquarePen/></button>
  <button aria-label="Open diagrams" data-label="Diagrams" title="Diagrams" onClick={()=>go('maps')}><Network/></button>
  <button aria-label="Find a page" data-label="Search" title="Search (Ctrl K)" onClick={find}><Search/></button>
  <div className="push"/>
  <button title={dark?'Light mode':'Dark mode'} data-label={dark?'Light':'Dark'} aria-label="Toggle theme" onClick={theme}>{dark?<Sun/>:<Moon/>}</button>
  <button title="Settings" data-label="Settings" aria-label="Open settings" onClick={()=>go('settings')}><Settings2/></button>
 </div>
}
export function ModeTitle({mode,switchMode,children}){
 const [open,show]=useState(false),box=useRef()
 useEffect(()=>{
  if(!open)return
  const outside=e=>{if(!box.current?.contains(e.target))show(false)}
  const close=e=>{if(e.key==='Escape'){show(false);box.current.querySelector('button').focus()}}
  document.addEventListener('pointerdown',outside);document.addEventListener('focusin',outside);document.addEventListener('keydown',close)
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);document.removeEventListener('keydown',close)}
 },[open])
 return <div className="mode-brand" ref={box}>
  <button onClick={()=>show(!open)} aria-label="Switch workspace mode" aria-expanded={open} className="brand">{children}<div>Bestplorer <em>Brain</em><small>{modes.find(x=>x[0]===mode)?.[1]||'Docs'}</small></div><ChevronDown/></button>
  {open&&<div className="mode-menu">{modes.map(([id,name,desc,Icon])=><button key={id} aria-pressed={mode===id} onClick={()=>{show(false);switchMode(id)}}><Icon/><div>{name}<small>{desc}</small></div>{id===mode&&<Check/>}</button>)}</div>}
 </div>
}

