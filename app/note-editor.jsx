"use client"

import React, {useId, useMemo, useRef, useState, useLayoutEffect} from 'react'
import {Bold, Italic, Heading2, Code2, List, ListChecks, Link2, BookOpen, PenLine, Plus, Quote, Minus, ListOrdered, Milestone, CalendarDays} from 'lucide-react'

const limit = 24000
const key = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase()
const fence = /^\s*```/
const wiki = /\[\[([^\[\]\n]+)\]\]/g
const list = /^\s*([-*+]|\d+\.)\s+(?:\[([ xX])\]\s+)?(.*)$/
const commands = [
  {id:'heading', t:'Heading', icon:Heading2, before:'## '},
  {id:'checklist', t:'Checklist', icon:ListChecks, before:'- [ ] '},
  {id:'bullet', t:'Bullet list', icon:List, before:'- '},
  {id:'numbered', t:'Numbered list', icon:ListOrdered, before:'1. '},
  {id:'quote', t:'Quote', icon:Quote, before:'> '},
  {id:'code', t:'Code block', icon:Code2, before:'```\n', after:'\n```\n'},
  {id:'divider', t:'Divider', icon:Minus, before:'---\n'},
  {id:'link', t:'Link a page', icon:Link2, before:'[[', after:']]'},
  {id:'decision', t:'Decision', icon:Milestone, before:'## Decision\n\n', after:'\n\n### Rationale\n\n\n### Next steps\n- [ ] '},
  {id:'meeting', t:'Meeting notes', icon:CalendarDays, before:'## Meeting notes\n\n### Agenda\n- ', after:'\n\n### Decisions\n- \n\n### Actions\n- [ ] '}
]

function inCode(prefix) {
  const lines = prefix.split('\n')
  return lines.filter(line=>fence.test(line)).length % 2 === 1 ||
    (lines.at(-1).match(/`/g) || []).length % 2 === 1
}
function continueList(value, end) {
  const prefix = value.slice(0,end)
  const start = prefix.lastIndexOf('\n')+1
  const row = prefix.slice(start)
  const m = row.match(/^([ \t]*)([-*+]|\d{1,9}\.)[ \t]+(?:\[([ xX])\][ \t]+)?(.*)$/)
  if (!m || inCode(prefix)) return null
  if (!m[4].trim() && /^[ \t]*(?:\n|$)/.test(value.slice(end))) return [start,end,'']
  const marker = m[2].endsWith('.') ? (parseInt(m[2],10)+1)+'.' : m[2]
  return [end,end,'\n'+m[1]+marker+' '+(m[3] ? '[ ] ' : '')]
}

// Measure wrapped lines in a temporary text-only mirror of this textarea.
function placeMenu(el, menu, cursor) {
  const mirror = document.createElement('div')
  const style = getComputedStyle(el)
  for (const prop of ['font','lineHeight','letterSpacing','tabSize','padding','wordSpacing','overflowWrap','wordBreak']) {
    mirror.style[prop] = style[prop]
  }
  Object.assign(mirror.style,{position:'absolute',visibility:'hidden',pointerEvents:'none',
    whiteSpace:'pre-wrap',boxSizing:'border-box',width:el.clientWidth+'px',top:0,left:0})
  const marker = document.createElement('span')
  marker.textContent = el.value.slice(cursor) || '\u200b'
  mirror.append(el.value.slice(0,cursor),marker)
  el.parentElement.append(mirror)
  const x = marker.offsetLeft-el.scrollLeft, y = marker.offsetTop-el.scrollTop
  mirror.remove()
  const line = parseFloat(style.lineHeight) || 24
  const below = el.getBoundingClientRect().top+y+line+6
  const above = below+menu.offsetHeight > window.innerHeight-10 && below-line-12 > menu.offsetHeight
  menu.style.left = (el.offsetLeft+Math.max(0,Math.min(x,el.clientWidth-menu.offsetWidth)))+'px'
  menu.style.top = (el.offsetTop+y+(above ? -menu.offsetHeight-6 : line+6))+'px'
}
function indexPages(pages) {
  const byName = new Map()
  for (const page of pages) {
    const title = key(page.t)
    if (title) byName.set(title, byName.has(title) ? null : page)
  }
  for (const page of pages) byName.set(key(page.id), page)
  return byName
}
function target(raw) {
  const [title, ...rest] = raw.split('|')
  return [title.trim(), rest.join('|').trim() || title.trim()]
}

export function linkedIds(text, pages = []) {
  const lookup = indexPages(pages), ids = new Set()
  let code = false
  for (const line of String(text || '').split('\n')) {
    if (fence.test(line)) { code = !code; continue }
    if (code) continue
    for (const match of line.replace(/`[^`]*`/g, ' ').matchAll(wiki)) {
      const page = lookup.get(key(target(match[1])[0]))
      if (page) ids.add(page.id)
    }
  }
  return [...ids]
}

const tokens = /(`[^`]+`|\[\[[^\[\]]+\]\]|\[[^\[\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~)/g
function Reading({value, lookup, go, create, set, disabled}) {
  const lines = value.split('\n'), result = []
  function inline(text, depth = 0) {
    if (depth >= 4) return text
    return text.split(tokens).map((s, i) => {
      if (!(i % 2)) return s
      if (s.startsWith('`')) return <code key={i}>{s.slice(1,-1)}</code>
      if (s.startsWith('[[')) {
        const [title, alias] = target(s.slice(2,-2))
        const page = lookup.get(key(title))
        if (!title) return s
        if (page) return <a key={i} href={'#'+page.id} title={page.t} onClick={e=>{
          if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); go(page.id) }
        }}>{alias}</a>
        if (lookup.has(key(title))) return <span key={i} title="Use a page ID to disambiguate this title">{s}</span>
        return <button type="button" key={i} disabled={disabled || !create} className="ne-new" title={'Create page “'+title+'”'} onClick={()=>create(title)}>{alias}<Plus size={13}/></button>
      }
      if (s.startsWith('[')) {
        const split = s.indexOf('](')
        return <a key={i} href={s.slice(split+2,-1)} rel="noreferrer noopener" target="_blank">{s.slice(1,split)}</a>
      }
      if (s.startsWith('**')) return <strong key={i}>{inline(s.slice(2,-2),depth+1)}</strong>
      if (s.startsWith('~~')) return <del key={i}>{inline(s.slice(2,-2),depth+1)}</del>
      return <em key={i}>{inline(s.slice(1,-1),depth+1)}</em>
    })
  }
  function toggle(n) {
    const next = lines.slice()
    next[n] = next[n].replace(/^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])\]/, (_,start,mark)=>start+(mark===' '?'x':' ')+']')
    set(next.join('\n'))
  }
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i], start = i
    if (!row.trim()) continue
    if (fence.test(row)) {
      const block = []
      while (++i < lines.length && !fence.test(lines[i])) block.push(lines[i])
      result.push(<pre key={start}><code>{block.join('\n')}</code></pre>)
    } else if (list.test(row)) {
      const match = row.match(list), numbered = match[1].endsWith('.')
      const Tag = numbered ? 'ol' : 'ul', items = []
      for (; i < lines.length; i++) {
        const parts = lines[i].match(list), n = i
        if (!parts || parts[1].endsWith('.') !== numbered) break
        if (parts[2] === undefined) items.push(<li key={i}>{inline(parts[3])}</li>)
        else items.push(<li className="ne-check" key={i}><label>
          <input type="checkbox" checked={parts[2]!==' '} disabled={disabled} onChange={()=>toggle(n)} aria-label={parts[3]||'Checklist item'}/>
          <span>{inline(parts[3])}</span>
        </label></li>)
      }
      i--
      result.push(<Tag key={start} start={numbered ? parseInt(match[1],10) : undefined}>{items}</Tag>)
    } else if (/^#{1,6}\s/.test(row)) {
      const h = row.match(/^(#+)\s+(.*)/), Heading = 'h'+Math.min(h[1].length+1,6)
      result.push(<Heading key={i}>{inline(h[2])}</Heading>)
    } else if (/^>\s?/.test(row)) result.push(<blockquote key={i}>{inline(row.replace(/^>\s?/,''))}</blockquote>)
    else if (/^---+\s*$/.test(row)) result.push(<hr key={i}/>)
    else result.push(<p key={i}>{inline(row)}</p>)
  }
  return result.length ? result : <p className="ne-empty">Switch to Edit to start writing.</p>
}

export function NoteEditor(props) {
  return <Editor key={props.id} {...props}/>
}

function Editor({label, value='', set, pages=[], disabled=false, go, create, full=false}) {
  const area = useRef(null), options = useRef(null), listId = useId()
  const [reading, read] = useState(false)
  const [query, suggest] = useState(null)
  const [active, highlight] = useState(0)
  const lookup = useMemo(()=>indexPages(pages),[pages])
  const words = useMemo(()=>(value.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[]).length,[value])
  const needle = key(query?.phrase)
  const slash = query?.slash
  const choices = !query || disabled || reading ? [] : slash ?
    commands.filter(c=>c.id.startsWith(needle) || key(c.t).startsWith(needle)) : pages
    .filter(p=>key(p.t).includes(needle) || key(p.id).includes(needle))
    .sort((a,b)=>Number(key(b.t).startsWith(needle))-Number(key(a.t).startsWith(needle))).slice(0,5)
  const shown = choices.length > 0
  useLayoutEffect(()=>{
    const menu = options.current, el = area.current
    if (!menu || !el) return
    placeMenu(el,menu,query.start)
    const selected = menu.children[active]
    if (!selected) return
    const top = selected.offsetTop, bottom = top+selected.offsetHeight
    if (top < menu.scrollTop+5) menu.scrollTop = top-5
    if (bottom > menu.scrollTop+menu.clientHeight-5) menu.scrollTop = bottom-menu.clientHeight+5
  },[query,active,choices.length])
  function scan(el) {
    const end = el.selectionStart
    const prefix = el.value.slice(0,end)
    const m = prefix.match(/\[\[([^\n\[\]|]*)$/)
    const block = !m && prefix.match(/(?:^|\s)\/([a-z]*)$/i)
    if (end!==el.selectionEnd || (!m && !block) || inCode(prefix)) { suggest(null); return }
    if (block) suggest({start:end-block[1].length-1,end,phrase:block[1],slash:true})
    else {
      const tail = el.value.slice(end).match(/^[^\n\[\]]*\]\]/)
      suggest({start:end-m[0].length, end:end+(tail ? tail[0].length : 0), phrase:m[1]})
    }
    highlight(0)
  }
  function replace(a,b,str,left=a+str.length,right=left, show=false) {
    if(disabled) return
    const next = value.slice(0,a)+str+value.slice(b)
    if(next.length>limit) return
    suggest(null)
    set(next)
    requestAnimationFrame(()=>{
      const el=area.current
      if (!el || el.value!==next) return
      el.focus()
      el.setSelectionRange(left,right)
      if (show) scan(el)
    })
  }
  function pick(page) {
    if (slash) {
      const {start,end} = query
      const link = page.id==='link'
      const prefix = !link && value.slice(0,start).split('\n').pop().trim() ? '\n' : ''
      const before = prefix+page.before
      const cursor = start+before.length
      replace(start,end,before+(page.after || ''),cursor,cursor,link)
      return
    }
    const title = lookup.get(key(page.t))?.id===page.id && !/[\[\]|\n]/.test(page.t) ? page.t : page.id
    replace(query.start, query.end, '[['+title+']]')
  }
  function wrap(open,close='',sample='') {
    const el=area.current
    const a=el.selectionStart,b=el.selectionEnd
    const selected=value.slice(a,b)
    if (!close) {
      const begin=value.slice(0,a).lastIndexOf('\n')+1
      const block=value.slice(begin,b).split('\n').map(line=>open+line).join('\n')
      replace(begin,b,block)
    } else {
      const inner=selected||sample
      replace(a,b,open+inner+close,a+open.length,a+open.length+inner.length,open==='[[' && !inner)
    }
  }
  function keyboard(e) {
    if (e.nativeEvent.isComposing) return
    if (shown && ['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key)) {
      e.preventDefault()
      e.stopPropagation()
      if (e.key==='Escape') suggest(null)
      else if (e.key==='Enter') pick(choices[active] || choices[0])
      else highlight((active+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length)
      return
    }
    if (e.key==='Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const el = e.currentTarget
      const edit = el.selectionStart===el.selectionEnd && continueList(value,el.selectionStart)
      if (edit) {
        e.preventDefault()
        replace(...edit)
      }
      return
    }
    if ((e.metaKey || e.ctrlKey) && ['b','i'].includes(e.key.toLowerCase())) {
      e.preventDefault()
      const bold=e.key.toLowerCase()==='b'
      wrap(bold?'**':'*',bold?'**':'*',bold?'Bold':'Italic')
    }
  }
  const actions=[
    [Heading2,'Heading','## '],[Bold,'Bold','**','**','Bold'],[Italic,'Italic','*','*','Italic'],
    [List,'Bullet list','- '],[ListChecks,'Checklist','- [ ] '],[Code2,'Inline code','`','`','code'],[Link2,'Link a page','[[',']]']
  ]
  return <div className={'ne-editor'+(full?' ne-full':'')} onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) suggest(null)}}>
    <div className="ne-bar">
      <div className="ne-modes">
        <button type="button" aria-pressed={!reading} onClick={()=>{read(false); requestAnimationFrame(()=>area.current?.focus())}}><PenLine/>Edit</button>
        <button type="button" aria-pressed={reading} onClick={()=>{suggest(null);read(true)}}><BookOpen/>Read</button>
      </div>
      {!reading && <div className="ne-tools" role="group" aria-label="Markdown formatting">
        {actions.map(([Icon,name,...args])=><button type="button" key={name} title={name} aria-label={name} disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>wrap(...args)}><Icon/></button>)}
      </div>}
    </div>
    {reading ? <div className="ne-view" role="region" aria-label={label}>
      <Reading {...{value,lookup,set,go,create,disabled}}/>
    </div> : <>
      {shown && <div ref={options} id={listId} className="ne-options" role="listbox" aria-label={slash?'Insert block':'Matching pages'}>
        {choices.map((p,i)=>{
          const Icon = slash ? p.icon : Link2
          return <button key={p.id} type="button" role="option" aria-selected={i===active} id={listId+'-'+i}
            onMouseMove={()=>{if(i!==active)highlight(i)}} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(p)}><Icon/><span>{p.t}</span>
            {slash ? <small>/{p.id}</small> : !lookup.get(key(p.t)) && <small>{p.id}</small>}</button>
        })}
      </div>}
      <textarea ref={area} aria-label={label} disabled={disabled} value={value} maxLength={limit} aria-autocomplete="list"
        aria-controls={shown?listId:undefined} aria-activedescendant={shown?listId+'-'+active:undefined}
        placeholder="Write a note, type / for blocks or [[ to link a page…"
        onScroll={e=>{if (options.current) placeMenu(e.currentTarget,options.current,query.start)}}
        onChange={e=>{set(e.target.value.slice(0,limit)); scan(e.target)}} onKeyDown={keyboard} onClick={e=>scan(e.target)}
        onKeyUp={e=>{if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) scan(e.target)}}/>
      <div className="ne-footer"><span>{shown ? '↑ ↓ Navigate · Enter to insert · Esc to close' :
        query && !slash && needle ? 'Finish with ]] and open Read to create the page.' : '/ Blocks · [[Page title]]'}</span>
        <span>{words.toLocaleString('en-GB')} {words===1?'word':'words'} · {value.length.toLocaleString('en-GB')} / 24,000</span></div>
    </>}
  </div>
}
