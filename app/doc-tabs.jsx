"use client"
import React, {useEffect, useRef, useState} from 'react'
import {
  LayoutDashboard, Route, Network, NotebookPen, Database, Layers3, FileText,
  BookOpen, ListChecks, FlaskConical, Settings2, Bookmark, Plus, X, Check,
  History, PanelsTopLeft, ChevronDown, PenLine, FolderPlus, Combine
} from 'lucide-react'

const key = 'bp.brain.tabs.1'
const icons = {overview:LayoutDashboard, roadmap:Route, maps:Network, tasks:ListChecks,
  notes:NotebookPen, schema:Database, stack:Layers3, queries:FlaskConical,
  books:BookOpen, book:BookOpen, settings:Settings2, bookmarks:Bookmark}
const normal = id => /^maps\/[0-4]$/.test(id) ? 'maps' : id
const same = (a,b) => normal(a) === normal(b)
const initial = () => ({current:0, groups:[
  {name:'Workspace', tabs:['overview','roadmap','maps'], active:'overview', closed:[]}
]})
function unique(ids) {
  const seen = new Set()
  return ids.filter(id => {
    if (seen.has(normal(id))) return false
    seen.add(normal(id))
    return true
  })
}
function read(raw, valid) {
  const data = JSON.parse(raw || 'null')
  if (!Array.isArray(data?.groups)) return initial()
  const groups = []
  for (const g of data.groups) {
    if (typeof g?.name !== 'string' || !g.name.trim() || !Array.isArray(g.tabs)) continue
    const tabs = unique(g.tabs.filter(valid))
    if (!tabs.length) tabs.push('overview')
    const active = tabs.find(id => same(id, g.active)) || tabs[0]
    const recent = Array.isArray(g.closed) ? g.closed : []
    const closed = unique(recent.filter(id => valid(id) && !tabs.some(t=>same(t,id))))
    groups.push({name:g.name.trim().slice(0,40), tabs, active, closed})
  }
  if (!groups.length) return initial()
  return {groups,current:Number.isInteger(data.current) && groups[data.current] ? data.current : 0}
}
function visit(g,id) {
  const tabs = g.tabs.some(t=>same(t,id)) ? g.tabs.map(t=>same(t,id) ? id : t) : [...g.tabs,id]
  return {...g,tabs,active:id,closed:g.closed.filter(t=>!same(t,id))}
}
function replaceGroup(data,g) {
  return {...data,groups:data.groups.map((v,i)=>i === data.current ? g : v)}
}
export function DocTabs({route,pages,go,find,ready}) {
  const [data,setData] = useState(initial)
  const [mode,show] = useState('')
  const [name,setName] = useState('')
  const [volatile,warn] = useState(false)
  const loaded = useRef(false), strip = useRef(null), menu = useRef(null), trigger = useRef(null)
  const titles = new Map(pages.map(p=>[p.id,p.t]))
  const valid = id => typeof id === 'string' && titles.has(normal(id))
  const title = id => titles.get(normal(id)) || id
  const group = data.groups[data.current]

  // Keep navigation state separate from notes, task progress and server sync.
  useEffect(()=>{
    if (!ready || !pages.length) return
    if (!loaded.current) {
      loaded.current = true
      let state = initial()
      try { state = read(localStorage.getItem(key),valid) } catch { warn(true) }
      const saved = state.groups[state.current]
      const hash = location.hash.slice(1)
      const id = valid(hash) ? hash : !hash ? saved.active : 'overview'
      setData(replaceGroup(state,visit(saved,id)))
      if (!hash && id !== route) go(id)
      return
    }
    show('')
    setData(previous=>{
      // A note can be moved to Trash from the side pane, or in a different tab.
      const stale = previous.groups.some(g=>g.tabs.some(id=>!valid(id)) || g.closed.some(id=>!valid(id)))
      const state = stale ? read(JSON.stringify(previous),valid) : previous
      const current = state.groups[state.current]
      return !valid(route) || current.active === route ? state : replaceGroup(state,visit(current,route))
    })
  },[ready,route,pages.map(p=>p.id).join('|')])

  useEffect(()=>{
    if (!ready || !loaded.current) return
    // Never write the initial render over a saved session while hydrating.
    if (data === first.current) return
    try { localStorage.setItem(key,JSON.stringify(data)) } catch { warn(true) }
  },[data,ready])
  const first = useRef(data)
  // Refresh tab groups on focus while keeping each browser tab on its own page.
  useEffect(()=>{
    if (!ready) return
    const sync=()=>{
      try {
        const state=read(localStorage.getItem(key),valid)
        const at=state.groups.findIndex(g=>g.name===group.name)
        if(at<0||!valid(route))return
        state.current=at
        const restored=replaceGroup(state,visit(state.groups[at],route))
        if(JSON.stringify(restored)!==JSON.stringify(data)) setData(restored)
      } catch { warn(true) }
    }
    window.addEventListener('focus',sync)
    return ()=>window.removeEventListener('focus',sync)
  },[ready,route,data,pages.length])

  useEffect(()=>{
    const el = strip.current
    const reveal = ()=>{
      const tab = el.querySelector('[aria-current="page"]')?.parentElement
      if (!tab) return
      const box = tab.getBoundingClientRect(), edge = el.getBoundingClientRect()
      if (box.left < edge.left) el.scrollLeft += box.left-edge.left
      else if (box.right > edge.right) el.scrollLeft += box.right-edge.right
    }
    reveal()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(reveal) : null
    observer?.observe(el)
    return ()=>observer?.disconnect()
  },[data])
  useEffect(()=>{
    if (!mode) return
    const outside = e=>{
      if (!menu.current?.contains(e.target) && !trigger.current?.contains(e.target)) show('')
    }
    const escape = e=>{
      if (e.key === 'Escape') dismiss()
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape)
    }
  },[mode])
  function dismiss() { show(''); trigger.current?.focus({preventScroll:true}) }
  function switchTo(next) {
    const id = next.groups[next.current].active
    setData(next)
    if (mode) dismiss()
    if (id !== route) go(id)
  }
  function open(id) { switchTo(replaceGroup(data,visit(group,id))) }
  function close(id) {
    if (group.tabs.length === 1 && id === 'overview') return
    const index = group.tabs.indexOf(id)
    const tabs = group.tabs.filter(t=>t!==id)
    if (!tabs.length) tabs.push('overview')
    const active = id === group.active ? tabs[Math.min(index,tabs.length-1)] : group.active
    const closed = unique([id,...group.closed]).filter(t=>!same(t,active))
    switchTo(replaceGroup(data,{...group,tabs,active,closed}))
    requestAnimationFrame(()=>strip.current?.querySelector('[aria-current="page"]')?.focus({preventScroll:true}))
  }
  function onKeys(e,id,index) {
    const n = group.tabs.length
    const at = {ArrowLeft:(index+n-1)%n,ArrowRight:(index+1)%n,Home:0,End:n-1}[e.key]
    if (e.key==='Delete') { e.preventDefault(); close(id) }
    if (typeof at === 'number') {
      e.preventDefault()
      strip.current.querySelectorAll('.bdt-open')[at]?.focus()
    }
  }
  const duplicate = data.groups.some((g,i)=>(mode!=='rename'||i!==data.current) &&
    g.name.toLowerCase()===name.trim().toLowerCase())
  function submit(e) {
    e.preventDefault()
    if (!name.trim() || duplicate) return
    if (mode==='rename') switchTo(replaceGroup(data,{...group,name:name.trim()}))
    else switchTo({current:data.groups.length,groups:[...data.groups,
      {name:name.trim(),active:group.active,tabs:[group.active],closed:[]}]})
  }
  function merge() {
    const groups = data.groups.filter((_,i)=>i!==data.current)
    const target = groups[0]
    const tabs = unique([...target.tabs,...group.tabs])
    const closed = unique([...group.closed,...target.closed]).filter(id=>!tabs.some(t=>same(t,id)))
    groups[0] = visit({...target,tabs,closed},group.active)
    switchTo({groups,current:0})
  }
  return <div className="bdt-root">
    <div ref={strip} className="bdt-strip" role="navigation" aria-label="Open pages">
      {group.tabs.map((id,i)=>{
        const Icon = icons[id.split('/')[0]] || FileText
        const active = id===group.active
        return <div key={normal(id)} className={'bdt-tab'+(active?' bdt-active':'')}>
          <a className="bdt-open" href={'#'+id} title={title(id)} aria-current={active?'page':undefined}
            onKeyDown={e=>onKeys(e,id,i)}
            onAuxClick={e=>{if(e.button===1){e.preventDefault();close(id)}}}
            onClick={e=>{
              if (e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return
              e.preventDefault();open(id)
            }}>
            <Icon aria-hidden="true"/><span>{title(id)}</span>
          </a>
          {(group.tabs.length>1||id!=='overview') &&
            <button className="bdt-close" title={'Close '+title(id)} aria-label={'Close '+title(id)}
              onClick={()=>close(id)}><X aria-hidden="true"/></button>}
        </div>
      })}
    </div>
    <button className="bdt-add" disabled={!ready} onClick={()=>find()} title="Open a page" aria-label="Open a page"><Plus/></button>
    <button className="bdt-trigger" disabled={!ready} ref={trigger} title={'Tab groups · '+group.name}
      aria-expanded={!!mode} aria-label={'Tab groups · '+group.name} onClick={()=>show(mode?'':'groups')}>
      <PanelsTopLeft/><span>{group.name}</span><ChevronDown/>
    </button>
    {mode && <div className="bdt-menu" ref={menu} role="region" aria-label="Manage tab groups">
      {mode==='groups' ? <>
        <div className="bdt-caption">Tab groups</div>
        {data.groups.map((g,i)=><button key={i} aria-pressed={i===data.current} onClick={()=>switchTo({...data,current:i})}>
          <PanelsTopLeft/><span>{g.name}</span><small>{g.tabs.length}</small>{i===data.current&&<Check/>}
        </button>)}
        <div className="bdt-divider"/>
        <button onClick={()=>{setName('');show('create')}}><FolderPlus/>New group</button>
        <button onClick={()=>{setName(group.name);show('rename')}}><PenLine/>Rename group</button>
        {data.current!==0&&<button onClick={()=>show('merge')}><Combine/>Merge into {data.groups[0].name}</button>}
        <div className="bdt-divider"/>
        <div className="bdt-caption">Recently closed</div>
        {!group.closed.length&&<div className="bdt-message">No closed tabs in this group.</div>}
        {group.closed.map(id=><button key={id} title={'Reopen '+title(id)} onClick={()=>open(id)}>
          <History/><span>{title(id)}</span>
        </button>)}
      </> : mode==='merge' ? <>
        <div className="bdt-message">Move the tabs and history from <strong>{group.name}</strong> into <strong>{data.groups[0].name}</strong> and remove this group?</div>
        <div className="bdt-actions"><button onClick={()=>show('groups')}>Cancel</button><button onClick={merge}>Merge groups</button></div>
      </> : <form onSubmit={submit}>
        <label>{mode==='rename'?'Rename group':'New group'}
          <input autoFocus value={name} maxLength={40} placeholder="Group name" onChange={e=>setName(e.target.value)}/>
        </label>
        {duplicate&&<div className="bdt-message" role="alert">That group name is taken.</div>}
        {mode==='create'&&<div className="bdt-message">Starts with the current page.</div>}
        <div className="bdt-actions"><button type="button" onClick={()=>show('groups')}>Cancel</button>
          <button type="submit" disabled={!name.trim()||duplicate}>{mode==='rename'?'Save':'Create group'}</button></div>
      </form>}
      {volatile&&<div className="bdt-message" role="status">Tab changes are available in this session only.</div>}
    </div>}
  </div>
}
