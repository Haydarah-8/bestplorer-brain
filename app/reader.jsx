import React,{useEffect,useState} from 'react'
import {ChevronRight,Plus,FileText,List,BookOpen,Folder,Link2,Layers,BookMarked,NotebookPen,BookOpenText,Code2} from 'lucide-react'
import {groups} from './maps'
import {LocalGraph} from './studio'

export function Facet(){
 return <svg className="facet" width="25" height="27" viewBox="0 0 30 32" fill="none" aria-hidden="true">
  <path d="M2 8 15 1l13 7-13 7z" fill="#ae98ff"/><path d="m2 11 12 6v14L2 24z" fill="#7453da"/>
  <path d="m28 11-12 6v14l12-7z" fill="#9474f5"/><path d="M15 1v14l13-7z" fill="#8969eb"/>
  <path d="M2 24 14 17v14z" fill="#5b3abc"/><path d="m28 11-12 6 12 7z" fill="#7e5ce2"/>
 </svg>
}
function Branch({label,icon:Icon=Folder,current,children,init=false}){
 const [on,toggle]=useState(init||current)
 useEffect(()=>{if(current)toggle(true)},[current])
 return <div className="branch"><button onClick={()=>toggle(!on)} aria-expanded={!!on} className={'treebutton '+(current?'here':'')}><Icon/><span>{label}</span><ChevronRight className="carat"/></button>{on&&<div className="twigs">{children}</div>}</div>
}
export function Tree({route,ps,books,pages,docs,link,add}){
 const page=route.split('/')[0], phase=route.split('/')[1]
 const ref=(id,name,icon)=>link(id,name||pages.find(x=>x.id===id)?.t,icon)
 return <nav className="tree" aria-label="Documentation">
  <h4>Getting started</h4>
  {ref('overview','Overview',BookOpenText)}{ref('setup','Setup guide',Code2)}{ref('roadmap')}{ref('tasks')}
  <h4>Documentation</h4>
  <Branch label="Build phases" icon={Folder} current={page==='phase'}>
   {groups.map(([label,Icon,min,max])=><Branch key={label} label={label} current={page==='phase'&&+phase>=min&&+phase<=max} icon={Icon}>
    {ps.filter(p=>+p.id>=min&&+p.id<=max).map(p=>ref('phase/'+p.id,p.id+'  '+p.name,FileText))}
   </Branch>)}
  </Branch>
  <Branch label="Engineering" current={['stack','schema','files','queries'].includes(page)} icon={Layers}>
   {ref('stack')}{ref('files')}{ref('schema')}{ref('queries')}
  </Branch>
  <Branch label="Playbooks" icon={BookOpen} current={page==='books'}>
   {ref('books','All playbooks',BookMarked)}{books.map(b=>ref('books/'+b.id,b.name,FileText))}
  </Branch>
  {ref('maps')}{ref('risks')}{ref('refs')}
  <h4 className="between">Notebook<button className="ico" aria-label="New note" title="New note" onClick={add}><Plus/></button></h4>
  {ref('notes','All notes',NotebookPen)}{ref('explorer','Files',Folder)}{docs.map(d=>ref(d.id,d.t,FileText))}

 </nav>
}

const sections={
 overview:['roadmap','setup','stack','phase/00','phase/01','files','queries','books/search-ranking-contract','books/source-a-product','books/affiliate-journey-test','maps'],
 setup:['phase/01','files','stack','refs','phase/07'],roadmap:['tasks','maps','phase/00','phase/01','phase/16'],stack:['schema','queries','files','maps','phase/17'],
 files:['setup','phase/00','phase/01','stack'],schema:['maps','phase/07','phase/08','phase/09','phase/10'],queries:['maps','phase/02','phase/04','books/search-ranking-contract'],
 maps:['roadmap','stack','schema','queries'],tasks:['roadmap','notes'],risks:['phase/14','phase/15','phase/16','books/release-rollback-drill'],refs:['setup','files'],notes:[],settings:['notes'],bookmarks:['notes'],library:['setup','files','stack','schema','queries','books','risks','refs']
}
export function relationships(ps,books,docs,links){
 const refs={...sections,books:books.map(b=>'books/'+b.id),explorer:['notes',...docs.map(d=>d.id)],notes:docs.map(d=>d.id)}
 ps.forEach((p,i)=>{refs['phase/'+p.id]=[...p.deps.map(id=>'phase/'+id),...books.filter(b=>b.phase===p.id).map(b=>'books/'+b.id),i<2?'setup':i<7?'queries':i<12?'schema':'risks',...(i<19?['phase/'+ps[i+1].id]:[])]})
 books.forEach(b=>refs['books/'+b.id]=['phase/'+b.phase])
 links.forEach(([source,dest])=>refs[source]=Array.from(new Set([...(refs[source]||[]),...dest])).filter(x=>x!==source))
 return refs
}

export function IndexRail({route,pages,graph,body,ready}){
 const [list,setList]=useState([]),[current,select]=useState(0)
 useEffect(()=>{
  if(!ready||!body.current)return
  const el=body.current
  const refresh=()=>{const matches=Array.from(el.querySelectorAll('h2, .article h3, details>summary,.group>h3, .ne-label')).filter(x=>!x.closest('.diagram,dialog'))
   const sections=matches.map(x=>({label:Array.from(x.childNodes).filter(c=>c.nodeName!=='SMALL'&&c.nodeName!=='BUTTON').map(c=>c.textContent).join('').trim(),el:x})).filter(x=>x.label)
   setList(old=>old.length===sections.length&&old.every((x,i)=>x.el===sections[i].el&&x.label===sections[i].label)?old:sections)
  }
  refresh()
  const ob=new MutationObserver(refresh);ob.observe(el,{subtree:true,childList:true,characterData:true})
  return ()=>ob.disconnect()
 },[route,ready])
 useEffect(()=>{const sync=()=>{const at=list.filter(x=>x.el.getBoundingClientRect().top<125).length;select(window.scrollY>0&&window.innerHeight+window.scrollY>=document.body.scrollHeight-3?list.length-1:Math.max(at-1,0))};sync();window.addEventListener('scroll',sync,{passive:true});return ()=>window.removeEventListener('scroll',sync)},[list])
 const id=route.split('/')[0]==='maps'?'maps':route
 const incoming=Object.keys(graph).filter(k=>graph[k].includes(id)&&pages.some(x=>x.id===k)).sort((a,b)=>+b.startsWith('doc/')-+a.startsWith('doc/'))
 const linked=Array.from(new Set([...(graph[id]||[]),...incoming])).filter(k=>k!==id&&pages.some(x=>x.id===k))
 const [expand,more]=useState(false)
 const refs=incoming.length?incoming:linked
 return <div className="outline">
  {list.length>0&&<section><h4><List/>On this page</h4>
    <div className="toc">{list.map(({label,el},i)=><button key={i} aria-current={i===current?'location':undefined} onClick={()=>el.scrollIntoView({block:'start'})}>{label}</button>)}</div></section>}
  {linked.length>0&&<LocalGraph id={id} pages={pages} graph={graph}/>}
  {refs.length>0&&<section><h4><Link2/>{incoming.length?'Backlinks':'Linked pages'}<small>{refs.length}</small></h4>
    {refs.slice(0,expand?undefined:4).map(k=><a className="backlink" href={'#'+k} key={k}><FileText/>{pages.find(p=>p.id===k).t}</a>)}
    {refs.length>4&&<button className="inlinelink all-links" onClick={()=>more(!expand)}>{expand?'Show less':'Show all '+refs.length}</button>}</section>}
 </div>
}
