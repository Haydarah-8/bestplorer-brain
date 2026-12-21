import React,{useEffect,useState,useRef} from 'react'
import {ArrowRight,ArrowUpRight,Check,Code2,Expand,FileText,Focus,Layers,Minus,Moon,Network,Plus,Route,Search,SlidersHorizontal,Sun,Terminal,Type,X,Box,Store,GitBranch,ArrowLeft} from 'lucide-react'

export function Preferences({focus,zoom,theme,swapFocus,resize,toggleTheme}){
 const [opened,show]=useState(false),ref=useRef(null)
 useEffect(()=>{
  if(!opened)return
  function outside(e){if(!ref.current?.contains(e.target))show(false)}
  function esc(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();show(false);ref.current?.firstElementChild?.focus()}}
  document.addEventListener('pointerdown',outside);document.addEventListener('focusin',outside);document.addEventListener('keydown',esc,true)
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);document.removeEventListener('keydown',esc,true)}
 },[opened])
 return <div className="rp" ref={ref}>
  <button className="ico" aria-label="Reading options" title="Reading options" aria-expanded={opened} onClick={()=>show(!opened)}><SlidersHorizontal/></button>
  {opened&&<section aria-label="Reading options" className="rp-menu">
    <div className="rp-size"><Type/><span>Text size</span><button title="Smaller text" aria-label="Smaller text" onClick={()=>resize(zoom-1)} disabled={zoom<=-1}><Minus/></button>
      <button className="rp-reset" title="Reset text size" onClick={()=>resize(0)}>{100+10*zoom}%</button>
      <button title="Larger text" aria-label="Larger text" onClick={()=>resize(zoom+1)} disabled={zoom>=3}><Plus/></button></div>
    <button onClick={()=>{show(false);swapFocus()}}><Focus/>{focus?'Exit focus mode':'Focus mode'}<kbd>Shift F</kbd></button>
    <button onClick={toggleTheme}>{theme?<Sun/>:<Moon/>}{theme?'Light mode':'Dark mode'}</button>
   </section>}
 </div>
}

// A line drawing of a landscape with the same page colour behind every ridge.
function elevation(x,d){
 const hill=(cx,cz,w,h,a)=>a*Math.exp(-Math.pow((x-cx)/w,2)-Math.pow((d-cz)/h,2))
 return hill(163,0.45,48,0.34,77)+hill(97,0.66,38,0.26,29)+hill(238,0.26,52,0.34,34)+hill(196,0.22,25,0.19,18)+hill(41,0.37,31,0.25,18)+Math.sin(x/21+4*d)*3+Math.cos(x/15-5*d)*2
}
function xy(x,d){return [x+(d-.5)*69,76+70*d-elevation(x,d)]}
const contours=Array.from({length:37},(_,i)=>{
 const d=i/36
 const points=Array.from({length:115},(_,j)=>xy(-42+3*j,d).map(n=>n.toFixed(1)).join(' ')).join(' L')
 return 'M'+points+' L330 184 L-60 184Z'
})
const peak=xy(163,.43)
function Terrain(){
 return <a href="#maps" aria-label="Explore project diagrams" title="Explore project diagrams" className="terrain">
   <svg viewBox="0 0 278 165" aria-hidden="true" fill="none">
    <defs><linearGradient id="contour-color"><stop stopColor="var(--faint)" stopOpacity=".35"/><stop offset=".5" stopColor="var(--brand)" stopOpacity=".67"/><stop offset="1" stopColor="var(--brand)" stopOpacity=".3"/></linearGradient></defs>
    {contours.map((p,i)=><path key={i} d={p} fill="var(--panel)" stroke="url(#contour-color)" strokeWidth={i%6===0?1.05:.72} strokeOpacity={.21+.7*Math.sin(i/36*Math.PI)}/>)}
    <g transform={'translate('+peak[0]+' '+peak[1]+')'}><path d="M0 1V-16" stroke="var(--brand)" strokeWidth="1"/><circle cy="-16" r="8" fill="var(--brand)" opacity=".12"/><circle cy="-16" r="3.3" fill="var(--brand)"/><circle cy="1" r="1.6" fill="var(--brand)"/></g>
   </svg>
 </a>
}

export function Guide({ps,next,num,total,market,launch}){
 const [active,set]=useState(null)
 const phase=active||next
 const done=num===total
 const shortcuts=[
  ['phase/'+(done?'16':next.id),done?'Review the launch':next.name,done?'Check the release record and rehearse a rollback.':next.id==='01'?'Check the live build and create a safe development branch.':next.goal,Terminal],
  ['roadmap','Development roadmap',ps.length+' phases with prerequisites, tasks and acceptance checks.',Route],
  ['stack','System architecture','Trace the live catalogue and the proposed database migration.',Layers]
 ]
 return <div className="guide">
  <div className="guide-intro">
   <div className="guide-copy"><h1>Project overview</h1>
    <p className="lede">The handbook for building Bestplorer, an independent product search engine for UK shoppers.</p>
    <div className="productline">
     <a href={market} target="_blank" rel="noreferrer"><i/>Live site<ArrowUpRight/></a>
     <a href="#phase/00"><GitBranch/>Release 1</a>
     <a href="#files"><Code2/>Codebase</a>
    </div>
   </div>
   <Terrain/>
  </div>
  <section className="drive">
   <h2>Start here</h2>
   {shortcuts.map(([id,label,description,Icon],i)=><a key={id} className="start-item" href={'#'+id}>
     <Icon/><div><b>{label}</b><p>{description}</p></div><ArrowRight/>
    </a>)}
  </section>
  <section className="launch-strip">
   <div className="between"><h2>Release progress</h2><a href="#tasks">{num} of {total} core tasks <ArrowUpRight/></a></div>
   <div className="ticks" onMouseLeave={()=>set(null)} onBlur={()=>set(null)}>
    {launch.map(p=><a key={p.id} href={'#phase/'+p.id} aria-label={'Phase '+p.id+' · '+p.name+' · '+p.n+' of '+p.d+' complete'} className={phase.id===p.id?'is-current':''} style={{flexGrow:p.d}} onFocus={()=>set(p)} onMouseEnter={()=>set(p)}>
     {p.tasks.map((t,i)=><i key={t.id} className={i<p.n?'complete-tick':''}/>)}
    </a>)}
   </div>
   <div className="strip-label"><a href={'#phase/'+phase.id}><span>{active?'Phase '+phase.id:done?'Review':'Next · '+phase.id}</span>{phase.name}<ArrowRight/></a><b>{Math.round(num*100/total)}%</b></div>
  </section>
  <section className="workflow">
   <h2>How search works</h2>
   <p>A query like <a href="#queries">laptop for video editing</a> starts with what the shopper wants to do. Each recommendation explains its strengths and trade-offs before linking to a retailer.</p>
   <div className="inline-flow">{[[Search,'Query','queries'],[Layers,'Shortlist','books/search-ranking-contract'],[Box,'Product','books/source-a-product'],[Store,'Retailer','books/affiliate-journey-test']].map(([Icon,label,id],i)=><React.Fragment key={id}>{i>0&&<span><ArrowRight/></span>}<a href={'#'+id}><Icon/>{label}</a></React.Fragment>)}</div>
   <a href="#maps/2" className="inlinelink">View the search flow <ArrowRight/></a>
  </section>
  <section>
   <h2>Editorial principles</h2>
   <p>Choose products for their fit, evidence and limitations. Keep commissions out of ranking. If a model, price or offer cannot be verified, leave the claim out. The <a href="#books/affiliate-journey-test">affiliate journey test</a> covers the handoff to a retailer.</p>
  </section>
  <div className="docnext"><a href="#setup">Next guide <strong>Setup guide <ArrowRight/></strong></a></div>
 </div>
}

const points=[[116,78],[71,48],[152,35],[161,108],[87,122],[22,80],[116,17],[206,68],[38,31],[180,19],[47,115],[73,16],[134,135],[194,118],[182,80],[101,43],[126,110],[64,87],[219,41],[94,96],[154,71],[37,61],[126,50],[58,137],[198,93],[83,71]]
const neighbours=(id,graph,pages)=>Array.from(new Set([...(graph[id]||[]),...Object.keys(graph).filter(k=>graph[k].includes(id))])).filter(k=>k!==id&&pages.some(x=>x.id===k))
function Constellation({id,pages,graph,select,hover,onHover,large}){
 const linked=neighbours(id,graph,pages)
 const ids=[id,...linked.slice(0,large?16:10)]
 for(const dest of linked.slice(0,9))for(const k of neighbours(dest,graph,pages).slice(0,6))if(!ids.includes(k)&&ids.length<points.length)ids.push(k)
 const adjacent=(a,b)=>graph[a]?.includes(b)||graph[b]?.includes(a)
 return <svg viewBox="0 0 232 153" className="orbits" aria-label="Document connections" role="group">
  {ids.flatMap((a,i)=>ids.slice(i+1).map((b,j)=>{
   if(!adjacent(a,b))return null
   const [x1,y1]=points[i],[x2,y2]=points[i+1+j]
   const selected=hover===a||hover===b
   return <line key={a+'~'+b} x1={x1} y1={y1} x2={x2} y2={y2} stroke={selected?'var(--brand)':'var(--faint)'} opacity={selected?.78:hover?.12:!i?.58:.32} strokeWidth={selected?1.1:!i?.87:.63}/>
  }))}
  {ids.map((k,i)=>{
   const [x,y]=points[i],name=pages.find(p=>p.id===k)?.t,lit=hover===k,near=linked.includes(k),color=!i||lit?'var(--brand)':near?'var(--graph-dot)':'var(--faint)'
   return <a key={k} href={'#'+k} onMouseEnter={()=>onHover(k)} onMouseLeave={()=>onHover(null)} onFocus={()=>onHover(k)} onBlur={()=>onHover(null)} onClick={select?e=>{e.preventDefault();select(k)}:undefined} aria-label={name}>
    <title>{name}</title>
    <circle cx={x} cy={y} r={10} fill="transparent"/>
    {(!i||lit)&&<circle cx={x} cy={y} r={i?8:12} fill="var(--brand)" fillOpacity=".12"/>}
    <circle cx={x} cy={y} r={i?lit?5:near?3.8:2.5:6} fill={color} stroke="var(--panel)" strokeWidth="1.1"/>
    {large&&i<6&&<text x={x} y={y+(i===1||i===2?-8:13)} fontSize="5.45" textAnchor="middle" stroke="var(--panel)" strokeWidth="2.1" paintOrder="stroke" fill={lit?'var(--brand)':'var(--ink)'}>{name.length>15?name.slice(0,13)+'…':name}</text>}
   </a>
  })}
 </svg>
}
export function LocalGraph({id,graph,pages}){
 const [hover,onHover]=useState(null),[open,show]=useState(false),[path,history]=useState([id])
 const el=useRef(null),trail=path[path.length-1],page=k=>pages.find(p=>p.id===k)
 useEffect(()=>{if(open){el.current?.showModal();onHover(null)}},[open])
 function select(k){if(k!==trail)history([...path,k]);onHover(null)}
 function end(){el.current?.close();history([id]);show(false);onHover(null)}
 const items=neighbours(trail,graph,pages)
 return <section className="graph-rail">
  <h4><Network/>Local graph<button title="Explore linked pages" aria-label="Explore linked pages" onClick={()=>show(true)}><Expand/></button></h4>
  <div className="mini-graph"><Constellation {...{id,pages,graph,hover,onHover}}/>
   <div className="point-name">{page(hover)?.t||''}</div>
  </div>
  {open&&<dialog ref={el} className="graph-view" aria-label="Explore linked pages" onCancel={end} onClick={e=>{if(e.target===el.current)end()}}>
   <div className="graph-inside">
    <div className="graph-title"><button className="ico" aria-label="Previous connection" onClick={()=>{onHover(null);history(path.slice(0,-1))}} disabled={path.length<2}><ArrowLeft/></button><b>{page(trail)?.t}</b><a onClick={end} href={'#'+trail}>Open page <ArrowUpRight/></a><button className="ico" aria-label="Close graph" onClick={end}><X/></button></div>
    <div className="connected-view"><div className="network"><Constellation {...{pages,graph,select,hover,onHover}} id={trail} large/>
     <div className="graph-desc">{page(hover)?.t||'Select a point to see its connections.'}</div></div>
     <div className="connected-list"><h3>Connections <small>{items.length}</small></h3>
      {items.map(k=><button key={k} onClick={()=>select(k)} onMouseEnter={()=>onHover(k)} onMouseLeave={()=>onHover(null)} onFocus={()=>onHover(k)} onBlur={()=>onHover(null)} className={hover===k?'lit':''}><FileText/>{page(k)?.t}</button>)}
     </div>
    </div>
   </div>
  </dialog>}
 </section>
}
