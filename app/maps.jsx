import React,{useState,useEffect,useRef} from 'react'
import {BrainCircuit,Rocket,Layers3,Search,Database,Code2,ShoppingBag,GitBranch,Boxes,Minus,Plus,Maximize2,Minimize2,Scan,Route,Workflow,Network,MousePointer2,ListChecks,BookOpen,ChartNoAxesCombined,Server,Package,ShieldCheck,FileText,Table2,Globe,SlidersHorizontal,PanelsTopLeft,Monitor,FolderGit2} from "lucide-react"
export const colors=['#4270e8','#9160de','#0d9c8a','#da8022','#e35488','#5370cc']
export const groups=[
 ['Foundations',Layers3,0,1,'Keep the working release reproducible and prepare a safe development branch.'],
 ['Search engine',Search,2,4,'Turn shopper intent into evidence-backed matches, with honest handling of missing data.'],
 ['Product experience',Boxes,5,6,'Put comparable variants side by side and expand the catalogue where it helps shoppers.'],
 ['Data platform',Database,7,10,'Move from files to a tested editorial database with reversible publishing.'],
 ['Monetisation',ShoppingBag,11,12,'Verify retailer offers and disclose paid links without influencing search.'],
 ['Launch & growth',Rocket,13,19,'Check discovery, privacy and launch readiness. Measure the case for later investments.']
]
export const groupOf=id=>groups.findIndex(g=>+id>=g[2]&&+id<=g[3])
export const maps=[['Project map',Network],['Architecture',Workflow],['Search flow',Search],['Data model',Database],['Dependencies',GitBranch]]
const architecture=[
 ['Editorial tools','Later · staff access',ShieldCheck,'10','Draft, review and approve an exact variant in the private admin area. Use named accounts, MFA and row policies.'],
 ['PostgreSQL','Proposed · Supabase',Database,'08','Keep the approved catalogue and dated evidence in Postgres. Commercial fields are isolated from relevance.'],
 ['Catalogue snapshot','Current · JSON',FileText,'09','The site currently builds from JSON. Later a validated export can supply the same file format. Keep the previous version for recovery.'],
 ['Page generator','Current · Node.js',Code2,'00','Node generates pages, metadata, local media and the browser search index. Draft records and secrets stay out.'],
 ['Public website','Current · Sites',Globe,'16','The static site serves the indexable pages and in-browser search. Product pages remain readable even when another service fails.'],
 ['Retail feeds','Later · authorised',Package,'11','Retail feeds must be matched to exact regional configurations. Validate source permissions and the expiry deadline.'],
 ['Offer validator','Later · scheduled',Server,'11','An authorised job normalises GBP prices and checks availability. Reject unknown or stale data before presentation.'],
 ['Active offers','Later · read only',ShoppingBag,'11','The public site can request a small offer response. Hide stale prices and keep direct links if it fails.']
]
const search=[
 ['Shopper query','32GB gaming laptop',Search,'02','Parse “gaming laptop under £900 with 32GB RAM”. Preserve the currency and whether the limit is strict.'],
 ['Normalise','32GB = 32 GB',SlidersHorizontal,'04','Identify a laptop, gaming use and RAM. Never treat 32 GB storage as RAM.'],
 ['Apply constraints','RAM + budget',ListChecks,'04','Only accept a verified 32 GB configuration priced below 90,000 pence including applicable delivery. No budget claim is supported today.'],
 ['Eligible models','Verified variants',ShieldCheck,'03','Continue only when the configuration, evidence and quote all agree. Exclude unknowns from exact results.'],
 ['Rank & explain','No commission signal',ChartNoAxesCombined,'04','Order by exact model, suitability and preferences. Supply a short reason and keep every tab consistent.'],
 ['Missing evidence','No current quote',FileText,'11','Name the missing evidence. No verified price is available in v1, so avoid a cheapest claim.'],
 ['Offer alternatives','Relax one constraint',PanelsTopLeft,'05','Let the visitor remove the budget constraint while keeping 32 GB and gaming. Label remaining choices as unpriced.']
]
const schemaSlots=[[0,0],[0,1],[1,1],[2,1],[1,0],[3,0],[3,1],[4,1],[2,0],[0,2],[1,2],[0,3],[2,3],[3,3],[2,4],[4,3],[4,4],[0,5],[1,5],[2,5],[3,5],[4,5]]
const dependencySlots=[[0,0],[1,0],[2,0],[3,0],[3,1],[4,1],[2,1],[1,1],[1,2],[1,3],[0,3],[3,3],[4,2],[2,2],[0,1],[2,3],[2,4],[4,3],[0,4],[3,4]]

function layout(kind,ps,schema,narrow) {
 const nodes=[]
 let edges=[]
 const dense=kind>2
 const mobile=narrow && !dense
 const card=kind===0?212:kind===3?202:194
 const height=dense?68:64
 let width,depth,hub
 const put=(n,x,y,i)=>nodes.push({...n,x,y,color:colors[i%6],w:card,h:height})
 if(kind===0){
   width=mobile?310:850
   depth=mobile?550:370
   const points=[[150,66],[125,185],[150,304],[700,66],[725,185],[700,304]]
   hub={x:mobile?144:425,y:mobile?45:185,w:155,h:54,title:'Bestplorer',description:'One UK search engine, with a direct route from an everyday question to verified comparisons and an independent choice.',phases:ps,icon:BrainCircuit,color:'var(--brand)'}
   groups.forEach(([title,icon,a,b,description],i)=>{
     const phases=ps.filter(p=>+p.id>=a&&+p.id<=b)
     put({title,icon,sub:phases.length+' phases · '+phases.flatMap(p=>p.tasks).length+' tasks',phases,description},...(mobile?[182,119+i*78]:points[i]),i)
     edges.push([-1,i])
   })
 } else if(kind===1||kind===2){
   const arch=kind===1
   // Leave one clear routing lane between each pair of rows and columns.
   const slots=arch?[[0,0],[1,0],[2,0],[2,1],[2,2],[0,1],[0,2],[1,2]]:
     [[0,1],[1,1],[2,1],[2,0],[3,0],[2,2],[3,2]]
   const source=arch?architecture:search
   width=mobile?310:arch?754:948
   depth=mobile?source.length*93+22:362
   source.forEach(([title,sub,icon,phase,description],i)=>{
     const [c,r]=slots[i]
     const mobileY=arch?[0,1,2,3,7,4,5,6][i]:i
     put({title,sub,icon,phase,description},mobile?155:arch?121+c*256:116+c*238,mobile?58+mobileY*93:61+r*120,i)
   })
   edges=arch?[[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,4]]:[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6]]
 } else {
   const tables=kind===3
   width=1210
   depth=tables?697:581
   const slots=tables?schemaSlots:dependencySlots
   const source=tables?schema:ps
   source.forEach((entry,i)=>{
     const [col,row]=slots[i]||[i%5,Math.floor(i/5)]
     const x=121+col*242, y=58+row*116
     depth=Math.max(depth,y+58)
     if(tables){
       const [title,fields,description]=entry
       put({title,icon:Table2,sub:fields.split(', ').length+' fields',fields,description,phase:'08'},x,y,row)
       for(const match of fields.matchAll(/→ ([a-z_]+)/g)){
         const j=schema.findIndex(item=>item[0]===match[1])
         if(j>=0 && j!==i) edges.push([j,i])
       }
     }else{
       put({title:entry.name,icon:groups[groupOf(entry.id)][1],phase:entry.id,sub:'Phase '+entry.id,description:entry.goal},x,y,groupOf(entry.id))
       entry.deps.forEach(dep=>{
         const j=ps.findIndex(p=>p.id===dep)
         if(j>=0) edges.push([j,i])
       })
     }
   })
 }
 return {nodes,edges,width,depth,hub,mobile,dense}
}

// Orthogonal routing keeps long relationships in the gaps between nodes.
function pathFor(m,n,kind,mobile,edgeIndex){
 const dx=n.x-m.x,dy=n.y-m.y,s=Math.sign(dx),t=Math.sign(dy)
 if(kind===0){
   if(mobile) return 'M'+(m.x-m.w/2)+' '+m.y+' H43 Q32 '+m.y+' 32 '+(m.y+11)+' V'+(n.y-11)+' Q32 '+n.y+' 43 '+n.y+' H'+(n.x-n.w/2)
   const a=m.x+s*m.w/2,b=n.x-s*n.w/2
   return 'M'+a+' '+m.y+' C'+(a+s*68)+' '+m.y+' '+(b-s*68)+' '+n.y+' '+b+' '+n.y
 }
 if(!dx && Math.abs(dy)<=125) return 'M'+m.x+' '+(m.y+t*m.h/2)+' V'+(n.y-t*n.h/2)
 if(!dy && Math.abs(dx)<=256) return 'M'+(m.x+s*m.w/2)+' '+m.y+' H'+(n.x-s*n.w/2)
 const shift=((edgeIndex%5)-2)*4
 if(!dx || !dy){
   if(!dx){
     const side=mobile?(kind===1?1:-1):(m.x>995?-1:1)
     const lane=m.x+side*(121+shift)
     return 'M'+(m.x+side*m.w/2)+' '+m.y+' H'+lane+' V'+n.y+' H'+(n.x+side*n.w/2)
   }
   const lane=m.y+(m.y>500?-1:1)*(58+shift)
   return 'M'+m.x+' '+(m.y+Math.sign(lane-m.y)*m.h/2)+' V'+lane+' H'+n.x+' V'+(n.y+Math.sign(lane-n.y)*n.h/2)
 }
 // For diagonal dependencies enter through a row channel, finish at the side.
 const x=n.x-s*(121+shift),y=m.y+t*(58+shift)
 return 'M'+(m.x+shift)+' '+(m.y+t*m.h/2)+' V'+y+' H'+x+' V'+(n.y+shift)+' H'+(n.x-s*n.w/2)
}

export function Diagram({kind,setKind,ps,schema,open,only=false}){
 const [full,expand]=useState(false), [zoom,setZoom]=useState(null)
 const [size,measure]=useState({w:850,h:440})
 const [hover,highlight]=useState(null),[outline,toggleOutline]=useState(false)
 const box=useRef(null),root=useRef(null),drag=useRef(null),anchor=useRef(null)
 const uid=React.useId().replace(/[^a-zA-Z0-9_-]/g,'')
 const {nodes,edges,width,depth,hub,mobile,dense}=layout(kind,ps,schema,size.w<635)
 const fit=Math.min(size.w/width,size.h/depth)
 const base=Math.min(1.1,Math.max(mobile?.84:dense?.93:.82,fit))
 const scale=zoom==='fit'?fit:zoom??base
 const title=maps[kind][0]

 useEffect(()=>{
   const observer=new ResizeObserver(([entry])=>{
     const {width:w,height:h}=entry.contentRect
     if(w&&h)measure({w,h})
   })
   observer.observe(box.current)
   return ()=>observer.disconnect()
 },[])
 useEffect(()=>{
   setZoom(null);highlight(null);toggleOutline(false);anchor.current=null
   const selected=root.current?.querySelector('.dg-tabs [aria-pressed=true]')
   if(selected) selected.parentElement.scrollLeft=selected.offsetLeft-(selected.parentElement.clientWidth-selected.offsetWidth)/2
 },[kind])
 useEffect(()=>{
   const el=box.current
   if(!el || outline)return
   const focus=anchor.current
   el.scrollLeft=focus ? focus[0]*width*scale-el.clientWidth/2 : (kind===0||mobile)?(el.scrollWidth-el.clientWidth)/2:0
   el.scrollTop=focus ? focus[1]*depth*scale-el.clientHeight/2 : 0
   anchor.current=null
 },[kind,scale,full,size.w,size.h,outline])
 function changeZoom(next){
   const el=box.current
   if(typeof next==='number' && scale!==next){
     anchor.current=[(.5*el.clientWidth+el.scrollLeft)/el.scrollWidth,(.5*el.clientHeight+el.scrollTop)/el.scrollHeight]
   }else{
     anchor.current=null
     el.scrollLeft=0;el.scrollTop=0
   }
   setZoom(next)
 }
 const step=d=>changeZoom(Math.min(2,Math.max(Math.min(.45,fit),Math.round((scale+d*.15)*100)/100)))
 function keys(e){
   if(e.key==='Escape'&&full){expand(false);root.current.querySelector('.dg-expand').focus();return}
   if(full&&e.key==='Tab'){
     const items=root.current.querySelectorAll('button:enabled,[tabindex="0"]')
     const from=items[e.shiftKey?0:items.length-1], to=items[e.shiftKey?items.length-1:0]
     if(e.target===from){e.preventDefault();to?.focus()}
   }
   if(outline || e.ctrlKey || e.metaKey || e.altKey)return
   if(e.key==='+'||e.key==='='){e.preventDefault();step(1)}
   if(e.key==='-'){e.preventDefault();step(-1)}
   if(e.key==='0'){e.preventDefault();changeZoom('fit')}
 }
 function select(n,i){
   if(kind===3)open({...n,index:i,related:edges.filter(e=>e.includes(i)).map(e=>nodes[e[0]===i?e[1]:e[0]].title)})
   else open(n)
 }
 function draw(n,i){
   const near=hover===null||hover===i||edges.some(edge=>edge.includes(hover)&&edge.includes(i))
   const sources=edges.filter(([,target])=>target===i).map(([source])=>(nodes[source]||hub)?.title)
   const sub=outline&&kind>0&&sources.length?n.sub+' · From '+sources.join(', '):n.sub
   return <button type="button" key={i} className={'dg-node'+(i===-1?' dg-hub':'')+(near?'':' dg-dim')} style={outline?undefined:{left:n.x,top:n.y,width:n.w,height:n.h}}
     onClick={()=>select(n,i)} onFocus={()=>highlight(i)} onBlur={()=>highlight(null)}
     onMouseEnter={()=>highlight(i)} onMouseLeave={()=>highlight(null)}>
     <n.icon aria-hidden="true" strokeWidth={1.65}/><span><b>{n.title}</b>{sub&&<small>{sub}</small>}</span>
   </button>
 }
 const ctl=(Icon,label,action,disabled=false,cls='')=><button type="button" className={cls} title={label} aria-label={label} onClick={action} disabled={disabled}><Icon aria-hidden="true"/></button>
 return <section ref={root} onKeyDown={keys} className={'diagram dg'+(full?' dg-full':'')+(dense?' dg-dense':'')+(only?' dg-only':'')+(mobile?' dg-tall':'')} role={full?'dialog':'region'} aria-modal={full||undefined} aria-label={title}>
   <div className="dg-header">
     <div className="dg-tabs" role="group" aria-label="Diagram type">
       {maps.map(([txt,Icon],i)=><button type="button" key={i} aria-pressed={kind===i} onClick={()=>setKind(i)}><Icon aria-hidden="true"/>{txt}</button>)}
     </div>
     {ctl(full?Minimize2:Maximize2,full?'Exit full screen':'Full screen',()=>expand(!full),false,'dg-expand')}
   </div>
   <div ref={box} className={'dg-area'+(outline?' dg-list':'')} tabIndex={0} aria-label={title+(outline?' list':' · Arrow keys to pan, plus and minus to zoom, zero to fit')} role="group"
     onPointerDown={e=>{
       if(outline||e.target.closest('button')||e.pointerType!=='mouse'||e.button!==0)return
       const el=e.currentTarget
       drag.current=[e.clientX,e.clientY,el.scrollLeft,el.scrollTop]
       el.setPointerCapture(e.pointerId)
     }}
     onPointerMove={e=>{
       if(!drag.current)return
       const [x,y,l,t]=drag.current
       e.currentTarget.scrollLeft=l+x-e.clientX;e.currentTarget.scrollTop=t+y-e.clientY
     }}
     onLostPointerCapture={()=>drag.current=null} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
     {outline?<>{hub&&draw(hub,-1)}{nodes.map(draw)}</>:
       <div className="dg-size" style={{width:Math.floor(width*scale),height:Math.floor(depth*scale)}}>
         <div className="dg-stage" style={{width,height:depth,transform:'scale('+scale+')'}}>
           <svg viewBox={'0 0 '+width+' '+depth} width={width} height={depth} aria-hidden="true">
             <defs>{['normal','active'].map(mode=><marker id={'link'+uid+mode} key={mode} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="userSpaceOnUse">
               <path fill="none" d="M2 1 5 4 2 7" strokeWidth="1.2" stroke={mode==='active'?'var(--brand)':'var(--dg-tip)'}/>
             </marker>)}</defs>
             {edges.map(([a,b],i)=>{
               const active=hover!==null&&(hover===a||hover===b)
               return <path key={i} d={pathFor(nodes[a]||hub,nodes[b],kind,mobile,i)} vectorEffect="non-scaling-stroke" fill="none"
                 opacity={hover===null||active?1:.24} strokeWidth={active?1.45:1.1} stroke={active?'var(--brand)':'var(--dg-line)'}
                 markerEnd={kind?'url(#link'+uid+(active?'active':'normal')+')':undefined}/>
             })}
           </svg>
           {hub&&draw(hub,-1)}
           {nodes.map(draw)}
         </div>
       </div>}
   </div>
   <div className="dg-controls">
     <button type="button" onClick={()=>toggleOutline(!outline)}>{outline?<Network/>:<ListChecks/>}{outline?'Diagram':'List'}</button>
     {!outline&&<><span className="dg-tip">Select a node for details</span>
       <div role="group" aria-label="Diagram zoom" className="dg-zoom">
         {ctl(Minus,'Zoom out',()=>step(-1),scale<=Math.min(.45,fit))}
         <button type="button" onClick={()=>changeZoom(1)} aria-label="Reset zoom to 100%" title="Reset zoom to 100%">{Math.round(scale*100)}%</button>
         {ctl(Plus,'Zoom in',()=>step(1),scale>=2)}
         {ctl(Scan,'Fit diagram to view',()=>changeZoom('fit'))}
       </div></>}
   </div>
 </section>
}
